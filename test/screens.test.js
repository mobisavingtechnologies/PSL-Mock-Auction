// Opens the real screens and plays the end of an auction in every mode and language.
import test from 'node:test';
import assert from 'node:assert/strict';
import { page } from './fake-page.js';
import * as E from '../public/engine.js';
import { today, recordFor } from '../public/daily.js';

/** A saved game with only the last moment left to play. */
function almostOver(mode, daily) {
  let now = 1e6, before; const g = E.createGame(mode, [{ name: 'Bilal', club: 'QG' }], now);
  if (daily) g.daily = daily;
  if (g.phase === 'retain') E.retain(g, 0, [], now);
  while (g.phase !== 'over') { if (g.phase === 'pause') before = JSON.stringify(g); now += 300; if (Math.random() < 0.1) E.bid(g, 0, now); E.tick(g, now); }
  return JSON.parse(before);
}
const until = async (check, what) => { for (let i = 0; i < 80; i++) { if (check()) return; await new Promise((r) => setTimeout(r, 50)); } assert.fail(`never happened: ${what}`); };

const rest = () => new Promise((r) => setTimeout(r, 20));

const errors = []; console.error = (e) => errors.push(e); // the game catches its own errors and logs them, so look there too
let copy = 0;
for (const [mode, lang, daily] of [['quick', 'ru'], ['full', 'ur'], ['psl12', 'en'], ['quick', 'ur', today().number]]) {
  test(`${daily ? 'daily' : mode} auction reaches results and season: ${lang}`, async () => {
    errors.length = 0;
    const p = page({ lang, solo3: almostOver(mode, daily), sound: false });
    await import(`../public/app.js?${++copy}`);
    const { t } = await import('../public/i18n.js');
    assert.ok(p.find('.auction'), 'the saved auction opens');
    await until(() => p.find('.results'), 'results');
    await until(() => p.find('canvas'), 'squad card');
    assert.equal(!!p.find('.marks'), !!daily, 'daily marks only for the daily challenge');
    assert.equal(p.data.has('solo3'), false, 'the finished game is not saved');
    p.find('.team').click(); assert.ok(p.find('#sheet').open, 'a squad opens');
    p.root.querySelectorAll('.club-tabs')[0].children.at(-1).click(); assert.ok(p.find('#sheet').open && p.find('.group'), 'another squad, role by role');
    assert.ok(p.find('.story') && p.root.querySelectorAll('.bars').length, 'the story of the auction');
    assert.equal(p.root.querySelectorAll('.season-btn').length, 1);
    p.find('.season-btn').click(); assert.ok(p.find('.champ'), 'season opens');
    p.button(t('back')).click(); assert.ok(p.find('.final'), 'back to results');
    p.button(t('again')).click(); assert.ok(p.find(mode === 'psl12' ? '.retain' : '.auction'), 'a new game starts');
    p.find('#settings').click(); assert.ok(p.find('#sheet').open, 'settings open');
    const back = async () => { p.history.back(); await rest(); };
    await back(); assert.ok(!p.find('#sheet').open && !p.find('form'), 'Back closes settings, not the game');
    await back(); assert.ok(p.find('#sheet').open && !p.find('form'), 'Back asks before leaving');
    p.button(t('stay')).click(); await rest(); assert.ok(!p.find('form'), 'keep playing');
    p.find('#quit').click(); p.button(t('quit')); p.find('.danger').click(); await rest(); assert.ok(p.find('form'), 'home');
    p.find('#settings').click(); for (const k of ['players', 'about', 'privacy', 'feedback', 'guide']) { p.button(t(k)).click(); assert.ok(p.find('#sheet-title'), k); p.find('#settings').click(); }
    await back(); assert.ok(!p.find('#sheet').open && !p.history.left, 'Back closes a window on the home screen');
    await back(); assert.ok(p.history.left, 'Back on the home screen leaves the site');
    assert.deepEqual(errors, []);
  });
}
test('a first game shows the guide once, holds the auction, and keeps the choices', async () => {
  const p = page({ lang: 'en' });
  await import(`../public/app.js?${++copy}`);
  const { t } = await import('../public/i18n.js');
  await until(() => p.find('form'), 'home screen');
  const play = () => { const f = p.find('form'); f.onsubmit ? f.onsubmit({ preventDefault() {}, submitter: p.button(t('solo')) }) : p.button(t('solo')).click(); };
  play();
  assert.ok(p.find('.tips') && p.find('.auction'), 'guide over the auction');
  assert.equal(JSON.parse(p.data.get('guide')), true);
  p.button(t('guideGo')).click(); await rest();
  assert.equal(p.root.querySelectorAll('.rivals')[0].children.length, 3, 'three rivals in a quick game');
  p.find('#quit').click(); p.find('.danger').click(); await rest();
  play(); assert.ok(!p.find('#sheet').open, 'no guide the second time');
  p.find('#quit').click(); p.find('.danger').click();
});
test('a damaged saved game goes home instead of getting stuck', async () => {
  for (const solo3 of [{ teams: [] }, { teams: 5 }, { ...almostOver('quick'), last: null }, { ...almostOver('quick'), mode: 'gone' }, { ...almostOver('quick'), sets: null }]) {
    const p = page({ solo3 });
    await import(`../public/app.js?${++copy}`);
    await until(() => p.find('form'), 'home screen');
    assert.equal(p.data.has('solo3'), false);
  }
});
test('a daily record belongs only to its own daily game', () => {
  const rec = { number: 5, marks: '🟢' };
  assert.equal(recordFor({ daily: 5 }, rec), rec);
  for (const [g, r] of [[{}, null], [{}, rec], [{ daily: 5 }, null], [{ daily: 6 }, rec], [{}, {}]]) assert.equal(recordFor(g, r), null);
});
