using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Jellio.Services;
using Xunit;

namespace Jellio.Tests;

public class RefreshingCacheTests
{
    [Fact]
    public async Task ConcurrentColdCallersShareOneBuild()
    {
        var cache = new RefreshingCache<string>(TimeSpan.FromMinutes(10));
        var builds = 0;
        string Build()
        {
            Interlocked.Increment(ref builds);
            Thread.Sleep(50);
            return "v";
        }

        var results = await Task.WhenAll(Enumerable.Range(0, 16).Select(_ => Task.Run(() => cache.Get(Build))));

        Assert.Equal(1, builds);
        Assert.All(results, r => Assert.Equal("v", r));
    }

    [Fact]
    public void FreshValueIsServedWithoutRebuilding()
    {
        var now = new DateTime(2026, 12, 1, 0, 0, 0, DateTimeKind.Utc);
        var cache = new RefreshingCache<string>(TimeSpan.FromMinutes(10), () => now);
        var builds = 0;

        cache.Get(() => "a" + (++builds));
        now = now.AddMinutes(9);

        Assert.Equal("a1", cache.Get(() => "a" + (++builds)));
        Assert.Equal(1, builds);
    }

    [Fact]
    public async Task StaleValueIsServedWhileOneBackgroundRefreshRuns()
    {
        var now = new DateTime(2026, 12, 1, 0, 0, 0, DateTimeKind.Utc);
        var cache = new RefreshingCache<string>(TimeSpan.FromMinutes(10), () => now);
        cache.Get(() => "old");
        now = now.AddMinutes(11);

        var release = new ManualResetEventSlim();
        var builds = 0;
        string Slow()
        {
            Interlocked.Increment(ref builds);
            release.Wait();
            return "new";
        }

        Assert.Equal("old", cache.Get(Slow));
        Assert.Equal("old", cache.Get(Slow));
        Assert.Equal("old", cache.Get(Slow));

        release.Set();
        await WaitForAsync(() => cache.Get(() => "unused") == "new");
        Assert.Equal(1, builds);
    }

    [Fact]
    public async Task FailedRefreshKeepsTheStaleValueAndRetriesLater()
    {
        var now = new DateTime(2026, 12, 1, 0, 0, 0, DateTimeKind.Utc);
        var cache = new RefreshingCache<string>(TimeSpan.FromMinutes(10), () => now);
        cache.Get(() => "old");
        now = now.AddMinutes(11);

        Assert.Equal("old", cache.Get(() => throw new InvalidOperationException("db down")));
        await WaitForAsync(() => cache.Get(() => "fixed") == "fixed");
    }

    private static async Task WaitForAsync(Func<bool> condition)
    {
        for (var i = 0; i < 200; i++)
        {
            if (condition())
            {
                return;
            }

            await Task.Delay(25);
        }

        Assert.True(condition());
    }
}
