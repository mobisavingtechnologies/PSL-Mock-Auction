import { PLAYERS, CATEGORY } from './players.js';
import { FRANCHISES, CLUBS, crestShapes } from './franchises.js';
import { t, money, paid, dearest, word, role, country, teamName, teamShort, playerName, lines, setLang, getLang, LANGS } from './i18n.js';
import * as E from './engine.js';
import * as PSL12 from './psl12.js';
import { playSeason } from './season.js';
import { today, record, recordFor, streakNow, mark } from './daily.js';
import { squadCard } from './card.js';
import { VOICE } from './voice.js';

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
  add('text', { x: 50, y: 74, 'text-anchor': 'middle', 'font-size': 32, 'font-weight': 700, fill: f.ink, 'font-family': 'Bahnschrift, "Roboto Condensed", "Arial Narrow", sans-serif', direction: 'ltr' }, club);
  return svg;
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
  const slide = document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  openSheet(h('h2', { id: 'sheet-title' }, t('settings')), h('div', { className: 'stack' }, langSegment(() => settings('lang')),
    segment(t('theme'), ['system', 'light', 'dark'].map((v) => [v, t(v)]), store.get('theme') ?? 'system', (v) => { store.set('theme', v); slide ? document.startViewTransition(paintTheme).ready.catch(() => {}) : paintTheme(); }),
    segment(t('sound'), [['on', t('on')], ['off', t('off')]], soundOn() ? 'on' : 'off', (v) => { store.set('sound', v === 'on'); sfx.bid(); })));
  if (focus) $(`#sheet input[name=${focus}]:checked`)?.focus();
}
$('#settings').onclick = () => settings();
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
  mounted = null; push(); // before the timer, so a damaged saved game fails once and not ten times a second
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
  scrollTo(0, 0);
  return true;
}
$('#quit').onclick = () => {
  if (['auction', 'retain'].includes(mounted) && !confirm(t('quitAsk'))) return;
  session?.leave(); session = null; home();
};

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
async function checkOnline() {
  online = await fetch('api/health').then((r) => r.ok && r.json()).then((d) => !!d?.rooms).catch(() => false);
  showFriends();
}
addEventListener('online', checkOnline); addEventListener('offline', () => { online = false; showFriends(); });
function home() {
  mounted = null;
  const saved = store.get('me') ?? {};
  const invite = (new URLSearchParams(location.search).get('room') ?? '').slice(0, 5).toUpperCase();
  const name = h('input', { maxLength: 18, autocomplete: 'nickname', value: saved.name ?? '', placeholder: t('nameHint'), oninput: () => store.set('me', { ...store.get('me'), name: name.value }) });
  const code = h('input', { maxLength: 5, value: invite, autocomplete: 'off', placeholder: 'ABCDE', dir: 'ltr', lang: 'en' });
  const radio = (group, value, checked, ...label) => h('label', { className: 'choice' }, h('input', { type: 'radio', name: group, value, checked }), h('span', {}, ...label));
  const club = CLUBS.includes(saved.club) ? saved.club : CLUBS[Math.floor(Math.random() * CLUBS.length)], mode = E.MODES[saved.mode] ? saved.mode : 'quick';
  const form = h('form', { className: 'card form' },
    h('label', { className: 'field' }, t('name'), name),
    h('fieldset', { className: 'clubs' }, h('legend', {}, t('team')), h('div', { className: 'choices' }, CLUBS.map((c) => { const el = radio('club', c, c === club, crest(c, 44), teamName(c)); paint(el, c); return el; }))),
    h('fieldset', { className: 'modes', hidden: !!invite }, h('legend', {}, t('mode')), h('div', { className: 'choices' }, ['quick', 'full', 'psl12'].map((m) => radio('mode', m, m === mode, h('strong', {}, t(m)), h('small', {}, t(`${m}Info`)))))));
  if (!invite) form.append(segment(t('pace'), ['fast', 'normal', 'slow'].map((v) => [v, t(v)]), saved.pace ?? 'normal', null, 'pace'));
  const read = () => {
    const d = new FormData(form), me = { name: name.value.trim(), club: d.get('club'), mode: d.get('mode'), pace: d.get('pace') ?? 'normal' };
    if (!me.name) { toast(t('needName')); name.focus(); return null; }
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
      free.checked = true;
      toast(t('takenTry', { a: teamName(me.club), b: teamName(free.value) }));
    }
  };
  const join = h('button', { type: 'button', className: invite ? 'primary' : 'tonal', onclick: go('join', () => ({ code: code.value })) }, t('join'));
  const solo = h('button', { type: 'submit', className: invite ? 'tonal' : 'primary' }, t('solo'));
  form.onsubmit = (e) => { e.preventDefault(); if (invite && online) return join.click(); const me = read(); if (me) startSolo(me.mode, { name: me.name, club: me.club }, null, { pace: me.pace }); };
  const joinRow = h('div', { className: 'join' }, h('label', { className: 'field' }, t('code'), code), join);
  const needNet = h('p', { className: 'soft small' }, t('needNet'));
  const friends = h('div', { className: 'stack' }, invite ? joinRow : [h('button', { type: 'button', className: 'tonal', onclick: go('create') }, t('create')), joinRow]);
  form.append(h('div', { className: 'stack' }, invite ? [friends, needNet, solo] : [solo, friends, needNet]));
  showFriends = () => { friends.hidden = !online; needNet.hidden = online !== false; }; showFriends();
  const d = today(), last = store.get('daily'), done = last?.number === d.number ? last : null, streak = streakNow(last, d.number);
  const daily = h('section', { className: 'daily', club: d.club }, crest(d.club, 72), h('div', { className: 'grow' }, h('h2', {}, t('daily', { n: d.number })), h('p', {}, done ? t('dailyDone', { n: done.score }) : t('dailyInfo', { t: teamName(d.club) })),
      streak ? h('p', { className: 'streak' }, `🔥 ${t('streak', { n: streak })}${done ? '' : ` ${t('keepStreak')}`}`) : null),
    done?.marks ? h('button', { type: 'button', onclick: () => shareDaily(done) }, t('shareDaily')) : null,
    h('button', { type: 'button', className: done?.marks ? 'second' : '', onclick: () => startDaily(name.value.trim() || t('You')) }, t(done ? 'dailyAgain' : 'dailyPlay')));
  mount('home', h('div', { className: 'home enter' }, langSegment(() => $('input[name=lang]:checked')?.focus()),
    h('div', {}, h('h1', {}, t('title')), h('p', { className: 'lead' }, invite ? t('invited', { code: invite }) : t('lead'))),
    invite ? form : saved.name || new URLSearchParams(location.search).has('daily') ? [daily, form] : [form, daily],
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
    h('section', { className: 'card' }, h('ul', { className: 'list' }, me.squad.map((s) => h('li', { className: 'locked' }, crest(me.club, 32), row(s.id, paid(s), t(s.extra ? 'extraSign' : P(s.id).psl12 ? 'signing' : 'announced')))), me.ready ? null : options), h('p', { className: 'soft small' }, t('retainNote', { d: PSL12.UPDATED }))),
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
        el('intro', 'section', 'card intro', { hidden: true }, el('introNo', 'p', 'num'), el('introName', 'h1'), el('introLine', 'p', 'lead'), el('introList', 'ul', 'names')),
        el('lot', 'section', 'card lot', { 'aria-label': t('now') },
          h('div', { className: 'lot-main' },
            h('div', { className: 'meta' }, el('set', 'button', 'set-chip', { onclick: setsSheet }), el('count', 'span', 'num'), session.me === 0 ? el('hold', 'button', 'text-btn', { onclick: () => session.act('pause', { on: true }) }, t('pause')) : null),
            el('name', 'h1'), el('role', 'p', 'soft'),
            h('dl', { className: 'facts' }, fact('cat', t('category')), fact('base', t('base')), fact('was', t('was')), fact('team', t('wasTeam')), fact('rating', t('rating')), fact('form', t('form')))),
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
    set('cat', word(CATEGORY[p.base])); const form = formText(p); set('form', form); ui.form.parentNode.hidden = !form; set('base', money(g.lot.base)); set('was', money(p.value)); set('team', teamShort(p.club)); set('rating', String(p.rating));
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
      sfx.hammer(); const mine = src.leader === session.me; if (mine) buzz([30, 40, 60]); if (!(mine && voice('win')) && !voice(led ? 'sold' : 'unsold') && mine) sfx.win();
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
  if (mounted === 'retain') { const text = t('timeLeft', { n: Math.max(0, Math.ceil((deadline - performance.now()) / 1000)) }); if (ui.time.textContent !== text) ui.time.textContent = text; return; }
  if (mounted !== 'auction' || !g?.lot || g.frozen) return;
  const bidding = g.phase === 'bidding', left = bidding ? Math.max(0, deadline - performance.now()) : 0, led = g.lot.leader !== null;
  ui.bar.style.transform = `scaleX(${left / g.lot.span})`;
  const stage = !bidding || g.fast ? '' : led ? (left > 3000 ? '' : left > 2000 ? 'aik' : left > 1000 ? 'do' : 'teen') : left < 5000 ? 'quiet' : '';
  if (stage === seen.stage) return;
  seen.stage = stage;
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
function openSheet(...nodes) {
  const sheet = $('#sheet');
  sheet.replaceChildren(...nodes, h('button', { className: 'tonal wide', onclick: () => sheet.close() }, t('close')));
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}
function squadSheet(i) {
  const g = session.game, team = g.teams[i], gaps = gapText(g, team);
  const head = h('div', { className: 'sheet-head', club: team.club }, crest(team.club, 72), h('div', {}, h('h2', { id: 'sheet-title' }, teamName(team.club)), h('p', {}, `${i === session.me ? t('mySquad') : who(team)}. ${t('purse', { x: money(team.purse) })}`)));
  openSheet(head, gaps ? h('p', { className: 'small' }, t(g.phase === 'over' ? 'short' : 'need', { x: gaps })) : '',
    team.squad.length ? h('ul', { className: 'list' }, [...team.squad].sort(dearest).map((s) => h('li', {}, h('span', { className: 'grow' }, h('strong', {}, PN(s.id)), h('br'), h('span', { className: 'soft small' }, [role(P(s.id)), `${t('rating')} ${P(s.id).rating}`, P(s.id).country === 'PAK' ? '' : t('overseas'), s.kept ? t('kept') : ''].filter(Boolean).join(sep()))), h('span', { className: 'right num' }, paid(s))))) : h('p', {}, t('empty')));
}
function setsSheet() {
  const g = session.game, owner = new Map(g.teams.flatMap((x) => x.squad.map((s) => [s.id, [x.club, s.price]])));
  const status = (id, n) => {
    if (owner.has(id)) { const [c, x] = owner.get(id); return h('span', { className: 'chip num', club: c }, `${c} ${money(x)}`); }
    const gone = n < g.set || g.seen.includes(id);
    return h('span', { className: 'soft' }, g.phase === 'bidding' && g.lot?.id === id ? t('onNow') : gone ? t('unsold') : money(P(id).base));
  };
  openSheet(h('h2', { id: 'sheet-title' }, t('sets')), ...g.sets.map((s, n) => h('details', { open: n === g.set }, h('summary', {}, h('strong', {}, `${n + 1}. ${word(s.name)}`), h('span', { className: 'soft small' }, n < g.set ? t('done') : n === g.set ? t('running') : t('nPlayers', { n: s.ids.length }))), h('ul', { className: 'list small' }, s.ids.map((id) => h('li', {}, h('span', { className: 'grow' }, PN(id), h('span', { className: 'soft' }, ` ${role(P(id))}`)), status(id, n)))))));
  $('#sheet details[open]')?.scrollIntoView({ block: 'start' });
}
$('#sheet').onclick = (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); };

function results() {
  const g = session.game, table = E.standings(g), place = table.findIndex((r) => r.i === session.me) + 1, me = g.teams[session.me], score = table[place - 1].score;
  const bought = me.squad.filter((s) => !s.auto && !s.kept);
  const deal = [...bought].sort((a, b) => P(b.id).worth / b.price - P(a.id).worth / a.price)[0], top = [...bought].sort((a, b) => b.price - a.price)[0];
  mounted = null; shownEnd = g.seasonSeed; $('#sheet').close();
  const daily = recordFor(g, store.get('daily'));
  const text = `${g.daily ? `Aik Do Teen ${t('daily', { n: g.daily })}\n` : ''}${t('shareText', { t: teamName(me.club), r: score.toFixed(1), p: `${place}/${g.teams.length}` })}\n${me.squad.map((s) => `${PN(s.id)} (${paid(s)})`).join('\n')}`;
  const tile = (title, s) => s && h('div', { className: 'card' }, h('h2', {}, title), h('p', { className: 'big' }, PN(s.id)), h('p', { className: 'soft' }, t('before', { x: money(s.price), y: money(P(s.id).value) })));
  const real = E.realSquad(g, me.club).score, a = score.toFixed(1), b = real.toFixed(1);
  const preview = h('div', { className: 'preview' }), drawn = squadCard(g, me, score, place);
  drawn.then((c) => { c.setAttribute('role', 'img'); c.setAttribute('aria-label', t('cardOf', { n: me.name })); preview.replaceChildren(c); }).catch((e) => { console.error(e); preview.hidden = true; });
  mount('results', h('div', { className: 'results enter' }, h('div', {}, h('h1', {}, place === 1 ? t('first') : t(place <= 3 ? 'good' : 'low', { n: place })), daily ? h('div', { className: 'result-day' }, h('p', { className: 'lead' }, t('dailyFirst', { n: daily.score })), h('p', { className: 'marks', role: 'img', 'aria-label': t('marks') }, daily.marks), h('p', { className: 'soft small' }, t('marks')), daily.streak > 1 ? h('p', { className: 'lead' }, `🔥 ${t('streak', { n: daily.streak })}`) : null) : null),
    h('div', { className: 'final' }, preview, h('div', { className: 'stack' },
      daily ? h('button', { className: 'primary', onclick: () => shareDaily(daily) }, t('shareDaily')) : null,
      h('button', { className: daily ? 'tonal' : 'primary', onclick: () => shareCard(drawn, me.club) }, t('shareCard')), h('button', { className: 'tonal', onclick: season }, t('season')), h('button', { className: 'tonal', onclick: () => share(text) }, t('shareList')),
      session.solo || session.me === 0 ? h('button', { className: 'tonal', onclick: () => session.again() }, t('again')) : null,
      h('div', { className: 'card' }, h('h2', {}, t('real', { t: teamShort(me.club) })), h('p', { className: 'big' }, t(a === b ? 'realTie' : score > real ? 'realWin' : 'realLose', { a, b }))),
      tile(t('best'), deal), tile(t('top'), top))),
    h('section', { className: 'card' }, h('h2', {}, t('table')), h('ol', { className: 'list' }, table.map((r, n) => { const gaps = gapText(g, g.teams[r.i]); return h('li', {}, teamRow(g, r.i, r.i === session.me ? ' on' : '', h('span', { className: 'right' }, h('span', { className: 'big num' }, r.score.toFixed(1)), gaps ? h('span', { className: 'soft small block' }, t('short', { x: gaps })) : null), false, h('span', { className: 'rank num' }, String(n + 1)))); })),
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
  mount('season', h('div', { className: 'results enter' },
    h('section', { className: 'champ', club: champ }, crest(champ, 120), h('h1', {}, t(s.champion === session.me ? 'youWon' : 'champions', { t: teamName(champ) })), h('p', {}, t('finish', { n: place }))),
    h('p', { className: 'soft' }, t('madeUp')),
    h('div', { className: 'pair' }, star(t('topRuns'), s.topRuns, 'runs'), h('div', { className: 'card' }, h('h2', {}, t('topWickets')), h('p', { className: 'big' }, PN(s.topWickets[0])), h('p', { className: 'soft num' }, String(s.topWickets[1])))),
    h('section', { className: 'card' }, h('h2', {}, t('knock')), h('ul', { className: 'list' }, s.knock.map((m) => match(m, h('p', { className: 'soft small' }, t(m.stage)))))),
    h('section', { className: 'card' }, h('h2', {}, t('yours')), h('ul', { className: 'list' }, mine.map((m) => match(m, h('p', { className: `tag ${m.won === session.me ? 'yes' : 'no'}` }, t(m.won === session.me ? 'won' : 'lostM')))))),
    h('section', { className: 'card' }, h('h2', {}, t('league')), h('ol', { className: 'list' }, s.table.map((r, n) => h('li', {}, h('span', { className: 'rank num' }, String(n + 1)), crest(g.teams[r.i].club, 36), h('span', { className: 'grow' }, h('strong', {}, teamName(g.teams[r.i].club)), h('span', { className: 'soft small block' }, t('wl', { w: r.w, l: r.l }))), h('span', { className: 'num' }, t('pts', { n: r.pts })))))),
    h('button', { className: 'tonal', onclick: results }, t('back'))));
}

async function shareCard(drawn, club) {
  const blob = await drawn.then((c) => new Promise((r) => c.toBlob(r, 'image/png'))).catch(() => null);
  if (!blob) return toast(t('noShare')); // very low memory, or the picture could not be drawn
  const file = new File([blob], `${F(club).name.toLowerCase().replaceAll(' ', '-')}-squad.png`, { type: 'image/png' });
  try {
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) return await navigator.share({ files: [file] });
  } catch (e) { if (e.name === 'AbortError') return; }
  const url = URL.createObjectURL(blob); h('a', { href: url, download: file.name }).click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
  toast(t('saved', { f: file.name }));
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
