using System;
using System.Collections.Generic;
using System.Linq;
using System.Runtime.CompilerServices;
using System.Threading;
using System.Threading.Tasks;
using Jellio.Services.Achievements;
using MediaBrowser.Controller.Entities;
using MediaBrowser.Controller.Entities.TV;
using MediaBrowser.Controller.Library;
using MediaBrowser.Controller.Session;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace Jellio.Services;

public class AchievementService(
    ISessionManager sessionManager,
    ILibraryManager libraryManager,
    AchievementStore store,
    ILogger<AchievementService> logger,
    WatchlistAutoRemoveService? watchlistAutoRemoveService = null
) : IHostedService
{
    private const double CompletionThreshold = 0.9;
    private const int MaxRecentActivity = 20;
    private static readonly TimeSpan BingeGap = TimeSpan.FromMinutes(45);
    private static readonly TimeSpan RecentCreditGuard = TimeSpan.FromMinutes(30);
    internal static readonly TimeSpan RewatchCooldown = TimeSpan.FromHours(24);
    private readonly SemaphoreSlim _writeLock = new(1, 1);

    internal static bool IsWithinRewatchCooldown(UserAchievementStats stats, Guid itemId, DateTime nowUtc)
    {
        var lastEntry = stats.RecentActivity.FirstOrDefault(entry => entry.ItemId == itemId);
        return lastEntry is not null && nowUtc - lastEntry.CompletedAtUtc < RewatchCooldown;
    }

    public Task StartAsync(CancellationToken cancellationToken)
    {
        try
        {
            Subscribe();
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Jellio: could not subscribe to playback events for achievements.");
        }

        return Task.CompletedTask;
    }

    public Task StopAsync(CancellationToken cancellationToken)
    {
        try
        {
            sessionManager.PlaybackStopped -= OnPlaybackStopped;
            sessionManager.PlaybackStart -= OnPlaybackStart;
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Jellio: could not unsubscribe from playback events for achievements.");
        }

        return Task.CompletedTask;
    }

    [MethodImpl(MethodImplOptions.NoInlining)]
    private void Subscribe()
    {
        sessionManager.PlaybackStopped += OnPlaybackStopped;
        sessionManager.PlaybackStart += OnPlaybackStart;
    }

    // Where each playback started, so a stop can tell how much was really played.
    private readonly System.Collections.Concurrent.ConcurrentDictionary<(string SessionId, Guid ItemId), long> _starts = new();

    private void OnPlaybackStart(object? sender, PlaybackProgressEventArgs e)
    {
        try
        {
            var sessionId = e.Session?.Id;
            if (e.Item is null || sessionId is null)
            {
                return;
            }

            if (_starts.Count > 500)
            {
                _starts.Clear();
            }

            _starts[(sessionId, e.Item.Id)] = e.PlaybackPositionTicks ?? 0;
        }
        catch (Exception ex)
        {
            logger.LogDebug(ex, "Jellio: could not note where a playback started.");
        }
    }

    private async void OnPlaybackStopped(object? sender, PlaybackStopEventArgs e)
    {
        try
        {
            var sessionId = e.Session?.Id;
            long? startTicks = null;
            if (sessionId is not null && e.Item is not null && _starts.TryRemove((sessionId, e.Item.Id), out var started))
            {
                startTicks = started;
            }

            if (!IsRealWatch(e))
            {
                return;
            }

            // A stop Jellio ended itself (a session left paused) is not a watch.
            if (sessionId is not null && SyntheticStops.TryConsume(sessionId, e.Item.Id, DateTime.UtcNow))
            {
                return;
            }

            var viewed = WatchEvidence.ViewedFraction(startTicks, e.PlaybackPositionTicks, e.Item.RunTimeTicks, e.PlayedToCompletion);
            foreach (var user in e.Users)
            {
                await CreditUserAsync(user.Id, e.Item, viewed).ConfigureAwait(false);
            }
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Jellio: could not credit a playback towards achievements.");
        }
    }

    private static bool IsRealWatch(PlaybackStopEventArgs e)
    {
        if (e.Item is null)
        {
            return false;
        }

        if (e.PlayedToCompletion)
        {
            return true;
        }

        return e.Item.RunTimeTicks is > 0
            && e.PlaybackPositionTicks is not null
            && (double)e.PlaybackPositionTicks.Value / e.Item.RunTimeTicks.Value >= CompletionThreshold;
    }

    private readonly Dictionary<(Guid UserId, Guid ItemId), DateTime> _recentCredits = new();

    public async Task CreditRealWatchAsync(Guid userId, Guid itemId)
    {
        var item = libraryManager.GetItemById(itemId);
        if (item is null)
        {
            return;
        }

        await CreditUserAsync(userId, item).ConfigureAwait(false);
        watchlistAutoRemoveService?.OnItemWatched(userId, item);
    }

    private async Task CreditUserAsync(Guid userId, BaseItem item, double? viewedFraction = null)
    {
        var kind = item.GetBaseItemKind();
        var isEpisode = kind == Jellyfin.Data.Enums.BaseItemKind.Episode;
        var isMovie = kind == Jellyfin.Data.Enums.BaseItemKind.Movie;
        if (!isEpisode && !isMovie)
        {
            return;
        }

        await _writeLock.WaitAsync().ConfigureAwait(false);
        try
        {
            var creditKey = (userId, item.Id);
            if (_recentCredits.TryGetValue(creditKey, out var lastCreditedAt) && DateTime.UtcNow - lastCreditedAt < RecentCreditGuard)
            {
                return;
            }

            _recentCredits[creditKey] = DateTime.UtcNow;
            if (_recentCredits.Count > 200)
            {
                var expired = _recentCredits.Where(kvp => DateTime.UtcNow - kvp.Value >= RecentCreditGuard).Select(kvp => kvp.Key).ToList();
                foreach (var key in expired)
                {
                    _recentCredits.Remove(key);
                }
            }

            var stats = store.Load(userId);
            var now = DateTime.Now;
            var nowUtc = DateTime.UtcNow;

            if (IsWithinRewatchCooldown(stats, item.Id, nowUtc))
            {
                return;
            }

            // Seen before (or still listed from before this was tracked): a rewatch,
            // which needs real viewing and not only a stop near the end.
            var rewatch = stats.CompletedItemIds.Contains(item.Id)
                || stats.RecentActivity.Any(entry => entry.ItemId == item.Id);
            if (rewatch && !WatchEvidence.IsEnoughViewing(viewedFraction))
            {
                return;
            }

            if (isMovie)
            {
                stats.MoviesCompleted++;
            }
            else
            {
                stats.EpisodesCompleted++;
            }

            stats.CurrentBingeStreak =
                isEpisode && stats.LastCompletionUtc.HasValue && stats.LastCompletionWasEpisode && nowUtc - stats.LastCompletionUtc.Value <= BingeGap
                    ? stats.CurrentBingeStreak + 1
                    : isEpisode ? 1 : 0;
            stats.BestBingeStreak = Math.Max(stats.BestBingeStreak, stats.CurrentBingeStreak);
            stats.LastCompletionUtc = nowUtc;
            stats.LastCompletionWasEpisode = isEpisode;

            if (now.Hour >= 2 && now.Hour < 5)
            {
                stats.NightOwlCompletions++;
            }

            if (now.Hour >= 5 && now.Hour < 8)
            {
                stats.EarlyBirdCompletions++;
            }

            if (now.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday)
            {
                stats.WeekendCompletions++;
            }

            var today = now.Date;
            if (stats.LastStreakDate != today)
            {
                stats.CurrentDailyStreak = stats.LastStreakDate == today.AddDays(-1) ? stats.CurrentDailyStreak + 1 : 1;
                stats.LastStreakDate = today;
                stats.BestDailyStreak = Math.Max(stats.BestDailyStreak, stats.CurrentDailyStreak);
            }

            foreach (var genre in item.Genres ?? [])
            {
                stats.GenreCompletions[genre] = stats.GenreCompletions.GetValueOrDefault(genre) + 1;
            }

            var dayKey = now.ToString("yyyy-MM-dd");
            if (stats.CurrentDayKey != dayKey)
            {
                stats.CurrentDayKey = dayKey;
                stats.CurrentDayRuntimeTicks = 0;
            }

            stats.CurrentDayRuntimeTicks += item.RunTimeTicks ?? 0;
            stats.BestSingleDayRuntimeTicks = Math.Max(stats.BestSingleDayRuntimeTicks, stats.CurrentDayRuntimeTicks);

            stats.CompletedItemIds.Add(item.Id);
            stats.RecentActivity.Insert(
                0,
                new ActivityEntry(
                    item.Id,
                    item.Name,
                    kind.ToString(),
                    (item as Episode)?.SeriesName,
                    (item as Episode)?.SeriesId,
                    nowUtc,
                    item.ParentIndexNumber,
                    item.IndexNumber,
                    Rewatch: rewatch));
            if (stats.RecentActivity.Count > MaxRecentActivity)
            {
                stats.RecentActivity.RemoveRange(MaxRecentActivity, stats.RecentActivity.Count - MaxRecentActivity);
            }

            ApplyCatalog(stats, nowUtc);

            store.Save(userId, stats);
        }
        finally
        {
            _writeLock.Release();
        }
    }

    public record ReadingSession(string Kind, int PagesRead, int? CurrentPage, int? PageCount, long ListenedTicks, bool Finished);

    public Task CreditReadingSessionAsync(Guid userId, BaseItem item, ReadingSession session, bool duplicatesAsOne = false, float? chapterNumber = null)
    {
        // An audiobook's tracks all belong to one book (its album).
        var bookName = item is AudioBook && !string.IsNullOrWhiteSpace(item.Album) ? item.Album : item.Name;
        var completionKey = item is AudioBook ? "audiobook:" + (item.ParentId.ToString("N") + "|" + bookName) : item.Id.ToString("N");

        // A manga chapter's series: Jellyfin's when it has one, else the
        // folder its files sit in (Suwayomi's layout).
        var seriesName = (item as IHasSeries)?.SeriesName;
        if (string.IsNullOrWhiteSpace(seriesName) && session.Kind == "manga" && !string.IsNullOrEmpty(item.Path))
        {
            seriesName = System.IO.Path.GetFileName(System.IO.Path.GetDirectoryName(item.Path));
        }

        if (session.Kind == "manga" && duplicatesAsOne && !string.IsNullOrWhiteSpace(seriesName))
        {
            var num = chapterNumber ?? (item.IndexNumber.HasValue ? (float)item.IndexNumber.Value : (float?)null);
            if (num.HasValue && num.Value >= 0)
            {
                completionKey = $"manga:{seriesName.Trim().ToLowerInvariant()}:{num.Value}";
            }
        }

        return CreditReadingSessionAsync(userId, item.Id, bookName, seriesName, completionKey, session, duplicatesAsOne);
    }

    public async Task RecordMangaSeriesFinishedAsync(Guid userId, Guid itemId, string seriesTitle)
    {
        if (string.IsNullOrWhiteSpace(seriesTitle))
        {
            return;
        }

        await _writeLock.WaitAsync().ConfigureAwait(false);
        try
        {
            var stats = store.Load(userId);
            if (!stats.CompletedReadingIds.Add("manga-series:" + ShelfStoreKey(seriesTitle)))
            {
                return;
            }

            stats.RecentActivity.Insert(
                0,
                new ActivityEntry(itemId, seriesTitle, "Manga", seriesTitle, null, DateTime.UtcNow, null, null, null, null, null, null, true));
            if (stats.RecentActivity.Count > MaxRecentActivity)
            {
                stats.RecentActivity.RemoveRange(MaxRecentActivity, stats.RecentActivity.Count - MaxRecentActivity);
            }

            store.Save(userId, stats);
        }
        finally
        {
            _writeLock.Release();
        }
    }

    private static string ShelfStoreKey(string title) => Jellio.Services.Reading.ShelfStore.SeriesKey(title);

    public async Task CreditReadingSessionAsync(Guid userId, Guid itemId, string bookName, string? seriesName, string completionKey, ReadingSession session, bool duplicatesAsOne = false)
    {
        var itemType = session.Kind switch
        {
            "manga" => "Manga",
            "audiobook" => "AudioBook",
            _ => "Book",
        };
        var hasActivity = session.PagesRead > 0 || session.ListenedTicks >= TimeSpan.TicksPerMinute || session.Finished;
        if (!hasActivity)
        {
            return;
        }

        await _writeLock.WaitAsync().ConfigureAwait(false);
        try
        {
            var stats = store.Load(userId);
            var now = DateTime.Now;
            var nowUtc = DateTime.UtcNow;

            var alreadyFinished = stats.CompletedReadingIds.Contains(completionKey)
                || stats.CompletedReadingIds.Contains(itemId.ToString("N"));

            // When duplicate chapters are counted as one and this chapter was already completed,
            // don't count duplicate pages toward reading statistics.
            var skipDuplicatePages = itemType == "Manga" && duplicatesAsOne && alreadyFinished;

            if (!skipDuplicatePages)
            {
                stats.PagesRead += session.PagesRead;
                if (itemType == "Manga")
                {
                    stats.MangaPagesRead += session.PagesRead;
                }
            }

            // ListenedTicks carries the session's time: listening for an
            // audiobook, reading otherwise.
            if (itemType == "AudioBook")
            {
                stats.ListenedTicks += session.ListenedTicks;
            }
            else if (itemType == "Manga")
            {
                stats.MangaReadingTicks += session.ListenedTicks;
            }
            else
            {
                stats.ReadingTicks += session.ListenedTicks;
            }

            if (alreadyFinished && completionKey != itemId.ToString("N"))
            {
                stats.CompletedReadingIds.Add(completionKey);
            }

            var newlyFinished = session.Finished && !alreadyFinished && stats.CompletedReadingIds.Add(completionKey);
            if (newlyFinished)
            {
                switch (itemType)
                {
                    case "Manga":
                        stats.MangaVolumesCompleted++;
                        break;
                    case "AudioBook":
                        stats.AudiobooksCompleted++;
                        break;
                    default:
                        stats.BooksCompleted++;
                        break;
                }
            }

            var today = now.Date;
            if (stats.LastReadingDate != today)
            {
                stats.CurrentReadingStreak = stats.LastReadingDate == today.AddDays(-1) ? stats.CurrentReadingStreak + 1 : 1;
                stats.LastReadingDate = today;
                stats.BestReadingStreak = Math.Max(stats.BestReadingStreak, stats.CurrentReadingStreak);
            }

            if (newlyFinished)
            {
                stats.RecentActivity.Insert(
                    0,
                    new ActivityEntry(
                        itemId,
                        bookName,
                        itemType,
                        string.IsNullOrWhiteSpace(seriesName) ? null : seriesName,
                        null,
                        nowUtc,
                        null,
                        null,
                        session.PagesRead,
                        session.CurrentPage,
                        session.PageCount,
                        session.ListenedTicks,
                        newlyFinished));
                if (stats.RecentActivity.Count > MaxRecentActivity)
                {
                    stats.RecentActivity.RemoveRange(MaxRecentActivity, stats.RecentActivity.Count - MaxRecentActivity);
                }
            }

            ApplyCatalog(stats, nowUtc);
            store.Save(userId, stats);
        }
        finally
        {
            _writeLock.Release();
        }
    }

    public async Task CreditGroupWatchStartedAsync(Guid userId)
    {
        await _writeLock.WaitAsync().ConfigureAwait(false);
        try
        {
            var stats = store.Load(userId);
            stats.GroupsStarted++;
            ApplyCatalog(stats, DateTime.UtcNow);
            store.Save(userId, stats);
        }
        finally
        {
            _writeLock.Release();
        }
    }

    public async Task CreditGroupWatchTogetherAsync(Guid userId)
    {
        await _writeLock.WaitAsync().ConfigureAwait(false);
        try
        {
            var stats = store.Load(userId);
            stats.GroupWatchesTogether++;
            ApplyCatalog(stats, DateTime.UtcNow);
            store.Save(userId, stats);
        }
        finally
        {
            _writeLock.Release();
        }
    }

    public async Task CreditLiveWatchingAsync(Guid userId, long ticks)
    {
        if (ticks <= 0)
        {
            return;
        }

        await _writeLock.WaitAsync().ConfigureAwait(false);
        try
        {
            var stats = store.Load(userId);
            stats.LiveTvTicks += ticks;
            ApplyCatalog(stats, DateTime.UtcNow);
            store.Save(userId, stats);
        }
        finally
        {
            _writeLock.Release();
        }
    }

    private static void ApplyCatalog(UserAchievementStats stats, DateTime nowUtc)
    {
        foreach (var badge in AchievementCatalog.All)
        {
            if (!stats.UnlockedBadgeIds.Contains(badge.Id)
                && !stats.SuppressedBadgeIds.Contains(badge.Id)
                && badge.IsUnlocked(stats))
            {
                stats.UnlockedBadgeIds.Add(badge.Id);
                stats.UnlockedAt[badge.Id] = nowUtc;
            }
        }
    }
}
