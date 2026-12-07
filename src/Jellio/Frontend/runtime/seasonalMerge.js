import { dedupe } from './dedupe.js';

function notPlayed(item) {
  return !(item.UserData && item.UserData.Played);
}

function tmdbId(item) {
  const ids = item && item.ProviderIds;
  const id = ids && (ids.Tmdb || ids.tmdb);
  return id ? String(id) : '';
}

// Library items first, then TMDB/virtual ones. Either list may be empty or
// not an array (a failed source). Dedupes by id/title via exclude and by Tmdb
// id, drops played items and caps the result.
export function mergeSeasonalItems(libraryItems, virtualItems, exclude, cap) {
  const lib = Array.isArray(libraryItems) ? libraryItems : [];
  const virt = Array.isArray(virtualItems) ? virtualItems : [];
  const seenTmdb = {};
  const unique = [];
  lib.concat(virt).forEach(function (item) {
    if (!item || !notPlayed(item)) return;
    const tid = tmdbId(item);
    if (tid) {
      if (seenTmdb[tid]) return;
      seenTmdb[tid] = true;
    }
    unique.push(item);
  });
  return dedupe(unique, exclude).slice(0, cap);
}
