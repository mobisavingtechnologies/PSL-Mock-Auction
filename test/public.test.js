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
const host = { name: 'Ali', city: 'Lahore', mode: 'quick' };

test('malformed requests do not stop the server', async (t) => {
  const { port } = await start(t);
  const raw = (text) => new Promise((done) => { const s = net.connect(port, '127.0.0.1', () => s.write(text)); s.on('data', () => s.destroy()); s.on('error', () => {}); s.on('close', done); setTimeout(() => s.destroy(), 800); });
  await Promise.all(['GET // HTTP/1.1\r\nHost: x\r\n\r\n', 'GET http://[ HTTP/1.1\r\nHost: x\r\n\r\n', 'GARBAGE\r\n\r\n', 'POST /api/join HTTP/1.1\r\nHost: x\r\nContent-Length: 4\r\n\r\nnull', 'POST /api/act HTTP/1.1\r\nHost: x\r\nContent-Length: 50\r\n\r\nhalf'].map(raw));
  assert.equal((await fetch(`http://127.0.0.1:${port}/api/health`)).status, 200);
  assert.equal((await fetch(`http://127.0.0.1:${port}/`, { method: 'HEAD' })).status, 200);
});
test('one address cannot flood rooms, others still can', async (t) => {
  const { post } = await start(t);
  const codes = [];
  for (let i = 0; i < 21; i++) codes.push((await post('create', host, '1.1.1.1, 9.9.9.9')).status);
  assert.deepEqual([codes[19], codes[20]], [200, 429]);
  assert.equal((await post('create', host, '2.2.2.2, 9.9.9.9')).status, 200);
});
test('shutdown finishes while a player is connected', async (t) => {
  const { server, port, post } = await start(t);
  const seat = await (await post('create', host)).json();
  const stream = await fetch(`http://127.0.0.1:${port}/api/stream?code=${seat.code}&token=${seat.token}`);
  const began = Date.now(), ended = (async () => { for await (const _ of stream.body); })().catch(() => {});
  await server.shutdown(); await ended;
  assert.ok(Date.now() - began < 4000);
});
