using Jellio.Services.AniSync;
using Xunit;

namespace Jellio.Tests;

public class AniSyncAnimeFilterTests
{
    [Theory]
    [InlineData(new[] { "United States" }, true)]
    [InlineData(new[] { "US", "Canada" }, true)]
    [InlineData(new[] { "Japan" }, false)]
    [InlineData(new[] { "United States", "Japan" }, false)]
    [InlineData(new string[0], false)]
    public void DetectsWesternOnlyProduction(string[] locations, bool expected)
    {
        Assert.Equal(expected, AniSyncAnimeFilter.IsWesternProduction(locations));
    }

    [Fact]
    public void GenreOnlyMatchIsRejectedForWesternAndAcceptedWhenOriginUnknown()
    {
        Assert.False(AniSyncAnimeFilter.AcceptGenreOnlyMatch(new[] { "United States" }));
        Assert.True(AniSyncAnimeFilter.AcceptGenreOnlyMatch(new[] { "Japan" }));
        Assert.True(AniSyncAnimeFilter.AcceptGenreOnlyMatch(null));
    }
}
