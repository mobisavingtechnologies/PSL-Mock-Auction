// Serves the site and runs friend rooms. No dependencies. Rooms live in memory, so run a single copy.
import http from 'node:http';
import net from 'node:net';
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import * as E from './public/engine.js';
import { CLUBS } from './public/franchises.js';

const FILES = { '/': ['index.html', 'text/html'], '/style.css': ['style.css', 'text/css'], '/icon.svg': ['icon.svg', 'image/svg+xml'] };
for (const f of ['app', 'card', 'engine', 'players', 'stats', 'franchises', 'psl12', 'season', 'daily', 'i18n', 'names-ur', 'lines', 'lines-ur', 'lines-en', 'voice']) FILES[`/${f}.js`] = [`${f}.js`, 'text/javascript'];
FILES['/manifest.webmanifest'] = ['manifest.webmanifest', 'application/manifest+json'];
for (const f of ['icon-192', 'icon-512', 'icon-maskable', 'apple-touch-icon']) FILES[`/${f}.png`] = [`${f}.png`, 'image/png'];
for (const f of ['barlow-400', 'barlow-600', 'barlow-semi-condensed-700']) FILES[`/${f}.woff2`] = [`${f}.woff2`, 'font/woff2'];
const OFFLINE = Object.keys(FILES); // what a phone keeps for offline play; the files below are not part of it
FILES['/og.png'] = ['og.png', 'image/png']; FILES['/sw.js'] = ['sw.js', 'text/javascript'];
// Only Urdu needs the font, so app.js saves it for offline play when Urdu is picked. A new font needs a new file name.
FILES['/nastaliq-v23.woff2'] = ['nastaliq-v23.woff2', 'font/woff2']; for (const f of ['nastaliq-OFL.txt', 'barlow-OFL.txt']) FILES[`/${f}`] = [f, 'text/plain'];
const read = (name) => readFile(new URL(`./public/${name}`, import.meta.url));
let build;
/** The offline file list, with a version that changes when any file does, so phones pick up updates. */
const buildInfo = () => (build ??= Promise.all([...OFFLINE.map((p) => FILES[p][0]), 'sw.js'].map(read)).then((all) => {
  const hash = createHash('sha256'); for (const b of all) hash.update(b);
  return { version: hash.digest('hex').slice(0, 12), files: OFFLINE };
}).catch((e) => { build = null; throw e; }));
/** Link previews need full addresses, and an invite link can name its room or the daily challenge. */
function preview(html, req, url) {
  const host = /^[a-z0-9.-]+(:\d+)?$/i.test(req.headers.host ?? '') ? req.headers.host : '';
  if (host) html = html.replace('content="/og.png"', `content="${/^(localhost|127\.)/.test(host) ? 'http' : 'https'}://${host}/og.png"`);
  const room = url.searchParams.get('room') ?? '';
  const title = /^[A-Za-z]{5}$/.test(room) ? `Room ${room.toUpperCase()}: aao, boli lagao!` : url.searchParams.has('daily') ? 'Aaj ka challenge: mujhe hara ke dikhao!' : '';
  return title ? html.replace(/(<meta property="og:title" content=")[^"]*/, (_, a) => a + title) : html;
}
const MEDIA = { png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml', mp3: 'audio/mpeg', m4a: 'audio/mp4', ogg: 'audio/ogg' };
const REACTIONS = 8;
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const MAX_ROOMS = 500, IDLE_MS = 20 * 60e3, AWAY_MS = 12e3;

class Refuse extends Error { constructor(code, status = 400, extra = {}) { super(code); this.status = status; this.extra = extra; } }

export function createServer() {
  const rooms = new Map();

  // Generous limits, because many phones can share one mobile-network address.
  // The address header can be faked, so this only slows casual abuse; MAX_ROOMS is the real ceiling.
  const LIMITS = { create: 20, join: 60, act: 1500 };
  let hits = new Map();
  const forget = setInterval(() => { hits = new Map(); }, 60e3);
  function limit(req, action) {
    const who = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim() || req.socket.remoteAddress;
    const key = `${action} ${who}`, n = (hits.get(key) ?? 0) + 1;
    if (hits.size > 20000) hits.clear();
    hits.set(key, n);
    if (n > LIMITS[action]) throw new Refuse('slow-down', 429);
  }
  /** When full, make space by closing rooms that nobody is connected to. */
  function makeSpace() {
    if (rooms.size < MAX_ROOMS) return;
    const now = Date.now();
    for (const r of rooms.values()) if (now - r.touched > 60e3 && r.seats.every((s) => !s.streams.size)) rooms.delete(r.code);
    if (rooms.size >= MAX_ROOMS) throw new Refuse('busy', 503);
  }

  const publicRoom = (r) => ({ code: r.code, mode: r.mode, pace: r.pace, max: E.MODES[r.mode].teams, started: !!r.game,
    seats: r.seats.map((s) => ({ name: s.name, club: s.club, online: s.streams.size > 0 })) });
  function broadcast(r) {
    const now = Date.now();
    const game = r.game && E.view(r.game, now);
    r.seats.forEach((s, me) => {
      if (!s.streams.size) return;
      const msg = `data: ${JSON.stringify({ room: publicRoom(r), me, game })}\n\n`;
      for (const res of s.streams) res.write(msg);
    });
  }
  function seatFor(code, token) {
    const r = rooms.get(typeof code === 'string' ? code.toUpperCase() : '');
    if (!r) throw new Refuse('no-room', 404);
    const i = r.seats.findIndex((s) => s.token === token);
    if (i < 0) throw new Refuse('no-seat', 403);
    r.touched = Date.now();
    return [r, i];
  }
  function newSeat(body) {
    const name = (typeof body.name === 'string' ? body.name : '').replace(/[\p{C}]/gu, '').trim().slice(0, 18);
    if (!name) throw new Refuse('name');
    if (!CLUBS.includes(body.club)) throw new Refuse('club');
    return { name, club: body.club, token: randomBytes(16).toString('hex'), streams: new Set(), lostAt: Date.now() };
  }

  const api = {
    create(body) {
      if (typeof body.mode !== 'string' || !Object.hasOwn(E.MODES, body.mode)) throw new Refuse('mode');
      const pace = typeof body.pace === 'string' && Object.hasOwn(E.PACE, body.pace) ? body.pace : 'normal';
      const seat = newSeat(body);
      makeSpace();
      let code;
      do code = Array.from({ length: 5 }, () => LETTERS[randomInt(LETTERS.length)]).join(''); while (rooms.has(code));
      rooms.set(code, { code, mode: body.mode, pace, seats: [seat], game: null, touched: Date.now() });
      return { code, token: seat.token };
    },
    join(body) {
      const r = rooms.get((typeof body.code === 'string' ? body.code : '').trim().toUpperCase());
      if (!r) throw new Refuse('no-room', 404);
      if (r.game) throw new Refuse('started', 409);
      if (r.seats.length >= E.MODES[r.mode].teams) throw new Refuse('room-full', 409);
      const seat = newSeat(body);
      if (r.seats.some((s) => s.club === seat.club)) throw new Refuse('club-taken', 409, { taken: r.seats.map((s) => s.club) });
      r.seats.push(seat); r.touched = Date.now();
      broadcast(r);
      return { code: r.code, token: seat.token };
    },
    act(body) {
      const [r, i] = seatFor(body.code, body.token);
      const now = Date.now();
      let ok = true;
      if (body.type === 'check') return { ok };
      if (body.type === 'start') {
        if (i !== 0) throw new Refuse('host-only', 403);
        if (r.game && r.game.phase !== 'over') throw new Refuse('started', 409);
        r.game = E.createGame(r.mode, r.seats.map(({ name, club }) => ({ name, club })), now, { pace: r.pace });
        r.seats.forEach((s, k) => { if (!s.streams.size) E.setAway(r.game, k, true, now); });
      } else if (body.type === 'leave') {
        for (const res of r.seats[i].streams) res.end();
        r.seats[i].streams.clear();
        if (r.game) E.setAway(r.game, i, true, now);
        else { r.seats.splice(i, 1); if (!r.seats.length) rooms.delete(r.code); }
      } else if (!r.game) throw new Refuse('not-started', 409);
      else if (body.type === 'bid') ok = Number.isFinite(body.price) && (body.golden === true ? E.golden : E.bid)(r.game, i, now, body.price);
      else if (body.type === 'pass') ok = E.pass(r.game, i, now);
      else if (body.type === 'retain') ok = E.retain(r.game, i, body.ids, now);
      else if (body.type === 'pause') { if (i !== 0) throw new Refuse('host-only', 403); ok = E.pause(r.game, body.on === true, now); }
      else if (body.type === 'react') {
        const seat = r.seats[i], n = body.n;
        if (!Number.isInteger(n) || n < 0 || n >= REACTIONS || now - (seat.reacted ?? 0) < 1200) return { ok: false };
        seat.reacted = now;
        const msg = `event: react\ndata: ${JSON.stringify({ i, n })}\n\n`;
        for (const s of r.seats) for (const res of s.streams) res.write(msg);
        return { ok };
      }
      else throw new Refuse('type');
      broadcast(r);
      return { ok };
    },
  };

  const timer = setInterval(() => {
    const now = Date.now();
    for (const r of rooms.values()) {
      if (now - r.touched > IDLE_MS && r.seats.every((s) => !s.streams.size)) { rooms.delete(r.code); continue; }
      if (!r.game || r.game.phase === 'over') continue;
      if (r.seats.every((s) => !s.streams.size)) continue; // nobody watching: freeze
      try {
        const before = r.game.seq;
        r.seats.forEach((s, i) => { if (!s.streams.size && now - s.lostAt > AWAY_MS) E.setAway(r.game, i, true, now); });
        // Nobody else can restart a paused auction, so a missing host ends the break.
        if (r.game.frozen && r.game.teams[0].away) E.pause(r.game, false, now);
        if (E.tick(r.game, now) || r.game.seq !== before) broadcast(r);
      } catch (e) { // one broken room must not take down the others
        console.error(e);
        for (const s of r.seats) for (const res of s.streams) res.end();
        rooms.delete(r.code);
      }
    }
  }, 100);
  const heartbeat = setInterval(() => { for (const r of rooms.values()) for (const s of r.seats) for (const res of s.streams) res.write(': hi\n\n'); }, 20e3);

  async function readBody(req) {
    let text = '';
    req.setEncoding('utf8'); // an Urdu letter can be split between two chunks
    for await (const chunk of req) { text += chunk; if (text.length > 2000) throw new Refuse('too-big', 413); }
    try { const b = JSON.parse(text); if (b && typeof b === 'object') return b; } catch { /* handled below */ }
    throw new Refuse('json');
  }

  const server = http.createServer(async (req, res) => {
    const json = (status, data) => { res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(data)); };
    try {
      if (!URL.canParse(req.url, 'http://x')) throw new Refuse('bad-url');
      const url = new URL(req.url, 'http://x');
      const reads = req.method === 'GET' || req.method === 'HEAD';
      if (reads && url.pathname === '/api/health') return json(200, { rooms: true });
      if (req.method === 'GET' && url.pathname === '/api/stream') {
        const [r, i] = seatFor(url.searchParams.get('code'), url.searchParams.get('token'));
        const seat = r.seats[i];
        if (seat.streams.size >= 4) throw new Refuse('too-many', 429);
        res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-accel-buffering': 'no' });
        res.on('error', () => {}); // a phone that vanished mid-message
        seat.streams.add(res);
        req.on('close', () => { seat.streams.delete(res); seat.lostAt = Date.now(); r.touched = Date.now(); if (rooms.has(r.code)) broadcast(r); });
        if (r.game) {
          if (r.seats.every((s) => s === seat || !s.streams.size) && seat.streams.size === 1) E.resume(r.game, Date.now());
          E.setAway(r.game, i, false, Date.now());
        }
        return broadcast(r);
      }
      const action = url.pathname.startsWith('/api/') ? url.pathname.slice(5) : '';
      if (req.method === 'POST' && Object.hasOwn(api, action)) {
        limit(req, action);
        return json(200, api[action](await readBody(req)));
      }
      const media = /^\/((?:logos|voice)\/[A-Za-z0-9-]+\.(png|webp|svg|mp3|m4a|ogg))$/.exec(url.pathname);
      const file = reads && (media ? [media[1], MEDIA[media[2]]] : Object.hasOwn(FILES, url.pathname) && FILES[url.pathname]);
      if (!file) return json(404, { error: 'not-found' });
      let body = await read(file[0]).catch((e) => { throw e.code === 'ENOENT' ? new Refuse('not-found', 404) : e; });
      if (file[0] === 'index.html') body = preview(String(body), req, url);
      if (file[0] === 'sw.js') body = `const BUILD = ${JSON.stringify(await buildInfo())};\n${body}`;
      res.writeHead(200, { 'content-type': /^(image|audio|font)/.test(file[1]) ? file[1] : `${file[1]}; charset=utf-8`, 'cache-control': file[1] === 'font/woff2' ? 'public, max-age=31536000, immutable' : 'no-cache', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer',
        'content-security-policy': "default-src 'self'; img-src 'self' data: blob:; frame-ancestors 'self'" });
      res.end(body);
    } catch (e) {
      if (!(e instanceof Refuse) && e.code !== 'ECONNRESET') console.error(e);
      if (!res.headersSent) json(e instanceof Refuse ? e.status : 500, e instanceof Refuse ? { error: e.message, ...e.extra } : { error: 'server' });
    }
  });
  server.on('close', () => { clearInterval(timer); clearInterval(heartbeat); clearInterval(forget); });
  /** Ends live streams first, otherwise close() would wait for them forever. */
  server.shutdown = () => new Promise((done) => {
    server.close(done);
    for (const r of rooms.values()) for (const s of r.seats) for (const res of s.streams) res.end();
    setTimeout(() => server.closeAllConnections(), 2000).unref();
  });
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = +(process.env.PORT || 4321), host = process.env.HOST || '127.0.0.1';
  const server = createServer();
  server.listen(port, host, () => console.log(`Aik Do Teen: http://${host}:${port}`));
  for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => server.shutdown().then(() => process.exit(0)));
  // Browsers try IPv6 first for "localhost"; answering there too avoids a slow start on Windows.
  if (host === '127.0.0.1') net.createServer((s) => server.emit('connection', s)).on('error', () => {}).listen(port, '::1');
}
