const C = 'scrick-v13';
const CORE_ASSETS = [
  './',
  'index.html',
  'brand-config.js',
  'brand-logo.png',
  'brand-mark.png',
  'favicon.ico',
  'apple-touch-icon.png',
  'maskable-512.png',
  'firebase-applet-config.json',
  'firebase-sync.js',
  'cricket-engine.js',
  'cricket-visuals.js',
  'broadcast-overlays.js',
  'fonts/fonts.css',
  'fonts/barlow-condensed-500-latin.woff2',
  'fonts/barlow-condensed-700-latin.woff2',
  'fonts/tiro-bangla-400-bengali.woff2',
  'fonts/tiro-bangla-400-latin.woff2',
  'fonts/tiro-bangla-400-italic-bengali.woff2',
  'fonts/tiro-bangla-400-italic-latin.woff2',
  'manifest.json',
  'icon-192.png',
  'icon-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(C).then((c) => c.addAll(CORE_ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== C).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (
    r.method !== 'GET' ||
    r.url.includes('firebasedatabase.app') ||
    r.url.includes('firestore.googleapis.com') ||
    r.url.includes('identitytoolkit.googleapis.com') ||
    r.url.includes('securetoken.googleapis.com')
  ) return;
  // Skip range requests (e.g. MP4 video streaming) from cache puts
  if (r.headers.has('range')) return;
  e.respondWith(
    fetch(r).then((res) => {
      if (res.status === 200 && res.type === 'basic') {
        const clone = res.clone();
        caches.open(C).then((c) => c.put(r, clone));
      }
      return res;
    }).catch(() => caches.match(r, { ignoreSearch: true }))
  );
});
