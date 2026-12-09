using System;
using System.Linq;

namespace Jellio.Services.AniSync;

// Remembers titles a provider could not find, per user and link key ("seriesKey:sN:service").
public static class AniSyncNegativeCache
{
    public static readonly TimeSpan Ttl = TimeSpan.FromDays(7);

    public static bool IsSuppressed(AniSyncUserRecord record, string linkKey, DateTime nowUtc) =>
        record.NotFoundUntil.TryGetValue(linkKey, out var until) && until > nowUtc;

    public static void Mark(AniSyncUserRecord record, string linkKey, DateTime nowUtc, TimeSpan? ttl = null)
    {
        record.NotFoundUntil[linkKey] = nowUtc + (ttl ?? Ttl);
        Prune(record, nowUtc);
    }

    public static void Clear(AniSyncUserRecord record, string linkKey) => record.NotFoundUntil.Remove(linkKey);

    public static void Prune(AniSyncUserRecord record, DateTime nowUtc)
    {
        if (record.NotFoundUntil.Count < 200)
        {
            return;
        }

        foreach (var key in record.NotFoundUntil.Where(pair => pair.Value <= nowUtc).Select(pair => pair.Key).ToList())
        {
            record.NotFoundUntil.Remove(key);
        }
    }

    // Providers answer "no such title" with a skipped failure; transient errors are not skipped.
    public static bool IsNotFound(AniSyncSyncOutcome outcome) =>
        !outcome.Success
        && outcome.Skipped
        && outcome.Message.StartsWith("Could not", StringComparison.Ordinal);
}
