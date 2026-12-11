// Service worker van de familiepagina (en Eten, Filmpjes, Fotoalbum, Uitjeskaart, Klusjes).
// Eerst internet (cache: 'no-cache', snelle 304 als er niets veranderd is), zodat een nieuwe versie meteen doorkomt.
// Lukt dat niet (vliegtuigmodus) of duurt openen langer dan 4 s, dan de laatst bewaarde versie: zo start het icoon ook offline.
// Gezin, Games en Leren hebben elk hun eigen service worker: die laten we met rust.
const CACHE = 'familie-v1';
const VOORAF = ['./', 'index.html', 'app.js', 'stijl.css', 'iconen.js', 'sessie.js', 'speeltijd.js', 'updates.js', 'klusjes/beheer.js',
  'manifest.webmanifest', 'icon.svg', 'icon-32.png', 'icon-180.png', 'icon-192.png', 'icon-512.png',
  // Eten werkt ook zonder internet (weekmenu, recepten): meteen klaarzetten, ook als je het nog niet geopend hebt
  'eten/', 'eten/index.html', 'eten/styles.css', 'eten/eten.js', 'eten/menu.js', 'eten/recepten.js', 'eten/gezond.js',
  'eten/gezondplus.js', 'eten/kettlebell.js', 'eten/padel.js',
  // Innerlijke reis en Meditatie: teksten en oefeningen ook offline (opnames worden bewaard zodra ze een keer klinken)
  'systemisch/', 'systemisch/index.html', 'systemisch/systemisch.css', 'systemisch/systemisch.js', 'systemisch/inhoud.js',
  'systemisch/speler.js', 'systemisch/opstellingen.js', 'systemisch/geluid/lijst.json',
  'meditatie/', 'meditatie/index.html', 'meditatie/meditatie.css', 'meditatie/meditatie.js', 'meditatie/inhoud.js',
  'meditatie/geluid/lijst.json'];
// Opnames (mp3) in een eigen cache die bij updates blijft staan
const GELUID = 'familie-geluid';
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
  if (eigen && /^\/(systemisch|meditatie)\/geluid\/[^/]+\.mp3$/.test(url.pathname)) { e.respondWith(geluid(r)); return; }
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

// Opname afspelen: eerst het hele bestand van internet (dan blijft hij actueel en kan hij bewaard worden),
// zonder internet de bewaarde versie. Safari vraagt geluid in stukjes op (Range): die stukjes maken we zelf.
async function geluid(req) {
  const url = sleutel(req.url), c = await caches.open(GELUID);
  let res = null;
  try { const net = await fetch(url, { cache: 'no-cache' }); if (net.status === 200) { res = net; c.put(url, net.clone()).catch(() => {}); } } catch {}
  if (!res) res = await c.match(url);
  if (!res) return Response.error();
  const bereik = req.headers.get('range');
  if (!bereik) return res;
  const buf = await res.arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(bereik) || [];
  const van = m[1] ? Number(m[1]) : 0, tot = m[2] ? Math.min(Number(m[2]), buf.byteLength - 1) : buf.byteLength - 1;
  return new Response(buf.slice(van, tot + 1), { status: 206, headers: { 'Content-Type': 'audio/mpeg',
    'Content-Range': `bytes ${van}-${tot}/${buf.byteLength}`, 'Content-Length': String(tot - van + 1), 'Accept-Ranges': 'bytes' } });
}
