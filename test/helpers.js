import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/engine.js';
export function play(mode, human) {
  let now = 0;
  const g = E.createGame(mode, [{ name: 'Test', city: 'Lahore' }], now);
  let guard = 0;
  while (g.phase !== 'over') {
    assert.ok(++guard < 200000, 'auction never ended');
    now += 200;
    if (g.phase === 'bidding') human(g, now);
    E.tick(g, now);
    for (const t of g.teams) assert.ok(t.purse >= E.MIN_PRICE * E.slotsLeft(g, t), 'team cannot fill squad');
  }
  return { g, now };
}
export function check(g) {
  const m = E.MODES[g.mode], seen = new Set();
  assert.equal(g.teams.length, m.teams);
  for (const t of g.teams) {
    assert.equal(t.squad.length, m.squad);
    assert.ok(E.overseasCount(t) <= m.overseas);
    assert.equal(t.purse, m.purse - t.squad.reduce((s, x) => s + x.price, 0));
    assert.ok(t.purse >= 0);
    for (const { id } of t.squad) { assert.ok(!seen.has(id), 'player sold twice'); seen.add(id); }
  }
}
export const styles = {
  passer: (g, now) => E.pass(g, 0, now),
  greedy: (g, now) => E.bid(g, 0, now),
  idle: () => {},
  random: (g, now) => (Math.random() < 0.05 ? E.bid(g, 0, now) : Math.random() < 0.02 && E.pass(g, 0, now)),
};
export function suite(mode, names) {
  for (const name of names) test(`${mode} auction is legal and finishes: ${name}`, () => { for (let i = 0; i < 40; i++) check(play(mode, styles[name]).g); });
}
