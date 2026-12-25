/* 通信がなくても開けるように、アプリ一式を端末に保存しておく。
 * 通信があるときは新しいものを取りに行き、3秒待っても来なければ保存してあるものを使う。 */
const CACHE = 'hb-scout';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const net = fetch(req, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(req, r.clone()); return r; });
    net.catch(() => {});
    const hit = await c.match(req, { ignoreSearch: true });
    if (!hit) return net;
    const late = new Promise(ok => setTimeout(() => ok(hit), 3000));
    return Promise.race([net.then(r => r.ok ? r : hit).catch(() => hit), late]);
  })());
});
