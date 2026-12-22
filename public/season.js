// A make-believe season with the squads people bought. Same seed, same season, so everyone in a room sees the same one.
import { PLAYERS } from './players.js';

function generator(seed) { let s = seed | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function playSeason(g) {
  const rand = generator(g.seasonSeed), bell = () => (rand() + rand() + rand() - 1.5) / 0.5; // roughly -3 to 3
  const squads = g.teams.map((t) => {
    const all = t.squad.map((s) => PLAYERS[s.id]), mean = (a) => (a.length ? a.reduce((s, p) => s + p.rating, 0) / a.length : 60);
    const best = (roles, n) => { const a = all.filter((p) => roles.includes(p.role)).sort((x, y) => y.rating - x.rating).slice(0, n); return { list: a, power: (mean(a) * a.length + 58 * (n - a.length)) / n }; };
    return { bat: best('BWA', 5), bowl: best('FSA', 4), all };
  });
  const runs = {}, wickets = {}, add = (o, id, n) => { o[id] = (o[id] ?? 0) + n; };
  const choose = (list, weight) => { const w = list.map(weight), sum = w.reduce((a, b) => a + b, 0); let x = rand() * sum; return list[w.findIndex((v) => (x -= v) <= 0)] ?? list[0]; };
  function innings(bat, bowl) {
    const total = Math.round(Math.max(88, Math.min(248, 168 + (squads[bat].bat.power - squads[bowl].bowl.power) * 2 + bell() * 17)));
    return { total, wkts: Math.max(2, Math.min(9, Math.round(6 - (total - 168) / 18 + bell()))) };
  }
  const star = (team, total, wkts, chase) => {
    const { bat, bowl, all } = squads[team];
    const batter = choose(bat.list.length ? bat.list : all, (p) => (p.rating - 55) ** 2), bowler = choose(bowl.list.length ? bowl.list : all, (p) => (p.rating - 55) ** 2);
    const r = Math.round(total * (0.27 + rand() * 0.24)), w = Math.max(1, Math.min(wkts, 5, 2 + Math.floor(rand() * 3)));
    add(runs, batter.id, r); add(wickets, bowler.id, w);
    return { batter: batter.id, runs: r, bowler: bowler.id, wickets: w };
  };
  function match(a, b, stage = 'league') {
    if (rand() < 0.5) [a, b] = [b, a]; // a bats first
    const first = innings(a, b); let second = innings(b, a);
    if (second.total === first.total) second.total += rand() < 0.5 ? 1 : -1;
    const won = second.total > first.total ? b : a;
    if (won === b) second = { total: first.total + 1 + Math.floor(rand() * 5), wkts: Math.min(second.wkts, 9) };
    const lost = won === a ? b : a, sa = star(a, first.total, second.wkts), sb = star(b, second.total, first.wkts), s = won === a ? sa : sb;
    const by = won === a ? first.total - second.total : 10 - second.wkts, unit = won === a ? 'runs' : 'wickets';
    const close = unit === 'runs' ? by <= 8 : by <= 2, big = unit === 'runs' ? by >= 45 : by >= 8;
    return { a, b, stage, first, second, won, lost, by, unit, star: s, kind: close ? 'close' : big ? 'big' : s.wickets >= 4 ? 'bowl' : 'bat', n: Math.floor(rand() * 1000) };
  }
  const n = g.teams.length, matches = [], table = g.teams.map((_, i) => ({ i, p: 0, w: 0, l: 0, pts: 0, diff: 0 }));
  for (let round = 0; round < (n <= 4 ? 2 : 1); round++) for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) matches.push(match(a, b));
  for (const m of matches) { const d = m.first.total - m.second.total; table[m.a].diff += d; table[m.b].diff -= d; for (const t of [m.a, m.b]) { table[t].p++; if (m.won === t) { table[t].w++; table[t].pts += 2; } else table[t].l++; } }
  table.sort((x, y) => y.pts - x.pts || y.diff - x.diff);
  const top = table.map((t) => t.i), knock = [];
  const play = (a, b, stage) => { const m = match(a, b, stage); knock.push(m); return m; };
  let final;
  if (n <= 4) final = play(top[0], top[1], 'final');
  else { const q = play(top[0], top[1], 'qualifier'), e = play(top[2], top[3], 'eliminator'), e2 = play(q.lost, e.won, 'eliminator2'); final = play(q.won, e2.won, 'final'); }
  const leader = (o) => Object.entries(o).sort((x, y) => y[1] - x[1])[0];
  return { table, matches, knock, champion: final.won, topRuns: leader(runs), topWickets: leader(wickets) };
}
