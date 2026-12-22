import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as RU from '../public/lines.js';
import * as UR from '../public/lines-ur.js';
import * as EN from '../public/lines-en.js';
import { NAMES_UR } from '../public/names-ur.js';
import { TEXT, word } from '../public/i18n.js';
import { PLAYERS } from '../public/players.js';

const holes = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();
test('every screen text exists in all three languages with the same placeholders', () => {
  for (const [k, v] of Object.entries(TEXT)) { assert.equal(v.length, 3, k); assert.ok(v.every(Boolean), k); assert.equal(new Set(v.map(holes)).size, 1, k); }
});
test('every text the app asks for exists', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  for (const [, k] of app.matchAll(/\bt\('([\w-]+)'/g)) assert.ok(TEXT[k], k);
});
test('the auctioneer has the same lines to say in every language', () => {
  for (const L of [UR, EN]) {
    assert.deepEqual(Object.keys(L.LINES), Object.keys(RU.LINES)); assert.equal(L.TALK.length, RU.TALK.length); assert.equal(L.REACT.length, 8); assert.deepEqual(Object.keys(L.MATCH), Object.keys(RU.MATCH));
  }
  for (const L of [RU, UR, EN]) {
    for (const s of Object.values(L.LINES).flat()) assert.match(holes(s), /^((base|o|p|s|t|x),?)*$/, s);
    for (const s of Object.values(L.MATCH).flat()) assert.match(holes(s), /^([wlnprqk],?)*$/, s);
  }
});
test('every player has an Urdu name', () => { for (const p of PLAYERS) assert.match(NAMES_UR[p.name] ?? '', /^[\u0600-\u06ff ]+$/, p.name); });
