// The shareable squad picture (4:5, the Instagram portrait size) in the franchise's colours.
import { PLAYERS } from './players.js';
import { FRANCHISES, crestShapes } from './franchises.js';
import { MODES, story, standings, dearestBuys, isCaptain } from './engine.js';
import { t, money, paid, dearest, getLang, teamName, teamShort, playerName } from './i18n.js';

const onColour = (hex) => { const [a, b, c] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return a * 0.299 + b * 0.587 + c * 0.114 > 140 ? '#141414' : '#ffffff'; };
export const LATIN = '"Barlow Semi Condensed", "Arial Narrow", sans-serif', URDU = '"Noto Nastaliq Urdu", "Barlow Semi Condensed", "Noto Naskh Arabic", "Segoe UI", Tahoma, sans-serif';

const W = 1080, H = 1350;
/** An empty picture in these colours, with helpers that turn everything round for Urdu. */
async function canvas(f) {
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d'), rtl = getLang() === 'ur';
  // A picture cannot swap fonts later, so wait for them, but not for ever.
  await Promise.race([Promise.all([document.fonts.load('700 40px "Barlow Semi Condensed"'), document.fonts.load('600 40px Barlow'), rtl && document.fonts.load('700 40px "Noto Nastaliq Urdu"', 'اردو')]), new Promise((r) => setTimeout(r, 6000))]).catch(() => {});
  // Urdu is laid out from the right: every x position is mirrored.
  const at = (px, w = 0) => (rtl ? W - px - w : px), flip = { left: 'right', right: 'left', center: 'center' };
  const text = (v, px, py, { size = 40, weight = 700, max = 900, align = 'left', fill = f.ink } = {}) => {
    const urdu = /[\u0600-\u06ff]/.test(v); if (urdu) { size *= 0.8; py += size * 0.06; }
    if ('wordSpacing' in x) x.wordSpacing = urdu ? '5px' : '0px';
    if ('lang' in x) x.lang = urdu ? 'ur' : 'en'; // otherwise Latin letters come out thin on an Urdu page
    do x.font = `${weight} ${size--}px ${urdu ? URDU : weight < 600 ? `Barlow, ${LATIN}` : LATIN}`; while (x.measureText(v).width > max && size > 14);
    x.direction = urdu ? 'rtl' : 'ltr'; x.textAlign = rtl ? flip[align] : align; x.fillStyle = fill; x.fillText(v, at(px), py);
  };
  const box = (px, py, w, hh, r, fill, alpha = 1) => { x.globalAlpha = alpha; x.fillStyle = fill; x.beginPath(); x.roundRect ? x.roundRect(at(px, w), py, w, hh, r) : x.rect(at(px, w), py, w, hh); x.fill(); x.globalAlpha = 1; };
  /** A franchise's badge, centred on this point. */
  const badge = async (club, cx, cy, size) => {
    const b = FRANCHISES[club];
    if (b.logo) { const img = new Image(); img.src = `logos/${b.logo}`; await img.decode().then(() => { const k = Math.min(size / img.width, size / img.height); x.drawImage(img, at(cx) - (img.width * k) / 2, cy - (img.height * k) / 2, img.width * k, img.height * k); }).catch(() => {}); return; }
    const k = size / 116;
    x.save(); x.translate(at(cx) - 50 * k, cy - 58 * k); x.scale(k, k);
    for (const s of crestShapes(b)) { x.globalAlpha = s.opacity ?? 1; x.fillStyle = s.fill; x.fill(new Path2D(s.d)); }
    if ('lang' in x) x.lang = 'en';
    x.globalAlpha = 1; x.font = `700 32px ${LATIN}`; x.direction = 'ltr'; x.textAlign = 'center'; x.fillStyle = b.ink; x.fillText(club, 50, 74); x.restore();
  };
  /** The truck-art edge and the strip at the bottom, the game's own signature. */
  const frame = (foot) => {
    for (let i = 0; i <= 18; i++) for (const [r, col] of [[24, f.alt], [15, f.main], [7, onColour(f.main)]]) { x.fillStyle = col; x.beginPath(); x.arc(i * 60, 0, r, 0, 7); x.fill(); }
    box(0, 1272, W, 78, 0, f.alt);
    text('AIK DO TEEN', 50, 1323, { size: 36, fill: onColour(f.alt) }); text(foot, 1030, 1321, { size: 26, weight: 500, align: 'right', fill: onColour(f.alt), max: 640 });
  };
  x.fillStyle = f.main; x.fillRect(0, 0, W, H);
  return { c, x, rtl, text, box, badge, frame };
}

/** One team's squad, in its own colours. */
export async function squadCard(g, team, score, place) {
  const f = FRANCHISES[team.club], { c, x, rtl, text, box, badge, frame } = await canvas(f);
  // franchise pattern
  x.save(); if (rtl) { x.translate(W, 0); x.scale(-1, 1); }
  x.globalAlpha = 0.13; x.strokeStyle = x.fillStyle = f.alt; x.lineWidth = 26;
  if (f.pattern === 'chevron') for (let y = -200; y < H + 300; y += 92) { x.beginPath(); x.moveTo(-20, y); x.lineTo(W / 2, y + 220); x.lineTo(W + 20, y); x.stroke(); }
  if (f.pattern === 'ring') for (let r = 90; r < 1700; r += 92) { x.beginPath(); x.arc(W, 0, r, 0, 7); x.stroke(); }
  if (f.pattern === 'ray') for (let i = 0; i < 40; i += 2) { x.beginPath(); x.moveTo(W, 0); for (const k of [i, i + 1]) { const a = Math.PI / 2 + (k / 40) * Math.PI / 1.9; x.lineTo(W + 2200 * Math.cos(a), 2200 * Math.sin(a)); } x.fill(); }
  if (f.pattern === 'diamond') for (let yy = 0; yy < H + 90; yy += 90) for (let xx = (yy / 90) % 2 ? 45 : 0; xx < W + 90; xx += 90) { x.beginPath(); x.moveTo(xx, yy - 34); x.lineTo(xx + 34, yy); x.lineTo(xx, yy + 34); x.lineTo(xx - 34, yy); x.fill(); }
  if (f.pattern === 'crown') for (let yy = 60; yy < H + 90; yy += 110) for (let xx = (yy / 110 | 0) % 2 ? 40 : 110; xx < W + 90; xx += 140) { x.beginPath(); x.moveTo(xx - 38, yy + 24); x.lineTo(xx - 38, yy - 22); x.lineTo(xx - 17, yy); x.lineTo(xx, yy - 32); x.lineTo(xx + 17, yy); x.lineTo(xx + 38, yy - 22); x.lineTo(xx + 38, yy + 24); x.fill(); }
  x.restore();
  frame(t('cFoot'));
  await badge(team.club, 150, 163, 203);
  text(teamName(team.club).toUpperCase(), 270, 158, { size: 96, max: 760 });
  text(t('cardOf', { n: team.name }), 272, 226, { size: 46, weight: 500, max: 750 });
  // headline numbers
  const on = onColour(f.alt), spent = team.squad.reduce((s, p) => s + p.price, 0);
  box(50, 292, 980, 112, 18, f.alt);
  [[t('cRating'), score.toFixed(1)], [t('cPlace'), `${place}/${g.teams.length}`], [t('cSpent'), money(spent)]].forEach(([k, v], i) => { const px = 213 + i * 327; text(k, px, rtl ? 324 : 330, { size: 24, weight: 500, align: 'center', fill: on }); text(v, px, 384, { size: /[\u0600-\u06ff]/.test(v) ? 36 : 50, /* tall Urdu strokes would cover the label */ align: 'center', fill: on, max: 300 }); });
  // players
  const list = [...team.squad].sort(dearest);
  if (list.length > 13) { // two columns, so the names of a big squad stay readable
    const tall = 828 / Math.ceil(list.length / 2);
    list.forEach((s, i) => {
      const p = PLAYERS[s.id], left = 50 + (i % 2) * 497, y = 424 + (i >> 1) * tall, mid = y + (tall - 8) / 2;
      box(left, y, 483, tall - 8, 12, f.main); box(left, y, 483, tall - 8, 12, f.ink, i > 1 ? 0.1 : 0.2);
      box(left + 12, mid - 19, 82, 38, 8, f.alt); text(t(`tag${p.role}`), left + 53, mid + 8, { size: 22, align: 'center', fill: on, max: 70 });
      const name = playerName(p) + (p.country === 'PAK' ? '' : ' *') + (isCaptain(g, team.club, s.id) ? ` (${t('capShort')})` : '');
      if (rtl) { text(name, left + 108, mid + 8, { size: 33, max: 240 }); text(paid(s), left + 471, mid + 8, { size: 26, weight: 500, align: 'right', max: 118 }); } // tall letters: one line
      else { text(name, left + 108, mid - 2, { size: 33, max: 362 }); text(paid(s), left + 108, mid + 29, { size: 26, weight: 500, max: 362 }); }
    });
    return c;
  }
  const row = Math.min(112, 800 / list.length);
  list.forEach((s, i) => {
    const p = PLAYERS[s.id], y = 432 + i * row, mid = y + (row - 8) / 2, size = Math.min(46, row * 0.56);
    box(50, y, 980, row - 8, 12, f.main); box(50, y, 980, row - 8, 12, f.ink, i ? 0.1 : 0.2);
    const tagH = Math.min(38, row - 18);
    box(66, mid - tagH / 2, 100, tagH, 8, f.alt); text(t(`tag${p.role}`), 116, mid + 9, { size: 25, align: 'center', fill: on, max: 86 });
    text(playerName(p) + (p.country === 'PAK' ? '' : ' *') + (isCaptain(g, team.club, s.id) ? ` (${t('capShort')})` : ''), 186, mid + size * 0.35, { size, max: 560 });
    text(paid(s), 1008, mid + size * 0.33, { size: size * 0.88, weight: 600, align: 'right', max: 250 });
  });
  return c;
}

/** The names of everyone who shares first place. */
export const leaders = (g, list) => list.filter((r) => r.n === list[0].n).map((r) => teamShort(g.teams[r.i].club)).join(' + ');
export const timesOf = (n) => (n === 1 ? t('once') : t('times', { n }));
/** The whole auction in five headlines. */
export async function storyCard(g, me) {
  const f = { main: '#020e3e', ink: '#ffffff', alt: '#a0f90e' }, { c, rtl, text, box, badge, frame } = await canvas(f);
  const s = story(g), table = standings(g), first = table[0], my = table.findIndex((r) => r.i === me) + 1, club = (i) => g.teams[i].club, short = (i) => teamShort(club(i));
  const top = dearestBuys(g, 1)[0];
  const rows = [
    [t('winner'), teamName(club(first.i)), `${t('rating')} ${first.score.toFixed(1)}`, [first.i]],
    s?.bats[0].n && [t('mostBats'), leaders(g, s.bats), timesOf(s.bats[0].n), s.bats.filter((r) => r.n === s.bats[0].n).map((r) => r.i).slice(0, 2)],
    s?.fighters[0].n && [t('mostWars'), leaders(g, s.fighters), timesOf(s.fighters[0].n), s.fighters.filter((r) => r.n === s.fighters[0].n).map((r) => r.i).slice(0, 2)],
    s?.feud && [t('feud'), t('versus', { a: short(s.feud.pair[0]), b: short(s.feud.pair[1]) }), timesOf(s.feud.n), s.feud.pair],
    s?.longest && [t('longest'), playerName(PLAYERS[s.longest.id]), t('longestInfo', { n: s.longest.bids, t: short(s.longest.team), x: money(s.longest.price) }), s.longest.pair],
    top && [t('top'), playerName(PLAYERS[top.id]), `${short(top.team)}, ${money(top.price)}`, [top.team]],
  ].filter(Boolean);
  frame(t('cFoot').replace(/^[^.۔]*[.۔]\s*/, ''));
  text(t('story'), 50, rtl ? 118 : 122, { size: rtl ? 62 : 78, max: 980 });
  text(`${teamName(club(me))}: ${t('place')} ${my}/${g.teams.length}`, 50, 186, { size: 38, weight: 500, fill: f.alt, max: 980 });
  const tall = Math.min(204, 1040 / rows.length);
  for (const [n, [label, big, small, who]] of rows.entries()) {
    const y = 218 + n * tall, mid = y + (tall - 14) / 2, b = FRANCHISES[club(who[0])];
    box(50, y, 980, tall - 14, 20, b.main); box(50, y, 12, tall - 14, 6, b.alt);
    text(label, 90, mid - (rtl ? 54 : 40), { size: 28, weight: 500, fill: b.ink, max: 620 });
    text(big, 90, mid + (rtl ? 12 : 16), { size: rtl ? 46 : 54, fill: b.ink, max: 640 });
    text(small, 90, mid + 62, { size: 30, weight: 500, fill: b.ink, max: 640 });
    const size = Math.min(128, tall - 40);
    // Light plate, so a badge never disappears into its own colour.
    for (const [k, i] of who.entries()) { const cx = who.length > 1 ? 815 + k * 135 : 945; box(cx - 62, y + 10, 124, tall - 34, 16, '#ffffff', 0.16); await badge(club(i), cx, mid, size); }
  }
  return c;
}
