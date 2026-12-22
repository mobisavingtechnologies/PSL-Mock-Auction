import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../server.js';
import * as E from '../public/engine.js';

test('two friends can play in a room', async (t) => {
  const server = createServer(); await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`, stops = [];
  t.after(() => { stops.forEach((s) => s.abort()); server.closeAllConnections(); server.close(); });
  const post = async (path, body) => { const r = await fetch(`${base}api/${path}`, { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) }); return { status: r.status, ...(await r.json()) }; };
  const watch = async (seat) => {
    const stop = new AbortController(); stops.push(stop);
    const box = { last: null, stop }, res = await fetch(`${base}api/stream?code=${seat.code}&token=${seat.token}`, { signal: stop.signal });
    (async () => { let buf = ''; const d = new TextDecoder(); for await (const c of res.body) { buf += d.decode(c, { stream: true }); const parts = buf.split('\n\n'); buf = parts.pop(); for (const p of parts) if (p.startsWith('data: ')) box.last = JSON.parse(p.slice(6)); } })().catch(() => {});
    return box;
  };
  const until = async (f) => { for (let i = 0; i < 150; i++) { if (f()) return; await new Promise((r) => setTimeout(r, 20)); } assert.fail('timed out: ' + f); };

  const a = await post('create', { name: 'Ali', city: 'Lahore', mode: 'quick' });
  const clash = await post('join', { code: a.code, name: 'B', city: 'Lahore' });
  assert.equal(clash.error, 'city-taken'); assert.deepEqual(clash.taken, ['Lahore']);
  assert.equal((await post('join', { code: 'zzzzz', name: 'B', city: 'Multan' })).error, 'no-room');
  assert.equal((await post('create', { name: 'x', city: 'Lahore', mode: 'constructor' })).status, 400);
  assert.equal((await post('create', '{bad')).status, 400);
  assert.equal((await post('create', 'x'.repeat(5000))).status, 413);
  const b = await post('join', { code: a.code.toLowerCase(), name: '<b>Bilal</b>', city: 'Karachi' });
  const wa = await watch(a), wb = await watch(b);
  await until(() => wa.last?.room.seats.length === 2 && wb.last);
  assert.ok(!JSON.stringify(wb.last).includes(a.token), 'tokens stay private');
  assert.equal((await post('act', { ...b, type: 'start' })).error, 'host-only');
  assert.equal((await post('act', { ...a, type: 'start' })).ok, true);
  await until(() => wa.last.game && wb.last.game);
  assert.equal(wa.last.game.teams.length, 4); assert.equal(wb.last.me, 1);
  assert.ok(!('limits' in wb.last.game.lot) && !('queue' in wb.last.game));
  const price = E.nextPrice(wa.last.game);
  const both = await Promise.all([post('act', { ...a, type: 'bid', price }), post('act', { ...b, type: 'bid', price })]);
  assert.equal(both.filter((r) => r.ok).length, 1, 'only one bid wins at one price');
  await until(() => wb.last.game.lot.leader !== null);
  assert.equal((await post('act', { code: a.code, token: 'nope', type: 'bid', price })).status, 403);
  assert.equal((await fetch(`${base}server.js`)).status, 404);
  assert.equal((await fetch(`${base}..%2fserver.js`)).status, 404);
  wb.stop.abort();
  await until(() => wa.last.room.seats[1].online === false);
  assert.equal((await post('act', { ...b, type: 'check' })).status, 200, 'seat survives a dropped connection');
  const back = await watch(b);
  await until(() => back.last?.game && wa.last.room.seats[1].online);
  assert.equal(back.last.me, 1);
  assert.equal((await post('act', { ...b, code: 'ZZZZZ', type: 'check' })).status, 404);
});
