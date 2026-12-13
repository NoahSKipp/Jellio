using System;
using System.Collections.Generic;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Reflection;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using Jellio.Controllers;
using Jellyfin.Database.Implementations.Entities;
using MediaBrowser.Controller.Dto;
using MediaBrowser.Controller.Entities;
using MediaBrowser.Controller.Entities.Movies;
using MediaBrowser.Controller.Library;
using MediaBrowser.Model.Dto;
using MediaBrowser.Model.Entities;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace Jellio.Tests;

public class SearchSuggestionsControllerTests
{
    private class TestHttpClientFactory(HttpMessageHandler handler) : IHttpClientFactory
    {
        public HttpClient CreateClient(string name) => new(handler, disposeHandler: false);
    }

    private class TestHttpMessageHandler(Func<HttpRequestMessage, HttpResponseMessage> send) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken) =>
            Task.FromResult(send(request));
    }

    public class FakeLibraryManager : DispatchProxy
    {
        public List<BaseItem> Items { get; } = new();

        protected override object? Invoke(MethodInfo? targetMethod, object?[]? args)
        {
            if (targetMethod?.Name == nameof(ILibraryManager.GetItemList))
            {
                return Items;
            }

            if (targetMethod?.Name == nameof(ILibraryManager.GetItemById) && args?.Length > 0 && args[0] is Guid id)
            {
                return Items.FirstOrDefault(i => i.Id == id);
            }

            if (targetMethod?.ReturnType == typeof(string[]))
            {
                return Array.Empty<string>();
            }

            if (targetMethod?.ReturnType == typeof(IReadOnlyList<BaseItem>) || targetMethod?.ReturnType == typeof(IEnumerable<BaseItem>))
            {
                return Array.Empty<BaseItem>();
            }

            return null;
        }
    }

    public class FakeUserManager : DispatchProxy
    {
        public User? SingleUser { get; set; }

        protected override object? Invoke(MethodInfo? targetMethod, object?[]? args)
        {
            if (targetMethod?.Name == nameof(IUserManager.GetUserById))
            {
                return SingleUser;
            }

            if (targetMethod?.Name == nameof(IUserManager.GetUsers))
            {
                return SingleUser != null ? new[] { SingleUser } : Array.Empty<User>();
            }

            return null;
        }
    }

    public class FakeDtoService : DispatchProxy
    {
        public HashSet<Guid> PlayedIds { get; } = new();

        protected override object? Invoke(MethodInfo? targetMethod, object?[]? args)
        {
            if (targetMethod?.Name == nameof(IDtoService.GetBaseItemDtos))
            {
                var items = (IReadOnlyList<BaseItem>)args![0]!;
                return items.Select(it => new BaseItemDto
                {
                    Id = it.Id,
                    Name = it.Name,
                    ProductionYear = it.ProductionYear,
                    ProviderIds = it.ProviderIds,
                    LocationType = LocationType.FileSystem,
                    UserData = new UserItemDataDto
                    {
                        Key = it.Id.ToString("N"),
                        Played = PlayedIds.Contains(it.Id),
                    },
                }).ToList();
            }

            return null;
        }
    }

    private sealed class VisibleMovie : Movie
    {
        public override bool IsVisible(User user, bool skipAllowedTagsCheck = false) => true;
    }

    private static (SearchSuggestionsController Controller, FakeLibraryManager Lib, FakeDtoService Dto, User User) CreateController(
        Func<HttpRequestMessage, HttpResponseMessage> httpHandler)
    {
        SearchSuggestionsController.ClearCachesForTests();
        var libProxy = DispatchProxy.Create<ILibraryManager, FakeLibraryManager>();
        var lib = (FakeLibraryManager)(object)libProxy;

        var user = new User("viewer", "Default", "Default");
        var userProxy = DispatchProxy.Create<IUserManager, FakeUserManager>();
        ((FakeUserManager)(object)userProxy).SingleUser = user;

        var dtoProxy = DispatchProxy.Create<IDtoService, FakeDtoService>();
        var dto = (FakeDtoService)(object)dtoProxy;

        var factory = new TestHttpClientFactory(new TestHttpMessageHandler(httpHandler));
        var controller = new SearchSuggestionsController(
            factory,
            libProxy,
            userProxy,
            dtoProxy,
            NullLogger<SearchSuggestionsController>.Instance)
        {
            ControllerContext = new ControllerContext
            {
                HttpContext = new DefaultHttpContext(),
            },
        };

        return (controller, lib, dto, user);
    }

    [Fact]
    public async Task Get_WhenTmdbRecsAndSimilarAreEmpty_FallsBackToTmdbGenreDiscoverVirtualItems()
    {
        const string detailsJson = """
            {
              "title": "Whalefall",
              "genres": [
                { "id": 53, "name": "Thriller" },
                { "id": 18, "name": "Drama" }
              ],
              "recommendations": { "results": [] },
              "similar": { "results": [] },
              "credits": { "cast": [], "crew": [] }
            }
            """;

        const string discoverJson = """
            {
              "results": [
                {
                  "id": 1255833,
                  "title": "Whalefall",
                  "release_date": "2026-10-16",
                  "vote_average": 6.8,
                  "poster_path": "/whalefall.jpg",
                  "genre_ids": [53, 18]
                },
                {
                  "id": 44115,
                  "title": "127 Hours",
                  "release_date": "2010-11-05",
                  "vote_average": 7.1,
                  "poster_path": "/127hours.jpg",
                  "genre_ids": [53, 18]
                },
                {
                  "id": 332567,
                  "title": "The Shallows",
                  "release_date": "2016-06-24",
                  "vote_average": 6.4,
                  "poster_path": "/shallows.jpg",
                  "genre_ids": [53, 18]
                }
              ]
            }
            """;

        var requestedUrls = new List<string>();
        var (controller, _, _, user) = CreateController(req =>
        {
            var url = req.RequestUri?.ToString() ?? string.Empty;
            requestedUrls.Add(url);
            var json = url.Contains("discover/movie") ? discoverJson : detailsJson;
            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent(json, Encoding.UTF8, "application/json"),
            };
        });

        var result = await controller.Get(
            query: "Whalefall",
            tmdbId: 1255833,
            mediaType: "movie",
            userId: user.Id,
            enableVirtual: true,
            excludePlayed: true,
            excludeSelf: true);

        var response = result.Value;
        Assert.NotNull(response);
        Assert.Contains(requestedUrls, u => u.Contains("discover/movie") && u.Contains("with_genres=53,18"));

        var similarRow = Assert.Single(response.Rows, r => r.Kind == "similar");
        Assert.Equal(["127 Hours", "The Shallows"], similarRow.Items.Select(i => i.Name).ToArray());
        Assert.All(similarRow.Items, i => Assert.Equal(LocationType.Virtual, i.LocationType));
    }

    [Fact]
    public async Task Get_WithExcludePlayed_PreservesTmdbOrderAndDoesNotLetPlayedLibraryItemsCrowdOutVirtuals()
    {
        var playedLocal = new VisibleMovie
        {
            Id = Guid.NewGuid(),
            Name = "Already Watched Local",
            ProductionYear = 2015,
            ProviderIds = new Dictionary<string, string> { ["Tmdb"] = "101" },
        };
        var unwatchedLocal = new VisibleMovie
        {
            Id = Guid.NewGuid(),
            Name = "Unwatched Local",
            ProductionYear = 2018,
            ProviderIds = new Dictionary<string, string> { ["Tmdb"] = "103" },
        };

        const string detailsJson = """
            {
              "title": "Seed Movie",
              "genres": [],
              "recommendations": {
                "results": [
                  { "id": 101, "media_type": "movie", "title": "Already Watched Local", "release_date": "2015-01-01", "poster_path": "/p1.jpg" },
                  { "id": 102, "media_type": "movie", "title": "Top Virtual Rec", "release_date": "2020-01-01", "poster_path": "/p2.jpg" },
                  { "id": 103, "media_type": "movie", "title": "Unwatched Local", "release_date": "2018-01-01", "poster_path": "/p3.jpg" },
                  { "id": 104, "media_type": "movie", "title": "Second Virtual Rec", "release_date": "2021-01-01", "poster_path": "/p4.jpg" }
                ]
              },
              "similar": { "results": [] },
              "credits": { "cast": [], "crew": [] }
            }
            """;

        var (controller, lib, dto, user) = CreateController(_ => new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StringContent(detailsJson, Encoding.UTF8, "application/json"),
        });
        lib.Items.Add(playedLocal);
        lib.Items.Add(unwatchedLocal);
        dto.PlayedIds.Add(playedLocal.Id);

        var result = await controller.Get(
            query: "Seed Movie",
            tmdbId: 500,
            mediaType: "movie",
            userId: user.Id,
            enableVirtual: true,
            excludePlayed: true,
            excludeSelf: true);

        var similarRow = Assert.Single(result.Value!.Rows, r => r.Kind == "similar");
        Assert.Equal(["Top Virtual Rec", "Unwatched Local", "Second Virtual Rec"], similarRow.Items.Select(i => i.Name).ToArray());
        Assert.Equal(LocationType.Virtual, similarRow.Items[0].LocationType);
        Assert.Equal(LocationType.FileSystem, similarRow.Items[1].LocationType);
        Assert.Equal(LocationType.Virtual, similarRow.Items[2].LocationType);
    }

    [Fact]
    public async Task Get_WithoutTmdbId_ResolvesViaImdbIdAndExcludesSelf()
    {
        const string findJson = """
            {
              "movie_results": [{ "id": 1255833, "title": "Whalefall" }],
              "tv_results": []
            }
            """;

        const string detailsJson = """
            {
              "title": "Whalefall",
              "genres": [],
              "recommendations": {
                "results": [
                  { "id": 1255833, "media_type": "movie", "title": "Whalefall", "release_date": "2026-10-16", "poster_path": "/w.jpg" },
                  { "id": 777, "media_type": "movie", "title": "Fall", "release_date": "2022-08-11", "poster_path": "/fall.jpg" }
                ]
              },
              "similar": { "results": [] },
              "credits": { "cast": [], "crew": [] }
            }
            """;

        var requestedUrls = new List<string>();
        var (controller, _, _, user) = CreateController(req =>
        {
            var url = req.RequestUri?.ToString() ?? string.Empty;
            requestedUrls.Add(url);
            var json = url.Contains("find/tt26470109") ? findJson : detailsJson;
            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent(json, Encoding.UTF8, "application/json"),
            };
        });

        var result = await controller.Get(
            query: "Whalefall",
            tmdbId: null,
            mediaType: "movie",
            userId: user.Id,
            enableVirtual: true,
            imdbId: "tt26470109",
            excludePlayed: true,
            excludeSelf: true);

        Assert.Contains(requestedUrls, u => u.Contains("find/tt26470109"));
        var similarRow = Assert.Single(result.Value!.Rows, r => r.Kind == "similar");
        var rec = Assert.Single(similarRow.Items);
        Assert.Equal("Fall", rec.Name);
        Assert.Equal(LocationType.Virtual, rec.LocationType);
    }

    [Fact]
    public async Task Get_WithoutTmdbOrImdbId_ResolvesViaTypedSearchAndExcludesSelf()
    {
        const string searchJson = """
            {
              "results": [{ "id": 1255833, "title": "Whalefall" }]
            }
            """;

        const string detailsJson = """
            {
              "title": "Whalefall",
              "genres": [],
              "recommendations": {
                "results": [
                  { "id": 1255833, "media_type": "movie", "title": "Whalefall", "release_date": "2026-10-16", "poster_path": "/w.jpg" },
                  { "id": 888, "media_type": "movie", "title": "Buried", "release_date": "2010-09-24", "poster_path": "/buried.jpg" }
                ]
              },
              "similar": { "results": [] },
              "credits": { "cast": [], "crew": [] }
            }
            """;

        var requestedUrls = new List<string>();
        var (controller, _, _, user) = CreateController(req =>
        {
            var url = req.RequestUri?.ToString() ?? string.Empty;
            requestedUrls.Add(url);
            var json = url.Contains("search/movie") ? searchJson : detailsJson;
            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent(json, Encoding.UTF8, "application/json"),
            };
        });

        var result = await controller.Get(
            query: "Whalefall",
            tmdbId: null,
            mediaType: "movie",
            userId: user.Id,
            enableVirtual: true,
            excludePlayed: true,
            excludeSelf: true);

        Assert.Contains(requestedUrls, u => u.Contains("search/movie"));
        var similarRow = Assert.Single(result.Value!.Rows, r => r.Kind == "similar");
        var rec = Assert.Single(similarRow.Items);
        Assert.Equal("Buried", rec.Name);
        Assert.Equal(LocationType.Virtual, rec.LocationType);
    }
}
