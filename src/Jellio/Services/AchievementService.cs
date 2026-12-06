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

    internal Func<DateTime> UtcNow { get; set; } = static () => DateTime.UtcNow;

    private const int MaxTrackedPlaybacks = 500;
    private static readonly TimeSpan ActivePlaybackExpiry = TimeSpan.FromHours(48);
    private static readonly TimeSpan SameWatchMergeWindow = TimeSpan.FromHours(6);

    private sealed record ActivePlayback(
        string? PlaySessionId,
        string? SessionId,
        long StartTicks,
        bool Credited,
        DateTime StartedAtUtc);

    private readonly object _activePlaybacksLock = new();
    private readonly Dictionary<(Guid UserId, Guid ItemId, string SessionKey), ActivePlayback> _activePlaybacks = new();

    private static string? NormalizeId(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static string SessionKeyOf(string? playSessionId, string? sessionId) =>
        playSessionId ?? sessionId ?? string.Empty;

    private static List<Guid> GetUserIds(PlaybackProgressEventArgs e)
    {
        var userIds = new List<Guid>();
        if (e.Users is not null)
        {
            foreach (var user in e.Users)
            {
                if (user.Id != Guid.Empty && !userIds.Contains(user.Id))
                {
                    userIds.Add(user.Id);
                }
            }
        }

        if (userIds.Count == 0 && e.Session is not null && e.Session.UserId != Guid.Empty)
        {
            userIds.Add(e.Session.UserId);
        }

        return userIds;
    }

    private void PruneActivePlaybacksLocked(DateTime nowUtc)
    {
        var expiredKeys = new List<(Guid UserId, Guid ItemId, string SessionKey)>();
        foreach (var kvp in _activePlaybacks)
        {
            if (nowUtc - kvp.Value.StartedAtUtc >= ActivePlaybackExpiry)
            {
                expiredKeys.Add(kvp.Key);
            }
        }

        foreach (var key in expiredKeys)
        {
            _activePlaybacks.Remove(key);
        }

        if (_activePlaybacks.Count >= MaxTrackedPlaybacks)
        {
            var oldestKeys = _activePlaybacks
                .OrderBy(kvp => kvp.Value.StartedAtUtc)
                .Take(_activePlaybacks.Count - (MaxTrackedPlaybacks / 2))
                .Select(kvp => kvp.Key)
                .ToList();
            foreach (var key in oldestKeys)
            {
                _activePlaybacks.Remove(key);
            }
        }
    }

    private void MarkActivePlaybacksCredited(Guid userId, Guid itemId)
    {
        lock (_activePlaybacksLock)
        {
            var matchingKeys = _activePlaybacks.Keys
                .Where(k => k.UserId == userId && k.ItemId == itemId)
                .ToList();
            foreach (var key in matchingKeys)
            {
                _activePlaybacks[key] = _activePlaybacks[key] with { Credited = true };
            }
        }
    }

    private ActivePlayback? TryConsumeActivePlayback(Guid userId, Guid itemId, string? playSessionId, string? sessionId)
    {
        lock (_activePlaybacksLock)
        {
            if (playSessionId is not null)
            {
                if (_activePlaybacks.Remove((userId, itemId, playSessionId), out var exact))
                {
                    return exact;
                }

                if (sessionId is not null
                    && _activePlaybacks.TryGetValue((userId, itemId, sessionId), out var bySession)
                    && bySession.PlaySessionId is null)
                {
                    _activePlaybacks.Remove((userId, itemId, sessionId));
                    return bySession;
                }

                if (_activePlaybacks.TryGetValue((userId, itemId, string.Empty), out var bare)
                    && bare.PlaySessionId is null)
                {
                    _activePlaybacks.Remove((userId, itemId, string.Empty));
                    return bare;
                }

                return null;
            }

            if (sessionId is not null)
            {
                if (_activePlaybacks.Remove((userId, itemId, sessionId), out var bySession))
                {
                    return bySession;
                }

                var matchingKey = _activePlaybacks
                    .Where(kvp => kvp.Key.UserId == userId
                        && kvp.Key.ItemId == itemId
                        && string.Equals(kvp.Value.SessionId, sessionId, StringComparison.Ordinal))
                    .OrderByDescending(kvp => kvp.Value.StartedAtUtc)
                    .Select(kvp => (Key: kvp.Key, Found: true))
                    .FirstOrDefault();
                if (matchingKey.Found && _activePlaybacks.Remove(matchingKey.Key, out var bySessionRef))
                {
                    return bySessionRef;
                }

                if (_activePlaybacks.Remove((userId, itemId, string.Empty), out var bare))
                {
                    return bare;
                }

                return null;
            }

            if (_activePlaybacks.Remove((userId, itemId, string.Empty), out var fallback))
            {
                return fallback;
            }

            var mostRecent = _activePlaybacks
                .Where(kvp => kvp.Key.UserId == userId && kvp.Key.ItemId == itemId)
                .OrderByDescending(kvp => kvp.Value.StartedAtUtc)
                .Select(kvp => (Key: kvp.Key, Found: true))
                .FirstOrDefault();
            if (mostRecent.Found && _activePlaybacks.Remove(mostRecent.Key, out var recent))
            {
                return recent;
            }

            return null;
        }
    }

    private void OnPlaybackStart(object? sender, PlaybackProgressEventArgs e)
    {
        try
        {
            HandlePlaybackStart(e);
        }
        catch (Exception ex)
        {
            logger.LogDebug(ex, "Jellio: could not note where a playback started.");
        }
    }

    internal void HandlePlaybackStart(PlaybackProgressEventArgs e)
    {
        var item = e.Item;
        if (item is null)
        {
            return;
        }

        var userIds = GetUserIds(e);
        if (userIds.Count == 0)
        {
            return;
        }

        var playSessionId = NormalizeId(e.PlaySessionId);
        var sessionId = NormalizeId(e.Session?.Id);
        var sessionKey = SessionKeyOf(playSessionId, sessionId);
        var startTicks = e.PlaybackPositionTicks ?? 0;
        var nowUtc = UtcNow();

        lock (_activePlaybacksLock)
        {
            if (_activePlaybacks.Count >= MaxTrackedPlaybacks)
            {
                PruneActivePlaybacksLocked(nowUtc);
            }

            foreach (var userId in userIds)
            {
                var key = (userId, item.Id, sessionKey);
                if (_activePlaybacks.TryGetValue(key, out var existing)
                    && !existing.Credited
                    && nowUtc - existing.StartedAtUtc <= SameWatchMergeWindow)
                {
                    _activePlaybacks[key] = existing with
                    {
                        StartTicks = Math.Min(existing.StartTicks, startTicks),
                        StartedAtUtc = nowUtc,
                        PlaySessionId = playSessionId ?? existing.PlaySessionId,
                        SessionId = sessionId ?? existing.SessionId,
                    };
                }
                else
                {
                    _activePlaybacks[key] = new ActivePlayback(playSessionId, sessionId, startTicks, Credited: false, nowUtc);
                }
            }
        }
    }

    private async void OnPlaybackStopped(object? sender, PlaybackStopEventArgs e)
    {
        try
        {
            await HandlePlaybackStoppedAsync(e).ConfigureAwait(false);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Jellio: could not credit a playback towards achievements.");
        }
    }

    internal async Task HandlePlaybackStoppedAsync(PlaybackStopEventArgs e)
    {
        var item = e.Item;
        if (item is null)
        {
            return;
        }

        var sessionId = NormalizeId(e.Session?.Id);
        var playSessionId = NormalizeId(e.PlaySessionId);
        var userIds = GetUserIds(e);
        if (userIds.Count == 0)
        {
            return;
        }

        var consumed = new List<(Guid UserId, ActivePlayback? Active)>(userIds.Count);
        foreach (var userId in userIds)
        {
            consumed.Add((userId, TryConsumeActivePlayback(userId, item.Id, playSessionId, sessionId)));
        }

        if (!IsRealWatch(e))
        {
            return;
        }

        // A stop Jellio ended itself (a session left paused) is not a watch.
        if (sessionId is not null && SyntheticStops.TryConsume(sessionId, item.Id, UtcNow()))
        {
            return;
        }

        foreach (var (userId, active) in consumed)
        {
            if (active is null || active.Credited)
            {
                continue;
            }

            var viewed = WatchEvidence.ViewedFraction(active.StartTicks, e.PlaybackPositionTicks, item.RunTimeTicks, e.PlayedToCompletion);
            await CreditUserAsync(userId, item, viewed).ConfigureAwait(false);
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

        MarkActivePlaybacksCredited(userId, itemId);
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
            var nowUtc = UtcNow();
            var now = nowUtc.ToLocalTime();

            var creditKey = (userId, item.Id);
            if (_recentCredits.TryGetValue(creditKey, out var lastCreditedAt) && nowUtc - lastCreditedAt < RecentCreditGuard)
            {
                return;
            }

            var stats = store.Load(userId);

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

            _recentCredits[creditKey] = nowUtc;
            if (_recentCredits.Count > 200)
            {
                var expired = _recentCredits.Where(kvp => nowUtc - kvp.Value >= RecentCreditGuard).Select(kvp => kvp.Key).ToList();
                foreach (var key in expired)
                {
                    _recentCredits.Remove(key);
                }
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
