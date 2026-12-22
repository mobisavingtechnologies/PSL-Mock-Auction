// Auction rules. Pure state + functions: the browser runs it for solo games, the server for friend rooms.
// All money is in lakh. State is plain JSON so it can be saved.
import { PLAYERS } from './players.js';
import { CLUBS } from './franchises.js';
import * as PSL12 from './psl12.js';

export const MODES = {
  quick: { teams: 4, squad: 7, purse: 2800, overseas: 3, pool: { 420: 13, 220: 9, 110: 10, 60: 10 },
    need: { keeper: 1, bat: 2, bowl: 2 } },
  full: { teams: 8, squad: 11, purse: 4500, overseas: 4, pool: null,
    need: { keeper: 1, bat: 3, bowl: 4 } },
  // PSL 12: keep some of your PSL 11 squad, then fill the gaps.
  psl12: { teams: 8, squad: 18, purse: 5050, overseas: 6, pool: null, need: { keeper: 1, bat: 6, bowl: 6 }, retain: true },
};
/** Bid clock speeds the host can choose. */
export const PACE = { fast: 0.6, normal: 1, slow: 1.7 };
export const MIN_PRICE = 60;
const OPEN_MS = 11000, BID_MS = 8000, FAST_MS = 1300, PAUSE_MS = 3200, FAST_PAUSE_MS = 1300, INTRO_MS = 5000, FAST_INTRO_MS = 2000, RETAIN_MS = 120000;

/** Seeded random numbers, kept in the game itself, so a daily challenge is the same for everyone. */
function rnd(g) {
  g.rs = (g.rs + 0x6D2B79F5) | 0;
  let t = Math.imul(g.rs ^ (g.rs >>> 15), 1 | g.rs);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (g, a) => a[Math.floor(rnd(g) * a.length)];
const shuffle = (g, a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(g) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const player = (id) => PLAYERS[id];

/** Minimum raises used in the PSL 11 auction: 2.5, 5, 10 and 15 lakh. */
export const step = (p) => (p < 110 ? 2.5 : p < 220 ? 5 : p < 420 ? 10 : 15);
export const nextPrice = (g) => (g.lot.leader === null ? g.lot.base : g.lot.price + step(g.lot.price));
/* Golden Bat: the PSL 11 auction let a team raise it to bid past the minimum raise, in whole multiples of the bid step. */
const GOLDEN = [3, 6, 12, 20];
/** Amounts offered to someone raising the Golden Bat. */
export function goldenPrices(g, max = Infinity) { const all = []; let p = nextPrice(g); for (let i = 1; i <= GOLDEN.at(-1); i++) { p += step(p); if (GOLDEN.includes(i) && p <= max) all.push(p); } return all; }
/** Can this amount be reached from the current price in whole bid steps? */
function onStep(g, price) { let p = nextPrice(g); while (p < price) p += step(p); return p === price; }
export const slotsLeft = (g, t) => MODES[g.mode].squad - t.squad.length;
export const overseasCount = (t) => t.squad.filter((s) => player(s.id).country !== 'PAK').length;
/** Highest bid a team can make and still afford the minimum price for every other empty slot. */
export const maxBid = (g, t) => (slotsLeft(g, t) ? t.purse - MIN_PRICE * (slotsLeft(g, t) - 1) : 0);

export function whyNot(g, ti) {
  const t = g.teams[ti];
  if (g.frozen) return 'paused';
  if (g.phase !== 'bidding') return 'wait';
  if (!slotsLeft(g, t)) return 'full';
  if (g.lot.leader === ti) return 'leading';
  if (player(g.lot.id).country !== 'PAK' && overseasCount(t) >= MODES[g.mode].overseas) return 'overseas';
  if (nextPrice(g) > maxBid(g, t)) return 'purse';
  if (g.lot.passed.includes(ti)) return 'passed';
  return null;
}

function counts(t) {
  const c = { keeper: 0, bat: 0, bowl: 0 };
  for (const { id } of t.squad) {
    const r = player(id).role;
    if (r === 'W') c.keeper++;
    if (r === 'B' || r === 'W' || r === 'A') c.bat++;
    if (r === 'F' || r === 'S' || r === 'A') c.bowl++;
  }
  return c;
}
export function missing(g, t) {
  const c = counts(t), out = {};
  for (const [k, n] of Object.entries(MODES[g.mode].need)) if (c[k] < n) out[k] = n - c[k];
  return out;
}
export function score(g, t) {
  if (!t.squad.length) return 0;
  const avg = t.squad.reduce((s, x) => s + player(x.id).rating, 0) / MODES[g.mode].squad;
  const gaps = Object.values(missing(g, t)).reduce((a, b) => a + b, 0);
  return Math.max(0, Math.round((avg - gaps * 3) * 10) / 10);
}

function buildPool(g, mode) {
  const quota = MODES[mode].pool;
  for (;;) {
    const lots = [420, 220, 110, 60].flatMap((base) => {
      const tier = shuffle(g, PLAYERS.filter((p) => p.base === base && !p.psl12 && !p.wide));
      return quota ? tier.slice(0, quota[base]) : tier;
    });
    // Enough keepers for every team, and enough local players to fill every squad.
    const local = lots.filter((p) => p.country === 'PAK').length;
    if (lots.filter((p) => p.role === 'W').length > MODES[mode].teams && local >= (quota ? 24 : 60)) return lots.map((p) => p.id);
  }
}

/** Sets in the usual auction order: marquee names, then each role from the top category down. */
const GROUPS = [['B', 'Batters', 'BAT'], ['A', 'All-rounders', 'AR'], ['W', 'Wicket-keepers', 'WK'], ['F', 'Fast bowlers', 'FB'], ['S', 'Spinners', 'SP']];
function buildSets(mode, ids) {
  const byValue = [...ids].sort((a, b) => player(b).value - player(a).value);
  const stars = byValue.slice(0, mode === 'full' ? 8 : 5), rest = byValue.slice(stars.length);
  const tiers = mode === 'full' ? [[420], [220, 110], [60]] : [[420, 220], [110, 60]];
  const sets = [{ code: 'M', name: 'Marquee', ids: stars }];
  tiers.forEach((bases, n) => { for (const [role, name, code] of GROUPS) {
    const members = rest.filter((id) => player(id).role === role && bases.includes(player(id).base));
    if (members.length) sets.push({ code: code + (n + 1), name: `${name} ${n + 1}`, ids: members });
  } });
  return sets;
}

/** humans: [{name, club}]. Computer teams take the remaining cities. */
export function createGame(mode, humans, now, { seed = Math.floor(Math.random() * 2 ** 32), pace = 'normal' } = {}) {
  const m = MODES[mode];
  const g = { mode, pace, rs: seed | 0 };
  const taken = humans.map((h) => h.club);
  const free = shuffle(g, CLUBS.filter((c) => !taken.includes(c)));
  const teams = [...humans.map((h) => ({ ...h, bot: false })), ...free.slice(0, m.teams - humans.length).map((club) => ({ name: 'Computer', club, bot: true }))]
    .map((t) => ({ ...t, purse: m.retain ? PSL12.purse(t.club) : m.purse, squad: [], away: false }));
  for (const t of teams) t.start = t.purse;
  g.tale = newTale(teams);
  Object.assign(g, { teams, sets: [], set: -1, queue: [], seen: [], unsold: [], round: 1, done: 0, total: 0, phase: 'intro', lot: null, last: null, log: [], seq: 0 });
  if (m.retain) startRetentions(g, now); else fillSets(g, buildPool(g, mode), now);
  return g;
}

function fillSets(g, ids, now) {
  g.sets = buildSets(g.mode, ids);
  g.queue = g.sets.flatMap((s) => shuffle(g, s.ids)); // the order inside a set stays secret
  for (const s of g.sets) s.ids.sort((a, b) => a - b);
  g.total = g.queue.length;
  openLot(g, now);
}

/* ---- PSL 12 retentions ---- */
const byName = new Map(PLAYERS.map((p) => [p.name, p]));
const extra = new Set(Object.values(PSL12.EXTRA).flat());
const fee = (p) => PSL12.FEES[p.name] ?? p.value;
const keep = (t, p) => { t.squad.push({ id: p.id, price: fee(p), kept: true }); t.purse -= fee(p); };
/** Is this player the captain of this team? Only PSL 12 has real squads, so only there. */
export const isCaptain = (g, club, id) => !!MODES[g.mode].retain && PSL12.CAPTAINS[club] === player(id).name;
/** PSL 11 players a team may still choose to keep. */
export const canRetain = (t) => PLAYERS.filter((p) => p.club === t.club && !p.psl12 && !extra.has(p.name) && !t.squad.some((s) => s.id === p.id)).sort((a, b) => b.rating - a.rating);
/** Players a team is already known to have, by name. The extra signings are separate because they cost nothing. */
const known = (club) => [...new Set([PSL12.SIGNED[club], PSL12.CAPTAINS[club], ...PSL12.RETAINED[club]])].filter(Boolean);
/** The sets as they stand before an auction, for reading: no game needed. held: PSL 12 players who already have a team. */
export function catalogue(mode) {
  const m = MODES[mode].retain ? mode : 'full'; // a quick auction draws its players from the full list
  const held = m === 'full' ? [] : CLUBS.flatMap((club) => [...known(club), ...PSL12.EXTRA[club]].map((n) => ({ club, id: byName.get(n).id }))), gone = new Set(held.map((x) => x.id));
  const sets = buildSets(m, PLAYERS.filter((p) => !p.psl12 && !gone.has(p.id) && (m !== 'full' || !p.wide)).map((p) => p.id));
  for (const s of sets) s.ids.sort((a, b) => a - b);
  return { mode: m, held, sets };
}
function startRetentions(g, now) {
  for (const t of g.teams) for (const n of known(t.club)) keep(t, byName.get(n));
  for (const t of g.teams) for (const n of PSL12.EXTRA[t.club]) t.squad.push({ id: byName.get(n).id, price: 0, kept: true, extra: true });
  g.phase = 'retain'; g.resumeAt = now + RETAIN_MS;
  for (const t of g.teams) t.ready = PSL12.FINAL;
  if (PSL12.FINAL) return finishRetentions(g, now);
  for (const t of g.teams.filter((x) => x.bot)) autoRetain(g, t);
}
/** Why this choice is not allowed, or null. */
export function retainProblem(g, ti, ids) {
  const t = g.teams[ti], options = new Set(canRetain(t).map((p) => p.id));
  if (!Array.isArray(ids) || new Set(ids).size !== ids.length || !ids.every((id) => options.has(id))) return 'bad';
  if (t.squad.length + ids.length > PSL12.MAX_KEEP) return 'many';
  if (overseasCount(t) + ids.filter((id) => player(id).country !== 'PAK').length > MODES[g.mode].overseas) return 'overseas';
  const cost = ids.reduce((s, id) => s + fee(player(id)), 0), left = MODES[g.mode].squad - t.squad.length - ids.length;
  return t.purse - cost < MIN_PRICE * left ? 'purse' : null;
}
export function retain(g, ti, ids, now) {
  if (g.phase !== 'retain' || g.teams[ti].ready || retainProblem(g, ti, ids)) return false;
  for (const id of ids) keep(g.teams[ti], player(id));
  g.teams[ti].ready = true; g.seq++;
  if (g.teams.every((t) => t.ready)) finishRetentions(g, now);
  return true;
}
function autoRetain(g, t) {
  const target = PSL12.MAX_KEEP - Math.floor(rnd(g) * 3);
  for (const p of canRetain(t)) {
    if (t.squad.length >= target) break;
    if (p.country !== 'PAK' && overseasCount(t) >= MODES[g.mode].overseas) continue;
    const left = MODES[g.mode].squad - t.squad.length - 1;
    if (rnd(g) < 0.85 && t.purse - fee(p) > left * 190) keep(t, p);
  }
  t.ready = true;
}
function finishRetentions(g, now) {
  const kept = new Set(g.teams.flatMap((t) => t.squad.map((s) => s.id)));
  fillSets(g, PLAYERS.filter((p) => !p.psl12 && !kept.has(p.id)).map((p) => p.id), now);
}

/* ---- Host pause ---- */
export function pause(g, on, now) {
  if (g.phase === 'over' || !!g.frozen === on) return false;
  if (on) g.frozen = now;
  else {
    const gap = now - g.frozen; g.frozen = 0;
    if (g.resumeAt) g.resumeAt += gap;
    if (g.lot) { g.lot.endsAt += gap; if (g.lot.botAt) g.lot.botAt += gap; }
  }
  g.seq++;
  return true;
}

function openLot(g, now) {
  if (g.teams.every((t) => !slotsLeft(g, t))) return finish(g);
  if (!g.queue.length) {
    if (g.round === 1 && g.unsold.length) {
      g.round = 2; g.queue = shuffle(g, g.unsold); g.unsold = []; g.seen = [];
      g.sets.push({ code: 'ACC', name: 'Accelerated round', ids: [...g.queue].sort((a, b) => a - b) }); g.done = 0; g.total = g.queue.length;
    } else return finish(g);
  }
  const set = g.round === 2 ? g.sets.length - 1 : g.sets.findIndex((s) => s.ids.includes(g.queue[0]));
  if (set !== g.set) {
    g.set = set; g.phase = 'intro'; g.lot = null; g.seq++;
    g.resumeAt = now + (isFast(g) ? FAST_INTRO_MS : INTRO_MS * PACE[g.pace]);
    return;
  }
  const id = g.queue.shift();
  g.seen.push(id);
  const p = player(id);
  g.done++; g.seq++;
  g.phase = 'bidding';
  g.lot = { id, base: g.round === 2 ? MIN_PRICE : p.base, price: 0, leader: null, passed: [], bids: 0, history: [], jumped: false, limits: [], endsAt: 0, botAt: 0, span: 0 };
  g.lot.limits = g.teams.map((t) => (t.bot ? botLimit(g, t, p) : 0));
  schedule(g, now, true);
}

/** What a computer team is willing to pay for this player. */
function botLimit(g, t, p) {
  const left = slotsLeft(g, t);
  if (!left) return 0;
  const money = g.teams.reduce((s, x) => s + x.purse, 0);
  const slots = g.teams.reduce((s, x) => s + slotsLeft(g, x), 0);
  const upcoming = [p.id, ...g.queue].map((id) => player(id).worth).sort((a, b) => b - a).slice(0, slots);
  const heat = Math.min(1.7, Math.max(0.6, money / upcoming.reduce((a, b) => a + b, 0)));
  const gaps = missing(g, t);
  const wanted = (p.role === 'W' && gaps.keeper) || ('BWA'.includes(p.role) && gaps.bat) || ('FSA'.includes(p.role) && gaps.bowl);
  const forced = Object.values(gaps).reduce((a, b) => a + b, 0) >= left;
  let mult = wanted ? 1.12 : forced ? 0.35 : 0.9;
  if (p.role === 'W' && !gaps.keeper) mult *= 0.6;
  const limit = p.worth * heat * mult * (0.7 + rnd(g) * 0.6);
  // Never put more than about 45% of the spare purse on one player.
  return Math.min(Math.max(limit, wanted && forced ? p.base : 0), Math.max(MIN_PRICE, maxBid(g, t) * (left <= 2 ? 1 : 0.45)));
}

const canPlay = (g, i) => { if (g.phase !== 'bidding') return slotsLeft(g, g.teams[i]) > 0; const w = whyNot(g, i); return w === null || w === 'leading'; };
/** Nobody human can or wants to bid, so the lot can run quickly. */
/** During the hammer pause it answers for the lot that was just decided. */
export const isFast = (g) => g.teams.every((t, i) => t.bot || t.away || (!canPlay(g, i)));
const willing = (g) => g.teams.map((t, i) => i).filter((i) => g.teams[i].bot && whyNot(g, i) === null && nextPrice(g) <= g.lot.limits[i]);

function schedule(g, now, opening = false) {
  const fast = isFast(g);
  const span = fast ? FAST_MS : (opening ? OPEN_MS : BID_MS) * PACE[g.pace];
  g.lot.span = span; g.lot.endsAt = now + span;
  g.lot.botAt = willing(g).length ? now + (fast ? 160 : ((opening ? 1500 : 700) + rnd(g) * 1700) * PACE[g.pace]) : 0;
}

export function bid(g, ti, now, expected) {
  if (whyNot(g, ti) !== null) return false;
  const price = nextPrice(g);
  if (expected !== undefined && expected !== price) return false; // someone else got in first
  return lead(g, ti, now, price, false);
}
/** Raises the Golden Bat: a bid at any higher step the team can afford. */
export function golden(g, ti, now, price) {
  if (whyNot(g, ti) !== null || !Number.isFinite(price) || price <= nextPrice(g) || price > maxBid(g, g.teams[ti]) || !onStep(g, price)) return false;
  return lead(g, ti, now, price, true);
}
function lead(g, ti, now, price, jumped) {
  remember(g, ti, jumped);
  g.lot.price = price; g.lot.leader = ti; g.lot.bids++; g.lot.jumped = jumped;
  g.lot.history.unshift(jumped ? [ti, price, 1] : [ti, price]); g.lot.history.length = Math.min(g.lot.history.length, 6); g.seq++;
  schedule(g, now);
  return true;
}

export function pass(g, ti, now) {
  if (g.phase !== 'bidding' || g.lot.leader === ti || g.lot.passed.includes(ti)) return false;
  g.lot.passed.push(ti); g.seq++;
  if (isFast(g)) schedule(g, now);
  return true;
}

export function setAway(g, ti, away, now) {
  if (g.teams[ti].away === away) return;
  g.teams[ti].away = away; g.seq++;
  if (g.phase === 'bidding' && away && isFast(g)) schedule(g, now);
}

/** Moves the auction forward. Returns true when something changed. */
export function tick(g, now) {
  if (g.phase === 'over' || g.frozen) return false;
  if (g.phase === 'retain') {
    if (now < g.resumeAt) return false;
    for (const t of g.teams) t.ready = true; // out of time: keep only what is already confirmed
    finishRetentions(g, now); return true;
  }
  if (g.phase === 'pause' || g.phase === 'intro') { if (now < g.resumeAt) return false; openLot(g, now); return true; }
  if (g.lot.botAt && now >= g.lot.botAt) {
    const w = willing(g);
    g.lot.botAt = 0;
    if (w.length) {
      const ti = pick(g, w), far = goldenPrices(g, Math.min(g.lot.limits[ti] * 0.75, maxBid(g, g.teams[ti])));
      return far.length && rnd(g) < 0.3 ? golden(g, ti, now, pick(g, far)) : bid(g, ti, now);
    }
  }
  if (now < g.lot.endsAt) return false;
  hammer(g, now);
  return true;
}

function hammer(g, now) {
  const { id, leader, price } = g.lot;
  const fast = isFast(g);
  if (leader === null) g.unsold.push(id);
  else { g.teams[leader].purse -= price; g.teams[leader].squad.push({ id, price }); }
  if (leader !== null) settle(g);
  g.last = { id, team: leader, price };
  g.log.unshift(g.last);
  g.phase = 'pause'; g.resumeAt = now + (fast ? FAST_PAUSE_MS : PAUSE_MS * PACE[g.pace]); g.seq++;
}

/* ---- The story of the auction: Golden Bats and bidding wars ---- */
/** Two teams answering each other for this many bids in a row is a bidding war. */
export const WAR = 6;
const newTale = (teams) => ({ bats: teams.map(() => 0), hits: teams.map(() => 0), wars: {}, longest: null });
function remember(g, ti, jumped) {
  const [last, before] = g.lot.history, lot = g.lot;
  g.tale ??= newTale(g.teams); lot.wars ??= {}; // a game saved before this was added
  if (jumped) g.tale.bats[ti]++;
  lot.run = !last ? 1 : before?.[0] === ti ? (lot.run ?? 2) + 1 : 2;
  if (lot.run >= WAR) { const pair = [ti, last[0]].sort((a, b) => a - b).join('-'); lot.wars[pair] = Math.max(lot.wars[pair] ?? 0, lot.run); }
}
/** The hammer fell: count this player's wars, and the Golden Bat that won them. */
function settle(g) {
  const { id, leader, price, jumped, wars = {} } = g.lot, tale = (g.tale ??= newTale(g.teams));
  if (jumped) tale.hits[leader]++;
  for (const [pair, bids] of Object.entries(wars)) {
    tale.wars[pair] = (tale.wars[pair] ?? 0) + 1;
    if (bids > (tale.longest?.bids ?? 0)) tale.longest = { pair: pair.split('-').map(Number), bids, id, price, team: leader };
  }
}
/** Who raised the Golden Bat most, who fought most, and with whom. Null when nothing was recorded. */
export function story(g) {
  if (!g.tale) return null;
  const { bats, hits, wars, longest } = g.tale, pairs = Object.entries(wars).map(([k, n]) => ({ pair: k.split('-').map(Number), n })).sort((a, b) => b.n - a.n);
  const fighters = g.teams.map((_, i) => {
    const mine = pairs.filter((p) => p.pair.includes(i)), rivals = mine.map((p) => ({ i: p.pair[0] === i ? p.pair[1] : p.pair[0], n: p.n }));
    return { i, n: mine.reduce((s, p) => s + p.n, 0), rivals };
  }).sort((a, b) => b.n - a.n);
  return { bats: bats.map((n, i) => ({ i, n, hits: hits[i] })).sort((a, b) => b.n - a.n || b.hits - a.hits), fighters, feud: pairs[0] ?? null, longest };
}

/** The highest prices paid with the hammer, dearest first. */
export const dearestBuys = (g, n = 5) => g.teams.flatMap((t, team) => t.squad.filter((s) => !s.kept && !s.auto).map((s) => ({ ...s, team }))).sort((a, b) => b.price - a.price).slice(0, n);

/** Short squads are completed with unsold players at the minimum price. */
function finish(g) {
  const left = [...new Set([...g.unsold, ...g.queue])];
  for (let open = true; open;) {
    open = false;
    for (const t of g.teams) {
      if (!slotsLeft(g, t)) continue;
      const roomAbroad = overseasCount(t) < MODES[g.mode].overseas;
      const gaps = missing(g, t);
      const fits = left.filter((id) => roomAbroad || player(id).country === 'PAK');
      const helps = (id) => (gaps.keeper && player(id).role === 'W') || (gaps.bat && 'BWA'.includes(player(id).role)) || (gaps.bowl && 'FSA'.includes(player(id).role));
      const id = fits.find(helps) ?? fits[0];
      if (id === undefined) continue;
      left.splice(left.indexOf(id), 1);
      t.squad.push({ id, price: MIN_PRICE, auto: true }); t.purse -= MIN_PRICE;
      open = true;
    }
  }
  g.unsold = left; g.queue = []; g.phase = 'over'; g.lot = null; g.seasonSeed = Math.floor(rnd(g) * 2 ** 31); g.seq++;
}

/** The franchise's real PSL 11 squad, cut to the same size, scored the same way. */
export function realSquad(g, club) {
  const m = MODES[g.mode], all = PLAYERS.filter((p) => p.club === club && !p.psl12 && (m.retain || !p.wide)).sort((a, b) => b.rating - a.rating), t = { squad: [] };
  const abroad = () => t.squad.filter((s) => player(s.id).country !== 'PAK').length;
  const add = (p) => { if (!p || t.squad.length >= m.squad || t.squad.some((s) => s.id === p.id) || (p.country !== 'PAK' && abroad() >= m.overseas)) return; t.squad.push({ id: p.id, price: p.value }); };
  add(all.find((p) => p.role === 'W'));
  for (const roles of ['BWA', 'FSA']) for (const p of all.filter((x) => roles.includes(x.role)).slice(0, roles === 'BWA' ? m.need.bat : m.need.bowl)) add(p);
  all.forEach(add);
  return { squad: t.squad, score: score(g, t) };
}

export function standings(g) {
  return g.teams.map((t, i) => ({ i, score: score(g, t), purse: t.purse })).sort((a, b) => b.score - a.score || b.purse - a.purse);
}

/** State that is safe to send to players: no computer limits, times as "ms left". */
export function view(g, now) {
  const { queue, resumeAt, rs, ...rest } = g; // rs would let someone predict the computer teams
  const at = g.frozen || now;
  const v = { ...rest, log: g.log.slice(0, 12), fast: g.phase === 'bidding' && isFast(g) };
  if (g.lot) { const { limits, botAt, endsAt, ...lot } = g.lot; v.lot = { ...lot, left: Math.max(0, endsAt - at) }; }
  if (g.phase === 'retain') v.left = Math.max(0, resumeAt - at);
  return v;
}

/** A PSL 12 game saved when squads had 13 players gets the players that squads of 18 need. */
function addMissingPlayers(g) {
  if (g.mode !== 'psl12' || g.phase === 'retain' || g.phase === 'over' || g.sets.some((s) => s.ids.some((id) => player(id).wide))) return;
  const ids = PLAYERS.filter((p) => p.wide).map((p) => p.id);
  if (g.round === 2) g.sets.at(-1).ids.push(...ids);
  else GROUPS.forEach(([role, name, code]) => g.sets.push({ code: code + 3, name: `${name} 3`, ids: ids.filter((id) => player(id).role === role) }));
  g.queue.push(...(g.round === 2 ? ids : g.sets.slice(-GROUPS.length).flatMap((s) => s.ids))); g.total += ids.length;
}
/** Restart the clock after a saved game is loaded. */
export function resume(g, now) {
  addMissingPlayers(g);
  if (g.frozen) return g;
  if (g.phase === 'retain') g.resumeAt = now + RETAIN_MS;
  if (g.phase === 'bidding') schedule(g, now, g.lot.leader === null);
  if (g.phase === 'pause' || g.phase === 'intro') g.resumeAt = now + 1200;
  return g;
}
