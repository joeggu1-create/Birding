// Einfacher Offline-Speicher: App-Dateien aus dem Cache, Meldungen und Karten immer frisch.
const C = 'birding-v12';
const SHELL = ['./', 'index.html', 'app.js', 'config.js', 'base.css', 'data/arten.json', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/logo.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())) });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())) });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // Netz zuerst, bei Funkloch aus dem Cache
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); return r }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
