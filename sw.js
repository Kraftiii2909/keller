// Offline-Speicher für die App-Dateien. Daten laufen nie über diesen Cache.
const CACHE = 'keller-v102';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // Google-Skript nie cachen
  if (url.pathname.endsWith('/sw.js')) return; // Versionsprüfung immer frisch aus dem Netz
  // Sofort aus dem Speicher starten (schnell, auch bei schlechtem Netz) – im Hintergrund die neueste Fassung holen.
  // Ist eine neue Version da, zeigt die App unten „Neue Version da – tippen zum Aktualisieren“.
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const netz = fetch(e.request).then(res => { if (res && res.ok) c.put(e.request, res.clone()); return res; });
    if (hit) { e.waitUntil(netz.catch(() => {})); return hit; }
    return netz.catch(() => c.match('./index.html'));
  }));
});
