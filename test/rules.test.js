import test from 'node:test';
import assert from 'node:assert/strict';
import { PLAYERS } from '../public/players.js';
import * as E from '../public/engine.js';
import { CLUBS } from '../public/franchises.js';

/** A new game with the first player already on the block. */
const open = (mode, humans) => { const g = E.createGame(mode, humans, 0); while (g.phase !== 'bidding') E.tick(g, 1e5); return g; };

test('player data is clean', () => {
  assert.equal(new Set(PLAYERS.map((p) => p.name)).size, PLAYERS.length);
  for (const p of PLAYERS) { assert.ok('BWAFS'.includes(p.role) && [60, 110, 220, 420].includes(p.base) && CLUBS.includes(p.club) && p.value >= p.base && p.rating >= 60 && p.rating <= 95, p.name); }
});
test('bid rules', () => {
  const g = open('quick', [{ name: 'A', club: 'LQ' }, { name: 'B', club: 'KK' }]);
  const base = E.nextPrice(g);
  assert.equal(E.bid(g, 0, 1, base), true);
  assert.equal(E.bid(g, 0, 2), false, 'cannot outbid yourself');
  assert.equal(E.bid(g, 1, 2, base), false, 'stale price refused');
  assert.equal(E.pass(g, 1, 3), true);
  assert.equal(E.bid(g, 1, 4), false, 'cannot bid after passing');
});
test('view hides computer limits and upcoming players', () => {
  const v = E.view(open('quick', [{ name: 'A', club: 'LQ' }]), 0);
  assert.ok(!('queue' in v) && !('limits' in v.lot) && !('botAt' in v.lot));
});
test('saved game survives JSON', () => {
  const g = E.resume(JSON.parse(JSON.stringify(E.createGame('quick', [{ name: 'A', club: 'LQ' }], 0))), 99999);
  assert.equal(E.tick(g, 99999), false);
});
test('PSL 11 bid steps and the Golden Bat', () => {
  assert.deepEqual([60, 107.5, 110, 215, 220, 410, 420, 900].map(E.step), [2.5, 2.5, 5, 5, 10, 10, 15, 15]);
  const g = open('quick', [{ name: 'A', club: 'LQ' }, { name: 'B', club: 'KK' }]);
  const offers = E.goldenPrices(g), jump = offers[1];
  assert.equal(offers.length, 4);
  for (const bad of [NaN, Infinity, -5, null, E.nextPrice(g), jump + 1, 1e9]) assert.equal(E.golden(g, 0, 1, bad), false, String(bad));
  assert.ok(jump > E.nextPrice(g));
  assert.equal(E.golden(g, 0, 1, jump), true);
  assert.equal(g.lot.price, jump); assert.deepEqual(g.lot.history[0], [0, jump, 1]);
});
test('sets cover every player once, stars first', () => {
  for (const mode of ['quick', 'full']) {
    const g = E.createGame(mode, [{ name: 'A', club: 'LQ' }], 0), ids = g.sets.flatMap((s) => s.ids);
    assert.equal(g.phase, 'intro'); assert.equal(g.sets[0].name, 'Marquee');
    assert.equal(ids.length, g.total); assert.equal(new Set(ids).size, ids.length);
    if (mode === 'full') assert.equal(ids.length, PLAYERS.filter((p) => !p.psl12 && !p.wide).length);
  }
});
