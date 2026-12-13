import { getJellioConfig, getSeasonalItems, getGenreItems } from './api.js';
import { activeSeasonalTheme } from '../components/seasons.js';
import { mergeSeasonalItems } from './seasonalMerge.js';
import { t } from './i18n.js';

const ROW_SIZE = 24;
const LIBRARY_FETCH_LIMIT = 36;
const TMDB_FETCH_LIMIT = 30;
const SEASONAL_ROW_OPTS = { rank: 4 };
const SEASONAL_TMDB_OPTS = { rank: 4, timeout: 15000 };

const SEASONS_SPEC = {
  halloween: {
    titleKey: 'seasonal_halloween',
    tmdbKeyword: 'Halloween',
    title: 'Spooky Season',
    genres: ['Horror', 'Mystery'],
    searchTerms: ['Halloween', 'Spooky', 'Ghost', 'Haunted', 'Witch', 'Vampire', 'Zombie'],
  },
  christmas: {
    titleKey: 'seasonal_christmas',
    tmdbKeyword: 'Christmas',
    title: 'Holiday Favorites',
    genres: ['Holiday', 'Christmas', 'Family'],
    searchTerms: ['Christmas', 'Holiday', 'Santa', 'Noel', 'Xmas'],
  },
  newyear: {
    titleKey: 'seasonal_newyear',
    tmdbKeyword: "New Year's Eve",
    title: 'New Year Celebrations',
    genres: ['Comedy', 'Music', 'Musical'],
    searchTerms: ['New Year', 'Countdown', 'Celebration', 'Party'],
  },
  valentine: {
    titleKey: 'seasonal_valentine',
    tmdbKeyword: "Valentine's Day",
    title: 'Romance & Date Night',
    genres: ['Romance'],
    searchTerms: ['Valentine', 'Love', 'Romance', 'Romantic'],
  },
};

export async function getSeasonalRecommendationRow(exclude) {
  try {
    const config = await getJellioConfig();
    const activeTheme = activeSeasonalTheme(new Date(), config);
    if (!activeTheme) return null;

    const spec = SEASONS_SPEC[activeTheme];
    if (!spec) return null;

    const settled = await Promise.allSettled([
      getSeasonalItems(spec.genres, spec.searchTerms, LIBRARY_FETCH_LIMIT, SEASONAL_ROW_OPTS),
      getGenreItems(null, 'Movie,Series', spec.tmdbKeyword, TMDB_FETCH_LIMIT, SEASONAL_TMDB_OPTS),
    ]);
    const pick = function (r) {
      return r.status === 'fulfilled' ? r.value : [];
    };
    const eligible = mergeSeasonalItems(pick(settled[0]), pick(settled[1]), exclude, ROW_SIZE);
    if (!eligible.length) return null;

    return {
      title: t(spec.titleKey, null, spec.title),
      items: eligible,
    };
  } catch (err) {
    console.warn('Jellio: could not load seasonal recommendations', err);
    return null;
  }
}
