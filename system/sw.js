/* کارکردن بێ ئینتەرنێت: یەکەم ئینتەرنێت، ئەگەر نەبوو یان خاو بوو لە کۆپیی هەڵگیراو */
const N = 'ks-4', F = ['./', 'index.html', 'portal.html', 'config.js', 'css/app.css', 'assets/vazirmatn.woff2', 'assets/icon.svg', 'assets/icon-192.png', 'manifest.webmanifest', ...['i18n', 'en', 'core', 'schema', 'logic', 'ui', 'portal', 'docs', 'cloud', 'views', 'records', 'lightblue', 'pages', 'seed', 'app', 'portal-page'].map(x => `js/${x}.js`)];
self.addEventListener('install', e => e.waitUntil(caches.open(N).then(c => c.addAll(F.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('ks-') && x !== N).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location).pathname)) return;
  e.respondWith((async () => { const c = await caches.open(N), hit = await c.match(e.request, { ignoreSearch: true }); const net = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(u.origin + u.pathname, r.clone()); return r; }); if (!hit) return net; net.catch(() => {}); return Promise.race([net.catch(() => hit), new Promise(ok => setTimeout(() => ok(hit), 4000))]); })());
});
