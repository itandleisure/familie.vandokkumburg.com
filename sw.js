// Service worker van de familiepagina (en Eten, Filmpjes, Fotoalbum, Uitjeskaart, Klusjes).
// Eerst internet (cache: 'no-cache', snelle 304 als er niets veranderd is), zodat een nieuwe versie meteen doorkomt.
// Lukt dat niet (vliegtuigmodus) of duurt openen langer dan 4 s, dan de laatst bewaarde versie: zo start het icoon ook offline.
// Gezin, Games en Leren hebben elk hun eigen service worker: die laten we met rust.
const CACHE = 'familie-v1';
const VOORAF = ['./', 'index.html', 'app.js', 'stijl.css', 'iconen.js', 'sessie.js', 'speeltijd.js', 'updates.js', 'klusjes/beheer.js',
  'manifest.webmanifest', 'icon.svg', 'icon-32.png', 'icon-180.png', 'icon-192.png', 'icon-512.png',
  // Eten werkt ook zonder internet (weekmenu, recepten): meteen klaarzetten, ook als je het nog niet geopend hebt
  'eten/', 'eten/index.html', 'eten/styles.css', 'eten/eten.js', 'eten/menu.js', 'eten/recepten.js', 'eten/gezond.js',
  'eten/gezondplus.js', 'eten/kettlebell.js', 'eten/padel.js'];
// Andere sites die we ook bewaren (supabase-js en lettertypes). Supabase zelf (gegevens) nooit.
const CDN = /^https:\/\/(cdn\.jsdelivr\.net|esm\.sh|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(VOORAF.map(u => c.add(new Request(u, { cache: 'no-cache' })).catch(() => {})))));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

// ?v=… (van updates.js) hoort niet bij de naam in de cache, anders een nieuwe kopie bij elke updatecontrole
const sleutel = url => { const u = new URL(url); u.searchParams.delete('v'); u.hash = ''; return u.href; };

self.addEventListener('fetch', e => {
  const r = e.request, url = new URL(r.url);
  if (r.method !== 'GET') return;
  const eigen = url.origin === self.location.origin;
  if (eigen && /^\/(gezin|games|leren)\//.test(url.pathname)) return;
  if (!eigen && !CDN.test(r.url)) return;
  if (r.cache === 'no-store') return; // updatecontrole en versies.json: altijd vers, offline gewoon mislukt
  const k = sleutel(r.url);
  const net = fetch(eigen ? r.url : r, eigen ? { cache: 'no-cache', credentials: 'same-origin' } : undefined).then(res => {
    if (res.ok || res.type === 'opaque') { const kopie = res.clone(); caches.open(CACHE).then(c => c.put(k, kopie)).catch(() => {}); }
    return res;
  });
  const uitCache = () => caches.match(k).then(c => c || (r.mode === 'navigate' ? caches.match(new URL('index.html', self.location).href) : undefined));
  const navigeren = r.mode === 'navigate';
  e.respondWith(new Promise(klaar => {
    let gedaan = false;
    const geef = res => { if (!gedaan && res) { gedaan = true; klaar(res); } };
    // Trage verbinding bij openen: na 4 s de bewaarde versie (de nieuwe komt dan bij de volgende keer)
    if (navigeren) setTimeout(() => uitCache().then(geef), 4000);
    net.then(geef, () => uitCache().then(c => { if (c) geef(c); else if (!gedaan) { gedaan = true; klaar(Response.error()); } }));
  }));
});
