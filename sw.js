// Offline-Speicher für Birding
// - App-Dateien: Netz zuerst (max. 4 s), sonst aus dem Speicher
// - Bibliotheken und Schrift (Firebase, Leaflet, Inter): aus dem Speicher, im Hintergrund aktualisiert
// - swisstopo-Kartenkacheln: einmal geladen, bleiben sie gespeichert (max. 6000 Kacheln)
const C = 'birding-v29', LIB = 'birding-lib-v1', TILES = 'birding-tiles-v1', THUMBS = 'birding-thumbs-v1', MIDS = 'birding-mids-v1', FULLS = 'birding-full-v1', MAXT = 6000;
const SHELL = ['./', 'index.html', 'app.js', 'config.js', 'base.css', 'data/arten.json', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/logo.svg'];
const LIBS = [
  'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js',
  'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js',
  'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js',
  'https://www.gstatic.com/firebasejs/11.0.2/firebase-storage.js',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap'
];
const LIBHOSTS = ['www.gstatic.com', 'unpkg.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(C); await c.addAll(SHELL);
    const l = await caches.open(LIB); await Promise.all(LIBS.map(u => l.add(new Request(u, { mode: 'cors' })).catch(() => {})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => ![C, LIB, TILES, THUMBS, MIDS, FULLS].includes(x)).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});

let puts = 0;
async function trimTiles() {
  const c = await caches.open(TILES), k = await c.keys();
  if (k.length > MAXT) for (const r of k.slice(0, k.length - MAXT)) await c.delete(r);
}
const timeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url);

  // Kartenkacheln: Speicher zuerst
  if (u.hostname === 'wmts.geo.admin.ch') {
    e.respondWith((async () => {
      const c = await caches.open(TILES), key = u.href, hit = await c.match(key);
      if (hit) return hit;
      const r = await fetch(new Request(key, { mode: 'cors' }));
      if (r.ok) { c.put(key, r.clone()); if (++puts % 100 === 0) trimTiles() }
      return r;
    })());
    return;
  }
  // Vorschaubilder der eigenen Fotos: Speicher zuerst (Originale nicht, die sind zu gross)
  if (u.hostname === 'firebasestorage.googleapis.com' && decodeURIComponent(u.pathname).includes('_thumb')) {
    e.respondWith((async () => {
      const c = await caches.open(THUMBS), hit = await c.match(u.href); if (hit) return hit;
      let r; try { r = await fetch(new Request(u.href, { mode: 'cors' })) } catch (er) { r = await fetch(req) }
      if (r.ok || r.type === 'opaque') c.put(u.href, r.clone()); return r;
    })());
    return;
  }
  // Fotos in Anzeigegrösse (bis 400) und zuletzt geöffnete Originale (bis 15): Speicher zuerst
  if (u.hostname === 'firebasestorage.googleapis.com') {
    const isMid = decodeURIComponent(u.pathname).includes('_mid'), name = isMid ? MIDS : FULLS, max = isMid ? 400 : 15;
    e.respondWith((async () => {
      const c = await caches.open(name), hit = await c.match(u.href); if (hit) return hit;
      let r; try { r = await fetch(new Request(u.href, { mode: 'cors' })) } catch (er) { r = await fetch(req) }
      if (r.ok || r.type === 'opaque') { await c.put(u.href, r.clone()); const k = await c.keys(); for (const x of k.slice(0, Math.max(0, k.length - max))) await c.delete(x) }
      return r;
    })());
    return;
  }
  // Bibliotheken und Schrift: Speicher zuerst, im Hintergrund erneuern
  if (LIBHOSTS.includes(u.hostname)) {
    e.respondWith((async () => {
      const c = await caches.open(LIB), hit = await c.match(req, { ignoreVary: true });
      const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r });
      if (hit) { net.catch(() => {}); return hit }
      return net;
    })());
    return;
  }
  // Eigene App-Dateien: Netz zuerst, bei Funkloch aus dem Speicher
  if (u.origin !== location.origin) return;
  e.respondWith((async () => {
    try {
      const r = await timeout(fetch(req), 4000);
      if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(req, cp)) }
      return r;
    } catch (err) {
      const hit = await caches.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' ? await caches.match('index.html') : null);
      if (hit) return hit; throw err;
    }
  })());
});

// Kartenausschnitt offline speichern (Auftrag aus der App)
self.addEventListener('message', e => {
  const d = e.data; if (!d || d.t !== 'tiles' || !Array.isArray(d.urls)) return;
  const port = e.ports && e.ports[0];
  e.waitUntil((async () => {
    const c = await caches.open(TILES); let done = 0, fail = 0, i = 0;
    const urls = d.urls.filter(x => typeof x === 'string' && x.startsWith('https://wmts.geo.admin.ch/')).slice(0, 3000);
    const worker = async () => { while (i < urls.length) { const url = urls[i++];
      try { if (!(await c.match(url))) { const r = await fetch(new Request(url, { mode: 'cors' })); if (r.ok) await c.put(url, r); else fail++ } } catch (er) { fail++ }
      done++; if (port && done % 20 === 0) port.postMessage({ done, total: urls.length, fail }) } };
    await Promise.all(Array.from({ length: 6 }, worker));
    await trimTiles();
    if (port) port.postMessage({ done, total: urls.length, fail, end: true });
  })());
});
