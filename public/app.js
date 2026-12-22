import { PLAYERS, ROLE, COUNTRY } from './players.js';
import * as E from './engine.js';

const $ = (s) => document.querySelector(s);
const app = $('#app');
const COLOR = { Lahore: '#2f9e44', Karachi: '#1c7ed6', Islamabad: '#e8590c', Peshawar: '#d9a400', Quetta: '#7048e8', Multan: '#0c9a9a', Hyderabad: '#c2255c', Rawalpindi: '#868e96' };

/** Small element builder. Text always goes in as text, so names can never become HTML. */
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'team') el.style.setProperty('--team', COLOR[v]);
    else if (k in el && k !== 'list') el[k] = v;
    else el.setAttribute(k, v);
  }
  el.append(...kids.flat().filter((x) => x !== null && x !== undefined && x !== false));
  return el;
}
const money = (l) => (l >= 100 ? `${+(l / 100).toFixed(2)} crore` : `${l} lakh`);
const P = (id) => PLAYERS[id];
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } } };
const buzz = (ms) => navigator.vibrate?.(ms);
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

/* ---------- Auctioneer ---------- */
const LINES = {
  open: ['Agla naam: {p}! Boli {base} se shuru.', 'Hazraat, ab baari hai {p} ki. Kaun kholega boli?', '{p} stage par! Paddle tayyar rakhein.', 'Dil thaam ke baithein: {p}! Base price {base}.'],
  second: ['{p} ko aik aur mauqa. Sirf {base} se shuru!', 'Dobara maidan mein: {p}. Ab to le lo koi!'],
  bid: ['{t} ne {x} laga diye!', '{t} peechay hatne wale nahi. {x}!', 'Aur yeh aayi {t} ki boli: {x}!', '{x}! {t} ka paddle upar!', '{t} ka jawab: {x}. Mazaa aa raha hai!'],
  hot: ['{x}! {t} aur baqi sab aamne saamne. Mahaul garam hai!', 'Bhai, yeh to jang ban gayi! {t}, {x}!', '{t} ne {x} keh diya. Accountant pareshan!'],
  sold: ['Aik, do, teen… SOLD! {p} ab {t} ke!', 'Thak! {p}, {x} mein {t} ke naam.', 'Boli khatam! {t} ko {p} mubarak.'],
  cheap: ['Itne mein to shaadi ka khana nahi aata! {p}, sirf {x}. {t} ki chaandi!', 'Loot liya! {t} ko {p} sirf {x} mein mil gaye.'],
  dear: ['{x}! {t} ne tijori khol di {p} ke liye!', 'Purse halka, dil bhaari: {t} ne {p} par {x} kharch kar diye.'],
  unsold: ['{p} ke liye koi boli nahi. Unsold.', 'Khamoshi… {p} filhaal unsold.'],
};
function say(g) {
  const src = g.phase === 'pause' ? g.last : g.lot;
  const p = P(src.id), ti = g.phase === 'pause' ? src.team : src.leader;
  let set;
  if (g.phase === 'pause') set = ti === null ? 'unsold' : src.price < p.value * 0.6 ? 'cheap' : src.price > p.value * 1.25 ? 'dear' : 'sold';
  else set = ti === null ? (g.round === 2 ? 'second' : 'open') : g.lot.bids > 7 ? 'hot' : 'bid';
  const base = g.lot?.base ?? p.base;
  return LINES[set][g.seq % LINES[set].length].replaceAll('{p}', p.name).replaceAll('{t}', ti === null ? '' : g.teams[ti].city).replaceAll('{x}', money(src.price)).replaceAll('{base}', money(base));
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
  const push = () => { store.set('solo', g.phase === 'over' ? null : g); show(E.view(g, Date.now())); };
  session = { solo: true, me: 0,
    act(type) { const ok = type === 'bid' ? E.bid(g, 0, Date.now()) : E.pass(g, 0, Date.now()); if (ok) push(); },
    leave() { clearInterval(soloTimer); store.set('solo', null); },
    again: () => startSolo(g.mode, human ?? { name: g.teams[0].name, city: g.teams[0].city }) };
  clearInterval(soloTimer);
  soloTimer = setInterval(() => { if (E.tick(g, Date.now())) { push(); if (g.phase === 'over') clearInterval(soloTimer); } }, 100);
  mounted = null; push();
}

const ERR = { 'no-room': 'Is code ka room nahi mila. Code dobara dekhein.', 'no-seat': 'Is room mein aap ki seat nahi mili.', started: 'Yeh auction shuru ho chuki hai.', 'room-full': 'Room full hai.',
  'city-taken': 'Yeh sheher kisi dost ne le liya. Doosra chunein.', name: 'Pehle apna naam likhein.', 'slow-down': 'Thora sabar! Aik minute baad koshish karein.', busy: 'Abhi bohat rush hai. Thori der baad koshish karein.' };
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
  const act = (type) => api('act', { ...seat, type, price: type === 'bid' ? E.nextPrice(session.game) : undefined })
    .then((r) => { if (!r.ok && type === 'bid') toast('Kisi aur ki boli pehle aa gayi.'); }).catch((e) => toast(e.message));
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
  const city = E.CITIES.includes(saved.city) ? saved.city : E.CITIES[Math.floor(Math.random() * E.CITIES.length)];
  const form = h('form', { className: 'card form' },
    h('label', { className: 'field' }, 'Aap ka naam', name),
    h('fieldset', {}, h('legend', {}, 'Aap ka sheher'), h('div', { className: 'choices' }, E.CITIES.map((c) => radio('city', c, c === city, c)))),
    h('fieldset', { className: 'modes', hidden: !!invite }, h('legend', {}, 'Auction'), h('div', { className: 'choices' },
      radio('mode', 'quick', true, h('strong', {}, 'Jaldi wali'), h('small', {}, '4 teams, 7 khiladi, 28 crore')),
      radio('mode', 'full', false, h('strong', {}, 'Poori auction'), h('small', {}, '8 teams, 11 khiladi, 45 crore')))));
  const read = () => {
    const d = new FormData(form), me = { name: name.value.trim(), city: d.get('city') };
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
      const cities = [...form.querySelectorAll('input[name=city]')];
      for (const c of cities) c.disabled = err.taken.includes(c.value);
      const free = cities.find((c) => !c.disabled);
      if (free) free.checked = true;
      toast(`${me.city} kisi dost ne le liya. ${free?.value ?? 'Doosra sheher'} chalega? Dobara join dabayein.`);
    }
  };
  const join = h('button', { type: 'button', className: invite ? 'primary' : 'tonal', onclick: go('join', () => ({ code: code.value })) }, 'Join karein');
  const solo = h('button', { type: 'submit', className: invite ? 'tonal' : 'primary' }, 'Computer ke sath khelein');
  form.onsubmit = (e) => { e.preventDefault(); if (invite && online) return join.click(); const me = read(); if (me) startSolo(me.mode, { name: me.name, city: me.city }); };
  const joinRow = h('div', { className: 'join' }, h('label', { className: 'field' }, 'Dost ka room code', code), join);
  const friends = h('div', { className: 'stack', hidden: !online }, invite ? joinRow : [h('button', { type: 'button', className: 'tonal', onclick: go('create') }, 'Dosto ke liye room banayein'), joinRow]);
  form.append(h('div', { className: 'stack' }, invite ? [friends, solo] : [solo, friends]));
  mount('home', h('div', { className: 'home enter' },
    h('div', {}, h('h1', {}, 'Boli lagao, apni team banao'), h('p', { className: 'lead' }, invite ? `Dost ne aap ko room ${invite} mein bulaya hai. Naam aur sheher chunein.` : 'Purse aap ka, faisla aap ka. Teen ginne se pehle boli laga dein.')),
    form, h('p', { className: 'soft small foot' }, 'Fans ka banaya hua game. PSL, PCB ya kisi franchise se koi taalluq nahi. Sirf points, koi paisa nahi. Prices 2026 ki auction se hain.')));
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
    h('div', { className: 'card' }, h('ul', { className: 'list' }, r.seats.map((s, i) => h('li', {}, h('i', { className: 'dot', team: s.city }), h('span', { className: 'grow' }, h('strong', {}, s.name), i === session.me ? ' (aap)' : ''), h('span', { className: 'soft' }, s.online ? s.city : 'offline')))),
      h('p', { className: 'soft small' }, `${r.seats.length} / ${r.max} teams. Khaali teams computer chalayega.`)),
    host ? h('button', { className: 'primary', onclick: () => session.act('start') }, 'Auction shuru karein') : h('p', { className: 'soft' }, `${r.seats[0].name} auction shuru karenge. Intezar karein.`)));
}

let ui = null, lastSeen = {};
function auction() {
  const g = session.game, me = g.teams[session.me], m = E.MODES[g.mode];
  if (mounted !== 'auction') {
    ui = {}; lastSeen = {};
    const el = (key, tag, className, extra = {}) => (ui[key] = h(tag, { className, ...extra }));
    const fact = (key, label) => h('div', {}, h('dt', {}, label), el(key, 'dd', 'num'));
    mount('auction', h('div', { className: 'auction enter-kids' },
      h('section', { className: 'card lot', 'aria-label': 'Abhi ki boli' },
        h('div', { className: 'lot-main' }, h('div', { className: 'meta' }, el('count', 'span', 'num'), el('round', 'span', '')),
          el('name', 'h1', ''), el('role', 'p', 'soft'), h('dl', { className: 'facts' }, fact('base', 'Base price'), fact('was', '2026 ki price'), fact('rating', 'Rating'))),
        h('div', { className: 'stand' }, el('label', 'p', ''), el('price', 'p', 'price num'), el('leader', 'p', 'leader'), el('call', 'p', 'call', { 'aria-hidden': 'true' })),
        h('div', { className: 'clock', 'aria-hidden': 'true' }, el('bar', 'i', '')),
        el('line', 'p', 'line', { 'aria-live': 'polite' }), el('stamp', 'div', 'stamp', { hidden: true })),
      h('aside', { className: 'side' }, h('section', { className: 'card' }, h('h2', {}, 'Teams'), el('teams', 'div', '')), h('section', { className: 'card' }, h('h2', {}, 'Abhi abhi'), el('log', 'ul', 'list small'))),
      h('div', { className: 'dock' }, h('div', { className: 'dock-info' }, el('purse', 'span', 'num'), el('slots', 'span', 'num')),
        h('div', { className: 'dock-btns' }, el('pass', 'button', 'tonal', { onclick: () => { buzz(8); session.act('pass'); } }), el('bid', 'button', 'primary', { onclick: () => { buzz(15); session.act('bid'); } })))));
  }
  const src = g.phase === 'pause' ? { ...g.last, leader: g.last.team } : g.lot, p = P(src.id);
  const set = (k, v) => { if (ui[k].textContent !== v) ui[k].textContent = v; };
  set('count', `Khiladi ${g.done} / ${g.total}`); set('round', g.round === 2 ? 'Doosra mauqa' : '');
  set('name', p.name); set('role', `${ROLE[p.role]}, ${COUNTRY[p.country]}${p.country === 'PAK' ? '' : ' (overseas)'}`);
  set('base', money(g.lot.base)); set('was', money(p.value)); set('rating', String(p.rating));
  set('label', src.leader === null ? 'Shuru ki boli' : 'Abhi ki boli');
  set('price', money(src.leader === null ? g.lot.base : src.price));
  set('leader', src.leader === null ? 'Abhi koi boli nahi' : src.leader === session.me ? 'Aap sab se aage hain' : `${g.teams[src.leader].city} (${g.teams[src.leader].name})`);
  set('line', say(g));
  if (lastSeen.price !== ui.price.textContent) { ui.price.classList.remove('bump'); void ui.price.offsetWidth; ui.price.classList.add('bump'); lastSeen.price = ui.price.textContent; }
  const sold = g.phase === 'pause' && g.last.team !== null;
  ui.stamp.hidden = g.phase !== 'pause'; ui.stamp.className = `stamp${sold ? '' : ' no'}`; set('stamp', sold ? 'SOLD' : 'UNSOLD');
  if (g.phase === 'pause' && lastSeen.hammer !== g.done + g.round * 1000) { lastSeen.hammer = g.done + g.round * 1000; if (g.last.team === session.me) buzz([30, 40, 60]); }

  const why = E.whyNot(g, session.me);
  const canBid = why === null;
  const label = { wait: 'Agla khiladi aa raha hai', full: 'Aap ki squad mukammal hai', leading: 'Aap ki boli sab se upar', overseas: `Overseas limit poori (${m.overseas})`, purse: 'Purse mein itni jagah nahi', passed: 'Aap ne chhor diya' };
  set('bid', canBid ? `Boli: ${money(E.nextPrice(g))}` : label[why]); ui.bid.disabled = !canBid;
  set('pass', 'Rehne do'); ui.pass.disabled = !canBid;
  set('purse', `Purse: ${money(me.purse)}`);
  set('slots', `Squad ${me.squad.length}/${m.squad}, overseas ${E.overseasCount(me)}/${m.overseas}`);

  if (lastSeen.seq !== g.seq) {
    lastSeen.seq = g.seq;
    const focused = ui.teams.contains(document.activeElement) ? [...ui.teams.children].indexOf(document.activeElement) : -1;
    ui.teams.replaceChildren(...g.teams.map((t, i) => h('button', { className: `team${src.leader === i ? ' on' : ''}`, onclick: () => squadSheet(i) }, h('i', { className: 'dot', team: t.city }),
      h('span', { className: 'grow' }, h('strong', {}, t.city), h('span', { className: 'soft small' }, i === session.me ? 'Aap' : t.away ? `${t.name} (offline)` : t.name)),
      h('span', { className: 'right num' }, h('strong', {}, money(t.purse)), h('span', { className: 'soft small' }, `${t.squad.length}/${m.squad}`)))));
    if (focused >= 0) ui.teams.children[focused]?.focus();
    ui.log.replaceChildren(...(g.log.length ? g.log.slice(0, 6).map((x) => h('li', {}, h('span', { className: 'grow' }, P(x.id).name), h('span', { className: 'right soft num' }, x.team === null ? 'Unsold' : `${g.teams[x.team].city}, ${money(x.price)}`))) : [h('li', { className: 'soft' }, 'Pehli boli chal rahi hai.')]));
  }
}
requestAnimationFrame(function clock() {
  requestAnimationFrame(clock);
  if (mounted !== 'auction' || !session?.game?.lot) return;
  const g = session.game, left = g.phase === 'bidding' ? Math.max(0, deadline - performance.now()) : 0;
  ui.bar.style.transform = `scaleX(${left / g.lot.span})`;
  const word = g.phase === 'bidding' && g.lot.leader !== null && left < 3000 ? (left > 2000 ? 'Aik…' : left > 1000 ? 'Do…' : 'Teen…') : '';
  if (ui.call.textContent !== word) ui.call.textContent = word;
});

const GAP = { keeper: 'keeper', bat: 'batter', bowl: 'bowler' };
const gapText = (g, t) => Object.entries(E.missing(g, t)).map(([k, n]) => `${n} ${GAP[k]}`).join(', ');
function squadSheet(i) {
  const g = session.game, t = g.teams[i], gaps = gapText(g, t);
  const sheet = $('#sheet');
  sheet.replaceChildren(h('h2', { id: 'sheet-title' }, t.city), h('p', { className: 'soft' }, `${i === session.me ? 'Aap ki squad' : t.name}. Purse: ${money(t.purse)}`),
    gaps ? h('p', { className: 'small' }, `Abhi chahiye: ${gaps}`) : '',
    t.squad.length ? h('ul', { className: 'list' }, [...t.squad].sort((a, b) => b.price - a.price).map((s) => h('li', {}, h('span', { className: 'grow' }, h('strong', {}, P(s.id).name), h('br'), h('span', { className: 'soft small' }, `${ROLE[P(s.id).role]}, rating ${P(s.id).rating}`)), h('span', { className: 'right num' }, money(s.price))))) : h('p', {}, 'Abhi koi khiladi nahi.'),
    h('button', { className: 'tonal', onclick: () => sheet.close() }, 'Band karein'));
  sheet.showModal(); sheet.scrollTop = 0;
}
$('#sheet').onclick = (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); };

function results() {
  const g = session.game, table = E.standings(g), place = table.findIndex((r) => r.i === session.me) + 1, me = g.teams[session.me];
  const bought = me.squad.filter((s) => !s.auto);
  const steal = [...bought].sort((a, b) => P(b.id).value / b.price - P(a.id).value / a.price)[0], top = [...bought].sort((a, b) => b.price - a.price)[0];
  mounted = null; $('#sheet').close();
  const head = place === 1 ? 'Mubarak! Aap ki team number one' : place <= 3 ? `Acchi team! Aap number ${place}` : `Aap number ${place}. Agli baar sahi!`;
  const text = `${me.city} ke liye meri auction team, rating ${table[place - 1].score}, number ${place}/${g.teams.length}:\n${me.squad.map((s) => `${P(s.id).name} (${money(s.price)})`).join('\n')}`;
  const canRestart = session.solo || session.me === 0;
  const tile = (title, s) => s && h('div', { className: 'card' }, h('h2', {}, title), h('p', { className: 'big' }, P(s.id).name), h('p', { className: 'soft' }, `${money(s.price)} (2026 mein ${money(P(s.id).value)})`));
  mount('results', h('div', { className: 'results enter' }, h('h1', {}, head),
    h('div', { className: 'actions' }, h('button', { className: 'primary', onclick: () => shareCard(g, me, table[place - 1].score, place) }, 'Team card share karein'), h('button', { className: 'tonal', onclick: () => share(text) }, 'List share karein'),
      canRestart ? h('button', { className: 'tonal', onclick: () => session.again() }, 'Dobara khelein') : null),
    h('section', { className: 'card' }, h('ol', { className: 'list' }, table.map((r, n) => { const t = g.teams[r.i], gaps = gapText(g, t); return h('li', {}, h('button', { className: `team${r.i === session.me ? ' on' : ''}`, onclick: () => squadSheet(r.i) }, h('span', { className: 'rank num' }, String(n + 1)), h('i', { className: 'dot', team: t.city }), h('span', { className: 'grow' }, h('strong', {}, t.city), h('span', { className: 'soft small' }, `${r.i === session.me ? 'Aap' : t.name}${gaps ? `. Kami: ${gaps}` : ''}`)), h('span', { className: 'big num' }, r.score.toFixed(1)))); })),
      h('p', { className: 'soft small' }, 'Score squad ki average rating hai. Har kami par 3 point katte hain. Rating 2026 ki price se bani hai.')),
    h('div', { className: 'pair' }, tile('Sab se acha sauda', steal), tile('Sab se mehnga khiladi', top))));
}

/** Draws a square picture of the squad for WhatsApp and Instagram. */
async function shareCard(g, me, score, place) {
  const S = 1080, c = h('canvas', { width: S, height: S }), x = c.getContext('2d'), font = (w, s) => { x.font = `${w} ${s}px Bahnschrift, "Roboto Condensed", "Arial Narrow", sans-serif`; };
  const fit = (t, w, s, max) => { do font(w, s--); while (x.measureText(t).width > max && s > 20); };
  x.fillStyle = '#0b3f43'; x.fillRect(0, 0, S, S);
  for (let i = 0; i <= 18; i++) for (const [r, col] of [[28, '#0b7a7a'], [18, '#c1272d'], [10, '#ffb81c']]) { x.fillStyle = col; x.beginPath(); x.arc(i * 60, 0, r, 0, 7); x.fill(); }
  x.textBaseline = 'alphabetic'; x.fillStyle = '#fff'; fit(`${me.name} ki ${me.city}`, 700, 84, 960); x.fillText(`${me.name} ki ${me.city}`, 60, 150);
  font(600, 38); x.fillStyle = '#ffb81c'; x.fillText(`Rating ${score.toFixed(1)}, number ${place} of ${g.teams.length}`, 60, 208);
  const row = 740 / me.squad.length;
  [...me.squad].sort((a, b) => b.price - a.price).forEach((s, i) => {
    const y = 250 + row * i; x.fillStyle = i % 2 ? '#ffffff0a' : '#ffffff17'; x.fillRect(40, y, 1000, row - 6);
    const size = Math.min(46, row * 0.56), base = y + row / 2 + size * 0.32 - 3;
    x.fillStyle = '#fff'; font(700, size); x.fillText(P(s.id).name, 60, base);
    x.textAlign = 'right'; font(500, size * 0.85); x.fillText(money(s.price), 1020, base); x.textAlign = 'left';
  });
  font(500, 28); x.fillStyle = '#c5dcda'; x.fillText('Aik Do Teen. Fans ka game, unofficial.', 60, 1044);
  const blob = await new Promise((r) => c.toBlob(r, 'image/png')), file = new File([blob], 'meri-team.png', { type: 'image/png' });
  try {
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) return await navigator.share({ files: [file] });
  } catch (e) { if (e.name === 'AbortError') return; }
  const url = URL.createObjectURL(blob); h('a', { href: url, download: file.name }).click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
  toast('Card download ho gaya: meri-team.png');
}

/* ---------- Start ---------- */
online = await fetch('api/health').then((r) => r.ok && r.json()).then((d) => !!d?.rooms).catch(() => false);
const seat = (() => { try { return JSON.parse(sessionStorage.getItem('seat')); } catch { return null; } })();
const savedGame = store.get('solo');
if (seat && online) enterRoom(seat);
else if (savedGame?.teams && !location.search) { try { startSolo(savedGame.mode, null, savedGame); } catch { store.set('solo', null); home(); } }
else home();
