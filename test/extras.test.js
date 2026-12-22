import test from 'node:test';
import assert from 'node:assert/strict';
import { PLAYERS } from '../public/players.js';
import { STATS } from '../public/stats.js';
import * as P12 from '../public/psl12.js';
import * as E from '../public/engine.js';
import { playSeason } from '../public/season.js';
import { today } from '../public/daily.js';

const me = [{ name: 'A', club: 'PZ' }];
function run(mode, options) { const g = E.createGame(mode, me, 0, options); for (let t = 0; g.phase !== 'over'; t += 200) E.tick(g, t); return g; }

test('PSL 12 lists use known players at the right franchise', () => {
  for (const [club, name] of Object.entries(P12.SIGNED)) assert.equal(PLAYERS.find((p) => p.name === name)?.club, club);
  for (const [club, names] of Object.entries(P12.RETAINED)) for (const n of names) assert.equal(PLAYERS.find((p) => p.name === n)?.club, club, n);
  for (const n of Object.keys(STATS)) assert.ok(PLAYERS.some((p) => p.name === n), n);
});
test('retentions follow the rules', () => {
  const g = E.createGame('psl12', me, 0), t = g.teams[0], options = E.canRetain(t);
  assert.equal(g.phase, 'retain'); assert.equal(t.purse, 5050 - 630); assert.equal(t.squad.length, 1);
  assert.equal(E.retainProblem(g, 0, options.slice(0, 7).map((p) => p.id)), 'many');
  assert.equal(E.retainProblem(g, 0, [options[0].id, options[0].id]), 'bad');
  assert.equal(E.retainProblem(g, 0, [PLAYERS.find((p) => p.club === 'LQ').id]), 'bad');
  assert.equal(E.retain(g, 0, [options[0].id], 5), true);
  assert.equal(g.phase, 'intro'); assert.equal(E.retain(g, 0, [options[1].id], 6), false);
  const kept = new Set(g.teams.flatMap((x) => x.squad.map((s) => s.id)));
  assert.ok(g.queue.every((id) => !kept.has(id) && !PLAYERS[id].psl12));
  for (const x of g.teams) assert.ok(x.squad.length <= P12.MAX_KEEP);
});
test('the same seed gives the same auction and season', () => {
  const a = run('quick', { seed: 42 }), b = run('quick', { seed: 42 }), c = run('quick', { seed: 43 });
  assert.deepEqual(a.teams, b.teams); assert.notDeepEqual(a.teams, c.teams);
  assert.deepEqual(playSeason(a), playSeason(b));
});
test('daily challenge changes at midnight in Pakistan', () => {
  const noon = Date.UTC(2026, 11, 22, 7);
  assert.equal(today(noon).number, 1); assert.deepEqual(today(noon), today(noon + 3600e3));
  assert.equal(today(Date.UTC(2026, 11, 22, 18, 59)).number, 1); assert.equal(today(Date.UTC(2026, 11, 22, 19, 0)).number, 2);
  assert.equal(new Set([0, 1, 2, 3, 4, 5, 6, 7].map((d) => today(noon + d * 864e5).club)).size, 8);
});
test('pause stops the clock and carries on where it left off', () => {
  const g = E.createGame('quick', me, 0); let t = 0; while (g.phase !== 'bidding') E.tick(g, (t += 100));
  const left = E.view(g, t).lot.left;
  assert.equal(E.pause(g, true, t), true); assert.equal(E.tick(g, t + 1e6), false);
  assert.equal(E.whyNot(g, 0), 'paused'); assert.equal(E.view(g, t + 1e6).lot.left, left);
  assert.equal(E.pause(g, false, t + 1e6), true); assert.equal(E.view(g, t + 1e6).lot.left, left);
});
test('season is consistent', () => {
  for (const mode of ['quick', 'full', 'psl12']) for (let i = 0; i < 25; i++) {
    const g = run(mode), s = playSeason(g), n = g.teams.length;
    assert.equal(s.matches.length, n === 4 ? 12 : 28);
    assert.equal(s.table.reduce((a, t) => a + t.w, 0), s.matches.length);
    for (const m of [...s.matches, ...s.knock]) {
      const chased = m.second.total > m.first.total;
      assert.equal(m.won, chased ? m.b : m.a); assert.ok(m.by > 0); assert.equal(m.unit, chased ? 'wickets' : 'runs');
      assert.ok(g.teams[m.won].squad.some((x) => x.id === m.star.batter));
    }
  }
});
