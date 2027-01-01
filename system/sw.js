/* فایلەکان یەکسەر لە کۆپیی هەڵگیراو دەکرێنەوە. بۆ هەر وەشانێکی نوێ دەبێت ناوی N بگۆڕدرێت، ئەگەر نا ئامێرەکان نوێ نابنەوە */
const N = 'ks-59', F = ['./', 'index.html', 'portal.html', 'config.js', 'css/app.css', 'assets/vazirmatn.woff2', 'assets/icon.svg', 'assets/clap.mp3', 'assets/eagle-year.webp', 'assets/dragon-year.webp', ...['lion', 'donkey', 'mouse', 'cheetah', 'fox', 'trophy', 'eagle', 'dragon'].map(k => `assets/3d-${k}.webp`), ...['lion', 'donkey'].flatMap(k => ['day', 'week', 'month'].map(p => `assets/${k}-${p}.webp`)), 'assets/icon-192.png', 'manifest.webmanifest', ...['i18n', 'en', 'core', 'schema', 'logic', 'ui', 'portal', 'docs', 'cloud', 'views', 'menu', 'records', 'create', 'sales', 'envelope', 'folders', 'lightblue', 'pages', 'party', 'beast', 'lion', 'champs', 'seed', 'app', 'portal-page'].map(x => `js/${x}.js`)];
self.addEventListener('install', e => e.waitUntil(caches.open(N).then(c => c.addAll(F.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('ks-') && x !== N).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location).pathname)) return;
  e.respondWith(caches.open(N).then(c => c.match(e.request, { ignoreSearch: true })).then(hit => hit || fetch(e.request)));
});
