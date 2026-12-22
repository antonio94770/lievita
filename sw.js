// Service worker di Lievita: permette di aprire l'app anche senza rete.
// Strategia:
// - pagina (index.html): prima la rete, così gli aggiornamenti arrivano subito;
//   se la rete manca si usa la copia salvata;
// - file dell'app (icone, manifest): prima la copia salvata;
// - font Google: copia salvata subito, aggiornata in background.
// Quando cambia l'elenco dei file da salvare, aumentare VERSION.
const VERSION = 'lievita-v3';
const APP_FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/favicon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // solo la pagina dell'app: gli altri indirizzi del sito (per esempio i file in docs/) non devono finire al suo posto nella copia offline
  if (req.mode === 'navigate' && isApp(url)) {
    event.respondWith(networkFirst(req));
    return;
  }
  if (FONT_HOSTS.includes(url.hostname)) {
    event.respondWith(staleWhileRevalidate(req));
    return;
  }
  if (url.origin === self.location.origin && req.mode !== 'navigate') {
    event.respondWith(cacheFirst(req));
  }
});

const SCOPE = new URL('./', self.location.href).pathname;
function isApp(url) { return url.origin === self.location.origin && (url.pathname === SCOPE || url.pathname === SCOPE + 'index.html'); }

// Con una rete che non risponde (in cucina il Wi-Fi è spesso debole) dopo 4 secondi si apre la copia salvata;
// la pagina nuova, quando arriva, si salva per la volta dopo.
const WAIT = 4000;
async function networkFirst(req) {
  const cache = await caches.open(VERSION);
  const net = fetch(req).then((res) => { if (res.ok) cache.put('./index.html', res.clone()); return res; });
  try {
    const saved = await cache.match('./index.html');
    if (!saved) return await net;
    return await Promise.race([net, new Promise((ok) => setTimeout(() => ok(saved), WAIT))]);
  } catch (e) {
    return (await cache.match(req, { ignoreSearch: true }))
      || (await cache.match('./index.html'))
      || Response.error();
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(VERSION);
  const hit = await cache.match(req, { ignoreSearch: true });
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(VERSION);
  const hit = await cache.match(req);
  const update = fetch(req)
    .then((res) => { if (res.ok || res.type === 'opaque') cache.put(req, res.clone()); return res; })
    .catch(() => hit || Response.error());
  return hit || update;
}

/* ---------- promemoria (server/worker.js) ----------
   Il messaggio è nel formato “declarative web push”: { web_push: 8030, notification: { title, body, tag, navigate } }. */
self.addEventListener('push', (event) => {
  let n = {};
  try { n = event.data.json().notification || {}; } catch (e) { /* messaggio vuoto o illeggibile: notifica generica */ }
  event.waitUntil(self.registration.showNotification(n.title || 'Lievita', {
    body: n.body || 'Tocca per continuare la preparazione.', lang: 'it', tag: n.tag || 'lievita', renotify: true,
    icon: './icons/icon-192.png', vibrate: [300, 150, 300], data: { url: n.navigate || './?cucina=1' },
  }));
});

// Un tocco riporta all'app già aperta, oppure la apre: in entrambi i casi al passaggio della notifica (openFromAlert in index.html).
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  let url = new URL((event.notification.data || {}).url || './?cucina=1', self.location.href);
  if (!isApp(url)) url = new URL('./?cucina=1', self.location.href);
  event.waitUntil((async () => {
    const open = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).find((c) => isApp(new URL(c.url)));
    if (open) {
      try { await open.focus(); open.postMessage({ type: 'lievita-apri', q: url.search }); return; } catch (e) { /* non si può portare avanti: si apre */ }
    }
    await self.clients.openWindow(url.href);
  })());
});
