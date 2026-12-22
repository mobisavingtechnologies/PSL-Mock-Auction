// Golden Bats, bidding wars, the dearest buys, and the player list behind them.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/engine.js';
import { PLAYERS } from '../public/players.js';
import { NAMES_UR } from '../public/names-ur.js';

const humans = ['QG', 'LQ', 'KK', 'PZ'].map((club) => ({ name: club, club }));
const open = () => { const g = E.createGame('quick', humans, 0, { seed: 7 }); E.tick(g, 1e5); assert.equal(g.phase, 'bidding'); return g; };
const sell = (g) => { E.tick(g, g.lot.endsAt); assert.equal(g.phase, 'pause'); };

test('six answers in a row between two teams is one bidding war', () => {
  const g = open();
  E.bid(g, 2, 1e5); for (let i = 0; i < E.WAR; i++) assert.ok(E.bid(g, i % 2, 1e5));
  sell(g); const s = E.story(g);
  assert.deepEqual(s.feud, { pair: [0, 1], n: 1 });
  assert.deepEqual(s.fighters.find((x) => x.i === 0), { i: 0, n: 1, rivals: [{ i: 1, n: 1 }] });
  assert.equal(s.fighters.find((x) => x.i === 2).n, 0);
  assert.equal(s.longest.bids, E.WAR); assert.equal(s.longest.team, 1);
});
test('five answers, or a third team cutting in, is not a war', () => {
  let g = open(); for (let i = 0; i < E.WAR - 1; i++) E.bid(g, i % 2, 1e5); sell(g); assert.equal(E.story(g).feud, null);
  g = open(); for (const i of [0, 1, 0, 1, 2, 0, 1, 0, 1, 2]) assert.ok(E.bid(g, i, 1e5)); sell(g); assert.equal(E.story(g).feud, null);
});
test('Golden Bats are counted, and so is a player won with one', () => {
  const g = open(); E.golden(g, 0, 1e5, E.goldenPrices(g)[0]); E.golden(g, 1, 1e5, E.goldenPrices(g)[0]); sell(g);
  const by = (i) => E.story(g).bats.find((x) => x.i === i);
  assert.deepEqual([by(0), by(1), by(2)], [{ i: 0, n: 1, hits: 0 }, { i: 1, n: 1, hits: 1 }, { i: 2, n: 0, hits: 0 }]);
});
test('a game saved before the story existed still works', () => {
  const g = open(); delete g.tale; assert.equal(E.story(g), null);
  E.bid(g, 0, 1e5); delete g.lot.wars; delete g.lot.run; delete g.tale; E.bid(g, 1, 1e5); sell(g); assert.ok(E.story(g));
});
test('friends in a room get the story too', () => { const g = open(); E.golden(g, 0, 1e5, E.goldenPrices(g)[0]); assert.deepEqual(E.story(JSON.parse(JSON.stringify(E.view(g, 1e5)))), E.story(g)); });
test('the dearest buys are hammer prices only, dearest first', () => {
  const g = open(); g.teams[0].squad = [{ id: 1, price: 900, kept: true }, { id: 2, price: 500 }, { id: 3, price: 60, auto: true }]; g.teams[1].squad = [4, 5, 6, 7, 8].map((id) => ({ id, price: id * 100 }));
  assert.deepEqual(E.dearestBuys(g).map((x) => [x.team, x.price]), [[1, 800], [1, 700], [1, 600], [0, 500], [1, 500]]);
});
test('a PSL 12 game saved with the old player list still fills every squad', () => {
  for (const stop of [20, 60, 90]) {
    let now = 0, g = E.createGame('psl12', humans.slice(0, 1), now, { seed: stop }); const old = (ids) => ids.filter((id) => !PLAYERS[id].wide);
    E.retain(g, 0, [], now);
    for (const t of g.teams) t.squad = t.squad.filter((s) => !PLAYERS[s.id].wide);
    g.queue = old(g.queue); for (const s of g.sets) s.ids = old(s.ids); g.sets = g.sets.filter((s) => s.ids.length); g.total = g.queue.length; g.set = -1; g.phase = 'pause'; g.resumeAt = 0;
    while (g.done < stop && g.round === 1) E.tick(g, now += 300);
    g = E.resume(JSON.parse(JSON.stringify(g)), now); const queued = g.queue.length; E.resume(g, now); assert.equal(g.queue.length, queued, 'only once');
    while (g.phase !== 'over') E.tick(g, now += 300);
    for (const t of g.teams) { assert.equal(t.squad.length, 18); assert.ok(E.overseasCount(t) <= 6 && t.purse >= 0); }
    assert.equal(new Set(g.teams.flatMap((t) => t.squad.map((s) => s.id))).size, 144);
  }
});
test('the player list is sound and big enough for PSL 12', () => {
  assert.equal(new Set(PLAYERS.map((p) => p.name)).size, PLAYERS.length);
  for (const p of PLAYERS) { assert.ok([60, 110, 220, 420].includes(p.base) && p.value >= p.base, p.name); assert.ok(NAMES_UR[p.name], `Urdu name: ${p.name}`); }
  const m = E.MODES.psl12, pool = PLAYERS.filter((p) => !p.psl12); assert.equal(m.squad, 18); assert.equal(m.overseas, 6);
  assert.ok(pool.filter((p) => p.country === 'PAK').length >= m.teams * (m.squad - m.overseas) + 15, 'enough local players');
  const price = (n) => PLAYERS.find((p) => p.name === n).value;
  assert.deepEqual(['Naseem Shah', 'Faheem Ashraf', 'Daryl Mitchell', 'Rishad Hossain', 'Rilee Rossouw', 'Sufiyan Muqeem', 'Azam Khan'].map(price), [865, 850, 805, 300, 555, 448, 365]);
  const g = E.createGame('quick', humans, 0); assert.ok(g.queue.every((id) => !PLAYERS[id].wide));
});
