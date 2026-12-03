using System;
using Jellio.Services.Achievements;
using Xunit;

namespace Jellio.Tests;

public class WatchEvidenceTests
{
    private const long Hour = 36_000_000_000L;

    [Fact]
    public void ViewedFraction_IsTheShareOfTheRuntimePlayed()
    {
        Assert.Equal(1d, WatchEvidence.ViewedFraction(0, 2 * Hour, 2 * Hour, false));
        Assert.Equal(0.5d, WatchEvidence.ViewedFraction(Hour, 2 * Hour, 2 * Hour, false));
    }

    [Fact]
    public void ViewedFraction_ResumedNearTheEndPlayedAlmostNothing()
    {
        var fraction = WatchEvidence.ViewedFraction((long)(1.9 * Hour), 2 * Hour, 2 * Hour, false);
        Assert.NotNull(fraction);
        Assert.True(fraction < WatchEvidence.RewatchMinViewedFraction);
    }

    [Fact]
    public void ViewedFraction_CompletionWithoutAnEndPositionUsesTheRuntime()
    {
        Assert.Equal(1d, WatchEvidence.ViewedFraction(0, null, 2 * Hour, true));
    }

    [Fact]
    public void ViewedFraction_UnknownStartOrRuntimeIsNull()
    {
        Assert.Null(WatchEvidence.ViewedFraction(null, 2 * Hour, 2 * Hour, false));
        Assert.Null(WatchEvidence.ViewedFraction(0, 2 * Hour, null, false));
        Assert.Null(WatchEvidence.ViewedFraction(0, 2 * Hour, 0, false));
    }

    [Fact]
    public void IsEnoughViewing_NeedsTheMinimumShareButNotWhenUnknown()
    {
        Assert.True(WatchEvidence.IsEnoughViewing(null));
        Assert.True(WatchEvidence.IsEnoughViewing(0.4));
        Assert.False(WatchEvidence.IsEnoughViewing(0.39));
    }

    [Fact]
    public void SyntheticStops_AreConsumedOnceAndExpire()
    {
        var item = Guid.NewGuid();
        var now = DateTime.UtcNow;
        SyntheticStops.Mark("session-a", item, now);

        Assert.False(SyntheticStops.TryConsume("session-b", item, now));
        Assert.True(SyntheticStops.TryConsume("session-a", item, now.AddSeconds(5)));
        Assert.False(SyntheticStops.TryConsume("session-a", item, now.AddSeconds(6)));

        SyntheticStops.Mark("session-c", item, now);
        Assert.False(SyntheticStops.TryConsume("session-c", item, now.AddMinutes(3)));
    }
}
