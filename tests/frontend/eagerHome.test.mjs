// node --test tests/frontend/eagerHome.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';

const store = new Map([
  ['jellio_display_language', 'en'],
  ['jellio_home_row_cache', '0'],
  ['jellio_auth::session', JSON.stringify({ userId: 'u1', accessToken: 'tok' })],
]);

globalThis.window = {
  Jellio: {},
  localStorage: {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
  },
  location: { origin: 'http://server', pathname: '/index.html', hash: '' },
  addEventListener: () => {},
  removeEventListener: () => {},
  setTimeout: (fn, ms) => {
    const handle = setTimeout(fn, ms);
    if (handle && typeof handle.unref === 'function') handle.unref();
    return handle;
  },
  clearTimeout: (id) => clearTimeout(id),
  dispatchEvent: () => true,
};

globalThis.document = {
  hidden: false,
  visibilityState: 'visible',
  addEventListener: () => {},
  removeEventListener: () => {},
  dispatchEvent: () => true,
  createElement: () => ({}),
  querySelector: () => null,
};

if (!globalThis.navigator) {
  globalThis.navigator = {};
}

const calls = [];
let handler = () => ({ status: 200, body: {} });
globalThis.fetch = async (url, init) => {
  calls.push({ url: String(url), init: init || {} });
  const { status, body } = handler(String(url), init || {});
  const text = body === undefined ? '' : typeof body === 'string' ? body : JSON.stringify(body);
  return {
    status,
    ok: status < 400,
    text: async () => text,
    json: async () => (typeof body === 'string' ? JSON.parse(body) : body),
    headers: { get: () => null },
  };
};

const { clearCache } = await import('../../src/Jellio/Frontend/runtime/api.js');
const {
  selectBackendTopPicks,
  loadTopPicksRow,
  invalidateRecommendationsCache,
} = await import('../../src/Jellio/Frontend/runtime/recommend.js');
const { getSeasonalRecommendationRow } = await import('../../src/Jellio/Frontend/runtime/seasonalRecommendations.js');

const makeMovie = (id, name, extra) => Object.assign({
  Id: id,
  Name: name,
  Type: 'Movie',
  ProductionYear: 2022,
  CommunityRating: 8.1,
  Genres: ['Drama'],
}, extra);

test('selectBackendTopPicks filters played, disliked, low-rated, excluded, and duplicate franchises', () => {
  const exclude = {
    'seen-id': true,
    'already seen|2021': true,
  };
  const candidates = [
    makeMovie('played-1', 'Played Movie', { UserData: { Played: true } }),
    makeMovie('disliked-1', 'Disliked Movie', { UserData: { Likes: false } }),
    makeMovie('low-1', 'Low Rated Movie', { CommunityRating: 5.0 }),
    makeMovie('seen-id', 'Excluded By Id'),
    makeMovie('other-id', 'Already Seen', { ProductionYear: 2021 }),
    makeMovie('dune-1', 'Dune', { CollectionName: 'Dune Collection' }),
    makeMovie('dune-2', 'Dune: Part Two', { CollectionName: 'Dune Collection' }),
    makeMovie('keep-2', 'Arrival'),
    makeMovie('keep-3', 'Blade Runner 2049'),
  ];

  const picked = selectBackendTopPicks(candidates, exclude, 2);
  assert.deepEqual(picked.map((i) => i.Id), ['dune-1', 'keep-2']);
  assert.equal(exclude['dune-1'], undefined);
  assert.equal(exclude['keep-2'], undefined);
});

test('loadTopPicksRow uses single backend request fast-path when >= 12 eligible items return', async () => {
  invalidateRecommendationsCache();
  clearCache();
  calls.length = 0;

  const titles = [
    'Solaris', 'Memento', 'Parasite', 'Arrival', 'Whiplash',
    'Interstellar', 'Inception', 'Moonlight', 'Chinatown', 'Metropolis',
    'Vertigo', 'Her', 'Drive', 'Prisoners', 'Nightcrawler',
  ];
  const backendItems = titles.map((title, i) =>
    makeMovie(`tp-${i + 1}`, title, { ProductionYear: 2000 + i }),
  );
  handler = (url) => {
    if (url.includes('/Jellio/recommendations/top-picks')) {
      return { status: 200, body: { Items: backendItems } };
    }
    throw new Error(`Unexpected request during fast-path: ${url}`);
  };

  const exclude = {};
  const row = await loadTopPicksRow(exclude);

  assert.ok(row);
  assert.equal(row.items.length, 15);
  assert.equal(exclude['tp-1'], true);
  assert.equal(exclude['tp-15'], true);
  assert.equal(calls.filter((c) => c.url.includes('/Jellio/recommendations/top-picks')).length, 1);
  assert.equal(calls.filter((c) => c.url.includes('/Users/')).length, 0);
});

test('loadTopPicksRow falls back to library seeds when backend returns fewer than 12 items', async () => {
  invalidateRecommendationsCache();
  clearCache();
  calls.length = 0;

  handler = (url) => {
    if (url.includes('/Jellio/recommendations/top-picks')) {
      return {
        status: 200,
        body: {
          Items: [
            makeMovie('tp-a', 'Backend Pick A', { ProductionYear: 2021 }),
            makeMovie('tp-b', 'Backend Pick B', { ProductionYear: 2022 }),
          ],
        },
      };
    }
    if (url.includes('/Users/u1/Items') && url.includes('Filters=IsPlayed') && url.includes('IncludeItemTypes=Movie%2CSeries')) {
      return {
        status: 200,
        body: {
          Items: [
            makeMovie('seed-1', 'Seed Sci-Fi', {
              Genres: ['Sci-Fi'],
              UserData: { Played: true, Likes: true, LastPlayedDate: '2026-12-01T00:00:00Z' },
            }),
          ],
        },
      };
    }
    if (url.includes('/Users/u1/Items') && url.includes('Filters=IsPlayed') && url.includes('IncludeItemTypes=Episode')) {
      return { status: 200, body: { Items: [] } };
    }
    if (url.includes('/Users/u1/Items') && url.includes('Genres=Sci-Fi')) {
      return {
        status: 200,
        body: {
          Items: [
            makeMovie('cand-1', 'Arrival', { Genres: ['Sci-Fi'], CommunityRating: 8.4 }),
          ],
        },
      };
    }
    return { status: 200, body: { Items: [] } };
  };

  const exclude = {};
  const row = await loadTopPicksRow(exclude);

  assert.ok(row);
  assert.deepEqual(row.items.map((i) => i.Id), ['tp-a', 'tp-b', 'cand-1']);
  assert.ok(calls.some((c) => c.url.includes('/Users/u1/Items')));
  assert.equal(exclude['cand-1'], true);
});

test('getSeasonalRecommendationRow requests TMDB limit=30 and includes ProviderIds on seasonal library queries', async () => {
  clearCache();
  calls.length = 0;

  handler = (url) => {
    if (url.includes('/Jellio/config')) {
      return {
        status: 200,
        body: {
          SeasonalEffectsEnabled: true,
          SeasonalEffects: {
            christmas: {
              Enabled: true,
              Range: { StartMonth: 1, StartDay: 1, EndMonth: 12, EndDay: 31 },
            },
          },
        },
      };
    }
    if (url.includes('/Jellio/genres/items')) {
      return {
        status: 200,
        body: {
          Items: [
            makeMovie('virt-10', 'Elf', { ProductionYear: 2003, ProviderIds: { Tmdb: '10' } }),
            makeMovie('virt-20', 'Klaus', { ProductionYear: 2019, ProviderIds: { Tmdb: '20' } }),
          ],
        },
      };
    }
    if (url.includes('/Users/u1/Items') && url.includes('Genres=')) {
      return {
        status: 200,
        body: {
          Items: [
            makeMovie('lib-10', 'Elf (Local)', { ProductionYear: 2003, ProviderIds: { Tmdb: '10' } }),
          ],
        },
      };
    }
    return { status: 200, body: { Items: [] } };
  };

  const row = await getSeasonalRecommendationRow({});
  assert.ok(row);
  assert.deepEqual(row.items.map((i) => i.Id), ['lib-10', 'virt-20']);

  const genreReq = calls.find((c) => c.url.includes('/Jellio/genres/items'));
  assert.ok(genreReq);
  const genreUrl = new URL(genreReq.url);
  assert.equal(genreUrl.searchParams.get('genre'), 'Christmas');
  assert.equal(genreUrl.searchParams.get('limit'), '30');

  const libReqs = calls.filter((c) => c.url.includes('/Users/u1/Items'));
  assert.ok(libReqs.length >= 1);
  libReqs.forEach((req) => {
    const u = new URL(req.url);
    assert.ok((u.searchParams.get('Fields') || '').includes('ProviderIds'));
  });
});
