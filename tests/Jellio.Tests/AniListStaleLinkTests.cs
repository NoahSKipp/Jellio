using System;
using System.Collections.Generic;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Text;
using System.Text.Json.Nodes;
using System.Threading;
using System.Threading.Tasks;
using Jellio.Services.AniSync;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace Jellio.Tests;

public class AniListStaleLinkTests
{
    private const int StoneOcean = 131942;
    private const int FirstStage = 190327;
    private const int SecondThird = 210482;
    private const int FourthToSixth = 220622;

    private class FakeFactory(HttpMessageHandler handler) : IHttpClientFactory
    {
        public HttpClient CreateClient(string name) => new(handler, disposeHandler: false);
    }

    private class FakeHandler(Func<HttpRequestMessage, HttpResponseMessage> send) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken) =>
            Task.FromResult(send(request));
    }

    private static string Date(string? iso)
    {
        if (iso == null)
        {
            return "{ \"year\": null, \"month\": null, \"day\": null }";
        }

        var p = iso.Split('-');
        return $"{{ \"year\": {int.Parse(p[0])}, \"month\": {int.Parse(p[1])}, \"day\": {int.Parse(p[2])} }}";
    }

    private static string Edge(string type, int id, int? episodes, string? start) =>
        $"{{ \"relationType\": \"{type}\", \"node\": {{ \"id\": {id}, \"format\": \"TV\", \"episodes\": {(episodes?.ToString() ?? "null")}, \"startDate\": {Date(start)} }} }}";

    private static string Entry(int id, int? episodes, string? start, string? end, params string[] edges) =>
        $"{{ \"id\": {id}, \"format\": \"TV\", \"episodes\": {(episodes?.ToString() ?? "null")}, \"chapters\": null, "
        + $"\"startDate\": {Date(start)}, \"endDate\": {Date(end)}, \"title\": {{ \"romaji\": \"Entry {id}\", \"english\": null }}, "
        + $"\"relations\": {{ \"edges\": [ {string.Join(", ", edges)} ] }}, \"mediaListEntry\": null }}";

    private sealed class Fake
    {
        public Dictionary<int, string> Entries { get; } = new();

        public string SearchResult { get; set; } = "[]";

        public List<JsonNode?> Saved { get; } = [];

        public AniSyncProviderClients Clients() =>
            new(new FakeFactory(new FakeHandler(Handle)), NullLogger<AniSyncProviderClients>.Instance);

        private HttpResponseMessage Handle(HttpRequestMessage request)
        {
            var body = JsonNode.Parse(request.Content!.ReadAsStringAsync().Result)!;
            var query = body["query"]!.GetValue<string>();
            var vars = body["variables"]!;
            string data;
            if (query.Contains("SaveMediaListEntry"))
            {
                Saved.Add(vars);
                data = "{ \"SaveMediaListEntry\": { \"status\": \"CURRENT\", \"progress\": 1 } }";
            }
            else if (query.Contains("Page("))
            {
                data = $"{{ \"Page\": {{ \"media\": {SearchResult} }} }}";
            }
            else
            {
                var id = vars["id"]!.GetValue<int>();
                data = $"{{ \"Media\": {Entries[id]} }}";
            }

            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent($"{{ \"data\": {data} }}", Encoding.UTF8, "application/json"),
            };
        }
    }

    private static AniSyncDecryptedCredentials Creds() =>
        new(AniSyncServices.AniList, null, null, "token", null, null, null, null);

    private static AniSyncSyncTarget Season6(int episode) =>
        new("JoJo's Bizarre Adventure", null, 2012, 6, episode, false, false, new Dictionary<string, string>(),
            SeasonPremiereDate: new DateTime(2026, 3, 19));

    private static Fake SteelBallRun(string searchResult)
    {
        var fake = new Fake { SearchResult = searchResult };
        // AniList does not relate Stone Ocean to Steel Ball Run here.
        fake.Entries[StoneOcean] = Entry(StoneOcean, 12, "2021-12-01", "2022-12-01");
        fake.Entries[FirstStage] = Entry(FirstStage, 1, "2026-03-19", "2026-03-19", Edge("SEQUEL", SecondThird, 11, "2026-04-02"));
        fake.Entries[SecondThird] = Entry(
            SecondThird, 11, "2026-04-02", null,
            Edge("PREQUEL", FirstStage, 1, "2026-03-19"),
            Edge("SEQUEL", FourthToSixth, null, null));
        fake.Entries[FourthToSixth] = Entry(FourthToSixth, null, null, null, Edge("PREQUEL", SecondThird, 11, "2026-04-02"));
        return fake;
    }

    private static string Search(params (int Id, int Episodes, string Start, string? End)[] hits) =>
        "[" + string.Join(", ", hits.Select(h =>
            $"{{ \"id\": {h.Id}, \"format\": \"TV\", \"episodes\": {h.Episodes}, \"startDate\": {Date(h.Start)}, \"endDate\": {Date(h.End)} }}")) + "]";

    [Fact]
    public async Task StaleCachedLinkIsReplacedByTheEntryAFreshSearchFinds()
    {
        var fake = SteelBallRun(Search(
            (StoneOcean, 12, "2021-12-01", "2022-12-01"),
            (SecondThird, 11, "2026-04-02", null)));

        var outcome = await fake.Clients().SyncProgressAsync(Creds(), null, StoneOcean.ToString(), Season6(12), CancellationToken.None);

        Assert.True(outcome.Success);
        Assert.False(outcome.Skipped);
        Assert.False(outcome.DropLink);
        Assert.Equal(SecondThird.ToString(), outcome.ResolvedMediaId);
        Assert.Equal(FirstStage, outcome.Segments!.First().MediaId);
        Assert.Equal(11, fake.Saved.Single()["progress"]!.GetValue<int>());
        Assert.Equal(SecondThird, fake.Saved.Single()["mediaId"]!.GetValue<int>());
        Assert.False(AniSyncNegativeCache.IsNotFound(outcome));
    }

    [Fact]
    public async Task FreshSearchSkipsTheRejectedEntryEvenWhenItRanksFirst()
    {
        var fake = SteelBallRun(Search(
            (StoneOcean, 12, "2021-12-01", "2022-12-01"),
            (SecondThird, 11, "2026-04-02", null)));

        var outcome = await fake.Clients().SyncProgressAsync(Creds(), null, StoneOcean.ToString(), Season6(5), CancellationToken.None);

        Assert.True(outcome.Success);
        Assert.Equal(SecondThird.ToString(), outcome.ResolvedMediaId);
        Assert.Null(outcome.Segments);
        Assert.False(outcome.DropLink);
    }

    [Fact]
    public async Task SeasonNothingFitsStillFailsDropsTheLinkAndIsNotFound()
    {
        var fake = SteelBallRun(Search(
            (StoneOcean, 12, "2021-12-01", "2022-12-01"),
            (999, 12, "2015-01-01", "2015-03-20")));
        fake.Entries[999] = Entry(999, 12, "2015-01-01", "2015-03-20");

        var outcome = await fake.Clients().SyncProgressAsync(Creds(), null, StoneOcean.ToString(), Season6(5), CancellationToken.None);

        Assert.False(outcome.Success);
        Assert.True(outcome.Skipped);
        Assert.True(outcome.DropLink);
        Assert.StartsWith("Could not find an AniList entry that fits", outcome.Message);
        Assert.True(AniSyncNegativeCache.IsNotFound(outcome));
        Assert.Empty(fake.Saved);
    }

    [Fact]
    public async Task CachedLinkThatFitsIsKeptWithoutSearching()
    {
        var fake = SteelBallRun("[]");
        fake.Entries[StoneOcean] = Entry(StoneOcean, 12, "2026-03-19", null);

        var outcome = await fake.Clients().SyncProgressAsync(Creds(), null, StoneOcean.ToString(), Season6(3), CancellationToken.None);

        Assert.True(outcome.Success);
        Assert.Equal(StoneOcean.ToString(), outcome.ResolvedMediaId);
        Assert.False(outcome.DropLink);
    }
}
