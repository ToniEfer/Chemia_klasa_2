/* Service worker — aplikacja działa bez internetu.
   Listę ASSETS i VERSION uzupełnia skrypt narzedzia/aktualizuj_sw.py. */
const VERSION = '20261207-230846';
const CACHE = 'chemia2-' + VERSION;
const ASSETS = [
  "./",
  "icon-180.png",
  "icon-512.png",
  "index.html",
  "manifest.webmanifest",
  "postep.js",
  "stopnie_utlenienia/index.html",
  "stopnie_utlenienia/"
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c =>
    Promise.all(ASSETS.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))
  ).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k.startsWith('chemia2-') && k !== CACHE).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});

function timeout(ms) { return new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)); }

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const isPage = req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');

  if (isPage) {
    // strony: najpierw sieć (świeże materiały), bez sieci — kopia z pamięci
    e.respondWith(
      Promise.race([fetch(req), timeout(4000)]).then(res => {
        const copy = res.clone();
        if (res.ok) caches.open(CACHE).then(c => c.put(req, copy));
        return res;
      }).catch(() => caches.match(req, { ignoreSearch: true })
        .then(r => r || caches.match('index.html')))
    );
  } else {
    // skrypty, ikony: od razu z pamięci, w tle aktualizacja
    e.respondWith(caches.match(req).then(hit => {
      const net = fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => hit);
      return hit || net;
    }));
  }
});
