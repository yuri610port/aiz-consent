// 展示ブース用モック v3.3.14-q のオフライン保険（cache-first）。
// 記録は端末の localStorage にあり、ここでは扱わない。キャッシュするのはページ本体（index.html）とこのファイルだけ。
// 版を上げたら CACHE の名前を変える（古いキャッシュは activate で消す）。
const CACHE = 'booth-mock-v3.3.14-q';
const ASSETS = ['./', 'index.html', 'sw.js'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(ASSETS.map(url => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('booth-mock-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      return await fetch(req);
    } catch (err) {
      // オフラインで、キャッシュにない形のURL（例：index.html?x）でページを開いたときもページ本体を返す
      if (req.mode === 'navigate') {
        const page = (await cache.match('./')) || (await cache.match('index.html'));
        if (page) return page;
      }
      throw err;
    }
  })());
});
