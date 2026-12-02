// Service worker zonder cache voor de familiepagina: eigen bestanden altijd nagevraagd bij de server
// (cache: 'no-cache', snelle 304 als er niets veranderd is), zodat een nieuwe versie meteen doorkomt
// in plaats van na 10 minuten. Gezin, Games en Leren hebben elk hun eigen service worker: die laten we met rust.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request, url = new URL(r.url);
  if (r.method !== 'GET' || url.origin !== self.location.origin) return;
  if (/^\/(gezin|games|leren)\//.test(url.pathname)) return;
  e.respondWith(fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }).catch(() => fetch(r)));
});
