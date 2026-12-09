using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.RegularExpressions;
using Jellyfin.Data.Enums;
using MediaBrowser.Controller.Entities;
using MediaBrowser.Controller.Library;

namespace Jellio.Services;

public static partial class AnimeCatalog
{
    // GelatoManager.AnimeTag.
    private const string AnimeTag = "anime";

    private static readonly RefreshingCache<IReadOnlySet<Guid>> Cache = new(TimeSpan.FromMinutes(10));

    public static IReadOnlySet<Guid> GetIds(ILibraryManager libraryManager) =>
        Cache.Get(() => Build(libraryManager));

    private static IReadOnlySet<Guid> Build(ILibraryManager libraryManager)
    {
        var collections = libraryManager.GetItemList(new InternalItemsQuery
        {
            IncludeItemTypes = [BaseItemKind.BoxSet],
            Recursive = true,
        });

        var ids = new HashSet<Guid>();
        foreach (var item in libraryManager.GetItemList(new InternalItemsQuery
        {
            IncludeItemTypes = [BaseItemKind.Movie, BaseItemKind.Series],
            Tags = [AnimeTag],
            Recursive = true,
        }))
        {
            ids.Add(item.Id);
        }

        foreach (var collection in collections.OfType<Folder>().Where(IsAnimeCollection))
        {
            foreach (var child in collection.GetLinkedChildren())
            {
                ids.Add(child.Id);
            }
        }

        return ids;
    }

    private static bool IsAnimeCollection(BaseItem collection)
    {
        var stremio = collection.ProviderIds?
            .FirstOrDefault(pair => string.Equals(pair.Key, "Stremio", StringComparison.OrdinalIgnoreCase))
            .Value;
        if (!string.IsNullOrEmpty(stremio))
        {
            return string.Equals(stremio.Split('.')[0], "anime", StringComparison.OrdinalIgnoreCase);
        }

        return AnimeName().IsMatch(collection.Name ?? string.Empty);
    }

    [GeneratedRegex("anime|anilist|kitsu", RegexOptions.IgnoreCase)]
    private static partial Regex AnimeName();
}
