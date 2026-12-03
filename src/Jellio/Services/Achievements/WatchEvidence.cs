using System;
using System.Collections.Concurrent;
using System.Linq;

namespace Jellio.Services.Achievements;

// What counts as a real second watch. A stop at 90 percent or later is credited,
// but a repeat of a title already finished also has to show real viewing.
public static class WatchEvidence
{
    // A repeat counts only when at least this share of the runtime was played.
    public const double RewatchMinViewedFraction = 0.4;

    // The share of the runtime played between the start and the stop, or null
    // when either end is unknown.
    public static double? ViewedFraction(long? startTicks, long? endTicks, long? runtimeTicks, bool playedToCompletion)
    {
        if (startTicks is null || runtimeTicks is null || runtimeTicks.Value <= 0)
        {
            return null;
        }

        var end = endTicks;
        if (playedToCompletion && (end is null || end.Value < startTicks.Value))
        {
            end = runtimeTicks;
        }

        if (end is null)
        {
            return null;
        }

        return Math.Clamp((double)(end.Value - startTicks.Value) / runtimeTicks.Value, 0d, 1d);
    }

    // Unknown viewing is not held against a watch.
    public static bool IsEnoughViewing(double? viewedFraction) =>
        viewedFraction is null || viewedFraction.Value >= RewatchMinViewedFraction;
}

// Stops Jellio ends itself (a long paused session) are marked so they are not
// credited as a watch.
public static class SyntheticStops
{
    private static readonly TimeSpan Window = TimeSpan.FromMinutes(2);
    private static readonly ConcurrentDictionary<(string SessionId, Guid ItemId), DateTime> Marks = new();

    public static void Mark(string sessionId, Guid itemId, DateTime nowUtc)
    {
        foreach (var stale in Marks.Where(pair => nowUtc - pair.Value > Window).Select(pair => pair.Key).ToList())
        {
            Marks.TryRemove(stale, out _);
        }

        Marks[(sessionId, itemId)] = nowUtc;
    }

    // True once for a stop that was marked a moment ago.
    public static bool TryConsume(string sessionId, Guid itemId, DateTime nowUtc) =>
        Marks.TryRemove((sessionId, itemId), out var at) && nowUtc - at <= Window;
}
