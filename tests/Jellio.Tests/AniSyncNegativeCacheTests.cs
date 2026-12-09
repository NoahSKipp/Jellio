using System;
using Jellio.Services.AniSync;
using Xunit;

namespace Jellio.Tests;

public class AniSyncNegativeCacheTests
{
    private static readonly DateTime Now = new(2026, 12, 1, 12, 0, 0, DateTimeKind.Utc);
    private const string Key = "0123456789abcdef0123456789abcdef:s1:anilist";

    [Fact]
    public void MarkedKeyIsSuppressedUntilTheTtlPasses()
    {
        var record = new AniSyncUserRecord();
        Assert.False(AniSyncNegativeCache.IsSuppressed(record, Key, Now));

        AniSyncNegativeCache.Mark(record, Key, Now);

        Assert.True(AniSyncNegativeCache.IsSuppressed(record, Key, Now.AddDays(6)));
        Assert.False(AniSyncNegativeCache.IsSuppressed(record, Key, Now.AddDays(7).AddMinutes(1)));
    }

    [Fact]
    public void SuppressionIsPerKey()
    {
        var record = new AniSyncUserRecord();
        AniSyncNegativeCache.Mark(record, Key, Now);

        Assert.False(AniSyncNegativeCache.IsSuppressed(record, Key.Replace(":s1:", ":s2:"), Now));
        Assert.False(AniSyncNegativeCache.IsSuppressed(record, Key.Replace("anilist", "simkl"), Now));
    }

    [Fact]
    public void ClearLiftsTheSuppression()
    {
        var record = new AniSyncUserRecord();
        AniSyncNegativeCache.Mark(record, Key, Now);
        AniSyncNegativeCache.Clear(record, Key);
        Assert.False(AniSyncNegativeCache.IsSuppressed(record, Key, Now));
    }

    [Fact]
    public void MarkPrunesExpiredEntriesOnceTheMapIsLarge()
    {
        var record = new AniSyncUserRecord();
        for (var i = 0; i < 250; i++)
        {
            record.NotFoundUntil["old" + i] = Now.AddDays(-1);
        }

        AniSyncNegativeCache.Mark(record, Key, Now);

        Assert.Single(record.NotFoundUntil);
    }

    [Theory]
    [InlineData(false, true, "Could not find 'The Legend of Korra' on AniList.", true)]
    [InlineData(false, true, "Could not find a separate AniList entry for 'X' season 2.", true)]
    [InlineData(false, false, "AniList search failed (HTTP 500).", false)]
    [InlineData(false, false, "AniList rate limit reached (HTTP 429). Try again shortly.", false)]
    [InlineData(true, true, "Already at Ep 3 on AniList.", false)]
    [InlineData(false, true, "Unsupported service.", false)]
    public void OnlyProviderNotFoundAnswersAreCached(bool success, bool skipped, string message, bool expected)
    {
        var outcome = new AniSyncSyncOutcome(success, skipped, null, message);
        Assert.Equal(expected, AniSyncNegativeCache.IsNotFound(outcome));
    }

    [Fact]
    public void NotFoundMapSurvivesJsonRoundTrip()
    {
        var json = System.Text.Json.JsonSerializer.Serialize(new AniSyncUserRecord { NotFoundUntil = { [Key] = Now } });
        var back = System.Text.Json.JsonSerializer.Deserialize<AniSyncUserRecord>(json)!;
        Assert.Equal(Now, back.NotFoundUntil[Key]);
    }
}
