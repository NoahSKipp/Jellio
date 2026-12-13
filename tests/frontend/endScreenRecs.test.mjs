import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PREVIEW_DELAY_MS,
  createFocusPreview,
  nextFocusIndex,
  needsSeriesLookup,
  isTitleFinished,
  createRecsPreloader,
  pickRecommendations,
  similarRowItems,
  tmdbSeed,
  suggestionSeed,
  similarSourceId,
} from '../../src/Jellio/Frontend/runtime/endScreenRecs.js';

test('asks Similar for the series of an episode and the item otherwise', () => {
  assert.equal(similarSourceId({ Type: 'Episode', Id: 'e', SeriesId: 's' }), 's');
  assert.equal(similarSourceId({ Type: 'Movie', Id: 'm' }), 'm');
  assert.equal(similarSourceId({ Type: 'Episode', Id: 'e' }), null);
  assert.equal(similarSourceId(null), null);
});

test('drops finished titles and the title itself, then caps the row', () => {
  const items = [
    { Id: 'a' },
    { Id: 'seen', UserData: { Played: true } },
    { Id: 'self' },
    { Id: 'show' },
    { Id: 'b', UserData: { Played: false } },
    { Id: 'c' },
  ];
  const picked = pickRecommendations(items, { Id: 'self', SeriesId: 'show' }, 2);
  assert.deepEqual(picked.map((i) => i.Id), ['a', 'b']);
  assert.deepEqual(pickRecommendations(null, null), []);
});

test('keeps a rewatched title that is only partly watched', () => {
  const rewatch = { Id: 'r', RunTimeTicks: 1000, UserData: { Played: true, PlaybackPositionTicks: 100 } };
  assert.equal(pickRecommendations([rewatch], { Id: 'x' }).length, 1);
});

test('focus index clamps at both ends', () => {
  assert.equal(nextFocusIndex(0, -1, 5), 0);
  assert.equal(nextFocusIndex(4, 1, 5), 4);
  assert.equal(nextFocusIndex(2, 1, 5), 3);
  assert.equal(nextFocusIndex(-1, 1, 5), 1);
  assert.equal(nextFocusIndex(0, 1, 0), -1);
});

function fakeTimers() {
  let now = 0;
  let nextId = 1;
  const pending = new Map();
  return {
    setTimeout: (fn, ms) => {
      pending.set(nextId, { fn, at: now + ms });
      return nextId++;
    },
    clearTimeout: (id) => pending.delete(id),
    advance: (ms) => {
      now += ms;
      for (const [id, t] of [...pending]) {
        if (t.at <= now) {
          pending.delete(id);
          t.fn();
        }
      }
    },
  };
}

test('preview fires once after the delay on a steady focus', () => {
  const timers = fakeTimers();
  const fired = [];
  const preview = createFocusPreview((k) => fired.push(k), 0, timers);
  preview.focus('a');
  timers.advance(PREVIEW_DELAY_MS - 1);
  assert.deepEqual(fired, []);
  timers.advance(1);
  assert.deepEqual(fired, ['a']);
  timers.advance(PREVIEW_DELAY_MS * 2);
  assert.deepEqual(fired, ['a']);
});

test('moving focus restarts the wait and cancel drops it', () => {
  const timers = fakeTimers();
  const fired = [];
  const preview = createFocusPreview((k) => fired.push(k), 1000, timers);
  preview.focus('a');
  timers.advance(900);
  preview.focus('b');
  timers.advance(900);
  assert.deepEqual(fired, []);
  timers.advance(100);
  assert.deepEqual(fired, ['b']);
  preview.focus('c');
  preview.cancel();
  timers.advance(5000);
  assert.deepEqual(fired, ['b']);
});

test('seed uses the item tmdb id for movies and the series for episodes', () => {
  const movie = { Type: 'Movie', Id: 'm', Name: 'M', ProviderIds: { Tmdb: '5' } };
  assert.deepEqual(tmdbSeed(movie), { tmdbId: '5', mediaType: 'movie', query: 'M' });
  const ep = { Type: 'Episode', Id: 'e', SeriesId: 's', SeriesName: 'S', ProviderIds: { Tmdb: '9' } };
  assert.equal(tmdbSeed(ep, null), null);
  assert.deepEqual(tmdbSeed(ep, { Name: 'Show', ProviderIds: { tmdb: 7 } }), { tmdbId: '7', mediaType: 'tv', query: 'Show' });
  assert.equal(tmdbSeed({ Type: 'Movie', Id: 'x' }), null);
  assert.equal(needsSeriesLookup(ep), true);
  assert.equal(needsSeriesLookup(movie), false);
});

test('suggestionSeed falls back to imdb id or title when tmdb id is missing and strips tmdb prefix', () => {
  assert.deepEqual(
    suggestionSeed({ Type: 'Movie', Id: 'm', Name: 'Whalefall', ProviderIds: { Tmdb: 'tmdb:1255833', Imdb: 'tt26470109' } }),
    { tmdbId: '1255833', imdbId: 'tt26470109', mediaType: 'movie', query: 'Whalefall' },
  );
  assert.deepEqual(
    suggestionSeed({ Type: 'Movie', Id: 'm', Name: 'Whalefall', ProviderIds: { Imdb: 'tt26470109' } }),
    { tmdbId: null, imdbId: 'tt26470109', mediaType: 'movie', query: 'Whalefall' },
  );
  assert.deepEqual(
    suggestionSeed({ Type: 'Movie', Id: 'm', Name: 'Whalefall' }),
    { tmdbId: null, imdbId: null, mediaType: 'movie', query: 'Whalefall' },
  );
  assert.deepEqual(
    suggestionSeed({ Type: 'Episode', Id: 'e', SeriesId: 's', SeriesName: 'Severance' }, null),
    { tmdbId: null, imdbId: null, mediaType: 'tv', query: 'Severance' },
  );
  assert.equal(suggestionSeed({ Type: 'Movie', Id: 'x' }), null);
});

test('reads only the similar row, keeping its order', () => {
  const answer = { Rows: [{ Kind: 'genre', Items: [{ Id: 'g' }] }, { Kind: 'similar', Items: [{ Id: 'a' }, { Id: 'b' }] }] };
  assert.deepEqual(similarRowItems(answer).map((i) => i.Id), ['a', 'b']);
  assert.deepEqual(similarRowItems({ Rows: [] }), []);
  assert.deepEqual(similarRowItems(null), []);
});

test('dedupes by tmdb id, keeps virtual titles and ignores the title itself by tmdb id', () => {
  const items = [
    { Id: 'v1', Type: 'Movie', ProviderIds: { Tmdb: '1' }, LocationType: 'Virtual' },
    { Id: 'lib1', Type: 'Movie', ProviderIds: { Tmdb: '1' } },
    { Id: 'tvx', Type: 'Series', ProviderIds: { Tmdb: '1' } },
    { Id: 'same', Type: 'Movie', ProviderIds: { Tmdb: '99' } },
  ];
  const picked = pickRecommendations(items, { Id: 'self', Type: 'Movie', ProviderIds: { Tmdb: '99' } });
  assert.deepEqual(picked.map((i) => i.Id), ['v1', 'tvx']);
});

const NOW = Date.parse('2026-06-01T00:00:00Z');
const daysAgo = (n) => new Date(NOW - n * 86400000).toISOString();

test('a movie is finished unless something follows', () => {
  assert.equal(isTitleFinished({ Type: 'Movie' }, null, false, NOW), true);
  assert.equal(isTitleFinished({ Type: 'Movie' }, null, true, NOW), false);
});

test('an episode of an Ended series without a next episode is finished', () => {
  const ep = { Type: 'Episode', PremiereDate: daysAgo(5) };
  assert.equal(isTitleFinished(ep, { Status: 'Ended' }, false, NOW), true);
  assert.equal(isTitleFinished(ep, { Status: 'ended' }, false, NOW), true);
  assert.equal(isTitleFinished(ep, { Status: 'Ended' }, true, NOW), false);
});

test('a Continuing series never counts, however old the episode', () => {
  const ep = { Type: 'Episode', PremiereDate: daysAgo(900) };
  assert.equal(isTitleFinished(ep, { Status: 'Continuing' }, false, NOW), false);
});

test('missing status falls back to the age of the episode', () => {
  assert.equal(isTitleFinished({ Type: 'Episode', PremiereDate: daysAgo(400) }, {}, false, NOW), true);
  assert.equal(isTitleFinished({ Type: 'Episode', PremiereDate: daysAgo(400) }, null, false, NOW), true);
  assert.equal(isTitleFinished({ Type: 'Episode', PremiereDate: daysAgo(30) }, {}, false, NOW), false);
  assert.equal(isTitleFinished({ Type: 'Episode' }, {}, false, NOW), false);
  assert.equal(isTitleFinished({ Type: 'Episode', PremiereDate: daysAgo(400) }, {}, true, NOW), false);
});

function preloaderDeps(overrides) {
  const calls = { recs: 0, warmed: [] };
  const deps = Object.assign({
    now: () => NOW,
    loadSeries: async () => ({ Status: 'Ended' }),
    loadRecs: async () => {
      calls.recs += 1;
      return Array.from({ length: 12 }, (_, i) => ({ Id: 'r' + i }));
    },
    warm: (items) => calls.warmed.push(...items),
  }, overrides);
  return { deps, calls };
}

test('preloader loads and warms the first posters for a finished show', async () => {
  const { deps, calls } = preloaderDeps();
  const loader = createRecsPreloader(deps);
  const items = await loader.start({ Type: 'Episode', SeriesId: 's' });
  assert.equal(items.length, 12);
  assert.equal(calls.warmed.length, 8);
});

test('preloader skips the recommendations call for a continuing series', async () => {
  const { deps, calls } = preloaderDeps({ loadSeries: async () => ({ Status: 'Continuing' }) });
  const items = await createRecsPreloader(deps).start({ Type: 'Episode', SeriesId: 's' });
  assert.deepEqual(items, []);
  assert.equal(calls.recs, 0);
});

test('preloader needs no series for a movie and stays silent on failures', async () => {
  const { deps, calls } = preloaderDeps({ loadSeries: async () => { throw new Error('x'); } });
  assert.equal((await createRecsPreloader(deps).start({ Type: 'Movie' })).length, 12);
  assert.equal(calls.recs, 1);
  const failing = preloaderDeps({ loadRecs: async () => { throw new Error('x'); } });
  assert.deepEqual(await createRecsPreloader(failing.deps).start({ Type: 'Movie' }), []);
});

test('invalidate drops the result of a pending load', async () => {
  const { deps, calls } = preloaderDeps();
  const loader = createRecsPreloader(deps);
  const pending = loader.start({ Type: 'Movie' });
  loader.invalidate();
  assert.deepEqual(await pending, []);
  assert.deepEqual(await loader.result(), []);
  assert.equal(calls.warmed.length, 0);
});
