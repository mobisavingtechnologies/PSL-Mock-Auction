import test from 'node:test';
import assert from 'node:assert/strict';
import { PLAYERS } from '../public/players.js';
import * as E from '../public/engine.js';

test('player data is clean', () => {
  assert.equal(new Set(PLAYERS.map((p) => p.name)).size, PLAYERS.length);
  for (const p of PLAYERS) { assert.ok('BWAFS'.includes(p.role) && [60, 110, 220, 420].includes(p.base) && p.value >= p.base && p.rating >= 60 && p.rating <= 95, p.name); }
});
test('bid rules', () => {
  const g = E.createGame('quick', [{ name: 'A', city: 'Lahore' }, { name: 'B', city: 'Karachi' }], 0);
  const base = E.nextPrice(g);
  assert.equal(E.bid(g, 0, 1, base), true);
  assert.equal(E.bid(g, 0, 2), false, 'cannot outbid yourself');
  assert.equal(E.bid(g, 1, 2, base), false, 'stale price refused');
  assert.equal(E.pass(g, 1, 3), true);
  assert.equal(E.bid(g, 1, 4), false, 'cannot bid after passing');
});
test('view hides computer limits and upcoming players', () => {
  const v = E.view(E.createGame('quick', [{ name: 'A', city: 'Lahore' }], 0), 0);
  assert.ok(!('queue' in v) && !('limits' in v.lot) && !('botAt' in v.lot));
});
test('saved game survives JSON', () => {
  const g = E.resume(JSON.parse(JSON.stringify(E.createGame('quick', [{ name: 'A', city: 'Lahore' }], 0))), 99999);
  assert.equal(E.tick(g, 99999), false);
});
