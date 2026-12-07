// node --test tests/frontend/seasonalMerge.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeSeasonalItems } from '../../src/Jellio/Frontend/runtime/seasonalMerge.js';

const it = (Id, Name, extra) => Object.assign({ Id, Name, ProductionYear: 2000 }, extra);
const ids = (list) => list.map((i) => i.Id);

test('library first, virtual after', () => {
  const out = mergeSeasonalItems([it('a', 'A')], [it('v', 'V')], {}, 24);
  assert.deepEqual(ids(out), ['a', 'v']);
});

test('dedupes by id and by exclude set', () => {
  const out = mergeSeasonalItems([it('a', 'A')], [it('a', 'A2'), it('b', 'B')], { b: true }, 24);
  assert.deepEqual(ids(out), ['a']);
});

test('dedupes library and virtual twin by Tmdb id', () => {
  const lib = it('a', 'Elf', { ProviderIds: { Tmdb: '10' } });
  const virt = it('virt-10', 'Elf (virtual)', { ProviderIds: { Tmdb: '10' } });
  assert.deepEqual(ids(mergeSeasonalItems([lib], [virt], {}, 24)), ['a']);
});

test('filters played items', () => {
  const out = mergeSeasonalItems([it('a', 'A', { UserData: { Played: true } })], [it('v', 'V')], {}, 24);
  assert.deepEqual(ids(out), ['v']);
});

test('caps the result', () => {
  const lib = [1, 2, 3].map((n) => it('l' + n, 'L' + n));
  const virt = [1, 2, 3].map((n) => it('v' + n, 'V' + n));
  assert.deepEqual(ids(mergeSeasonalItems(lib, virt, {}, 4)), ['l1', 'l2', 'l3', 'v1']);
});

test('one source empty or failed', () => {
  assert.deepEqual(ids(mergeSeasonalItems([], [it('v', 'V')], {}, 24)), ['v']);
  assert.deepEqual(ids(mergeSeasonalItems([it('a', 'A')], undefined, {}, 24)), ['a']);
  assert.deepEqual(mergeSeasonalItems(null, null, {}, 24), []);
});
