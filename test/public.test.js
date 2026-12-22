// What a server on the open internet has to survive.
import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import { createServer } from '../server.js';

async function start(t) {
  const server = createServer(); await new Promise((r) => server.listen(0, '127.0.0.1', r));
  t.after(() => server.shutdown());
  const port = server.address().port;
  const post = (path, body, ip) => fetch(`http://127.0.0.1:${port}/api/${path}`, { method: 'POST', headers: ip ? { 'x-forwarded-for': ip } : {}, body: JSON.stringify(body) });
  return { server, port, post };
}
const host = { name: 'Ali', club: 'LQ', mode: 'quick' };

test('malformed requests do not stop the server', async (t) => {
  const { port } = await start(t);
  const raw = (text) => new Promise((done) => { const s = net.connect(port, '127.0.0.1', () => s.write(text)); s.on('data', () => s.destroy()); s.on('error', () => {}); s.on('close', done); setTimeout(() => s.destroy(), 800); });
  await Promise.all(['GET // HTTP/1.1\r\nHost: x\r\n\r\n', 'GET http://[ HTTP/1.1\r\nHost: x\r\n\r\n', 'GARBAGE\r\n\r\n', 'POST /api/join HTTP/1.1\r\nHost: x\r\nContent-Length: 4\r\n\r\nnull', 'POST /api/act HTTP/1.1\r\nHost: x\r\nContent-Length: 50\r\n\r\nhalf'].map(raw));
  assert.equal((await fetch(`http://127.0.0.1:${port}/api/health`)).status, 200);
  assert.equal((await fetch(`http://127.0.0.1:${port}/`, { method: 'HEAD' })).status, 200);
});
test('values of the wrong type are refused, never an internal error', async (t) => {
  const { post } = await start(t);
  for (const x of [null, 7, true, [], {}, [[]], { toString: 1 }]) {
    for (const [path, body] of [['create', { ...host, mode: x }], ['create', { ...host, name: x }], ['create', { ...host, club: x }], ['join', { ...host, code: x }], ['act', { code: x, token: x, type: 'bid' }]])
      assert.ok([400, 403, 404].includes((await post(path, body, '3.3.3.' + Math.floor(Math.random() * 250))).status), `${path} ${JSON.stringify(body)}`);
    assert.equal((await post('create', { ...host, pace: x }, '4.4.4.4')).status, 200, 'an odd speed falls back to normal');
  }
});
test('one address cannot flood rooms, others still can', async (t) => {
  const { post } = await start(t);
  const codes = [];
  for (let i = 0; i < 21; i++) codes.push((await post('create', host, '1.1.1.1, 9.9.9.9')).status);
  assert.deepEqual([codes[19], codes[20]], [200, 429]);
  assert.equal((await post('create', host, '2.2.2.2, 9.9.9.9')).status, 200);
});
test('link previews and the offline copy', async (t) => {
  const { port } = await start(t), base = `http://127.0.0.1:${port}`, get = (p) => fetch(base + p);
  const html = await (await get('/?room=abcde')).text();
  assert.match(html, /og:title" content="Room ABCDE:/); assert.ok(html.includes(`og:image" content="${base}/og.png"`));
  assert.match(await (await get('/?daily')).text(), /og:title" content="Aaj ka challenge/);
  assert.match(await (await get('/?room=%22%3E%3Cb')).text(), /og:title" content="Aik Do Teen/, 'odd codes never reach the page');
  assert.match((await get('/og.png')).headers.get('content-type'), /^image\/png/);
  const sw = await (await get('/sw.js')).text(), build = JSON.parse(sw.match(/^const BUILD = (.*);/)[1]);
  assert.match(build.version, /^[0-9a-f]{12}$/);
  for (const f of build.files) assert.equal((await get(f)).status, 200, f);
  // every file the game imports must be in the offline copy
  for (const f of build.files.filter((x) => x.endsWith('.js'))) for (const [, dep] of (await (await get(f)).text()).matchAll(/from '\.(\/[\w-]+\.js)'/g)) assert.ok(build.files.includes(dep), dep);
  // the Urdu font is served but not downloaded by everyone, and all three places name the same file
  const font = '/nastaliq-v23.woff2', fr = await get(font);
  assert.equal(fr.headers.get('content-type'), 'font/woff2'); assert.ok((await fr.arrayBuffer()).byteLength > 1e5);
  assert.ok(!build.files.includes(font)); assert.equal((await get('/nastaliq-OFL.txt')).status, 200);
  for (const f of ['/app.js', '/style.css', '/sw.js']) assert.ok((await (await get(f)).text()).includes(font), f);
  const m = await (await get('/manifest.webmanifest')).json();
  for (const i of m.icons) assert.equal((await get('/' + i.src)).status, 200);
});
test('shutdown finishes while a player is connected', async (t) => {
  const { server, port, post } = await start(t);
  const seat = await (await post('create', host)).json();
  const stream = await fetch(`http://127.0.0.1:${port}/api/stream?code=${seat.code}&token=${seat.token}`);
  const began = Date.now(), ended = (async () => { for await (const _ of stream.body); })().catch(() => {});
  await server.shutdown(); await ended;
  assert.ok(Date.now() - began < 4000);
});
