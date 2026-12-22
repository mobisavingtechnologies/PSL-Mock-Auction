import { PLAYERS, CATEGORY } from './players.js';
import { FRANCHISES, CLUBS, crestShapes } from './franchises.js';
import { t, money, paid, dearest, word, role, country, teamName, teamShort, playerName, lines, setLang, getLang, LANGS } from './i18n.js';
import * as E from './engine.js';
import * as PSL12 from './psl12.js';
import { playSeason } from './season.js';
import { today, record, recordFor, streakNow, mark } from './daily.js';
import { squadCard, storyCard, leaders, timesOf } from './card.js';
import { VOICE } from './voice.js';
import { NAMES_UR } from './names-ur.js';

const $ = (s) => document.querySelector(s);
const app = $('#app');
const F = (club) => FRANCHISES[club];

/** Small element builder. Text always goes in as text, so names can never become HTML. */
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'club') paint(el, v);
    else if (k in el && k !== 'list') el[k] = v;
    else el.setAttribute(k, v);
  }
  el.append(...kids.flat().filter((x) => x !== null && x !== undefined && x !== false));
  return el;
}
/** Gives an element a franchise's colours. */
function paint(el, club) { for (const [name, k] of [['--main', 'main'], ['--fink', 'ink'], ['--alt', 'alt']]) club ? el.style.setProperty(name, F(club)[k]) : el.style.removeProperty(name); }
/** The game's own badge for a franchise, or official artwork if a file has been provided. */
function crest(club, size = 40) {
  const f = F(club);
  if (f.logo) return h('img', { src: `logos/${f.logo}`, alt: '', width: size, height: size, className: 'crest' });
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  const add = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text) e.textContent = text; svg.append(e); };
  svg.setAttribute('viewBox', '0 0 100 116'); svg.setAttribute('width', size * 0.862); svg.setAttribute('height', size); svg.setAttribute('class', 'crest'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('lang', 'en'); // on an Urdu page some phones draw Latin letters in a thin font
  for (const s of crestShapes(f)) add('path', { d: s.d, fill: s.fill, 'fill-opacity': s.opacity ?? 1 });
  add('text', { x: 50, y: 74, 'text-anchor': 'middle', 'font-size': 32, 'font-weight': 700, fill: f.ink, 'font-family': '"Barlow Semi Condensed", "Arial Narrow", sans-serif', direction: 'ltr' }, club);
  return svg;
}
/* Pictures for the five roles: a bat, stumps, a bat with a ball, a fast ball and a turning ball. */
const BALL = (x, y, r) => [`M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`, `M${x - r * 0.35} ${y - r * 0.9}q${r * 0.7} ${r * 0.9} 0 ${r * 1.8}M${x + r * 0.35} ${y - r * 0.9}q${-r * 0.7} ${r * 0.9} 0 ${r * 1.8}`];
const BAT = 'M37 5l6 6-9 9 2 2-18 18q-3 3-7 1l-4-4q-2-4 1-7l18-18 2 2z';
const ART = { B: [BAT], W: ['M13 14h4v29h-4zM22 14h4v29h-4zM31 14h4v29h-4zM13 7h10v4H13zM25 7h10v4H25z'], A: [BAT, ...BALL(36, 36, 8)], F: [...BALL(32, 24, 12), 'M3 15h13v3H3zM1 23h14v3H1zM3 31h13v3H3z'], S: [...BALL(24, 29, 12), 'M7 24A18 18 0 0 1 39 15', 'M42 6v13H29z'] };
function roleArt(kind, size = 44) {
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  for (const [k, v] of Object.entries({ viewBox: '0 0 48 48', width: size, height: size, 'aria-hidden': 'true', class: 'art' })) svg.setAttribute(k, v);
  for (const d of ART[kind]) { const p = document.createElementNS(NS, 'path'), line = /q-?[\d.]+ [\d.]+ 0 |A18/.test(d) && d !== BAT; p.setAttribute('d', d); p.setAttribute('class', line ? (d.includes('A18') ? 'arc' : 'seam') : 'solid'); svg.append(p); }
  return svg;
}
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** A short burst in the franchise's colours, for winning a player or a trophy. */
function confetti(place, club) {
  if (calm()) return;
  const f = F(club), box = h('div', { className: 'confetti', 'aria-hidden': 'true' }, Array.from({ length: 36 }, (_, i) => {
    const bit = h('i'), a = Math.random() * Math.PI * 2, r = 90 + Math.random() * 190;
    for (const [k, v] of [['--x', `${Math.cos(a) * r}px`], ['--y', `${Math.sin(a) * r - 60}px`], ['--turn', `${Math.random() * 900 - 450}deg`], ['--c', [f.alt, f.ink, '#a0f90e', '#f4c430'][i % 4]]]) bit.style.setProperty(k, v);
    return bit;
  }));
  place.append(box); setTimeout(() => box.remove(), 1700);
}
const P = (id) => PLAYERS[id], PN = (id) => playerName(PLAYERS[id]);
const sep = () => (getLang() === 'ur' ? '، ' : ', ');
const who = (team) => (team.bot ? t('computer') : team.name);
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } } };
/** This tab's seat in a friend room. Blocked storage must never stop someone playing or leaving. */
const seatStore = { get() { try { return JSON.parse(sessionStorage.getItem('seat')); } catch { return null; } }, set(v) { try { v ? sessionStorage.setItem('seat', JSON.stringify(v)) : sessionStorage.removeItem('seat'); } catch { /* private mode */ } } };
/** The time, but steady: it does not jump when the phone corrects its clock, which could otherwise hang a bid timer. */
const steady = () => performance.timeOrigin + performance.now();
const buzz = (ms) => { if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(ms); };

/* Sound: short synthesised knocks, so there are no files to load. */
let audio = null;
const soundOn = () => store.get('sound') !== false;
function tone(freq, length, { type = 'sine', volume = 0.15, delay = 0, drop = 1 } = {}) {
  if (!soundOn() || !navigator.userActivation?.hasBeenActive) return;
  try {
  audio ??= new AudioContext();
  if (audio.state !== 'running') audio.resume().catch(() => {}); // phones suspend sound after a call or a locked screen
  const t = audio.currentTime + delay, o = audio.createOscillator(), v = audio.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * drop, t + length);
  v.gain.setValueAtTime(volume, t); v.gain.exponentialRampToValueAtTime(0.001, t + length);
  o.connect(v).connect(audio.destination); o.start(t); o.stop(t + length);
  } catch { /* no sound is better than a stopped auction */ }
}
const sfx = {
  bid: () => tone(620, 0.09, { type: 'triangle', volume: 0.1 }),
  tick: () => tone(900, 0.05, { type: 'square', volume: 0.05 }),
  hammer: () => { tone(190, 0.16, { type: 'triangle', volume: 0.5, drop: 0.4 }); tone(170, 0.2, { type: 'triangle', volume: 0.4, drop: 0.4, delay: 0.17 }); },
  golden: () => [660, 880, 1320].forEach((f, i) => tone(f, 0.18, { type: 'triangle', volume: 0.16, delay: i * 0.07 })),
  win: () => [523, 659, 784].forEach((f, i) => tone(f, 0.25, { volume: 0.14, delay: 0.35 + i * 0.11 })),
};
/** Plays one of your own recordings for this moment, if there are any. Returns false when there are none. */
function voice(key) {
  const files = VOICE[key] ?? [];
  if (!files.length || !soundOn() || !navigator.userActivation?.hasBeenActive) return false;
  new Audio(`voice/${files[Math.floor(Math.random() * files.length)]}`).play().catch(() => {});
  return true;
}
let toastTimer;
function toast(text) { $('#toast').textContent = text; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('#toast').textContent = ''; }, 3500); }

/* Settings: language, theme (follows the system unless the person picks one) and sound. */
const darkQuery = matchMedia('(prefers-color-scheme: dark)');
function paintTheme() {
  const v = store.get('theme') ?? 'system';
  document.documentElement.dataset.theme = v === 'system' ? (darkQuery.matches ? 'dark' : 'light') : v;
}
darkQuery.addEventListener('change', paintTheme);
paintTheme();
/** A row of options where one is picked. options: [value, label] pairs. */
function segment(label, options, value, onpick, name = label) {
  return h('fieldset', { className: 'segment' }, h('legend', {}, label), h('div', { className: 'seg-row' }, options.map(([v, text]) => h('label', { className: 'choice' }, h('input', { type: 'radio', name, value: v, checked: v === value, onchange: () => onpick?.(v) }), h('span', {}, text)))));
}
function pickLang(l) {
  const was = mounted;
  store.set('lang', l); setLang(l); paintTop(); keepFont();
  mounted = null; seen = {};
  if (!session) home(); else if (was === 'season') season(); else if (session.game) render(); else if (session.room) lobby();
}
const langSegment = (after) => segment(t('language'), Object.entries(LANGS), getLang(), (l) => { pickLang(l); after?.(); }, 'lang');
function settings(focus) {
  const slide = document.startViewTransition && !calm();
  openSheet(h('h2', { id: 'sheet-title' }, t('settings')), h('div', { className: 'stack' }, langSegment(() => settings('lang')),
    segment(t('theme'), ['system', 'light', 'dark'].map((v) => [v, t(v)]), store.get('theme') ?? 'system', (v) => { store.set('theme', v); slide ? document.startViewTransition(paintTheme).ready.catch(() => {}) : paintTheme(); }),
    segment(t('sound'), [['on', t('on')], ['off', t('off')]], soundOn() ? 'on' : 'off', (v) => { store.set('sound', v === 'on'); sfx.bid(); }),
    h('div', { className: 'links' }, [['players', () => playersOrSets()], ['guide', () => guide()], ['about', about], ['privacy', privacy], ['feedback', feedback]].map(([k, go]) => h('button', { onclick: go }, t(k))))));
  if (focus) $(`#sheet input[name=${focus}]:checked`)?.focus();
}
$('#settings').onclick = () => settings();
/** Holds a solo auction while a page that needs reading is open, and returns the function that lets it go on. */
function holdGame() {
  if (!session?.solo || !session.game || session.game.phase === 'over' || session.game.frozen) return () => {};
  const mine = session; mine.act('pause', { on: true });
  return () => { if (session === mine) mine.act('pause', { on: false }); };
}
const title = (key) => h('h2', { id: 'sheet-title' }, t(key));
function guide() {
  store.set('guide', true);
  const tip = (n, ...art) => h('li', {}, h('span', { className: `tip-art tip${n}` }, ...art), h('div', {}, h('strong', {}, t(`tip${n}`)), h('p', { className: 'soft' }, t(`tip${n}Info`))));
  showSheet([title('guide'), h('ol', { className: 'tips' }, tip(1, '1·2·3'), tip(2, h('span', { className: 'num' }, money(2800))), tip(3, '🏏')), h('button', { className: 'primary wide', onclick: closeSheet }, t(session ? 'guideGo' : 'close'))], holdGame());
}
const REPO = 'https://github.com/mobisavingtechnologies/PSL-Mock-Auction', out = (href, text) => h('a', { href, rel: 'noopener', target: '_blank' }, text);
const about = () => openSheet(title('about'), h('div', { className: 'stack' }, h('p', {}, t('foot')), h('p', {}, t('credit'), ' ', out('https://cricsheet.org', 'Cricsheet'), ' (', out('https://opendatacommons.org/licenses/by/1-0/', 'ODC-BY'), ')'), h('p', {}, t('fonts'))));
const privacy = () => openSheet(title('privacy'), h('div', { className: 'stack' }, [1, 2, 3, 4].map((n) => h('p', {}, t(`priv${n}`)))));
const feedback = () => openSheet(title('feedback'), h('div', { className: 'stack' }, h('p', {}, t('feedInfo')), h('p', {}, out(`${REPO}/issues/new`, t('feedGo')))));
/** The Urdu font is a separate download, so only fetch it, and keep it for offline play, when Urdu is in use. */
async function keepFont() {
  if (getLang() !== 'ur' || !window.caches) return;
  try { const c = await caches.open('urdu-font'); if (!await c.match('/nastaliq-v23.woff2')) await c.add('/nastaliq-v23.woff2'); } catch { /* offline or full: the phone's own Urdu font is used */ }
}
function paintTop() { $('#settings').textContent = t('settings'); $('#quit').textContent = t('quit'); }

/* ---------- Auctioneer ---------- */
/** Picks what the auctioneer says now. stage: '', 'quiet', 'aik', 'do' or 'teen'. */
function say(g, stage = '') {
  const paused = g.phase === 'pause', src = paused ? g.last : g.lot, p = src && P(src.id), ti = paused ? src.team : src?.leader ?? null;
  let key;
  if (g.phase === 'intro') key = g.round === 2 ? 'setLast' : g.set === 0 ? 'setMarquee' : 'set';
  else if (paused) key = ti === null ? 'unsold' : src.price < p.value * 0.6 ? 'cheap' : src.price >= 220 && src.price > p.value * 1.3 ? 'dear' : ti === session.me ? 'soldMine' : 'sold';
  else if (stage) key = stage;
  else if (ti === null) key = g.round === 2 ? 'second' : g.set === 0 ? 'openStar' : p.base === 60 && p.country === 'PAK' ? 'openLocal' : 'open' + p.role;
  else {
    const h4 = g.lot.history.slice(0, 4).map((x) => x[0]);
    const duel = h4.length === 4 && h4[0] === h4[2] && h4[1] === h4[3];
    key = g.lot.jumped ? 'jump' : g.lot.bids === 1 ? 'first' : ti === session.me && g.seq % 2 ? 'mine' : src.price >= 220 && src.price > p.value * 1.3 ? 'over' : duel && g.seq % 3 ? 'duel' : g.lot.bids > 12 && g.seq % 2 ? 'hot' : 'bid';
  }
  const rival = g.lot?.history[1]?.[0], team = (i) => (i === null || i === undefined ? '' : teamShort(g.teams[i].club));
  // The player number is mixed in so neighbouring lots do not repeat the same line.
  const set = lines().LINES[key], line = set[(g.seq + (src?.id ?? 0) * 3) % set.length];
  const words = { p: p && playerName(p), t: team(ti), o: team(rival), x: src && money(src.price), base: money(g.lot?.base ?? p?.base ?? 60), s: word(g.sets[g.set]?.name ?? '') };
  return line.replace(/\{(\w+)\}/g, (_, k) => words[k] ?? '');
}

/* ---------- Sessions: the same screens run on a local game or a room ---------- */
let session = null; // { game, me, act(type), leave(), again() }
let deadline = 0, soloTimer = 0;

function show(game) {
  session.game = game;
  deadline = performance.now() + (game.lot?.left ?? game.left ?? 0);
  if (game.phase === 'over' && game.daily && session.solo) {
    const table = E.standings(game), place = table.findIndex((x) => x.i === 0), me = game.teams[0];
    store.set('daily', record(store.get('daily'), { number: game.daily, score: table[place].score.toFixed(1), club: me.club, place: place + 1, teams: table.length, marks: me.squad.map((s) => mark(s, P(s.id).worth)).join('') }));
  }
  render();
}
let shownEnd = null;
function render() { const { phase } = session.game; if (phase === 'over') {
  // A friend leaving also sends an update; it must not close the season page or scroll the results to the top.
  if (!(['results', 'season'].includes(mounted) && shownEnd === session.game.seasonSeed)) results();
} else if (phase === 'retain') retentions(); else auction(); }
function startSolo(mode, human, saved, options = {}) {
  const g = saved ? E.resume(saved, steady()) : E.createGame(mode, [human], steady(), options);
  if (g.phase === 'retain' && g.frozen) E.pause(g, false, steady()); // that screen has no Continue button
  if (options.daily) g.daily = options.daily;
  const push = () => { store.set('solo3', g.phase === 'over' ? null : g); show(E.view(g, steady())); };
  session = { solo: true, me: 0,
    act(type, x) {
      const now = steady();
      const ok = type === 'retain' ? E.retain(g, 0, x.ids, now) : type === 'pause' ? E.pause(g, x.on, now) : type === 'pass' ? E.pass(g, 0, now) : type === 'golden' ? E.golden(g, 0, now, x.price) : E.bid(g, 0, now);
      if (ok) push();
    },
    leave() { clearInterval(soloTimer); store.set('solo3', null); },
    again: () => (g.daily ? startDaily(g.teams[0].name) : startSolo(g.mode, { name: g.teams[0].name, club: g.teams[0].club }, null, { pace: g.pace })) };
  clearInterval(soloTimer);
  mounted = null; push(); if (!saved && !store.get('guide')) guide(); // before the timer, so a damaged saved game fails once and not ten times a second
  soloTimer = setInterval(() => {
    try { if (E.tick(g, steady())) { push(); if (g.phase === 'over') clearInterval(soloTimer); } }
    catch (e) { console.error(e); dropGame(); toast(t('oops')); }
  }, 100);
}
/** Gives up on a game that cannot continue and goes back to the start. */
function dropGame() { clearInterval(soloTimer); store.set('solo3', null); session = null; $('#sheet').close(); home(); }
/* A solo auction waits while the phone is locked or another app is open, so no players are missed. */
document.addEventListener('visibilitychange', () => {
  const g = session?.solo && session.game;
  if (!g || g.phase === 'over') return;
  if (document.hidden) session.act('pause', { on: true });
  else if (g.phase === 'retain') session.act('pause', { on: false });
});
function startDaily(name) { const d = today(); startSolo('quick', { name, club: d.club }, null, { seed: d.seed, daily: d.number }); }

const ERRORS = ['no-room', 'no-seat', 'started', 'room-full', 'club-taken', 'slow-down', 'busy'];
async function api(path, body) {
  let res;
  try { res = await fetch(`api/${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); }
  catch { throw new Error(t('offline')); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(t(data.error === 'name' ? 'needName' : ERRORS.includes(data.error) ? data.error : 'oops')), { taken: data.taken });
  return data;
}
function enterRoom(seat) {
  seatStore.set(seat);
  history.replaceState(null, '', './');
  let stream, lost = false, retry = 0;
  // Free hosts sleep when no requests arrive, and an open stream may not count as one.
  const awake = setInterval(() => { if (session !== mine) return clearInterval(awake); api('act', { ...seat, type: 'check' }).catch(() => {}); }, 4 * 60e3);
  const act = (type, x) => api('act', { ...seat, ...x, type: type === 'golden' ? 'bid' : type, golden: type === 'golden', price: type === 'bid' ? E.nextPrice(session.game) : x?.price })
    .then((r) => { if (!r.ok && (type === 'bid' || type === 'golden')) toast(t('tooLate')); }).catch((e) => toast(e.message));
  session = { me: 0, act, leave() { clearTimeout(retry); stream.close(); seatStore.set(null); api('act', { ...seat, type: 'leave' }).catch(() => {}); }, again: () => act('start') };
  const mine = session;
  const onmessage = (e) => {
    if (session !== mine) return;
    if (lost) { lost = false; toast(t('found')); }
    const m = JSON.parse(e.data);
    session.me = m.me; session.room = m.room;
    if (m.game) show(m.game); else lobby();
  };
  const onerror = () => {
    if (session !== mine) return;
    if (!lost) { lost = true; toast(t('lost')); }
    // The browser retries by itself unless the stream is closed. Only the server may say the seat is gone:
    // a page reload or a weak signal also ends up here.
    if (stream.readyState === EventSource.CLOSED) { clearTimeout(retry); retry = setTimeout(reconnect, 1500); }
  };
  async function reconnect() {
    const status = await fetch('api/act', { method: 'POST', body: JSON.stringify({ ...seat, type: 'check' }) }).then((r) => r.status).catch(() => 0);
    if (session !== mine) return;
    if (status === 404 || status === 403) { seatStore.set(null); session = null; home(); toast(t('closed')); }
    else if (status === 200) connect();
    else retry = setTimeout(reconnect, 3000);
  }
  function connect() {
    stream = new EventSource(`api/stream?code=${encodeURIComponent(seat.code)}&token=${encodeURIComponent(seat.token)}`);
    stream.addEventListener('react', (e) => { if (session === mine) reaction(JSON.parse(e.data)); }); stream.onmessage = onmessage; stream.onerror = onerror;
  }
  connect();
}

/* ---------- Screens ---------- */
let mounted = null, ui = null, seen = {};
function mount(name, ...nodes) {
  if (mounted === name) return false;
  mounted = name; app.replaceChildren(...nodes);
  $('#quit').hidden = name === 'home';
  if (name === 'home') dropBack(); else catchBack();
  scrollTo(0, 0);
  return true;
}
function goHome() { session?.leave(); session = null; home(); }
/** Leaving an auction loses the team, so ask first. Anywhere else there is nothing to lose. */
function leave() {
  if (!['auction', 'retain'].includes(mounted)) return goHome();
  const go = holdGame();
  showSheet([title('quitTitle'), h('p', { className: 'soft' }, t('quitInfo')), h('div', { className: 'stack ask' }, h('button', { className: 'primary', onclick: closeSheet }, t('stay')), h('button', { className: 'danger', onclick: () => { closeSheet(); goHome(); } }, t('quit')))], go);
}
$('#quit').onclick = leave;

/* The phone's Back button. One extra history step is kept while there is something to go back from, so Back
   closes the open window, or goes up one screen, instead of throwing the player out of the game. */
let caught = !!history.state?.back, dropping = false;
function catchBack() { if (!caught && !dropping) { caught = true; history.pushState({ back: 1 }, ''); } }
function dropBack() { if (caught) { caught = false; dropping = true; history.back(); } }
const away = () => mounted !== 'home' || $('#sheet').open;
addEventListener('popstate', () => {
  if (dropping) { dropping = false; if (away()) catchBack(); return; }
  caught = false;
  if ($('#sheet').open) { if (mounted !== 'home') catchBack(); closeSheet(); }
  else if (mounted === 'season') { results(); }
  else if (['auction', 'retain'].includes(mounted)) { catchBack(); leave(); }
  else if (mounted !== 'home') goHome();
});

/* Installing on a phone. Android and desktop browsers offer a prompt; on an iPhone the person does it from the Share menu. */
let installPrompt = null;
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function installRow() {
  const row = h('section', { className: 'card install' }, h('img', { src: 'icon-192.png', alt: '', width: 48, height: 48 }), h('div', { className: 'grow' }, h('h2', {}, t('install')), h('p', { className: 'soft small' }, t('installInfo'))),
    h('button', { type: 'button', className: 'tonal', onclick: async () => {
      if (!installPrompt) return openSheet(h('h2', { id: 'sheet-title' }, t('install')), h('ol', { className: 'steps' }, ['ios1', 'ios2', 'ios3'].map((k) => h('li', {}, t(k)))));
      const p = installPrompt; installPrompt = null; showInstall(); await p.prompt().catch(() => {});
    } }, t('installDo')));
  showInstall = () => { row.hidden = installed() || !(installPrompt || isApple); }; showInstall();
  return row;
}
let showInstall = () => {}, showFriends = () => {};
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installPrompt = e; showInstall(); });
addEventListener('appinstalled', () => { installPrompt = null; showInstall(); });
navigator.serviceWorker?.register('sw.js').catch(() => {}); // blocked in some private windows; the game works without it

/** Is there a server that runs friend rooms? null means we do not know yet. */
let online = null;
const askLang = store.get('lang') === null; // after the first visit the language is only in Settings
async function checkOnline() {
  online = await fetch('api/health').then((r) => r.ok && r.json()).then((d) => !!d?.rooms).catch(() => false);
  showFriends();
}
addEventListener('online', checkOnline); addEventListener('offline', () => { online = false; showFriends(); });
function home() {
  mounted = null;
  const saved = store.get('me') ?? {};
  const invite = (new URLSearchParams(location.search).get('room') ?? '').slice(0, 5).toUpperCase();
  const row = (key, open, ...kids) => { const now = h('span', { className: 'now' }), d = h('details', { className: 'pick', open }, h('summary', {}, h('span', { className: 'grow' }, h('span', { className: 'soft small block' }, t(key)), now), h('span', { className: 'more', 'aria-hidden': 'true' }, t('change'))), ...kids); return [d, now]; };
  const name = h('input', { maxLength: 18, autocomplete: 'nickname', value: saved.name ?? '', placeholder: t('nameHint'), oninput: () => store.set('me', { ...store.get('me'), name: name.value }) });
  const code = h('input', { maxLength: 5, value: invite, autocomplete: 'off', placeholder: 'ABCDE', dir: 'ltr', lang: 'en' });
  const radio = (group, value, checked, ...label) => h('label', { className: 'choice' }, h('input', { type: 'radio', name: group, value, checked }), h('span', {}, ...label));
  const club = CLUBS.includes(saved.club) ? saved.club : CLUBS[Math.floor(Math.random() * CLUBS.length)], mode = E.MODES[saved.mode] ? saved.mode : 'quick';
  const [teamRowEl, teamNow] = row('team', false, h('fieldset', { className: 'clubs', 'aria-label': t('team') }, h('div', { className: 'choices' }, CLUBS.map((c) => { const el = radio('club', c, c === club, crest(c, 44), teamName(c)); paint(el, c); return el; }))));
  const [modeRowEl, modeNow] = row('mode', false, h('fieldset', { className: 'modes', 'aria-label': t('mode') }, h('div', { className: 'choices' }, ['quick', 'full', 'psl12'].map((m) => radio('mode', m, m === mode, h('strong', {}, t(m)), h('small', {}, t(`${m}Info`)))))),
    segment(t('pace'), ['fast', 'normal', 'slow'].map((v) => [v, t(v)]), saved.pace ?? 'normal', null, 'pace'));
  modeRowEl.hidden = !!invite; teamRowEl.classList.add('team-pick');
  const form = h('form', { className: 'card form' }, h('label', { className: 'field' }, t('name'), name), teamRowEl, modeRowEl);
  const picked = (group) => [...form.querySelectorAll(`input[name=${group}]`)].find((x) => x.checked)?.value;
  /** Shows the current choices on the closed rows. */
  const showPicks = () => { const c = picked('club'); paint(teamRowEl, c); teamNow.replaceChildren(crest(c, 40), h('strong', {}, teamName(c))); modeNow.replaceChildren(h('strong', {}, t(picked('mode'))), ` · ${t(picked('pace') ?? 'normal')}`); };
  form.onchange = showPicks; showPicks();
  // A tap picks and closes; arrow keys only move, so the list stays open for them.
  form.onclick = (e) => { if (e.detail && e.target.name === 'club') teamRowEl.open = false; };
  const read = (solo) => {
    const me = { name: name.value.trim(), club: picked('club'), mode: picked('mode'), pace: picked('pace') ?? 'normal' };
    if (!me.name && !solo) { toast(t('needName')); name.focus(); return null; }
    store.set('me', me);
    return me;
  };
  const go = (path, extra) => async (e) => {
    const me = read(); if (!me) return;
    const btn = e.currentTarget; btn.disabled = true;
    try {
      const seat = await api(path, { ...me, ...extra?.() });
      if (btn.isConnected) enterRoom(seat);
      else api('act', { ...seat, type: 'leave' }).catch(() => {}); // they moved on while this was loading
    } catch (err) {
      btn.disabled = false;
      if (!err.taken) return toast(err.message);
      const teams = [...form.querySelectorAll('input[name=club]')];
      for (const c of teams) c.disabled = err.taken.includes(c.value);
      const free = teams.find((c) => !c.disabled);
      if (!free) return toast(err.message);
      free.checked = true; showPicks(); teamRowEl.open = true;
      toast(t('takenTry', { a: teamName(me.club), b: teamName(free.value) }));
    }
  };
  const join = h('button', { type: 'button', className: invite ? 'primary' : 'tonal', onclick: go('join', () => ({ code: code.value })) }, t('join'));
  const solo = h('button', { type: 'submit', className: invite ? 'tonal' : 'primary big-play' }, t('solo'));
  form.onsubmit = (e) => { e.preventDefault(); if (invite && online) return join.click(); const me = read(true); startSolo(me.mode, { name: me.name || t('You'), club: me.club }, null, { pace: me.pace }); };
  const joinRow = h('div', { className: 'join' }, h('label', { className: 'field' }, t('code'), code), join);
  const needNet = h('p', { className: 'soft small' }, t('needNet'));
  const friends = h('div', { className: 'stack' }, invite ? joinRow : [h('button', { type: 'button', className: 'tonal', onclick: go('create') }, t('create')), joinRow]);
  form.append(h('div', { className: 'stack' }, invite ? [friends, needNet, solo] : [solo, h('details', { className: 'pick friends' }, h('summary', {}, h('strong', { className: 'grow' }, t('friends')), h('span', { className: 'more', 'aria-hidden': 'true' })), h('div', { className: 'stack' }, friends, needNet))]));
  showFriends = () => { friends.hidden = !online; needNet.hidden = online !== false; }; showFriends();
  const d = today(), last = store.get('daily'), done = last?.number === d.number ? last : null, streak = streakNow(last, d.number);
  const daily = h('section', { className: 'daily', club: d.club }, crest(d.club, 72), h('div', { className: 'grow' }, h('h2', {}, t('daily', { n: d.number })), h('p', {}, done ? t('dailyDone', { n: done.score }) : t('dailyInfo', { t: teamName(d.club) })),
      streak ? h('p', { className: 'streak' }, `🔥 ${t('streak', { n: streak })}${done ? '' : ` ${t('keepStreak')}`}`) : null),
    done?.marks ? h('button', { type: 'button', onclick: () => shareDaily(done) }, t('shareDaily')) : null,
    h('button', { type: 'button', className: done?.marks ? 'second' : '', onclick: () => startDaily(name.value.trim() || t('You')) }, t(done ? 'dailyAgain' : 'dailyPlay')));
  const list = h('button', { type: 'button', className: 'tonal wide players-btn', onclick: () => playersSheet(picked('mode')) }, t('players'));
  mount('home', h('div', { className: 'home enter' }, askLang ? langSegment(() => $('input[name=lang]:checked')?.focus()) : null,
    h('div', {}, h('h1', {}, t('title')), h('p', { className: 'lead' }, invite ? t('invited', { code: invite }) : t('lead'))),
    invite ? [form, list] : new URLSearchParams(location.search).has('daily') ? [daily, form, list] : [form, list, daily],
    installRow(),
    h('div', { className: 'soft small foot' }, h('p', {}, t('foot')), h('p', {}, t('credit'), ' ', h('a', { href: 'https://cricsheet.org', rel: 'noopener', target: '_blank' }, 'Cricsheet'), ' (', h('a', { href: 'https://opendatacommons.org/licenses/by/1-0/', rel: 'noopener', target: '_blank' }, 'ODC-BY'), ')'))));
}

const share = async (text, url) => {
  try { if (navigator.share) return await navigator.share({ text, url }); await navigator.clipboard.writeText(url ? `${text} ${url}` : text); toast(t('copied')); }
  catch (e) { if (e.name !== 'AbortError') toast(t('noShare')); }
};
/** The first try of the day as a short message for a group chat. */
const shareDaily = (r) => share([`Aik Do Teen: ${t('daily', { n: r.number })}`, `${teamName(r.club)}: ${r.score} (${t('dailyPlace', { a: r.place, b: r.teams })})`, r.marks, r.streak > 1 && `🔥 ${t('streak', { n: r.streak })}`, t('beatMe')].filter(Boolean).join('\n'), `${location.origin}${location.pathname}?daily`);
function lobby() {
  const r = session.room, host = session.me === 0, y = mounted === 'lobby' ? scrollY : 0;
  mounted = null;
  mount('lobby', h('div', { className: 'home' },
    h('div', {}, h('h1', {}, t('invite')), h('p', { className: 'lead' }, t('sendCode')), h('p', { className: 'code', dir: 'ltr', lang: 'en' }, r.code)),
    h('button', { className: 'tonal', onclick: () => share(t('inviteText', { code: r.code }), `${location.origin}${location.pathname}?room=${r.code}`) }, t('shareLink')),
    h('div', { className: 'card' }, h('p', { className: 'soft' }, `${t(r.mode)}. ${t('pace')}: ${t(r.pace)}`), h('ul', { className: 'list' }, r.seats.map((s, i) => h('li', {}, crest(s.club, 40), h('span', { className: 'grow' }, h('strong', {}, s.name), i === session.me ? ` (${t('you')})` : ''), h('span', { className: 'soft' }, s.online ? teamName(s.club) : t('away'))))),
      h('p', { className: 'soft small' }, t('seats', { a: r.seats.length, b: r.max }))),
    host ? h('button', { className: 'primary', onclick: () => session.act('start') }, t('start')) : h('p', { className: 'soft' }, t('waitHost', { name: r.seats[0].name }))));
  if (y) scrollTo(0, y);
}

/* PSL 12: choose who to keep before the auction. */
function retentions() {
  const g = session.game, me = g.teams[session.me];
  if (mounted === 'retain' && seen.ready === me.ready) return;
  mounted = null; seen = { ready: me.ready }; ui = {};
  const picked = new Set(), locked = me.squad.length;
  const row = (id, end, note) => [h('span', { className: 'grow' }, h('strong', {}, PN(id)), h('span', { className: 'soft small block' }, note ?? `${role(P(id))}${sep()}${t('rating')} ${P(id).rating}`)), h('span', { className: 'num' }, end)];
  const send = h('button', { className: 'primary', onclick: () => session.act('retain', { ids: [...picked] }) }), purse = h('span', { className: 'num' }), count = h('span', { className: 'num' });
  ui.time = h('span', { className: 'num' });
  const update = () => {
    const ids = [...picked], problem = E.retainProblem(g, session.me, ids), cost = ids.reduce((s, id) => s + P(id).value, 0);
    purse.textContent = t('purse', { x: money(me.purse - cost) }); count.textContent = `${locked + ids.length}/${PSL12.MAX_KEEP}`;
    send.disabled = !!problem; send.textContent = problem === 'many' ? t('many', { n: PSL12.MAX_KEEP }) : problem === 'overseas' ? t('noOverseas', { n: E.MODES[g.mode].overseas }) : problem ? t('tooDear') : t('keep', { n: locked + ids.length });
  };
  const options = E.canRetain(me).map((p) => h('li', {}, h('label', { className: 'keep' }, h('input', { type: 'checkbox', onchange: (e) => { e.target.checked ? picked.add(p.id) : picked.delete(p.id); update(); } }), row(p.id, money(p.value)))));
  mount('retain', h('div', { className: 'home retain enter-kids' },
    h('div', { className: 'mine-head' }, crest(me.club, 72), h('div', {}, h('h1', {}, t('retainTitle')), h('p', { className: 'soft' }, t('retainLead', { t: teamName(me.club), n: PSL12.MAX_KEEP })))),
    h('section', { className: 'card' }, h('ul', { className: 'list' }, me.squad.map((s) => h('li', { className: 'locked' }, crest(me.club, 32), row(s.id, paid(s), E.isCaptain(g, me.club, s.id) ? t('captain') : t(s.extra ? 'extraSign' : P(s.id).psl12 ? 'signing' : PSL12.KEPT_SIGNING[me.club] === P(s.id).name ? 'keptSign' : 'announced')))), me.ready ? null : options), h('p', { className: 'soft small' }, t('retainNote', { d: PSL12.UPDATED }))),
    me.ready ? h('p', { className: 'lead' }, t('waitTeams'), ' ', ui.time) : h('div', { className: 'dock' }, h('div', { className: 'dock-info' }, purse, ui.time, count), h('div', { className: 'dock-btns' }, send))));
  update();
}

function auction() {
  const g = session.game, me = g.teams[session.me], m = E.MODES[g.mode];
  if (mounted !== 'auction') {
    ui = {}; seen = {};
    const el = (key, tag, className = '', extra = {}, ...kids) => (ui[key] = h(tag, { className, ...extra }, ...kids));
    const fact = (key, label) => h('div', {}, h('dt', {}, label), el(key, 'dd', 'num'));
    const act = (type, ms) => () => { buzz(ms); session.act(type); };
    mount('auction', h('div', { className: 'auction enter-kids' },
      h('div', { className: 'main-col' },
        el('rivals', 'div', 'rivals', { role: 'group', 'aria-label': t('rivals') }),
        el('intro', 'section', 'card intro', { hidden: true }, el('introNo', 'p', 'num'), el('introName', 'h1'), el('introLine', 'p', 'lead'), el('introList', 'ul', 'names')),
        el('lot', 'section', 'card lot', { 'aria-label': t('now') },
          h('div', { className: 'lot-main' },
            h('div', { className: 'meta' }, el('set', 'button', 'set-chip', { onclick: setsSheet }), el('count', 'span', 'num'), session.me === 0 ? el('hold', 'button', 'text-btn', { onclick: () => session.act('pause', { on: true }) }, t('pause')) : null),
            h('div', { className: 'who' }, el('art', 'div', 'role-tile'), h('div', { className: 'grow' }, el('name', 'h1'), h('p', { className: 'soft' }, el('cat', 'span', 'tier'), ' ', el('role', 'span')))),
            h('dl', { className: 'facts' }, fact('base', t('base')), fact('was', t('was')), fact('team', t('wasTeam')), fact('rating', t('rating')), fact('form', t('form')))),
          el('stand', 'div', 'stand', {}, h('div', { className: 'stand-text' }, el('label', 'p'), el('price', 'p', 'price num'), el('leader', 'p', 'leader')), el('badge', 'div', 'badge'), el('call', 'p', 'call', { 'aria-hidden': 'true' })),
          h('div', { className: 'clock', 'aria-hidden': 'true' }, el('bar', 'i')),
          el('line', 'p', 'line'),
          h('div', { className: 'trail' }, el('history', 'div', 'chips'), el('talk', 'p', 'soft small')),
          el('hammer', 'div', 'hammer', { hidden: true })),
        el('frozen', 'section', 'card frozen', { hidden: true }, h('h2', {}, t('paused')), session.me === 0 ? h('button', { className: 'primary', onclick: () => session.act('pause', { on: false }) }, t('play')) : h('p', {}, t('waitHost', { name: g.teams[0].name }))),
        el('bubbles', 'div', 'bubbles', { 'aria-live': 'polite' }),
        session.solo ? null : h('div', { className: 'reacts', role: 'group', 'aria-label': t('react') }, lines().REACT.map((text, n) => h('button', { className: 'tonal', onclick: () => { buzz(8); session.act('react', { n }); } }, text))),
        el('live', 'p', 'sr', { 'aria-live': 'polite' })),
      h('aside', { className: 'side' },
        el('mine', 'section', 'card mine'),
        h('section', { className: 'card' }, h('h2', {}, t('franchises')), el('teams', 'div')),
        h('section', { className: 'card' }, h('h2', {}, t('justSold')), el('log', 'ul', 'list small'))),
      h('div', { className: 'dock' }, h('div', { className: 'dock-info' }, el('purse', 'span', 'num'), el('slots', 'span', 'num')),
        el('gold', 'div', 'gold-row', { hidden: true, role: 'group', 'aria-label': t('goldenPick') }),
        h('div', { className: 'dock-btns' }, el('pass', 'button', 'tonal', { textContent: t('pass'), onclick: act('pass', 8) }),
          el('jump', 'button', 'golden', { onclick: () => { buzz(8); seen.gold = !seen.gold; seen.offers = ''; auction(); if (seen.gold) ui.gold.querySelector('button')?.focus(); } }, h('span', { 'aria-hidden': 'true' }, '🏏'), h('small', {}, t('golden'))), el('bid', 'button', 'primary two', { onclick: act('bid', 15) })))));
  }
  const set = (k, v) => { if (ui[k].textContent !== v) ui[k].textContent = v; };
  const intro = g.phase === 'intro', paused = g.phase === 'pause';
  ui.intro.hidden = !intro; ui.lot.hidden = intro; ui.frozen.hidden = !g.frozen; if (ui.hold) ui.hold.hidden = !!g.frozen;
  if (intro && seen.set !== g.set) {
    seen.set = g.set;
    const s = g.sets[g.set];
    set('introNo', t('setNo', { a: g.set + 1, b: Math.max(g.sets.length, g.set + 1) })); set('introName', word(s.name)); set('introLine', say(g)); set('live', `${word(s.name)}. ${say(g)}`);
    if (g.set !== seen.said) { seen.said = g.set; voice('set'); }
    const star = [...s.ids].sort((a, b) => P(b).value - P(a).value);
    ui.introList.replaceChildren(...star.slice(0, 12).map((id) => h('li', {}, PN(id))), star.length > 12 ? h('li', { className: 'soft' }, t('more', { n: star.length - 12 })) : '');
  }
  if (!intro) {
    const src = paused ? { ...g.last, leader: g.last.team } : g.lot, p = P(src.id), led = src.leader !== null, lead = led ? g.teams[src.leader] : null;
    set('set', t('setIs', { n: g.set + 1, s: word(g.sets[g.set].name) })); set('count', t('playerNo', { a: g.done, b: g.total }));
    set('name', playerName(p)); set('role', `${role(p)}${sep()}${country(p)}${p.country === 'PAK' ? '' : ` (${t('overseas')})`}`);
    if (seen.art !== p.id) { seen.art = p.id; ui.art.className = `role-tile t${p.base}`; ui.art.replaceChildren(roleArt(p.role)); ui.cat.className = `tier t${p.base}`; }
    set('cat', word(CATEGORY[p.base])); const form = formText(p); set('form', form); ui.form.parentNode.hidden = !form; ui.was.parentNode.hidden = !p.priced; set('base', money(g.lot.base)); set('was', money(p.value)); set('team', teamShort(p.club)); set('rating', String(p.rating));
    const up = led && !paused && g.lot.jumped; ui.stand.classList.toggle('raised', up);
    set('label', up ? `🏏 ${t('goldenUp')}` : led ? t('now') : t('opening')); set('price', money(led ? src.price : g.lot.base));
    set('leader', !led ? t('noBid') : src.leader === session.me ? t('ahead') : `${teamName(lead.club)}${lead.bot ? '' : ` (${lead.name})`}`);
    const club = lead?.club ?? '';
    if (seen.club !== club) { seen.club = club; paint(ui.stand, club); ui.stand.classList.toggle('led', led); ui.badge.replaceChildren(club ? crest(club, 84) : ''); }
    const key = `${src.id} ${led ? src.price : 0}`;
    if (seen.price !== key) {
      seen.price = key; ui.price.classList.remove('bump'); void ui.price.offsetWidth; ui.price.classList.add('bump');
      if (led && !paused) up ? sfx.golden() : sfx.bid();
      ui.history.replaceChildren(...g.lot.history.map(([i, x, up], n) => { const c = h('span', { className: 'chip num' }, `${up ? '🏏 ' : ''}${g.teams[i].club} ${money(x)}`); paint(c, g.teams[i].club); if (n) c.classList.add('old'); return c; }));
      const out = g.lot.history[1];
      set('talk', out && !paused && g.seq % 2 ? `${teamShort(g.teams[out[0]].club)}: "${out[0] === session.me ? t('yourTurn') : lines().TALK[(g.seq + src.id) % lines().TALK.length]}"` : '');
    }
    seen.stage = ''; set('call', ''); set('line', say(g));
    ui.hammer.hidden = !paused;
    if (paused && seen.hammer !== `${g.round} ${src.id}`) {
      seen.hammer = `${g.round} ${src.id}`;
      paint(ui.hammer, club); ui.hammer.className = `hammer${led ? '' : ' no'}`;
      ui.hammer.replaceChildren(led ? crest(club, 120) : '', h('p', { className: 'stamp' }, t(led ? 'SOLD' : 'UNSOLD')), h('h2', {}, playerName(p)), led ? h('p', { className: 'big num' }, `${teamName(club)}${getLang() === 'ur' ? '،' : ','} ${money(src.price)}`) : '', h('p', {}, say(g)));
      set('live', `${playerName(p)}: ${led ? `${teamName(club)}${getLang() === 'ur' ? '،' : ','} ${money(src.price)}` : t('unsold')}`);
      sfx.hammer(); const mine = src.leader === session.me; if (mine) { buzz([30, 40, 60]); confetti(ui.lot, club); } if (!(mine && voice('win')) && !voice(led ? 'sold' : 'unsold') && mine) sfx.win();
    }
  }
  const why = E.whyNot(g, session.me), can = why === null, offers = can ? E.goldenPrices(g, E.maxBid(g, me)) : [];
  const label = { wait: t(intro ? 'waitSet' : 'waitNext'), full: t('isFull'), leading: t('ahead'), overseas: t('noOverseas', { n: m.overseas }), purse: t('noPurse'), passed: t('passed'), paused: t('paused') };
  const two = (k, small, big) => { const v = small + big; if (seen[k] !== v) { seen[k] = v; ui[k].replaceChildren(small ? h('small', {}, small) : '', h('span', { className: 'num' }, big)); } };
  two('bid', can ? t('bid') : '', can ? money(E.nextPrice(g)) : label[why]); ui.bid.disabled = !can;
  if (!offers.length) seen.gold = false;
  ui.jump.disabled = !offers.length; ui.jump.hidden = !can; ui.jump.setAttribute('aria-expanded', String(!!seen.gold)); ui.gold.hidden = !seen.gold;
  if (seen.gold && seen.offers !== offers.join()) {
    seen.offers = offers.join();
    ui.gold.replaceChildren(...offers.map((x) => h('button', { className: 'golden num', onclick: () => { buzz(25); seen.gold = false; ui.gold.hidden = true; ui.jump.focus(); session.act('golden', { price: x }); } }, money(x))));
  }
  ui.pass.disabled = !can; ui.pass.hidden = !can;
  set('purse', t('purse', { x: money(me.purse) })); set('slots', t('squad', { a: me.squad.length, b: m.squad, c: E.overseasCount(me), d: m.overseas }));

  if (seen.seq !== g.seq) {
    seen.seq = g.seq;
    const leader = paused ? g.last.team : g.lot?.leader, focused = ui.teams.contains(document.activeElement) ? [...ui.teams.children].indexOf(document.activeElement) : -1;
    showRivals(g, leader, m);
    ui.teams.replaceChildren(...g.teams.map((t, i) => teamRow(g, i, `${leader === i ? ' on' : ''}`, h('span', { className: 'right num' }, h('strong', {}, money(t.purse)), h('span', { className: 'soft small' }, `${t.squad.length}/${m.squad}`)), true)));
    if (focused >= 0) ui.teams.children[focused]?.focus();
    ui.log.replaceChildren(...(g.log.length ? g.log.slice(0, 6).map((x) => h('li', {}, x.team === null ? '' : crest(g.teams[x.team].club, 28), h('span', { className: 'grow' }, PN(x.id)), h('span', { className: 'right soft num' }, x.team === null ? t('unsold') : money(x.price)))) : [h('li', { className: 'soft' }, t('noneSold'))]));
    const count = `${me.squad.length} ${me.purse}`;
    if (seen.mine !== count) {
      seen.mine = count;
      const gaps = gapText(g, me), again = ui.mine.contains(document.activeElement);
      ui.mine.replaceChildren(h('div', { className: 'mine-head' }, crest(me.club, 48), h('div', { className: 'grow' }, h('h2', {}, teamName(me.club)), h('p', { className: 'soft small' }, gaps ? t('need', { x: gaps }) : t('balanced')))),
        h('button', { className: 'tonal wide', onclick: () => squadSheet(session.me) }, t('seeSquad', { n: me.squad.length })));
      paint(ui.mine, me.club); if (again) ui.mine.querySelector('button').focus();
    }
  }
}
/** Phones: what every rival has left, always in view. Updated in place, so a tap never lands on a vanished button. */
function showRivals(g, leader, m) {
  const others = g.teams.map((_, i) => i).filter((i) => i !== session.me);
  if (!ui.rivals.children.length) ui.rivals.append(...others.map((i) => h('button', { club: g.teams[i].club, onclick: () => squadSheet(i) }, crest(g.teams[i].club, 26), h('span', { className: 'num' }))));
  others.forEach((i, n) => {
    const b = ui.rivals.children[n], team = g.teams[i];
    b.classList.toggle('on', leader === i); b.classList.toggle('full', team.squad.length >= m.squad);
    b.querySelector('.num').textContent = (team.purse / 100).toFixed(1);
    b.setAttribute('aria-label', `${teamName(team.club)}, ${money(team.purse)}, ${team.squad.length}/${m.squad}`);
  });
}
function teamRow(g, i, cls, end, bar = false, start = null) {
  const team = g.teams[i], owner = i === session.me ? t('You') : team.away ? `${team.name} (${t('away')})` : who(team);
  const row = h('button', { className: `team${cls}`, onclick: () => squadSheet(i) }, start, crest(team.club, 40), h('span', { className: 'grow' }, h('strong', {}, teamName(team.club)), h('span', { className: 'soft small' }, owner), bar ? h('span', { className: 'purse-bar' }, h('i')) : null), end);
  if (bar) row.querySelector('.purse-bar i').style.width = `${(team.purse / team.start) * 100}%`;
  paint(row, team.club);
  return row;
}
requestAnimationFrame(function clock() {
  requestAnimationFrame(clock);
  const g = session?.game;
  if (mounted === 'retain') { if (g.frozen) return; const text = t('timeLeft', { n: Math.max(0, Math.ceil((deadline - performance.now()) / 1000)) }); if (ui.time.textContent !== text) ui.time.textContent = text; return; }
  if (mounted !== 'auction' || !g?.lot || g.frozen) return;
  const bidding = g.phase === 'bidding', left = bidding ? Math.max(0, deadline - performance.now()) : 0, led = g.lot.leader !== null;
  ui.bar.style.transform = `scaleX(${left / g.lot.span})`;
  const stage = !bidding || g.fast ? '' : led ? (left > 3000 ? '' : left > 2000 ? 'aik' : left > 1000 ? 'do' : 'teen') : left < 5000 ? 'quiet' : '';
  if (stage === seen.stage) return;
  seen.stage = stage; ui.bar.className = stage;
  const call = ['aik', 'do', 'teen'].includes(stage) ? t(stage) : '';
  ui.call.textContent = call; if (call && !voice(stage)) sfx.tick();
  if (bidding) ui.line.textContent = say(g, stage);
});

/** Real T20 numbers for the lot card, when there are enough balls to mean something. */
function formText(p) {
  if (!p.stats) return '';
  const [, runs, balls, , bowled, given] = p.stats, parts = [];
  if ('BWA'.includes(p.role) && balls >= 60) parts.push(t('sr', { n: Math.round((runs / balls) * 100) }));
  if ('FSA'.includes(p.role) && bowled >= 60) parts.push(t('econ', { n: ((given / bowled) * 6).toFixed(1) }));
  return parts.join(sep());
}
function reaction({ i, n }) {
  if (mounted !== 'auction') return;
  const team = session.game.teams[i], b = h('p', { className: 'bubble', club: team.club }, crest(team.club, 28), h('strong', {}, i === session.me ? t('You') : team.name), h('span', {}, lines().REACT[n]));
  ui.bubbles.append(b); while (ui.bubbles.children.length > 3) ui.bubbles.firstChild.remove();
  setTimeout(() => b.remove(), 4000);
}
const gapText = (g, team) => Object.entries(E.missing(g, team)).map(([k, n]) => `${n} ${t(k)}`).join(sep());
let afterSheet = null;
const closeSheet = () => $('#sheet').close();
/** Opens a window over the page. after runs once it has closed, however that happened. */
function showSheet(nodes, after = null) {
  const sheet = $('#sheet'), before = afterSheet; afterSheet = after; before?.();
  sheet.replaceChildren(...nodes);
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0; catchBack();
}
const openSheet = (...nodes) => showSheet([...nodes, h('button', { className: 'tonal wide', onclick: closeSheet }, t('close'))]);
$('#sheet').onclose = () => {
  if ($('#sheet').open) return; // already showing something else
  const after = afterSheet; afterSheet = null; after?.();
  if (mounted === 'home') dropBack();
};
// A tap outside the window closes it, as people expect on a phone.
$('#sheet').onclick = (e) => { if (e.target === $('#sheet')) { const r = e.target.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) closeSheet(); } };
/** A squad member, with what the price says about the deal. */
function memberRow(s, captain) {
  const p = P(s.id), dot = s.kept ? null : mark(s, p.worth), say = s.kept ? ['kept', ''] : { '🟢': ['cheap', 'yes'], '🔴': ['dear', 'no'], '⚪': ['autoFill', ''] }[dot];
  const tile = h('span', { className: `role-tile small-tile t${p.base}` }, roleArt(p.role, 28));
  return h('li', {}, tile, h('span', { className: 'grow' }, h('strong', {}, PN(s.id)), h('span', { className: 'soft small block' }, [captain ? t('captain') : '', role(p), `${t('rating')} ${p.rating}`, p.country === 'PAK' ? '' : t('overseas')].filter(Boolean).join(sep()))), h('span', { className: 'right num' }, h('strong', {}, paid(s)), say ? h('span', { className: `small block deal ${say[1]}` }, t(say[0])) : null));
}
const figure = (label, value) => h('div', {}, h('dt', {}, t(label)), h('dd', { className: 'num' }, value));
function squadSheet(i) {
  const g = session.game, m = E.MODES[g.mode], team = g.teams[i], gaps = gapText(g, team), over = g.phase === 'over', score = E.score(g, team), place = E.standings(g).findIndex((r) => r.i === i) + 1;
  const abroad = `${E.overseasCount(team)}/${m.overseas}`, spent = team.squad.reduce((n, s) => n + s.price, 0);
  const head = h('div', { className: 'sheet-head', club: team.club }, crest(team.club, 72), h('div', {}, h('h2', { id: 'sheet-title' }, teamName(team.club)), h('p', {}, i === session.me ? t('mySquad') : who(team))));
  const tabs = h('div', { className: 'club-tabs' }, g.teams.map((x, n) => h('button', { club: x.club, className: n === i ? 'on' : '', 'aria-label': teamName(x.club), 'aria-pressed': String(n === i), onclick: () => { squadSheet(n); $('.club-tabs .on')?.focus(); } }, crest(x.club, 32))));
  // Role by role, so gaps are easy to see.
  const groups = [['W', 'Wicket-keepers'], ['B', 'Batters'], ['A', 'All-rounders'], ['F', 'Fast bowlers'], ['S', 'Spinners']].map(([k, name]) => [word(name), team.squad.filter((s) => P(s.id).role === k).sort(dearest)]).filter(([, list]) => list.length);
  openSheet(head, tabs,
    h('dl', { className: 'figures' }, over ? [figure('rating', score.toFixed(1)), figure('place', `${place}/${g.teams.length}`)] : [figure('picSquad', `${team.squad.length}/${m.squad}`)], figure('spent', money(spent)), over ? null : h('div', {}, h('dt', {}, t('purse', { x: '' }).replace(/:\s*$/, '')), h('dd', { className: 'num' }, money(team.purse))), figure('overseas', abroad)),
    gaps ? h('p', { className: 'small' }, t(over ? 'short' : 'need', { x: gaps })) : '',
    ...(groups.length ? groups.flatMap(([name, list]) => [h('h3', { className: 'group' }, `${name} (${list.length})`), h('ul', { className: 'list' }, list.map((s) => memberRow(s, E.isCaptain(g, team.club, s.id))))]) : [h('p', { className: 'soft empty' }, t('empty'))]),
    over ? h('button', { className: 'primary wide', onclick: () => sharePicture(squadCard(g, team, score, place), fileOf(team.club), squadText(g, i)) }, t('shareSquad')) : '');
}
/** A player in a list of sets. end: what to show at the far side. */
function playerRow(id, end) {
  const p = P(id);
  return h('li', {}, h('span', { className: `role-tile small-tile t${p.base}` }, roleArt(p.role, 28)), h('span', { className: 'grow' }, h('strong', {}, PN(id)), h('span', { className: 'soft small block' }, [role(p), `${t('rating')} ${p.rating}`, p.country === 'PAK' ? '' : country(p)].filter(Boolean).join(sep()))), end);
}
/** During an auction its own sets are the useful ones: they show who was sold and what is next. */
const playersOrSets = () => { const g = session?.game; g?.sets?.length && g.phase !== 'over' ? setsSheet() : playersSheet(g?.mode ?? store.get('me')?.mode); };
const plain = (s) => s.toLowerCase().replaceAll('ي', 'ی').replaceAll('ك', 'ک').replace(/[^\p{L}]/gu, '');
/** Every set and its players, to read before an auction. */
function playersSheet(mode) {
  const body = h('div', {}), none = h('p', { className: 'soft empty', hidden: true }, t('noPlayer'));
  let groups = [];
  const filter = () => {
    const q = plain(find.value); let any = false;
    for (const { el, rows } of groups) {
      let hits = 0;
      for (const { li, p } of rows) { li.hidden = !!q && !plain(p.name).includes(q) && !plain(NAMES_UR[p.name] ?? '').includes(q); if (!li.hidden) hits++; }
      el.hidden = !hits; el.open = !!q && hits > 0; any ||= hits > 0;
    }
    if (!q && groups.length) groups[0].el.open = true;
    none.hidden = any;
  };
  const find = h('input', { type: 'search', value: '', autocomplete: 'off', oninput: filter });
  const fill = (m) => {
    const c = E.catalogue(m), count = c.sets.reduce((n, s) => n + s.ids.length, 0), quick = Object.values(E.MODES.quick.pool).reduce((a, b) => a + b, 0);
    const group = (name, list) => { const rows = list.map(([id, end]) => ({ p: P(id), li: playerRow(id, end) })); return { rows, el: h('details', {}, h('summary', {}, h('strong', {}, name), h('span', { className: 'soft small' }, t('nPlayers', { n: rows.length }))), h('ul', { className: 'list' }, rows.map((r) => r.li))) }; };
    groups = c.sets.map((s, n) => group(`${n + 1}. ${word(s.name)}`, s.ids.map((id) => [id, h('span', { className: 'num' }, money(P(id).base))])));
    if (c.held.length) groups.push(group(t('held'), c.held.map((x) => [x.id, h('span', { className: 'chip', club: x.club }, teamShort(x.club))])));
    body.replaceChildren(h('p', { className: 'soft small set-note' }, t('setsNote', { n: count, s: c.sets.length }), ' ', c.mode === 'full' ? t('quickNote', { n: quick }) : t('psl12Note')), ...groups.map((g) => g.el));
    filter();
  };
  const first = E.MODES[mode]?.retain ? 'psl12' : 'full';
  openSheet(title('players'), h('div', { className: 'stack' }, segment(t('mode'), ['full', 'psl12'].map((m) => [m, t(m)]), first, fill, 'sets'), h('label', { className: 'field' }, t('findPlayer'), find)), body, none);
  fill(first);
}
function setsSheet() {
  const g = session.game, owner = new Map(g.teams.flatMap((x) => x.squad.map((s) => [s.id, [x.club, s.price]])));
  const status = (id, n) => {
    if (owner.has(id)) { const [c, x] = owner.get(id); return h('span', { className: 'chip num', club: c }, `${c} ${money(x)}`); }
    const gone = n < g.set || g.seen.includes(id);
    return h('span', { className: 'soft num' }, g.phase === 'bidding' && g.lot?.id === id ? t('onNow') : gone ? t('unsold') : money(P(id).base));
  };
  openSheet(h('h2', { id: 'sheet-title' }, t('sets')), ...g.sets.map((s, n) => h('details', { open: n === g.set }, h('summary', {}, h('strong', {}, `${n + 1}. ${word(s.name)}`), h('span', { className: 'soft small' }, n < g.set ? t('done') : n === g.set ? t('running') : t('nPlayers', { n: s.ids.length }))), h('ul', { className: 'list' }, s.ids.map((id) => playerRow(id, status(id, n)))))));
  $('#sheet details[open]')?.scrollIntoView({ block: 'start' });
}

const siteLink = () => (location.protocol === 'https:' ? `${location.origin}${location.pathname}` : '');
const fileOf = (club) => `${F(club).name.toLowerCase().replaceAll(' ', '-')}-squad.png`;
const squadText = (g, i) => { const table = E.standings(g), n = table.findIndex((r) => r.i === i); return t('shareText', { t: teamName(g.teams[i].club), r: table[n].score.toFixed(1), p: `${n + 1}/${g.teams.length}` }).replace(/[:：]\s*$/, ''); };
/** The main facts of the auction as short lines for a chat. */
function storyText(g) {
  const s = E.story(g), T = (i) => teamShort(g.teams[i].club); if (!s) return '';
  return [s.bats[0].n && `🏏 ${t('mostBats')}: ${leaders(g, s.bats)} (${timesOf(s.bats[0].n)})`, s.fighters[0].n && `⚔️ ${t('mostWars')}: ${leaders(g, s.fighters)} (${timesOf(s.fighters[0].n)})`,
    E.dearestBuys(g, 1).map((x) => `💰 ${t('top')}: ${PN(x.id)} (${T(x.team)}, ${money(x.price)})`)[0],
    s.feud && `🔥 ${t('feud')}: ${t('versus', { a: T(s.feud.pair[0]), b: T(s.feud.pair[1]) })} (${timesOf(s.feud.n)})`].filter(Boolean).join('\n');
}
/** Who raised the Golden Bat most, who fought most, and with whom. */
function storySection(g) {
  const s = E.story(g); if (!s) return null; // an auction from before this was recorded
  const T = (i) => teamShort(g.teams[i].club);
  const bars = (rows, note) => h('ol', { className: 'bars' }, rows.filter((r) => r.n).map((r) => { const bar = h('i'); bar.style.width = `${(r.n / rows[0].n) * 100}%`; const under = note(r);
    return h('li', { club: g.teams[r.i].club, className: r.i === session.me ? 'me' : '' }, crest(g.teams[r.i].club, 36), h('div', { className: 'grow' }, h('div', { className: 'bar-top' }, h('strong', {}, `${T(r.i)}${r.i === session.me ? ` (${t('you')})` : ''}`), h('span', { className: 'num' }, timesOf(r.n))), h('span', { className: 'bar' }, bar), under ? h('span', { className: 'soft small block' }, under) : null)); }));
  const duel = (pair) => h('div', { className: 'duel' }, h('span', { club: g.teams[pair[0]].club }, crest(g.teams[pair[0]].club, 64), T(pair[0])), h('b', { 'aria-hidden': 'true' }, 'VS'), h('span', { club: g.teams[pair[1]].club }, crest(g.teams[pair[1]].club, 64), T(pair[1])));
  return h('section', { className: 'story' }, h('h2', { className: 'story-title' }, t('story')),
    s.feud ? h('div', { className: 'pair' },
      h('div', { className: 'card' }, h('h3', {}, t('feud')), duel(s.feud.pair), h('p', { className: 'center big' }, timesOf(s.feud.n))),
      h('div', { className: 'card' }, h('h3', {}, t('longest')), duel(s.longest.pair), h('p', { className: 'center big' }, PN(s.longest.id)), h('p', { className: 'center soft small' }, t('longestInfo', { n: s.longest.bids, t: T(s.longest.team), x: money(s.longest.price) })))) : null,
    h('div', { className: 'pair' },
      h('div', { className: 'card' }, h('h3', {}, `🏏 ${t('mostBats')}`), s.bats[0].n ? bars(s.bats, (r) => (r.hits ? t('batHits', { n: r.hits }) : '')) : h('p', { className: 'soft' }, t('noBats'))),
      h('div', { className: 'card' }, h('h3', {}, `⚔️ ${t('mostWars')}`), s.feud ? bars(s.fighters, (r) => t('against', { x: r.rivals.map((x) => `${T(x.i)} ${x.n}`).join(sep()) })) : h('p', { className: 'soft' }, t('noWars')), h('p', { className: 'soft small' }, t('warIs', { n: E.WAR })))));
}

function topFive(g) {
  const buys = E.dearestBuys(g); if (!buys.length) return null;
  return h('section', { className: 'card top5' }, h('h2', {}, `💰 ${t('top5')}`), h('ol', { className: 'list' }, buys.map((s, n) => { const p = P(s.id), club = g.teams[s.team].club;
    return h('li', { className: s.team === session.me ? 'mine-buy' : '', club }, h('span', { className: `rank num rank${n + 1}` }, String(n + 1)), h('span', { className: `role-tile small-tile t${p.base}` }, roleArt(p.role, 28)), h('span', { className: 'grow' }, h('strong', {}, PN(s.id)), h('span', { className: 'soft small block' }, teamShort(club))), h('span', { className: 'right num' }, h('strong', { className: 'big' }, money(s.price)), p.priced ? h('span', { className: 'soft small block' }, `PSL 11: ${money(p.value)}`) : null), crest(club, 32)); })));
}

function results() {
  const g = session.game, table = E.standings(g), place = table.findIndex((r) => r.i === session.me) + 1, me = g.teams[session.me], score = table[place - 1].score, fresh = shownEnd !== g.seasonSeed;
  const bought = me.squad.filter((s) => !s.auto && !s.kept);
  const deal = [...bought].sort((a, b) => P(b.id).worth / b.price - P(a.id).worth / a.price)[0], top = [...bought].sort((a, b) => b.price - a.price)[0];
  mounted = null; shownEnd = g.seasonSeed; $('#sheet').close();
  const daily = recordFor(g, store.get('daily'));
  const text = `${g.daily ? `Aik Do Teen ${t('daily', { n: g.daily })}\n` : ''}${squadText(g, session.me)}:\n${me.squad.map((s) => `${PN(s.id)} (${paid(s)})`).join('\n')}\n\n${storyText(g)}`.trim();
  const tile = (title, s) => s && h('div', { className: 'card' }, h('h3', {}, title), h('p', { className: 'big' }, PN(s.id)), h('p', { className: 'soft' }, P(s.id).priced ? t('before', { x: money(s.price), y: money(P(s.id).value) }) : money(s.price)));
  const real = E.realSquad(g, me.club).score, a = score.toFixed(1), b = real.toFixed(1);
  // Two pictures to share. Each is drawn once, when it is first needed.
  const drawn = {}, draw = { squad: () => squadCard(g, me, score, place), story: () => storyCard(g, session.me) };
  const picture = (k) => (drawn[k] ??= draw[k]()), preview = h('div', { className: 'preview' }); let shown = 'squad';
  const show = (k) => {
    shown = k; preview.hidden = false;
    picture(k).then((c) => { if (shown !== k) return; c.setAttribute('role', 'img'); c.setAttribute('aria-label', k === 'squad' ? t('cardOf', { n: me.name }) : t('story')); preview.replaceChildren(c); }).catch((e) => { console.error(e); if (shown === k) preview.hidden = true; });
  };
  show('squad');
  const send = (go) => () => go(picture(shown), shown === 'squad' ? fileOf(me.club) : 'aik-do-teen-auction.png', shown === 'squad' ? squadText(g, session.me) : storyText(g));
  const hero = h('section', { className: 'outcome', club: me.club }, crest(me.club, 96), h('div', { className: 'grow' }, h('h1', {}, place === 1 ? t('first') : t(place <= 3 ? 'good' : 'low', { n: place })), h('p', {}, teamName(me.club))),
    h('dl', { className: 'figures' }, figure('rating', a), figure('place', `${place}/${g.teams.length}`), figure('spent', money(me.squad.reduce((n, s) => n + s.price, 0)))));
  if (place === 1 && fresh) setTimeout(() => { if (mounted === 'results') confetti(hero, me.club); }, 400);
  mount('results', h('div', { className: 'results enter' }, hero,
    daily ? h('div', { className: 'card result-day' }, h('p', { className: 'lead' }, t('dailyFirst', { n: daily.score })), h('p', { className: 'marks', role: 'img', 'aria-label': t('marks') }, daily.marks), h('p', { className: 'soft small' }, t('marks')), daily.streak > 1 ? h('p', { className: 'lead' }, `🔥 ${t('streak', { n: daily.streak })}`) : null, h('button', { className: 'primary wide', onclick: () => shareDaily(daily) }, t('shareDaily'))) : null,
    h('div', { className: 'final' },
      h('section', { className: 'card pictures' }, segment(t('sharePic'), [['squad', t('picSquad')], ['story', t('picStory')]], 'squad', show, 'picture'), preview,
        h('button', { className: daily ? 'tonal' : 'primary', onclick: send(sharePicture) }, t('sharePic')), h('div', { className: 'actions' }, h('button', { className: 'tonal', onclick: send(savePicture) }, t('savePic')), h('button', { className: 'tonal', onclick: () => share(text, siteLink() || undefined) }, t('shareList')))),
      h('div', { className: 'stack' },
        h('button', { className: 'season-btn', onclick: season }, h('span', { 'aria-hidden': 'true' }, '🏆'), t('season')),
        h('button', { className: 'tonal', onclick: () => squadSheet(session.me) }, t('seeSquad', { n: me.squad.length })),
        session.solo || session.me === 0 ? h('button', { className: 'tonal', onclick: () => session.again() }, t('again')) : null,
        h('div', { className: 'card' }, h('h3', {}, t('real', { t: teamShort(me.club) })), h('p', { className: 'big' }, t(a === b ? 'realTie' : score > real ? 'realWin' : 'realLose', { a, b }))),
        tile(t('best'), deal), tile(t('top'), top))),
    topFive(g), storySection(g),
    h('section', { className: 'card' }, h('h2', {}, t('table')), h('ol', { className: 'list' }, table.map((r, n) => { const gaps = gapText(g, g.teams[r.i]); return h('li', {}, teamRow(g, r.i, r.i === session.me ? ' on' : '', h('span', { className: 'right' }, h('span', { className: 'big num' }, r.score.toFixed(1)), gaps ? h('span', { className: 'soft small block' }, t('short', { x: gaps })) : null), false, h('span', { className: `rank num rank${n + 1}` }, String(n + 1)))); })),
      h('p', { className: 'soft small' }, t('how')))));
}

/** A make-believe season with the squads from this auction. */
function season() {
  const g = session.game, s = playSeason(g), T = (i) => teamShort(g.teams[i].club), place = s.table.findIndex((r) => r.i === session.me) + 1, champ = g.teams[s.champion].club;
  const report = (m) => { const pool = lines().MATCH[m.kind], vars = { w: T(m.won), l: T(m.lost), n: t(m.unit, { n: m.by }), p: PN(m.star.batter), r: m.star.runs, q: PN(m.star.bowler), k: m.star.wickets }; return pool[m.n % pool.length].replace(/\{(\w+)\}/g, (_, k) => vars[k]); };
  const side = (i, inn) => h('span', { className: 'side-score' }, crest(g.teams[i].club, 28), h('span', { className: 'grow' }, T(i)), h('strong', { className: 'num', dir: 'ltr' }, `${inn.total}/${inn.wkts}`));
  const match = (m, label) => h('li', { className: 'match' }, label, side(m.a, m.first), side(m.b, m.second), h('p', { className: 'small' }, report(m)));
  const mine = s.matches.filter((m) => m.a === session.me || m.b === session.me), star = (title, [id, n], key) => h('div', { className: 'card' }, h('h2', {}, title), h('p', { className: 'big' }, PN(id)), h('p', { className: 'soft' }, t(key, { n })));
  mounted = null;
  if (s.champion === session.me) setTimeout(() => { if (mounted === 'season') confetti($('.champ'), champ); }, 400);
  mount('season', h('div', { className: 'results enter' },
    h('section', { className: 'champ', club: champ }, crest(champ, 120), h('h1', {}, t(s.champion === session.me ? 'youWon' : 'champions', { t: teamName(champ) })), h('p', {}, t('finish', { n: place }))),
    h('p', { className: 'soft' }, t('madeUp')),
    h('div', { className: 'pair' }, star(t('topRuns'), s.topRuns, 'runs'), h('div', { className: 'card' }, h('h2', {}, t('topWickets')), h('p', { className: 'big' }, PN(s.topWickets[0])), h('p', { className: 'soft num' }, String(s.topWickets[1])))),
    h('section', { className: 'card' }, h('h2', {}, t('knock')), h('ul', { className: 'list' }, s.knock.map((m) => match(m, h('p', { className: 'soft small' }, t(m.stage)))))),
    h('section', { className: 'card' }, h('h2', {}, t('yours')), h('ul', { className: 'list' }, mine.map((m) => match(m, h('p', { className: `tag ${m.won === session.me ? 'yes' : 'no'}` }, t(m.won === session.me ? 'won' : 'lostM')))))),
    h('section', { className: 'card' }, h('h2', {}, t('league')), h('ol', { className: 'list' }, s.table.map((r, n) => h('li', {}, h('span', { className: 'rank num' }, String(n + 1)), crest(g.teams[r.i].club, 36), h('span', { className: 'grow' }, h('strong', {}, teamName(g.teams[r.i].club)), h('span', { className: 'soft small block' }, t('wl', { w: r.w, l: r.l }))), h('span', { className: 'num' }, t('pts', { n: r.pts })))))),
    h('button', { className: 'tonal', onclick: results }, t('back'))));
}

const asFile = async (drawn, name) => { const blob = await drawn.then((c) => new Promise((r) => c.toBlob(r, 'image/png'))).catch(() => null); return blob && new File([blob], name, { type: 'image/png' }); };
function download(file) {
  if (!file) return toast(t('noShare')); // very low memory, or the picture could not be drawn
  const url = URL.createObjectURL(file); h('a', { href: url, download: file.name }).click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
  toast(t('saved', { f: file.name }));
}
const savePicture = async (drawn, name) => download(await asFile(drawn, name));
/** Opens the phone's share menu with the picture and a short message; a computer downloads it instead. */
async function sharePicture(drawn, name, text) {
  const file = await asFile(drawn, name), link = siteLink();
  try {
    const all = { files: [file], text: link ? `${text}\n${link}` : text };
    if (file && matchMedia('(pointer: coarse)').matches && navigator.canShare?.(all)) return await navigator.share(all);
  } catch (e) { if (e.name === 'AbortError') return; }
  download(file);
}

/* ---------- Start ---------- */
setLang(store.get('lang') ?? 'ru'); paintTop(); keepFont();
// A sleeping server can take a minute to answer. Solo play does not need it, so do not wait long.
const checked = checkOnline();
await Promise.race([checked, new Promise((r) => setTimeout(r, 2500))]);
const seat = seatStore.get();
const savedGame = store.get('solo3');
if (seat && online === null) await checked;
if (seat && online) enterRoom(seat);
else if (savedGame?.teams && !new URLSearchParams(location.search).get('room')) { try { startSolo(savedGame.mode, null, savedGame); } catch (e) { console.error(e); dropGame(); } }
else home();
