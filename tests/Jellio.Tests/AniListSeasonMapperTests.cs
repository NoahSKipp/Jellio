using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json.Nodes;
using Jellio.Services.AniSync;
using Xunit;

namespace Jellio.Tests;

public class AniListSeasonMapperTests
{
    private const int StoneOcean = 131942;
    private const int FirstStage = 190327;
    private const int SecondThird = 210482;
    private const int FourthToSixth = 220622;

    private static AniListMedia Node(int id, AniListDate? start, AniListDate? end, int? episodes, params (string Type, int Target)[] relations) =>
        new()
        {
            Id = id,
            Format = "TV",
            Title = "Entry " + id,
            Start = start,
            End = end,
            Episodes = episodes,
            Relations = relations
                .Select(r => new AniListRelation(r.Type, new AniListMedia { Id = r.Target, Format = "TV" }))
                .ToList(),
        };

    private static Dictionary<int, AniListMedia> SteelBallRunGraph() => new()
    {
        [StoneOcean] = Node(StoneOcean, new(2021, 12, 1), new(2022, 12, 1), 12, ("SEQUEL", FirstStage)),
        [FirstStage] = Node(FirstStage, new(2026, 3, 19), new(2026, 3, 19), 1, ("PREQUEL", StoneOcean), ("SEQUEL", SecondThird)),
        [SecondThird] = Node(SecondThird, new(2026, 4, 2), null, 11, ("PREQUEL", FirstStage), ("SEQUEL", FourthToSixth)),
        [FourthToSixth] = Node(FourthToSixth, null, null, null, ("PREQUEL", SecondThird)),
    };

    private static readonly DateTime SeasonSix = new(2026, 3, 19, 0, 0, 0, DateTimeKind.Utc);

    [Fact]
    public void SeasonStartingYearsAfterTheEntryDoesNotFit()
    {
        var stoneOcean = SteelBallRunGraph()[StoneOcean];
        Assert.False(AniListSeasonMapper.FitsDate(stoneOcean, SeasonSix));
        Assert.True(AniListSeasonMapper.FitsDate(stoneOcean, new DateTime(2021, 12, 9)));
    }

    [Fact]
    public void MissingDatesAreNotHeldAgainstAnEntry()
    {
        var unknown = Node(1, null, null, 12);
        Assert.True(AniListSeasonMapper.FitsDate(unknown, SeasonSix));
        Assert.True(AniListSeasonMapper.FitsDate(SteelBallRunGraph()[StoneOcean], null));
    }

    [Fact]
    public void LongRunningEntryWithoutEndOrCountFitsLaterSeasons()
    {
        var longRunner = Node(1, new(1999, 10, 20), null, null);
        Assert.True(AniListSeasonMapper.FitsDate(longRunner, new DateTime(2005, 1, 1)));
    }

    [Fact]
    public void EpisodeBeyondTheEntrysCountDoesNotFit()
    {
        var stoneOcean = SteelBallRunGraph()[StoneOcean];
        Assert.True(AniListSeasonMapper.FitsEpisode(stoneOcean, 12));
        Assert.False(AniListSeasonMapper.FitsEpisode(stoneOcean, 13));
    }

    [Theory]
    [InlineData(1, FirstStage, 1)]
    [InlineData(2, SecondThird, 1)]
    [InlineData(11, SecondThird, 10)]
    [InlineData(12, SecondThird, 11)]
    [InlineData(13, FourthToSixth, 1)]
    [InlineData(24, FourthToSixth, 12)]
    public void SteelBallRunEpisodesMapOntoTheSplitEntries(int episode, int expectedMedia, int expectedLocal)
    {
        var result = AniListSeasonMapper.Resolve(SteelBallRunGraph(), StoneOcean, SeasonSix, episode);

        Assert.Equal(AniListSeasonMapper.Verdict.Mapped, result.Verdict);
        Assert.Equal(expectedMedia, result.MediaId);
        Assert.Equal(expectedLocal, result.LocalEpisode);
        Assert.Equal(new[] { FirstStage, SecondThird, FourthToSixth }, result.Segments!.Select(s => s.MediaId));
        Assert.Equal(new[] { 1, 2, 13 }, result.Segments!.Select(s => s.FirstEpisode));
    }

    [Fact]
    public void WrongLaterEntryIsWalkedBackToTheSeasonStart()
    {
        // Matched on the second entry, whose 11 episodes are too few for episode 12.
        var result = AniListSeasonMapper.Resolve(SteelBallRunGraph(), SecondThird, SeasonSix, 12);

        Assert.Equal(AniListSeasonMapper.Verdict.Mapped, result.Verdict);
        Assert.Equal(SecondThird, result.MediaId);
        Assert.Equal(11, result.LocalEpisode);
        Assert.Equal(FirstStage, result.Segments!.First().MediaId);
    }

    [Fact]
    public void SeasonMappingOneToOneIsLeftAlone()
    {
        var result = AniListSeasonMapper.Resolve(SteelBallRunGraph(), StoneOcean, new DateTime(2021, 12, 1), 5);

        Assert.Equal(AniListSeasonMapper.Verdict.Fits, result.Verdict);
        Assert.Equal(StoneOcean, result.MediaId);
        Assert.Equal(5, result.LocalEpisode);
        Assert.Null(result.Segments);
    }

    [Fact]
    public void CachedWrongLinkIsRejectedWhenNothingInTheChainFits()
    {
        var graph = new Dictionary<int, AniListMedia>
        {
            [StoneOcean] = Node(StoneOcean, new(2021, 12, 1), new(2022, 12, 1), 12),
        };

        var result = AniListSeasonMapper.Resolve(graph, StoneOcean, SeasonSix, 11);

        Assert.Equal(AniListSeasonMapper.Verdict.Rejected, result.Verdict);
        Assert.Null(result.Segments);
    }

    [Fact]
    public void EpisodeCountMismatchAloneKeepsTheEntryWhenTheChainHasNoAnswer()
    {
        var graph = new Dictionary<int, AniListMedia> { [1] = Node(1, new(2024, 1, 1), new(2024, 3, 20), 12) };

        var result = AniListSeasonMapper.Resolve(graph, 1, new DateTime(2024, 1, 5), 14);

        Assert.Equal(AniListSeasonMapper.Verdict.Unresolved, result.Verdict);
    }

    [Fact]
    public void ChainWalkIsCappedAtSixHops()
    {
        var graph = new Dictionary<int, AniListMedia>();
        for (var id = 1; id <= 20; id++)
        {
            graph[id] = Node(
                id,
                new(2000 + id, 1, 1),
                new(2000 + id, 3, 1),
                12,
                id > 1 ? ("PREQUEL", id - 1) : ("NONE", 0),
                id < 20 ? ("SEQUEL", id + 1) : ("NONE", 0));
        }

        var chain = AniListSeasonMapper.BuildChain(graph, 10);

        Assert.Equal(13, chain.Count);
        Assert.Equal(4, chain.First().Id);
        Assert.Equal(16, chain.Last().Id);
    }

    [Fact]
    public void MoviesAndSpecialsAreNotPartOfTheChain()
    {
        var graph = new Dictionary<int, AniListMedia>
        {
            [1] = new AniListMedia
            {
                Id = 1,
                Format = "TV",
                Start = new AniListDate(2020, 1, 1),
                Episodes = 12,
                Relations = [new AniListRelation("SEQUEL", new AniListMedia { Id = 2, Format = "MOVIE" })],
            },
        };

        Assert.Single(AniListSeasonMapper.BuildChain(graph, 1));
    }

    [Fact]
    public void LocateReturnsNullPastAClosedChain()
    {
        var segments = new List<AniSyncSeasonSegment>
        {
            new() { MediaId = 1, FirstEpisode = 1, Count = 12 },
        };

        Assert.Null(AniListSeasonMapper.Locate(segments, 13));
        Assert.Null(AniListSeasonMapper.Locate(segments, 0));
        Assert.Equal((1, 12), AniListSeasonMapper.Locate(segments, 12));
    }

    [Fact]
    public void GraphqlNodeIsParsedWithRelationsAndPartialDates()
    {
        var json = JsonNode.Parse("""
            {
              "id": 210482, "format": "TV", "episodes": 11,
              "startDate": { "year": 2026, "month": 4, "day": null },
              "endDate": { "year": null, "month": null, "day": null },
              "title": { "romaji": "Steel Ball Run", "english": null },
              "relations": { "edges": [
                { "relationType": "PREQUEL", "node": { "id": 190327, "format": "TV", "episodes": 1, "startDate": { "year": 2026, "month": 3, "day": 19 } } }
              ] }
            }
            """);

        var media = AniListMedia.FromJson(json)!;

        Assert.Equal(210482, media.Id);
        Assert.Equal(11, media.Episodes);
        Assert.Equal("Steel Ball Run", media.Title);
        Assert.Equal(new AniListDate(2026, 4, null), media.Start);
        Assert.Equal("PREQUEL", media.Relations.Single().Type);
        Assert.Equal(190327, media.Relations.Single().Node.Id);
    }
}
