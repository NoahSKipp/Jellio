using System;
using System.Collections.Generic;
using System.Text.Json.Nodes;
using Jellio.Services.AniSync;
using Xunit;

namespace Jellio.Tests;

public class AniListMatchTests
{
    private static JsonArray Results() => JsonNode.Parse("""
        [
          { "id": 100, "startDate": { "year": 2021 } },
          { "id": 200, "startDate": { "year": 2026 } },
          { "id": 300, "startDate": { "year": 2012 } }
        ]
        """)!.AsArray();

    private static AniSyncSyncTarget Target(int? season, int? seasonYear = null, int? year = null, IReadOnlyCollection<int>? others = null) =>
        new("JoJo's Bizarre Adventure", null, year, season, 11, false, false, new Dictionary<string, string>(), false, seasonYear, others);

    private static int IdOf(JsonNode? node) => node!["id"]!.GetValue<int>();

    [Fact]
    public void LaterSeasonSkipsTheEntryLinkedToAnotherSeason()
    {
        var best = AniSyncProviderClients.ChooseAniListMatch(Results(), Target(7, others: new[] { 100 }));
        Assert.Equal(200, IdOf(best));
    }

    [Fact]
    public void LaterSeasonPrefersTheEntryFromThatSeasonsYear()
    {
        var best = AniSyncProviderClients.ChooseAniListMatch(Results(), Target(7, seasonYear: 2026));
        Assert.Equal(200, IdOf(best));
    }

    [Fact]
    public void FirstSeasonStillUsesTheSeriesYear()
    {
        var best = AniSyncProviderClients.ChooseAniListMatch(Results(), Target(1, year: 2012));
        Assert.Equal(300, IdOf(best));
    }

    [Fact]
    public void NoEntryIsReturnedWhenEveryCandidateIsAnotherSeasons()
    {
        var best = AniSyncProviderClients.ChooseAniListMatch(Results(), Target(7, others: new[] { 100, 200, 300 }));
        Assert.Null(best);
    }

    [Fact]
    public void WithoutYearsTheFirstRemainingEntryWins()
    {
        var best = AniSyncProviderClients.ChooseAniListMatch(Results(), Target(7, others: new[] { 100 }));
        Assert.Equal(200, IdOf(best));
        Assert.Equal(100, IdOf(AniSyncProviderClients.ChooseAniListMatch(Results(), Target(7))));
    }

    [Fact]
    public void SeasonSearchPrefersTheEntryThatFitsTheSeasonDate()
    {
        var results = JsonNode.Parse("""
            [
              { "id": 131942, "format": "TV", "episodes": 12, "startDate": { "year": 2021, "month": 12, "day": 1 }, "endDate": { "year": 2022, "month": 12, "day": 1 } },
              { "id": 210482, "format": "TV", "episodes": 11, "startDate": { "year": 2026, "month": 4, "day": 2 }, "endDate": { "year": null, "month": null, "day": null } }
            ]
            """)!.AsArray();
        var target = new AniSyncSyncTarget(
            "JoJo's Bizarre Adventure", null, 2012, 6, 5, false, false, new Dictionary<string, string>(),
            SeasonPremiereDate: new DateTime(2026, 4, 2));

        var best = AniSyncProviderClients.ChooseAniListMatch(results, target);

        Assert.Equal(210482, best!["id"]!.GetValue<int>());
    }
}
