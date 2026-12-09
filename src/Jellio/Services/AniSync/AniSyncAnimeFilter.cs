using System;
using System.Collections.Generic;
using System.Linq;

namespace Jellio.Services.AniSync;

public static class AniSyncAnimeFilter
{
    private static readonly HashSet<string> WesternLocations = new(StringComparer.OrdinalIgnoreCase)
    {
        "US", "USA", "United States", "United States of America",
        "GB", "UK", "United Kingdom",
        "CA", "Canada", "AU", "Australia", "FR", "France", "DE", "Germany",
    };

    // True when every listed production country is Western. Unknown origin is not Western.
    public static bool IsWesternProduction(IEnumerable<string>? locations)
    {
        var list = locations?.Where(l => !string.IsNullOrWhiteSpace(l)).Select(l => l.Trim()).ToList();
        return list is { Count: > 0 } && list.All(WesternLocations.Contains);
    }

    // A bare "Anime" genre is the weakest signal (metadata sources apply it to Western cartoons).
    public static bool AcceptGenreOnlyMatch(IEnumerable<string>? locations) => !IsWesternProduction(locations);
}
