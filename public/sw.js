// Keeps a copy of the game on the phone so solo play works offline.
// server.js puts a BUILD line above this: the file list and a version that changes whenever a file changes.
const CACHE = `aik-do-teen-${BUILD.version}`, KNOWN = new Set(BUILD.files);
const WAIT_MS = 4000;
const FONT = '/nastaliq-v23.woff2'; // the Urdu font: saved by app.js, and kept when the game updates
let skipNetworkUntil = 0;

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BUILD.files.map((f) => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('aik-do-teen-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

/** The newest files when online; the saved copy when offline, or when the server is slow or still waking up. */
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.origin === location.origin && url.pathname === FONT) return e.respondWith(caches.match(FONT).then((saved) => saved ?? fetch(e.request)));
  if (e.request.method !== 'GET' || url.origin !== location.origin || !KNOWN.has(url.pathname)) return; // rooms always go to the server
  e.respondWith((async () => {
    const saved = await (await caches.open(CACHE)).match(url.pathname);
    if (saved && Date.now() < skipNetworkUntil) return saved;
    const fresh = fetch(e.request);
    if (!saved) return fresh;
    const late = new Promise((r) => setTimeout(r, WAIT_MS));
    const res = await Promise.race([fresh, late]).catch(() => null);
    if (res?.ok || res?.status === 304) return res;
    fresh.catch(() => {});
    skipNetworkUntil = Date.now() + 15000; // load the rest from the same saved copy, so versions never mix
    return saved;
  })());
});
