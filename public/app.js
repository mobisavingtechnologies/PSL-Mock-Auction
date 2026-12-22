import { PLAYERS, ROLE, COUNTRY, CATEGORY } from './players.js';
import { FRANCHISES, CLUBS, SHIELD } from './franchises.js';
import { LINES, TALK } from './lines.js';
import * as E from './engine.js';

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
const onColour = (hex) => { const [a, b, c] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return a * 0.299 + b * 0.587 + c * 0.114 > 140 ? '#141414' : '#ffffff'; };
/** The game's own badge for a franchise, or official artwork if a file has been provided. */
function crest(club, size = 40) {
  const f = F(club);
  if (f.logo) return h('img', { src: `logos/${f.logo}`, alt: '', width: size, height: size, className: 'crest' });
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  const add = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text) e.textContent = text; svg.append(e); };
  svg.setAttribute('viewBox', '0 0 100 116'); svg.setAttribute('width', size * 0.862); svg.setAttribute('height', size); svg.setAttribute('class', 'crest'); svg.setAttribute('aria-hidden', 'true');
  add('path', { d: SHIELD, fill: f.main, stroke: f.alt, 'stroke-width': 6 });
  add('path', { d: 'M16 74 L50 92 L84 74 L79 85 L50 101 L21 85 Z', fill: f.alt });
  add('text', { x: 50, y: 62, 'text-anchor': 'middle', 'font-size': 42, 'font-weight': 700, fill: f.ink, 'font-family': 'Bahnschrift, "Roboto Condensed", "Arial Narrow", sans-serif' }, club);
  return svg;
}
const money = (l) => (l >= 100 ? `${+(l / 100).toFixed(2)} crore` : `${l} lakh`);
const P = (id) => PLAYERS[id];
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } } };
const buzz = (ms) => { if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(ms); };

/* Sound: short synthesised knocks, so there are no files to load. */
let audio = null;
const soundOn = () => store.get('sound') !== false;
function tone(freq, length, { type = 'sine', volume = 0.15, delay = 0, drop = 1 } = {}) {
  if (!soundOn() || !navigator.userActivation?.hasBeenActive) return;
  audio ??= new AudioContext();
  const t = audio.currentTime + delay, o = audio.createOscillator(), v = audio.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * drop, t + length);
  v.gain.setValueAtTime(volume, t); v.gain.exponentialRampToValueAtTime(0.001, t + length);
  o.connect(v).connect(audio.destination); o.start(t); o.stop(t + length);
}
const sfx = {
  bid: () => tone(620, 0.09, { type: 'triangle', volume: 0.1 }),
  tick: () => tone(900, 0.05, { type: 'square', volume: 0.05 }),
  hammer: () => { tone(190, 0.16, { type: 'triangle', volume: 0.5, drop: 0.4 }); tone(170, 0.2, { type: 'triangle', volume: 0.4, drop: 0.4, delay: 0.17 }); },
  win: () => [523, 659, 784].forEach((f, i) => tone(f, 0.25, { volume: 0.14, delay: 0.35 + i * 0.11 })),
};
let toastTimer;
function toast(text) { $('#toast').textContent = text; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('#toast').textContent = ''; }, 3500); }

/* Theme: follows the system unless the person picks one. */
const themes = ['system', 'light', 'dark'], themeName = { system: 'Theme: auto', light: 'Theme: light', dark: 'Theme: dark' };
const darkQuery = matchMedia('(prefers-color-scheme: dark)');
function paintTheme() {
  const t = store.get('theme') ?? 'system';
  document.documentElement.dataset.theme = t === 'system' ? (darkQuery.matches ? 'dark' : 'light') : t;
  $('#theme').textContent = themeName[t];
}
$('#theme').onclick = () => { store.set('theme', themes[(themes.indexOf(store.get('theme') ?? 'system') + 1) % 3]); if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(paintTheme); else paintTheme(); };
darkQuery.addEventListener('change', paintTheme);
paintTheme();
const paintSound = () => { $('#sound').textContent = soundOn() ? 'Sound: on' : 'Sound: off'; };
$('#sound').onclick = () => { store.set('sound', !soundOn()); paintSound(); sfx.bid(); };
paintSound();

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
  const rival = g.lot?.history[1]?.[0], team = (i) => (i === null || i === undefined ? '' : F(g.teams[i].club).short);
  // The player number is mixed in so neighbouring lots do not repeat the same line.
  const line = LINES[key][(g.seq + (src?.id ?? 0) * 3) % LINES[key].length];
  const words = { p: p?.name, t: team(ti), o: team(rival), x: src && money(src.price), base: money(g.lot?.base ?? p?.base ?? 60), s: g.sets[g.set]?.name };
  return line.replace(/\{(\w+)\}/g, (_, k) => words[k] ?? '');
}

/* ---------- Sessions: the same screens run on a local game or a room ---------- */
let session = null; // { game, me, act(type), leave(), again() }
let deadline = 0, soloTimer = 0;

function show(game) {
  session.game = game;
  if (game.lot) deadline = performance.now() + game.lot.left;
  if (game.phase === 'over') results(); else auction();
}
function startSolo(mode, human, saved) {
  const g = saved ? E.resume(saved, Date.now()) : E.createGame(mode, [human], Date.now());
  const push = () => { store.set('solo2', g.phase === 'over' ? null : g); show(E.view(g, Date.now())); };
  session = { solo: true, me: 0,
    act(type) { const ok = type === 'bid' || type === 'jump' ? E.bid(g, 0, Date.now(), undefined, type === 'jump') : E.pass(g, 0, Date.now()); if (ok) push(); },
    leave() { clearInterval(soloTimer); store.set('solo2', null); },
    again: () => startSolo(g.mode, human ?? { name: g.teams[0].name, club: g.teams[0].club }) };
  clearInterval(soloTimer);
  soloTimer = setInterval(() => { if (E.tick(g, Date.now())) { push(); if (g.phase === 'over') clearInterval(soloTimer); } }, 100);
  mounted = null; push();
}

const ERR = { 'no-room': 'Is code ka room nahi mila. Code dobara dekhein.', 'no-seat': 'Is room mein aap ki seat nahi mili.', started: 'Yeh auction shuru ho chuki hai.', 'room-full': 'Room full hai.',
  'club-taken': 'Yeh team kisi dost ne le li. Doosri chunein.', name: 'Pehle apna naam likhein.', 'slow-down': 'Thora sabar! Aik minute baad koshish karein.', busy: 'Abhi bohat rush hai. Thori der baad koshish karein.' };
async function api(path, body) {
  let res;
  try { res = await fetch(`api/${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); }
  catch { throw new Error('Internet ka masla hai. Dobara koshish karein.'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(ERR[data.error] ?? 'Kuch ghalat ho gaya. Dobara koshish karein.'), { taken: data.taken });
  return data;
}
function enterRoom(seat) {
  sessionStorage.setItem('seat', JSON.stringify(seat));
  history.replaceState(null, '', './');
  let stream, lost = false, retry = 0;
  // Free hosts sleep when no requests arrive, and an open stream may not count as one.
  const awake = setInterval(() => { if (session !== mine) return clearInterval(awake); api('act', { ...seat, type: 'check' }).catch(() => {}); }, 4 * 60e3);
  const act = (type) => api('act', { ...seat, type: type === 'jump' ? 'bid' : type, jump: type === 'jump', price: type === 'bid' ? E.nextPrice(session.game) : type === 'jump' ? E.jumpPrice(session.game) : undefined })
    .then((r) => { if (!r.ok && type !== 'pass') toast('Kisi aur ki boli pehle aa gayi.'); }).catch((e) => toast(e.message));
  session = { me: 0, act, leave() { clearTimeout(retry); stream.close(); sessionStorage.removeItem('seat'); api('act', { ...seat, type: 'leave' }).catch(() => {}); }, again: () => act('start') };
  const mine = session;
  const onmessage = (e) => {
    if (session !== mine) return;
    if (lost) { lost = false; toast('Connection wapas aa gaya.'); }
    const m = JSON.parse(e.data);
    session.me = m.me; session.room = m.room;
    if (m.game) show(m.game); else lobby();
  };
  const onerror = () => {
    if (session !== mine) return;
    if (!lost) { lost = true; toast('Connection toot gaya. Dobara jor rahe hain…'); }
    // The browser retries by itself unless the stream is closed. Only the server may say the seat is gone:
    // a page reload or a weak signal also ends up here.
    if (stream.readyState === EventSource.CLOSED) { clearTimeout(retry); retry = setTimeout(reconnect, 1500); }
  };
  async function reconnect() {
    const status = await fetch('api/act', { method: 'POST', body: JSON.stringify({ ...seat, type: 'check' }) }).then((r) => r.status).catch(() => 0);
    if (session !== mine) return;
    if (status === 404 || status === 403) { sessionStorage.removeItem('seat'); session = null; home(); toast('Room band ho chuka hai.'); }
    else if (status === 200) connect();
    else retry = setTimeout(reconnect, 3000);
  }
  function connect() {
    stream = new EventSource(`api/stream?code=${encodeURIComponent(seat.code)}&token=${encodeURIComponent(seat.token)}`);
    stream.onmessage = onmessage; stream.onerror = onerror;
  }
  connect();
}

/* ---------- Screens ---------- */
let mounted = null;
function mount(name, ...nodes) {
  if (mounted === name) return false;
  mounted = name; app.replaceChildren(...nodes);
  $('#quit').hidden = name === 'home';
  scrollTo(0, 0);
  return true;
}
$('#quit').onclick = () => {
  if (mounted === 'auction' && !confirm('Auction chhor dein? Aap ki team wapas nahi milegi.')) return;
  session?.leave(); session = null; home();
};

let online = false;
function home() {
  mounted = null;
  const saved = store.get('me') ?? {};
  const invite = (new URLSearchParams(location.search).get('room') ?? '').slice(0, 5).toUpperCase();
  const name = h('input', { maxLength: 18, autocomplete: 'nickname', value: saved.name ?? '', placeholder: 'Maslan: Bilal' });
  const code = h('input', { maxLength: 5, value: invite, autocomplete: 'off', placeholder: 'ABCDE' });
  const radio = (group, value, checked, ...label) => h('label', { className: 'choice' }, h('input', { type: 'radio', name: group, value, checked }), h('span', {}, ...label));
  const club = CLUBS.includes(saved.club) ? saved.club : CLUBS[Math.floor(Math.random() * CLUBS.length)];
  const form = h('form', { className: 'card form' },
    h('label', { className: 'field' }, 'Aap ka naam', name),
    h('fieldset', { className: 'clubs' }, h('legend', {}, 'Aap ki team'), h('div', { className: 'choices' }, CLUBS.map((c) => { const el = radio('club', c, c === club, crest(c, 40), F(c).name); paint(el, c); return el; }))),
    h('fieldset', { className: 'modes', hidden: !!invite }, h('legend', {}, 'Auction'), h('div', { className: 'choices' },
      radio('mode', 'quick', true, h('strong', {}, 'Jaldi wali'), h('small', {}, '4 teams, 7 khiladi, 28 crore')),
      radio('mode', 'full', false, h('strong', {}, 'Poori auction'), h('small', {}, '8 teams, 11 khiladi, 45 crore')))));
  const read = () => {
    const d = new FormData(form), me = { name: name.value.trim(), club: d.get('club') };
    if (!me.name) { toast('Pehle apna naam likhein.'); name.focus(); return null; }
    store.set('me', me);
    return { ...me, mode: d.get('mode') };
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
      const cities = [...form.querySelectorAll('input[name=club]')];
      for (const c of cities) c.disabled = err.taken.includes(c.value);
      const free = cities.find((c) => !c.disabled);
      if (free) free.checked = true;
      toast(`${F(me.club).name} kisi dost ne le li. ${free ? F(free.value).name : 'Doosri team'} chalegi? Dobara join dabayein.`);
    }
  };
  const join = h('button', { type: 'button', className: invite ? 'primary' : 'tonal', onclick: go('join', () => ({ code: code.value })) }, 'Join karein');
  const solo = h('button', { type: 'submit', className: invite ? 'tonal' : 'primary' }, 'Computer ke sath khelein');
  form.onsubmit = (e) => { e.preventDefault(); if (invite && online) return join.click(); const me = read(); if (me) startSolo(me.mode, { name: me.name, club: me.club }); };
  const joinRow = h('div', { className: 'join' }, h('label', { className: 'field' }, 'Dost ka room code', code), join);
  const friends = h('div', { className: 'stack', hidden: !online }, invite ? joinRow : [h('button', { type: 'button', className: 'tonal', onclick: go('create') }, 'Dosto ke liye room banayein'), joinRow]);
  form.append(h('div', { className: 'stack' }, invite ? [friends, solo] : [solo, friends]));
  mount('home', h('div', { className: 'home enter' },
    h('div', {}, h('h1', {}, 'Apni franchise chalao, apni team banao'), h('p', { className: 'lead' }, invite ? `Dost ne aap ko room ${invite} mein bulaya hai. Naam aur team chunein.` : 'PSL 11 ke khiladi, 8 franchises, aur purse aap ke haath mein.')),
    form, h('p', { className: 'soft small foot' }, 'Fans ka banaya hua game. PSL, PCB ya kisi franchise ka official game nahi. Badges hamare apne design hain. Sirf points, koi paisa nahi. Prices PSL 11 (2026) se hain.')));
}

const share = async (text, url) => {
  try { if (navigator.share) return await navigator.share({ text, url }); await navigator.clipboard.writeText(url ? `${text} ${url}` : text); toast('Copy ho gaya. WhatsApp par paste karein.'); }
  catch (e) { if (e.name !== 'AbortError') toast('Share nahi ho saka.'); }
};
function lobby() {
  const r = session.room, host = session.me === 0;
  mounted = null;
  mount('lobby', h('div', { className: 'home' },
    h('div', {}, h('h1', {}, 'Dosto ko bulayein'), h('p', { className: 'lead' }, 'Yeh code bhej dein:'), h('p', { className: 'code' }, r.code)),
    h('button', { className: 'tonal', onclick: () => share(`Meri cricket auction mein aao! Room code: ${r.code}`, `${location.origin}${location.pathname}?room=${r.code}`) }, 'Link share karein'),
    h('div', { className: 'card' }, h('ul', { className: 'list' }, r.seats.map((s, i) => h('li', {}, crest(s.club, 36), h('span', { className: 'grow' }, h('strong', {}, s.name), i === session.me ? ' (aap)' : ''), h('span', { className: 'soft' }, s.online ? F(s.club).name : 'offline')))),
      h('p', { className: 'soft small' }, `${r.seats.length} / ${r.max} teams. Khaali teams computer chalayega.`)),
    host ? h('button', { className: 'primary', onclick: () => session.act('start') }, 'Auction shuru karein') : h('p', { className: 'soft' }, `${r.seats[0].name} auction shuru karenge. Intezar karein.`)));
}

let ui = null, seen = {};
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
        el('lot', 'section', 'card lot', { 'aria-label': 'Abhi ki boli' },
          h('div', { className: 'lot-main' },
            h('div', { className: 'meta' }, el('set', 'button', 'set-chip', { onclick: setsSheet }), el('count', 'span', 'num')),
            el('name', 'h1'), el('role', 'p', 'soft'),
            h('dl', { className: 'facts' }, fact('cat', 'Category'), fact('base', 'Base price'), fact('was', 'PSL 11 price'), fact('team', 'PSL 11 team'), fact('rating', 'Rating'))),
          el('stand', 'div', 'stand', {}, h('div', { className: 'stand-text' }, el('label', 'p'), el('price', 'p', 'price num'), el('leader', 'p', 'leader')), el('badge', 'div', 'badge'), el('call', 'p', 'call', { 'aria-hidden': 'true' })),
          h('div', { className: 'clock', 'aria-hidden': 'true' }, el('bar', 'i')),
          el('line', 'p', 'line'),
          h('div', { className: 'trail' }, el('history', 'div', 'chips'), el('talk', 'p', 'soft small')),
          el('hammer', 'div', 'hammer', { hidden: true })),
        el('live', 'p', 'sr', { 'aria-live': 'polite' })),
      h('aside', { className: 'side' },
        el('mine', 'section', 'card mine'),
        h('section', { className: 'card' }, h('h2', {}, 'Franchises'), el('teams', 'div')),
        h('section', { className: 'card' }, h('h2', {}, 'Abhi abhi bike'), el('log', 'ul', 'list small'))),
      h('div', { className: 'dock' }, h('div', { className: 'dock-info' }, el('purse', 'span', 'num'), el('slots', 'span', 'num')),
        h('div', { className: 'dock-btns' }, el('pass', 'button', 'tonal', { textContent: 'Rehne do', onclick: act('pass', 8) }),
          el('jump', 'button', 'tonal two', { onclick: act('jump', 25) }), el('bid', 'button', 'primary two', { onclick: act('bid', 15) })))));
  }
  const set = (k, v) => { if (ui[k].textContent !== v) ui[k].textContent = v; };
  const intro = g.phase === 'intro', paused = g.phase === 'pause';
  ui.intro.hidden = !intro; ui.lot.hidden = intro;
  if (intro && seen.set !== g.set) {
    seen.set = g.set;
    const s = g.sets[g.set];
    set('introNo', `Set ${g.set + 1} / ${Math.max(g.sets.length, g.set + 1)}`); set('introName', s.name); set('introLine', say(g)); set('live', `${s.name}. ${say(g)}`);
    const star = [...s.ids].sort((a, b) => P(b).value - P(a).value);
    ui.introList.replaceChildren(...star.slice(0, 12).map((id) => h('li', {}, P(id).name)), star.length > 12 ? h('li', { className: 'soft' }, `aur ${star.length - 12}`) : '');
  }
  if (!intro) {
    const src = paused ? { ...g.last, leader: g.last.team } : g.lot, p = P(src.id), led = src.leader !== null, lead = led ? g.teams[src.leader] : null;
    set('set', `Set ${g.set + 1}: ${g.sets[g.set].name}`); set('count', `Khiladi ${g.done} / ${g.total}`);
    set('name', p.name); set('role', `${ROLE[p.role]}, ${COUNTRY[p.country]}${p.country === 'PAK' ? '' : ' (overseas)'}`);
    set('cat', CATEGORY[p.base]); set('base', money(g.lot.base)); set('was', money(p.value)); set('team', F(p.club).short); set('rating', String(p.rating));
    set('label', led ? 'Abhi ki boli' : 'Shuru ki boli'); set('price', money(led ? src.price : g.lot.base));
    set('leader', !led ? 'Abhi koi boli nahi' : src.leader === session.me ? 'Aap sab se aage hain' : `${F(lead.club).name}${lead.bot ? '' : ` (${lead.name})`}`);
    const club = lead?.club ?? '';
    if (seen.club !== club) { seen.club = club; paint(ui.stand, club); ui.stand.classList.toggle('led', led); ui.badge.replaceChildren(club ? crest(club, 84) : ''); }
    const key = `${src.id} ${led ? src.price : 0}`;
    if (seen.price !== key) {
      seen.price = key; ui.price.classList.remove('bump'); void ui.price.offsetWidth; ui.price.classList.add('bump');
      if (led && !paused) sfx.bid();
      ui.history.replaceChildren(...g.lot.history.map(([i, x], n) => { const c = h('span', { className: 'chip num' }, `${g.teams[i].club} ${money(x)}`); paint(c, g.teams[i].club); if (n) c.classList.add('old'); return c; }));
      const out = g.lot.history[1];
      set('talk', out && !paused && g.seq % 2 ? `${F(g.teams[out[0]].club).short}: "${out[0] === session.me ? 'Aap ki baari! Jawab dein?' : TALK[(g.seq + src.id) % TALK.length]}"` : '');
    }
    seen.stage = ''; set('line', say(g));
    ui.hammer.hidden = !paused;
    if (paused && seen.hammer !== `${g.round} ${src.id}`) {
      seen.hammer = `${g.round} ${src.id}`;
      paint(ui.hammer, club); ui.hammer.className = `hammer${led ? '' : ' no'}`;
      ui.hammer.replaceChildren(led ? crest(club, 120) : '', h('p', { className: 'stamp' }, led ? 'SOLD' : 'UNSOLD'), h('h2', {}, p.name), led ? h('p', { className: 'big num' }, `${F(club).name}, ${money(src.price)}`) : '', h('p', {}, say(g)));
      set('live', `${p.name}: ${led ? `${F(club).name}, ${money(src.price)}` : 'unsold'}`);
      sfx.hammer(); if (src.leader === session.me) { buzz([30, 40, 60]); sfx.win(); }
    }
  }
  const why = E.whyNot(g, session.me), can = why === null, jump = can ? E.jumpPrice(g) : 0;
  const label = { wait: intro ? 'Naya set aa raha hai' : 'Agla khiladi aa raha hai', full: 'Aap ki squad mukammal hai', leading: 'Aap sab se aage hain', overseas: `Overseas limit poori (${m.overseas})`, purse: 'Purse mein itni jagah nahi', passed: 'Aap ne chhor diya' };
  const two = (k, small, big) => { const v = small + big; if (seen[k] !== v) { seen[k] = v; ui[k].replaceChildren(small ? h('small', {}, small) : '', h('span', { className: 'num' }, big)); } };
  two('bid', can ? 'Boli lagayein' : '', can ? money(E.nextPrice(g)) : label[why]); ui.bid.disabled = !can;
  const canJump = can && jump <= E.maxBid(g, me);
  two('jump', 'Seedha', canJump ? money(jump) : '…'); ui.jump.disabled = !canJump; ui.jump.hidden = !can;
  ui.pass.disabled = !can; ui.pass.hidden = !can;
  set('purse', `Purse: ${money(me.purse)}`); set('slots', `Squad ${me.squad.length}/${m.squad}, overseas ${E.overseasCount(me)}/${m.overseas}`);

  if (seen.seq !== g.seq) {
    seen.seq = g.seq;
    const leader = paused ? g.last.team : g.lot?.leader, focused = ui.teams.contains(document.activeElement) ? [...ui.teams.children].indexOf(document.activeElement) : -1;
    ui.teams.replaceChildren(...g.teams.map((t, i) => teamRow(g, i, `${leader === i ? ' on' : ''}`, h('span', { className: 'right num' }, h('strong', {}, money(t.purse)), h('span', { className: 'soft small' }, `${t.squad.length}/${m.squad}`)), true)));
    if (focused >= 0) ui.teams.children[focused]?.focus();
    ui.log.replaceChildren(...(g.log.length ? g.log.slice(0, 6).map((x) => h('li', {}, x.team === null ? '' : crest(g.teams[x.team].club, 28), h('span', { className: 'grow' }, P(x.id).name), h('span', { className: 'right soft num' }, x.team === null ? 'Unsold' : money(x.price)))) : [h('li', { className: 'soft' }, 'Pehla sauda abhi hona hai.')]));
    const count = `${me.squad.length} ${me.purse}`;
    if (seen.mine !== count) {
      seen.mine = count;
      const gaps = gapText(g, me), again = ui.mine.contains(document.activeElement);
      ui.mine.replaceChildren(h('div', { className: 'mine-head' }, crest(me.club, 48), h('div', { className: 'grow' }, h('h2', {}, F(me.club).name), h('p', { className: 'soft small' }, gaps ? `Abhi chahiye: ${gaps}` : 'Team ka balance theek hai'))),
        h('button', { className: 'tonal wide', onclick: () => squadSheet(session.me) }, `Meri squad dekhein (${me.squad.length})`));
      paint(ui.mine, me.club); if (again) ui.mine.querySelector('button').focus();
    }
  }
}
function teamRow(g, i, cls, end, bar = false, start = null) {
  const t = g.teams[i], who = i === session.me ? 'Aap' : t.away ? `${t.name} (offline)` : t.name;
  const row = h('button', { className: `team${cls}`, onclick: () => squadSheet(i) }, start, crest(t.club, 36), h('span', { className: 'grow' }, h('strong', {}, F(t.club).name), h('span', { className: 'soft small' }, who), bar ? h('span', { className: 'purse-bar' }, h('i')) : null), end);
  if (bar) row.querySelector('.purse-bar i').style.width = `${(t.purse / E.MODES[g.mode].purse) * 100}%`;
  paint(row, t.club);
  return row;
}
requestAnimationFrame(function clock() {
  requestAnimationFrame(clock);
  const g = session?.game;
  if (mounted !== 'auction' || !g?.lot) return;
  const bidding = g.phase === 'bidding', left = bidding ? Math.max(0, deadline - performance.now()) : 0, led = g.lot.leader !== null;
  ui.bar.style.transform = `scaleX(${left / g.lot.span})`;
  const stage = !bidding || g.fast ? '' : led ? (left > 3000 ? '' : left > 2000 ? 'aik' : left > 1000 ? 'do' : 'teen') : left < 5000 ? 'quiet' : '';
  if (stage === seen.stage) return;
  seen.stage = stage;
  const word = { aik: 'Aik…', do: 'Do…', teen: 'Teen…' }[stage] ?? '';
  ui.call.textContent = word; if (word) sfx.tick();
  if (bidding) ui.line.textContent = say(g, stage);
});

const GAP = { keeper: 'keeper', bat: 'batter', bowl: 'bowler' };
const gapText = (g, t) => Object.entries(E.missing(g, t)).map(([k, n]) => `${n} ${GAP[k]}`).join(', ');
function openSheet(...nodes) {
  const sheet = $('#sheet');
  sheet.replaceChildren(...nodes, h('button', { className: 'tonal wide', onclick: () => sheet.close() }, 'Band karein'));
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}
function squadSheet(i) {
  const g = session.game, t = g.teams[i], gaps = gapText(g, t);
  const head = h('div', { className: 'sheet-head' }, crest(t.club, 64), h('div', {}, h('h2', { id: 'sheet-title' }, F(t.club).name), h('p', {}, `${i === session.me ? 'Aap ki squad' : t.name}. Purse: ${money(t.purse)}`)));
  paint(head, t.club);
  openSheet(head, gaps ? h('p', { className: 'small' }, `${g.phase === 'over' ? 'Kami' : 'Abhi chahiye'}: ${gaps}`) : '',
    t.squad.length ? h('ul', { className: 'list' }, [...t.squad].sort((a, b) => b.price - a.price).map((s) => h('li', {}, h('span', { className: 'grow' }, h('strong', {}, P(s.id).name), h('br'), h('span', { className: 'soft small' }, `${ROLE[P(s.id).role]}, rating ${P(s.id).rating}${P(s.id).country === 'PAK' ? '' : ', overseas'}`)), h('span', { className: 'right num' }, money(s.price))))) : h('p', {}, 'Abhi koi khiladi nahi.'));
}
function setsSheet() {
  const g = session.game, owner = new Map(g.teams.flatMap((t) => t.squad.map((s) => [s.id, [t.club, s.price]])));
  const status = (id, n) => {
    if (owner.has(id)) { const [c, x] = owner.get(id); const chip = h('span', { className: 'chip num' }, `${c} ${money(x)}`); paint(chip, c); return chip; }
    const gone = n < g.set || g.seen.includes(id);
    return h('span', { className: 'soft' }, g.phase === 'bidding' && g.lot?.id === id ? 'Abhi boli par' : gone ? 'Unsold' : money(P(id).base));
  };
  openSheet(h('h2', { id: 'sheet-title' }, 'Auction sets'), ...g.sets.map((s, n) => { const d = h('details', { open: n === g.set }, h('summary', {}, h('strong', {}, `${n + 1}. ${s.name}`), h('span', { className: 'soft small' }, n < g.set ? 'Mukammal' : n === g.set ? 'Jaari hai' : `${s.ids.length} khiladi`)), h('ul', { className: 'list small' }, s.ids.map((id) => h('li', {}, h('span', { className: 'grow' }, P(id).name, h('span', { className: 'soft' }, ` ${ROLE[P(id).role]}`)), status(id, n))))); return d; }));
  $('#sheet details[open]')?.scrollIntoView({ block: 'start' });
}
$('#sheet').onclick = (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); };

function results() {
  const g = session.game, table = E.standings(g), place = table.findIndex((r) => r.i === session.me) + 1, me = g.teams[session.me];
  const bought = me.squad.filter((s) => !s.auto);
  const deal = [...bought].sort((a, b) => P(b.id).value / b.price - P(a.id).value / a.price)[0], top = [...bought].sort((a, b) => b.price - a.price)[0];
  mounted = null; $('#sheet').close();
  const head = place === 1 ? 'Mubarak! Aap ki team number one' : place <= 3 ? `Acchi team! Aap number ${place}` : `Aap number ${place}. Agli baar sahi!`;
  const text = `${F(me.club).name} ke liye meri auction squad. Rating ${table[place - 1].score}, number ${place}/${g.teams.length}:\n${me.squad.map((s) => `${P(s.id).name} (${money(s.price)})`).join('\n')}`;
  const tile = (title, s) => s && h('div', { className: 'card' }, h('h2', {}, title), h('p', { className: 'big' }, P(s.id).name), h('p', { className: 'soft' }, `${money(s.price)} (PSL 11 mein ${money(P(s.id).value)})`));
  const preview = h('div', { className: 'preview' });
  const drawn = squadCard(g, me, table[place - 1].score, place);
  drawn.then((c) => { c.setAttribute('role', 'img'); c.setAttribute('aria-label', `${F(me.club).name} squad card`); preview.replaceChildren(c); });
  mount('results', h('div', { className: 'results enter' }, h('h1', {}, head),
    h('div', { className: 'final' }, preview, h('div', { className: 'stack' },
      h('button', { className: 'primary', onclick: () => shareCard(drawn, me.club) }, 'Squad card share karein'), h('button', { className: 'tonal', onclick: () => share(text) }, 'List share karein'),
      session.solo || session.me === 0 ? h('button', { className: 'tonal', onclick: () => session.again() }, 'Dobara khelein') : null, tile('Sab se acha sauda', deal), tile('Sab se mehnga khiladi', top))),
    h('section', { className: 'card' }, h('h2', {}, 'Final table'), h('ol', { className: 'list' }, table.map((r, n) => { const gaps = gapText(g, g.teams[r.i]); return h('li', {}, teamRow(g, r.i, r.i === session.me ? ' on' : '', h('span', { className: 'right' }, h('span', { className: 'big num' }, r.score.toFixed(1)), gaps ? h('span', { className: 'soft small block' }, `Kami: ${gaps}`) : null), false, h('span', { className: 'rank num' }, String(n + 1)))); })),
      h('p', { className: 'soft small' }, 'Score squad ki average rating hai. Har kami par 3 point katte hain. Rating PSL 11 ki price se bani hai.'))));
}

/** Draws the squad poster (4:5, the Instagram portrait size) in the franchise's colours. */
async function squadCard(g, t, score, place) {
  const W = 1080, H = 1350, f = F(t.club), c = h('canvas', { width: W, height: H }), x = c.getContext('2d');
  const font = (w, s) => { x.font = `${w} ${s}px Bahnschrift, "Roboto Condensed", "Arial Narrow", sans-serif`; };
  const text = (v, px, py, { size = 40, weight = 700, max = 900, align = 'left', fill = f.ink } = {}) => { do font(weight, size--); while (x.measureText(v).width > max && size > 18); x.textAlign = align; x.fillStyle = fill; x.fillText(v, px, py); };
  const box = (px, py, w, hh, r, fill, alpha = 1) => { x.globalAlpha = alpha; x.fillStyle = fill; x.beginPath(); x.roundRect(px, py, w, hh, r); x.fill(); x.globalAlpha = 1; };
  x.fillStyle = f.main; x.fillRect(0, 0, W, H);
  // franchise pattern
  x.save(); x.globalAlpha = 0.13; x.strokeStyle = x.fillStyle = f.alt; x.lineWidth = 26;
  if (f.pattern === 'chevron') for (let y = -200; y < H + 300; y += 92) { x.beginPath(); x.moveTo(-20, y); x.lineTo(W / 2, y + 220); x.lineTo(W + 20, y); x.stroke(); }
  if (f.pattern === 'ring') for (let r = 90; r < 1700; r += 92) { x.beginPath(); x.arc(W, 0, r, 0, 7); x.stroke(); }
  if (f.pattern === 'ray') for (let i = 0; i < 40; i += 2) { x.beginPath(); x.moveTo(W, 0); for (const k of [i, i + 1]) { const a = Math.PI / 2 + (k / 40) * Math.PI / 1.9; x.lineTo(W + 2200 * Math.cos(a), 2200 * Math.sin(a)); } x.fill(); }
  if (f.pattern === 'diamond') for (let yy = 0; yy < H + 90; yy += 90) for (let xx = (yy / 90) % 2 ? 45 : 0; xx < W + 90; xx += 90) { x.beginPath(); x.moveTo(xx, yy - 34); x.lineTo(xx + 34, yy); x.lineTo(xx, yy + 34); x.lineTo(xx - 34, yy); x.fill(); }
  if (f.pattern === 'crown') for (let yy = 60; yy < H + 90; yy += 110) for (let xx = (yy / 110 | 0) % 2 ? 40 : 110; xx < W + 90; xx += 140) { x.beginPath(); x.moveTo(xx - 38, yy + 24); x.lineTo(xx - 38, yy - 22); x.lineTo(xx - 17, yy); x.lineTo(xx, yy - 32); x.lineTo(xx + 17, yy); x.lineTo(xx + 38, yy - 22); x.lineTo(xx + 38, yy + 24); x.fill(); }
  x.restore();
  // truck-art edge, the game's own signature
  for (let i = 0; i <= 18; i++) for (const [r, col] of [[24, f.alt], [15, f.main], [7, onColour(f.main)]]) { x.fillStyle = col; x.beginPath(); x.arc(i * 60, 0, r, 0, 7); x.fill(); }
  // badge
  if (f.logo) { const img = new Image(); img.src = `logos/${f.logo}`; await img.decode().then(() => { const k = Math.min(190 / img.width, 200 / img.height); x.drawImage(img, 150 - (img.width * k) / 2, 165 - (img.height * k) / 2, img.width * k, img.height * k); }).catch(() => {}); }
  else {
    x.save(); x.translate(60, 62); x.scale(1.75, 1.75);
    const shield = new Path2D(SHIELD); x.fillStyle = f.main; x.fill(shield); x.strokeStyle = f.alt; x.lineWidth = 6; x.stroke(shield);
    x.fillStyle = f.alt; x.fill(new Path2D('M16 74 L50 92 L84 74 L79 85 L50 101 L21 85 Z'));
    font(700, 42); x.textAlign = 'center'; x.fillStyle = f.ink; x.fillText(t.club, 50, 62); x.restore();
  }
  text(f.name.toUpperCase(), 270, 158, { size: 96, max: 760 });
  text(`${t.name} ki squad`, 272, 220, { size: 46, weight: 500, max: 750 });
  // headline numbers
  const on = onColour(f.alt);
  box(50, 292, 980, 112, 18, f.alt);
  [['RATING', score.toFixed(1)], ['POSITION', `${place} / ${g.teams.length}`], ['KHARCH', money(E.MODES[g.mode].purse - t.purse)]].forEach(([k, v], i) => { const px = 213 + i * 327; text(k, px, 330, { size: 24, weight: 500, align: 'center', fill: on }); text(v, px, 384, { size: 50, align: 'center', fill: on, max: 300 }); });
  // players
  const list = [...t.squad].sort((a, b) => b.price - a.price), row = Math.min(112, 800 / list.length), TAG = { B: 'BAT', W: 'WK', A: 'AR', F: 'FAST', S: 'SPIN' };
  list.forEach((s, i) => {
    const p = P(s.id), y = 432 + i * row, mid = y + (row - 8) / 2, size = Math.min(46, row * 0.56);
    box(50, y, 980, row - 8, 12, f.main); box(50, y, 980, row - 8, 12, f.ink, i ? 0.1 : 0.2);
    box(66, mid - 19, 92, 38, 8, f.alt); text(TAG[p.role], 112, mid + 9, { size: 25, align: 'center', fill: on });
    text(p.name + (p.country === 'PAK' ? '' : ' *'), 180, mid + size * 0.35, { size, max: 570 });
    text(money(s.price), 1008, mid + size * 0.33, { size: size * 0.88, weight: 600, align: 'right', max: 250 });
  });
  box(0, 1272, W, 78, 0, f.alt);
  text('AIK DO TEEN', 50, 1323, { size: 36, fill: on }); text('* overseas. Fan-made game, unofficial', 1030, 1321, { size: 26, weight: 500, align: 'right', fill: on, max: 640 });
  return c;
}
async function shareCard(drawn, club) {
  const canvas = await drawn, blob = await new Promise((r) => canvas.toBlob(r, 'image/png')), file = new File([blob], `${F(club).name.toLowerCase().replaceAll(' ', '-')}-squad.png`, { type: 'image/png' });
  try {
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) return await navigator.share({ files: [file] });
  } catch (e) { if (e.name === 'AbortError') return; }
  const url = URL.createObjectURL(blob); h('a', { href: url, download: file.name }).click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
  toast(`Card download ho gaya: ${file.name}`);
}

/* ---------- Start ---------- */
online = await fetch('api/health').then((r) => r.ok && r.json()).then((d) => !!d?.rooms).catch(() => false);
const seat = (() => { try { return JSON.parse(sessionStorage.getItem('seat')); } catch { return null; } })();
const savedGame = store.get('solo2');
if (seat && online) enterRoom(seat);
else if (savedGame?.teams && !location.search) { try { startSolo(savedGame.mode, null, savedGame); } catch { store.set('solo2', null); home(); } }
else home();
