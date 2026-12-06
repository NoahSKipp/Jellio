using System;
using System.Collections.Generic;
using System.IO;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Threading;
using System.Threading.Tasks;
using Jellio.Services;
using Jellio.Services.Achievements;
using Jellyfin.Database.Implementations.Entities;
using MediaBrowser.Common.Configuration;
using MediaBrowser.Controller.Entities.Movies;
using MediaBrowser.Controller.Library;
using MediaBrowser.Controller.Session;
using Microsoft.Extensions.Logging;
using Xunit;

namespace Jellio.Tests;

public class AchievementPlaybackSessionTests
{
    private const long RuntimeTwoHoursTicks = 72_000_000_000L;

    private sealed class TestLogger<T> : ILogger<T>
    {
        public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;
        public bool IsEnabled(LogLevel logLevel) => true;
        public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception? exception, Func<TState, Exception?, string> formatter) { }
    }

    private class DynamicProxy : DispatchProxy
    {
        public Func<MethodInfo, object?[], object?>? Handler { get; set; }

        protected override object? Invoke(MethodInfo? targetMethod, object?[]? args)
        {
            if (targetMethod is null) return null;
            if (Handler is not null)
            {
                return Handler(targetMethod, args ?? Array.Empty<object?>());
            }

            if (targetMethod.ReturnType == typeof(void)) return null;
            if (targetMethod.ReturnType.IsValueType) return Activator.CreateInstance(targetMethod.ReturnType);
            return null;
        }

        public static T Create<T>(Func<MethodInfo, object?[], object?>? handler = null) where T : class
        {
            var proxy = DispatchProxy.Create<T, DynamicProxy>();
            ((DynamicProxy)(object)proxy).Handler = handler;
            return proxy;
        }
    }

    private sealed class TestHarness : IDisposable
    {
        private readonly string _tempDir;
        public Guid UserId { get; } = Guid.NewGuid();
        public User TestUser { get; }
        public Movie TestMovie { get; }
        public AchievementStore Store { get; }
        public AchievementService Service { get; }
        public DateTime NowUtc { get; set; } = new(2026, 12, 1, 20, 0, 0, DateTimeKind.Utc);

        public EventHandler<PlaybackProgressEventArgs>? PlaybackStartHandler { get; private set; }
        public EventHandler<PlaybackStopEventArgs>? PlaybackStoppedHandler { get; private set; }
        public int PlaybackStartSubscribeCount { get; private set; }
        public int PlaybackStoppedSubscribeCount { get; private set; }

        public TestHarness()
        {
            _tempDir = Path.Combine(Path.GetTempPath(), "jellio-ach-test-" + Guid.NewGuid());
            Directory.CreateDirectory(_tempDir);

            TestUser = new User("viewer", "Default", "Default") { Id = UserId };
            TestMovie = new Movie
            {
                Id = Guid.NewGuid(),
                Name = "Arrival",
                RunTimeTicks = RuntimeTwoHoursTicks,
                Genres = ["Sci-Fi"],
            };

            var appPaths = DynamicProxy.Create<IApplicationPaths>((method, _) =>
            {
                if (method.Name == "get_PluginConfigurationsPath" || method.Name == "get_DataPath")
                {
                    return _tempDir;
                }
                return null;
            });

            var sessionManager = DynamicProxy.Create<ISessionManager>((method, args) =>
            {
                switch (method.Name)
                {
                    case "add_PlaybackStart":
                        PlaybackStartHandler += (EventHandler<PlaybackProgressEventArgs>?)args[0];
                        PlaybackStartSubscribeCount++;
                        break;
                    case "remove_PlaybackStart":
                        PlaybackStartHandler -= (EventHandler<PlaybackProgressEventArgs>?)args[0];
                        PlaybackStartSubscribeCount--;
                        break;
                    case "add_PlaybackStopped":
                        PlaybackStoppedHandler += (EventHandler<PlaybackStopEventArgs>?)args[0];
                        PlaybackStoppedSubscribeCount++;
                        break;
                    case "remove_PlaybackStopped":
                        PlaybackStoppedHandler -= (EventHandler<PlaybackStopEventArgs>?)args[0];
                        PlaybackStoppedSubscribeCount--;
                        break;
                }
                return null;
            });

            var libraryManager = DynamicProxy.Create<ILibraryManager>((method, args) =>
            {
                if (method.Name == nameof(ILibraryManager.GetItemById) && args.Length > 0 && Equals(args[0], TestMovie.Id))
                {
                    return TestMovie;
                }
                return null;
            });

            Store = new AchievementStore(appPaths);
            Service = new AchievementService(sessionManager, libraryManager, Store, new TestLogger<AchievementService>())
            {
                UtcNow = () => NowUtc,
            };
        }

        public SessionInfo MakeSession(string sessionId)
        {
            var session = (SessionInfo)RuntimeHelpers.GetUninitializedObject(typeof(SessionInfo));
            session.Id = sessionId;
            session.UserId = UserId;
            return session;
        }

        public PlaybackProgressEventArgs MakeStartArgs(
            string sessionId = "tv-session-1",
            string? playSessionId = null,
            long positionTicks = 0) => new()
            {
                Item = TestMovie,
                Users = [TestUser],
                Session = MakeSession(sessionId),
                PlaySessionId = playSessionId,
                PlaybackPositionTicks = positionTicks,
            };

        public PlaybackStopEventArgs MakeStopArgs(
            string sessionId = "tv-session-1",
            string? playSessionId = null,
            long? positionTicks = null,
            bool playedToCompletion = false) => new()
            {
                Item = TestMovie,
                Users = [TestUser],
                Session = MakeSession(sessionId),
                PlaySessionId = playSessionId,
                PlaybackPositionTicks = positionTicks,
                PlayedToCompletion = playedToCompletion,
            };

        public void Dispose()
        {
            if (Directory.Exists(_tempDir))
            {
                Directory.Delete(_tempDir, recursive: true);
            }
        }
    }

    [Fact]
    public async Task NormalWatch_CreditRealWatchThenDelayedPlaybackStopped_CreditsOnce()
    {
        using var h = new TestHarness();

        h.Service.HandlePlaybackStart(h.MakeStartArgs(sessionId: "tv-1", playSessionId: "ps-1", positionTicks: 0));
        await h.Service.CreditRealWatchAsync(h.UserId, h.TestMovie.Id);

        // 25 hours later (past 24h RewatchCooldown and 30m RecentCreditGuard),
        // Jellyfin emits idle-timeout PlaybackStopped for that finished session.
        h.NowUtc = h.NowUtc.AddHours(25);
        await h.Service.HandlePlaybackStoppedAsync(
            h.MakeStopArgs(sessionId: "tv-1", playSessionId: "ps-1", positionTicks: RuntimeTwoHoursTicks, playedToCompletion: true));

        var stats = h.Store.Load(h.UserId);
        Assert.Equal(1, stats.MoviesCompleted);
        Assert.Single(stats.RecentActivity);
        Assert.False(stats.RecentActivity[0].Rewatch);
    }

    [Fact]
    public async Task ZombieIdleStopWithoutPlaybackStart_AfterCooldown_DoesNotCreditRewatch()
    {
        using var h = new TestHarness();

        // Initial real watch.
        h.Service.HandlePlaybackStart(h.MakeStartArgs(sessionId: "tv-1", positionTicks: 0));
        await h.Service.CreditRealWatchAsync(h.UserId, h.TestMovie.Id);
        await h.Service.HandlePlaybackStoppedAsync(
            h.MakeStopArgs(sessionId: "tv-1", positionTicks: 0, playedToCompletion: false));

        // 25 hours later, Android TV Doze wakes and triggers idle-timeout PlaybackStopped with NO PlaybackStart.
        h.NowUtc = h.NowUtc.AddHours(25);
        await h.Service.HandlePlaybackStoppedAsync(
            h.MakeStopArgs(sessionId: "tv-1", positionTicks: RuntimeTwoHoursTicks, playedToCompletion: true));

        var stats = h.Store.Load(h.UserId);
        Assert.Equal(1, stats.MoviesCompleted);
        Assert.Single(stats.RecentActivity);
        Assert.False(stats.RecentActivity[0].Rewatch);
    }

    [Fact]
    public async Task GenuineRewatch_WithPlaybackStartAfterCooldown_CreditsRewatch()
    {
        using var h = new TestHarness();

        // Initial watch.
        h.Service.HandlePlaybackStart(h.MakeStartArgs(sessionId: "tv-1", playSessionId: "ps-1", positionTicks: 0));
        await h.Service.CreditRealWatchAsync(h.UserId, h.TestMovie.Id);
        await h.Service.HandlePlaybackStoppedAsync(
            h.MakeStopArgs(sessionId: "tv-1", playSessionId: "ps-1", positionTicks: 0, playedToCompletion: false));

        // 25 hours later, user genuinely starts and watches >=90% of the movie again.
        h.NowUtc = h.NowUtc.AddHours(25);
        h.Service.HandlePlaybackStart(h.MakeStartArgs(sessionId: "tv-1", playSessionId: "ps-2", positionTicks: 0));
        await h.Service.HandlePlaybackStoppedAsync(
            h.MakeStopArgs(
                sessionId: "tv-1",
                playSessionId: "ps-2",
                positionTicks: (long)(RuntimeTwoHoursTicks * 0.95),
                playedToCompletion: false));

        var stats = h.Store.Load(h.UserId);
        Assert.Equal(2, stats.MoviesCompleted);
        Assert.Equal(2, stats.RecentActivity.Count);
        Assert.True(stats.RecentActivity[0].Rewatch);
        Assert.False(stats.RecentActivity[1].Rewatch);
    }

    [Fact]
    public async Task DuplicatePlaybackStoppedWithoutNewPlaybackStart_DoesNotCreditTwice()
    {
        using var h = new TestHarness();

        h.Service.HandlePlaybackStart(h.MakeStartArgs(sessionId: "web-1", positionTicks: 0));
        await h.Service.HandlePlaybackStoppedAsync(
            h.MakeStopArgs(sessionId: "web-1", positionTicks: (long)(RuntimeTwoHoursTicks * 0.95), playedToCompletion: false));

        h.NowUtc = h.NowUtc.AddHours(25);
        await h.Service.HandlePlaybackStoppedAsync(
            h.MakeStopArgs(sessionId: "web-1", positionTicks: (long)(RuntimeTwoHoursTicks * 0.95), playedToCompletion: true));

        var stats = h.Store.Load(h.UserId);
        Assert.Equal(1, stats.MoviesCompleted);
        Assert.Single(stats.RecentActivity);
        Assert.False(stats.RecentActivity[0].Rewatch);
    }

    [Fact]
    public async Task PartialStopConsumesSession_LaterZombieStopDoesNotCredit()
    {
        using var h = new TestHarness();

        // User starts and stops at 30% (not a completion).
        h.Service.HandlePlaybackStart(h.MakeStartArgs(sessionId: "tv-1", positionTicks: 0));
        await h.Service.HandlePlaybackStoppedAsync(
            h.MakeStopArgs(sessionId: "tv-1", positionTicks: (long)(RuntimeTwoHoursTicks * 0.30), playedToCompletion: false));

        // Later zombie stop at 95% with no new PlaybackStart must not credit.
        await h.Service.HandlePlaybackStoppedAsync(
            h.MakeStopArgs(sessionId: "tv-1", positionTicks: (long)(RuntimeTwoHoursTicks * 0.95), playedToCompletion: false));

        var stats = h.Store.Load(h.UserId);
        Assert.Equal(0, stats.MoviesCompleted);
        Assert.Empty(stats.RecentActivity);
    }

    [Fact]
    public async Task PlaySessionIdIsolation_ZombieStopFromDeviceADoesNotConsumeDeviceB()
    {
        using var h = new TestHarness();

        // Device A starts and completes via CreditRealWatchAsync.
        h.Service.HandlePlaybackStart(h.MakeStartArgs(sessionId: "dev-a", playSessionId: "ps-a", positionTicks: 0));
        await h.Service.CreditRealWatchAsync(h.UserId, h.TestMovie.Id);

        // 25 hours later, Device B starts a real rewatch while Device A emits a zombie stop.
        h.NowUtc = h.NowUtc.AddHours(25);
        h.Service.HandlePlaybackStart(h.MakeStartArgs(sessionId: "dev-b", playSessionId: "ps-b", positionTicks: 0));

        await h.Service.HandlePlaybackStoppedAsync(
            h.MakeStopArgs(sessionId: "dev-a", playSessionId: "ps-a", positionTicks: RuntimeTwoHoursTicks, playedToCompletion: true));

        var statsAfterZombie = h.Store.Load(h.UserId);
        Assert.Equal(1, statsAfterZombie.MoviesCompleted);

        // Device B finishes at 95% and still credits its genuine rewatch.
        await h.Service.HandlePlaybackStoppedAsync(
            h.MakeStopArgs(sessionId: "dev-b", playSessionId: "ps-b", positionTicks: (long)(RuntimeTwoHoursTicks * 0.95), playedToCompletion: false));

        var statsAfterDeviceB = h.Store.Load(h.UserId);
        Assert.Equal(2, statsAfterDeviceB.MoviesCompleted);
        Assert.Equal(2, statsAfterDeviceB.RecentActivity.Count);
        Assert.True(statsAfterDeviceB.RecentActivity[0].Rewatch);
    }

    [Fact]
    public async Task ResumeNearEndRewatch_StillBlockedByWatchEvidence()
    {
        using var h = new TestHarness();

        // Initial completion.
        h.Service.HandlePlaybackStart(h.MakeStartArgs(sessionId: "tv-1", positionTicks: 0));
        await h.Service.CreditRealWatchAsync(h.UserId, h.TestMovie.Id);
        await h.Service.HandlePlaybackStoppedAsync(
            h.MakeStopArgs(sessionId: "tv-1", positionTicks: 0, playedToCompletion: false));

        // 25 hours later, resume at 92% and stop at 100% (viewed fraction 8% < 40%).
        h.NowUtc = h.NowUtc.AddHours(25);
        h.Service.HandlePlaybackStart(h.MakeStartArgs(sessionId: "tv-1", positionTicks: (long)(RuntimeTwoHoursTicks * 0.92)));
        await h.Service.HandlePlaybackStoppedAsync(
            h.MakeStopArgs(sessionId: "tv-1", positionTicks: RuntimeTwoHoursTicks, playedToCompletion: true));

        var stats = h.Store.Load(h.UserId);
        Assert.Equal(1, stats.MoviesCompleted);
        Assert.Single(stats.RecentActivity);
    }

    [Fact]
    public async Task StartAsyncAndStopAsync_SubscribeAndUnsubscribePlaybackEvents()
    {
        using var h = new TestHarness();

        await h.Service.StartAsync(CancellationToken.None);
        Assert.Equal(1, h.PlaybackStartSubscribeCount);
        Assert.Equal(1, h.PlaybackStoppedSubscribeCount);
        Assert.NotNull(h.PlaybackStartHandler);
        Assert.NotNull(h.PlaybackStoppedHandler);

        await h.Service.StopAsync(CancellationToken.None);
        Assert.Equal(0, h.PlaybackStartSubscribeCount);
        Assert.Equal(0, h.PlaybackStoppedSubscribeCount);
        Assert.Null(h.PlaybackStartHandler);
        Assert.Null(h.PlaybackStoppedHandler);
    }
}
