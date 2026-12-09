using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json.Nodes;

namespace Jellio.Services.AniSync;

// A part of a Jellyfin season that lives on one AniList entry. FirstEpisode is the
// season-absolute number of the entry's episode 1; a null Count means open ended.
public class AniSyncSeasonSegment
{
    public int MediaId { get; set; }

    public int FirstEpisode { get; set; } = 1;

    public int? Count { get; set; }
}

public record AniListDate(int? Year, int? Month, int? Day);

public record AniListRelation(string Type, AniListMedia Node);

public class AniListMedia
{
    public int Id { get; init; }

    public string? Format { get; init; }

    public string? Title { get; init; }

    public AniListDate? Start { get; init; }

    public AniListDate? End { get; init; }

    public int? Episodes { get; init; }

    public IReadOnlyList<AniListRelation> Relations { get; init; } = [];

    public static AniListMedia? FromJson(JsonNode? node)
    {
        var id = ReadInt(node?["id"]);
        if (node == null || id is not > 0)
        {
            return null;
        }

        var relations = new List<AniListRelation>();
        if (node["relations"]?["edges"] is JsonArray edges)
        {
            foreach (var edge in edges)
            {
                var type = edge?["relationType"]?.GetValue<string>();
                var related = FromJson(edge?["node"]);
                if (type != null && related != null)
                {
                    relations.Add(new AniListRelation(type, related));
                }
            }
        }

        var titleNode = node["title"];
        return new AniListMedia
        {
            Id = id.Value,
            Format = ReadString(node["format"]),
            Title = ReadString(titleNode?["english"]) ?? ReadString(titleNode?["romaji"]),
            Start = ReadDate(node["startDate"]),
            End = ReadDate(node["endDate"]),
            Episodes = ReadInt(node["episodes"]),
            Relations = relations,
        };
    }

    private static string? ReadString(JsonNode? node) =>
        node is JsonValue v && v.TryGetValue<string>(out var s) && !string.IsNullOrWhiteSpace(s) ? s : null;

    private static AniListDate? ReadDate(JsonNode? node) =>
        node == null ? null : new AniListDate(ReadInt(node["year"]), ReadInt(node["month"]), ReadInt(node["day"]));

    private static int? ReadInt(JsonNode? node)
    {
        if (node is JsonValue v)
        {
            if (v.TryGetValue<int>(out var i))
            {
                return i;
            }

            if (v.TryGetValue<long>(out var l) && l is >= int.MinValue and <= int.MaxValue)
            {
                return (int)l;
            }
        }

        return null;
    }
}

// Pure season to AniList mapping: works on media nodes that were already fetched.
public static class AniListSeasonMapper
{
    public const int MaxHops = 6;

    // Slack around the entry's dates: release dates differ by timezone, delays and partial AniList dates.
    public static readonly TimeSpan DateSlack = TimeSpan.FromDays(120);

    // An entry with a known episode count but no end date is trusted this long after it started.
    public static readonly TimeSpan OpenEndedSpan = TimeSpan.FromDays(400);

    private static readonly string[] ChainFormats = ["TV", "TV_SHORT", "ONA"];

    public enum Verdict
    {
        // The matched entry fits the season and episode as it is.
        Fits,

        // The episode lives on another entry of the chain (see Segments).
        Mapped,

        // The matched entry is off by date and nothing in the chain fits: drop the link.
        Rejected,

        // Only the episode count disagrees and the chain has no answer: keep the entry.
        Unresolved,
    }

    public record Resolution(Verdict Verdict, int MediaId, int LocalEpisode, List<AniSyncSeasonSegment>? Segments);

    // Decides, from nodes already fetched, which entry and episode a Jellyfin episode belongs to.
    public static Resolution Resolve(IReadOnlyDictionary<int, AniListMedia> graph, int mediaId, DateTime? seasonPremiere, int? episode)
    {
        var plain = new Resolution(Verdict.Fits, mediaId, episode ?? 1, null);
        if (!graph.TryGetValue(mediaId, out var media) || Fits(media, seasonPremiere, episode))
        {
            return plain;
        }

        var segments = BuildSegments(graph, mediaId, seasonPremiere);
        if (segments != null && episode is > 0 && Locate(segments, episode.Value) is { } hit)
        {
            return new Resolution(Verdict.Mapped, hit.MediaId, hit.LocalEpisode, segments);
        }

        return FitsDate(media, seasonPremiere)
            ? plain with { Verdict = Verdict.Unresolved }
            : new Resolution(Verdict.Rejected, mediaId, episode ?? 1, null);
    }

    public static bool Fits(AniListMedia media, DateTime? seasonPremiere, int? episode) =>
        FitsDate(media, seasonPremiere) && FitsEpisode(media, episode);

    public static bool FitsEpisode(AniListMedia media, int? episode) =>
        episode is not > 0 || media.Episodes is not > 0 || episode <= media.Episodes;

    public static bool FitsDate(AniListMedia media, DateTime? date)
    {
        if (date is not { } d || d.Year < 1950 || Span(media.Start) is not { } start)
        {
            return true;
        }

        if (d < start.Lo - DateSlack)
        {
            return false;
        }

        if (Span(media.End) is { } end)
        {
            return d <= end.Hi + DateSlack;
        }

        // Long running entries have neither an end date nor an episode count.
        return media.Episodes is not > 0 || d <= start.Hi + OpenEndedSpan;
    }

    // The entries of the sequel/prequel chain around startId, oldest first. Nodes missing
    // from the graph end the walk; related nodes are used as they came with the edge.
    public static List<AniListMedia> BuildChain(IReadOnlyDictionary<int, AniListMedia> graph, int startId)
    {
        if (!graph.TryGetValue(startId, out var start))
        {
            return [];
        }

        var chain = new List<AniListMedia> { start };
        var seen = new HashSet<int> { startId };
        var current = start;
        for (var hop = 0; hop < MaxHops; hop++)
        {
            var next = Neighbour(current, "PREQUEL", graph, seen);
            if (next == null)
            {
                break;
            }

            chain.Insert(0, next);
            seen.Add(next.Id);
            current = next;
        }

        current = start;
        for (var hop = 0; hop < MaxHops; hop++)
        {
            var next = Neighbour(current, "SEQUEL", graph, seen);
            if (next == null)
            {
                break;
            }

            chain.Add(next);
            seen.Add(next.Id);
            current = next;
        }

        return chain;
    }

    // The next entry id to load in one direction, or null at the end of the chain.
    public static int? NextId(AniListMedia media, string relationType, IReadOnlyDictionary<int, AniListMedia> graph, ISet<int> seen) =>
        Neighbour(media, relationType, graph, seen)?.Id;

    private static AniListMedia? Neighbour(AniListMedia media, string relationType, IReadOnlyDictionary<int, AniListMedia> graph, ISet<int> seen)
    {
        var candidate = media.Relations
            .Where(r => r.Type == relationType
                && !seen.Contains(r.Node.Id)
                && (r.Node.Format == null || ChainFormats.Contains(r.Node.Format)))
            .Select(r => r.Node)
            .OrderBy(n => Span(n.Start)?.Lo ?? DateTime.MaxValue)
            .ThenBy(n => n.Id)
            .FirstOrDefault();
        if (candidate == null)
        {
            return null;
        }

        return graph.TryGetValue(candidate.Id, out var full) ? full : candidate;
    }

    // Season-absolute episode ranges per entry. The season starts at the chain entry whose
    // start date is closest to the season premiere (within the slack).
    public static List<AniSyncSeasonSegment>? BuildSegments(IReadOnlyDictionary<int, AniListMedia> graph, int anyId, DateTime? seasonPremiere)
    {
        var chain = BuildChain(graph, anyId);
        var startIndex = -1;
        if (seasonPremiere is not { } premiere || premiere.Year < 1950)
        {
            // Without a date the matched entry is where the season starts.
            startIndex = chain.FindIndex(m => m.Id == anyId);
            return startIndex < 0 ? null : Segments(chain, startIndex);
        }

        var bestDistance = DateSlack + TimeSpan.FromDays(1);
        for (var i = 0; i < chain.Count; i++)
        {
            if (Span(chain[i].Start) is not { } span)
            {
                continue;
            }

            var distance = premiere < span.Lo ? span.Lo - premiere
                : premiere > span.Hi ? premiere - span.Hi
                : TimeSpan.Zero;
            if (distance <= DateSlack && distance < bestDistance)
            {
                bestDistance = distance;
                startIndex = i;
            }
        }

        if (startIndex < 0)
        {
            return null;
        }

        return Segments(chain, startIndex);
    }

    private static List<AniSyncSeasonSegment> Segments(List<AniListMedia> chain, int startIndex)
    {
        var segments = new List<AniSyncSeasonSegment>();
        var first = 1;
        for (var i = startIndex; i < chain.Count; i++)
        {
            var count = chain[i].Episodes is > 0 ? chain[i].Episodes : null;
            segments.Add(new AniSyncSeasonSegment { MediaId = chain[i].Id, FirstEpisode = first, Count = count });
            if (count == null)
            {
                break;
            }

            first += count.Value;
        }

        return segments;
    }

    public static (int MediaId, int LocalEpisode)? Locate(IReadOnlyList<AniSyncSeasonSegment>? segments, int episode)
    {
        if (segments == null || episode < 1)
        {
            return null;
        }

        foreach (var seg in segments)
        {
            if (episode < seg.FirstEpisode)
            {
                continue;
            }

            if (seg.Count is not { } count || episode < seg.FirstEpisode + count)
            {
                return (seg.MediaId, episode - seg.FirstEpisode + 1);
            }
        }

        return null;
    }

    private readonly record struct DateSpan(DateTime Lo, DateTime Hi);

    private static DateSpan? Span(AniListDate? date)
    {
        if (date?.Year is not { } year || year < 1 || year > 9998)
        {
            return null;
        }

        try
        {
            if (date.Month is { } month and >= 1 and <= 12)
            {
                var monthStart = new DateTime(year, month, 1, 0, 0, 0, DateTimeKind.Utc);
                if (date.Day is { } day && day >= 1 && day <= DateTime.DaysInMonth(year, month))
                {
                    var exact = new DateTime(year, month, day, 0, 0, 0, DateTimeKind.Utc);
                    return new DateSpan(exact, exact);
                }

                return new DateSpan(monthStart, monthStart.AddMonths(1).AddDays(-1));
            }

            return new DateSpan(
                new DateTime(year, 1, 1, 0, 0, 0, DateTimeKind.Utc),
                new DateTime(year, 12, 31, 0, 0, 0, DateTimeKind.Utc));
        }
        catch (ArgumentOutOfRangeException)
        {
            return null;
        }
    }
}
