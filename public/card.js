// The shareable squad picture (4:5, the Instagram portrait size) in the franchise's colours.
import { PLAYERS } from './players.js';
import { FRANCHISES, crestShapes } from './franchises.js';
import { MODES } from './engine.js';
import { t, money, paid, dearest, getLang, teamName, playerName } from './i18n.js';

const onColour = (hex) => { const [a, b, c] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return a * 0.299 + b * 0.587 + c * 0.114 > 140 ? '#141414' : '#ffffff'; };
export const LATIN = 'Bahnschrift, "Roboto Condensed", "Arial Narrow", sans-serif', URDU = '"Noto Nastaliq Urdu", Bahnschrift, "Roboto Condensed", "Noto Naskh Arabic", "Segoe UI", Tahoma, sans-serif';

export async function squadCard(g, team, score, place) {
  const W = 1080, H = 1350, f = FRANCHISES[team.club], c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d'), rtl = getLang() === 'ur';
  // A picture cannot swap fonts later, so wait for the Urdu font, but not for ever.
  if (rtl) await Promise.race([document.fonts.load('700 40px "Noto Nastaliq Urdu"', 'اردو'), new Promise((r) => setTimeout(r, 6000))]).catch(() => {});
  // Urdu is laid out from the right: every x position is mirrored.
  const at = (px, w = 0) => (rtl ? W - px - w : px), flip = { left: 'right', right: 'left', center: 'center' };
  const text = (v, px, py, { size = 40, weight = 700, max = 900, align = 'left', fill = f.ink } = {}) => {
    const urdu = /[\u0600-\u06ff]/.test(v); if (urdu) { size *= 0.8; py += size * 0.06; }
    if ('wordSpacing' in x) x.wordSpacing = urdu ? '5px' : '0px';
    if ('lang' in x) x.lang = urdu ? 'ur' : 'en'; // otherwise Latin letters come out thin on an Urdu page
    do x.font = `${weight} ${size--}px ${urdu ? URDU : LATIN}`; while (x.measureText(v).width > max && size > 14);
    x.direction = urdu ? 'rtl' : 'ltr'; x.textAlign = rtl ? flip[align] : align; x.fillStyle = fill; x.fillText(v, at(px), py);
  };
  const box = (px, py, w, hh, r, fill, alpha = 1) => { x.globalAlpha = alpha; x.fillStyle = fill; x.beginPath(); x.roundRect ? x.roundRect(at(px, w), py, w, hh, r) : x.rect(at(px, w), py, w, hh); x.fill(); x.globalAlpha = 1; };
  x.fillStyle = f.main; x.fillRect(0, 0, W, H);
  // franchise pattern
  x.save(); if (rtl) { x.translate(W, 0); x.scale(-1, 1); }
  x.globalAlpha = 0.13; x.strokeStyle = x.fillStyle = f.alt; x.lineWidth = 26;
  if (f.pattern === 'chevron') for (let y = -200; y < H + 300; y += 92) { x.beginPath(); x.moveTo(-20, y); x.lineTo(W / 2, y + 220); x.lineTo(W + 20, y); x.stroke(); }
  if (f.pattern === 'ring') for (let r = 90; r < 1700; r += 92) { x.beginPath(); x.arc(W, 0, r, 0, 7); x.stroke(); }
  if (f.pattern === 'ray') for (let i = 0; i < 40; i += 2) { x.beginPath(); x.moveTo(W, 0); for (const k of [i, i + 1]) { const a = Math.PI / 2 + (k / 40) * Math.PI / 1.9; x.lineTo(W + 2200 * Math.cos(a), 2200 * Math.sin(a)); } x.fill(); }
  if (f.pattern === 'diamond') for (let yy = 0; yy < H + 90; yy += 90) for (let xx = (yy / 90) % 2 ? 45 : 0; xx < W + 90; xx += 90) { x.beginPath(); x.moveTo(xx, yy - 34); x.lineTo(xx + 34, yy); x.lineTo(xx, yy + 34); x.lineTo(xx - 34, yy); x.fill(); }
  if (f.pattern === 'crown') for (let yy = 60; yy < H + 90; yy += 110) for (let xx = (yy / 110 | 0) % 2 ? 40 : 110; xx < W + 90; xx += 140) { x.beginPath(); x.moveTo(xx - 38, yy + 24); x.lineTo(xx - 38, yy - 22); x.lineTo(xx - 17, yy); x.lineTo(xx, yy - 32); x.lineTo(xx + 17, yy); x.lineTo(xx + 38, yy - 22); x.lineTo(xx + 38, yy + 24); x.fill(); }
  x.restore();
  // truck-art edge, the game's own signature
  for (let i = 0; i <= 18; i++) for (const [r, col] of [[24, f.alt], [15, f.main], [7, onColour(f.main)]]) { x.fillStyle = col; x.beginPath(); x.arc(i * 60, 0, r, 0, 7); x.fill(); }
  // badge
  if (f.logo) { const img = new Image(); img.src = `logos/${f.logo}`; await img.decode().then(() => { const k = Math.min(190 / img.width, 200 / img.height); x.drawImage(img, at(150) - (img.width * k) / 2, 165 - (img.height * k) / 2, img.width * k, img.height * k); }).catch(() => {}); }
  else {
    x.save(); x.translate(at(60, 175), 62); x.scale(1.75, 1.75);
    for (const s of crestShapes(f)) { x.globalAlpha = s.opacity ?? 1; x.fillStyle = s.fill; x.fill(new Path2D(s.d)); }
    if ('lang' in x) x.lang = 'en';
    x.globalAlpha = 1; x.font = `700 32px ${LATIN}`; x.direction = 'ltr'; x.textAlign = 'center'; x.fillStyle = f.ink; x.fillText(team.club, 50, 74); x.restore();
  }
  text(teamName(team.club).toUpperCase(), 270, 158, { size: 96, max: 760 });
  text(t('cardOf', { n: team.name }), 272, 226, { size: 46, weight: 500, max: 750 });
  // headline numbers
  const on = onColour(f.alt), spent = team.squad.reduce((s, p) => s + p.price, 0);
  box(50, 292, 980, 112, 18, f.alt);
  [[t('cRating'), score.toFixed(1)], [t('cPlace'), `${place}/${g.teams.length}`], [t('cSpent'), money(spent)]].forEach(([k, v], i) => { const px = 213 + i * 327; text(k, px, rtl ? 324 : 330, { size: 24, weight: 500, align: 'center', fill: on }); text(v, px, 384, { size: /[\u0600-\u06ff]/.test(v) ? 36 : 50, /* tall Urdu strokes would cover the label */ align: 'center', fill: on, max: 300 }); });
  // players
  const list = [...team.squad].sort(dearest), row = Math.min(112, 800 / list.length);
  list.forEach((s, i) => {
    const p = PLAYERS[s.id], y = 432 + i * row, mid = y + (row - 8) / 2, size = Math.min(46, row * 0.56);
    box(50, y, 980, row - 8, 12, f.main); box(50, y, 980, row - 8, 12, f.ink, i ? 0.1 : 0.2);
    const tagH = Math.min(38, row - 18);
    box(66, mid - tagH / 2, 100, tagH, 8, f.alt); text(t(`tag${p.role}`), 116, mid + 9, { size: 25, align: 'center', fill: on, max: 86 });
    text(playerName(p) + (p.country === 'PAK' ? '' : ' *'), 186, mid + size * 0.35, { size, max: 560 });
    text(paid(s), 1008, mid + size * 0.33, { size: size * 0.88, weight: 600, align: 'right', max: 250 });
  });
  box(0, 1272, W, 78, 0, f.alt);
  text('AIK DO TEEN', 50, 1323, { size: 36, fill: on }); text(t('cFoot'), 1030, 1321, { size: 26, weight: 500, align: 'right', fill: on, max: 640 });
  return c;
}
