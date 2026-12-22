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
  if (eigen && /^\/(systemisch|meditatie)\/geluid\/[^/]+\.mp3$/.test(url.pathname)) { e.respondWith(geluid(e)); return; }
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

// Opname afspelen. De speler vraagt geluid/<id>.mp3?h=<code uit lijst.json>; een nieuwe opname krijgt een nieuwe code,
// dus wat in de cache staat is altijd de juiste versie. Staat hij er al, dan meteen uit de cache (ook in stukjes).
// Nog niet bewaard: Safari vraagt geluid in stukjes op (Range). Die stukjes gaan direct naar internet, zodat het meteen
// begint, en op de achtergrond wordt het hele bestand één keer opgehaald en bewaard. (Eerder haalden we bij elk stukje
// het hele bestand op; bij de lange meditaties duurde dat zo lang dat de iPhone opgaf en de computerstem begon.)
const ophalen = new Map();
function bewaar(url, c) {
  if (!ophalen.has(url)) ophalen.set(url, fetch(url, { cache: 'no-cache' }).then(async res => {
    if (res.status !== 200) return false;
    await c.put(url, res);
    // Oudere versies van dezelfde opname (andere ?h=) opruimen
    const pad = new URL(url).pathname;
    for (const k of await c.keys()) { const u = new URL(k.url); if (u.pathname === pad && u.href !== url) c.delete(k); }
    return true;
  }).catch(() => false).finally(() => ophalen.delete(url)));
  return ophalen.get(url);
}
function stukje(res, bereik) {
  return res.blob().then(b => {
    const m = /bytes=(\d*)-(\d*)/.exec(bereik) || [];
    const van = m[1] ? Number(m[1]) : 0, tot = m[2] ? Math.min(Number(m[2]), b.size - 1) : b.size - 1;
    return new Response(b.slice(van, tot + 1), { status: 206, headers: { 'Content-Type': 'audio/mpeg',
      'Content-Range': `bytes ${van}-${tot}/${b.size}`, 'Content-Length': String(tot - van + 1), 'Accept-Ranges': 'bytes' } });
  });
}
async function geluid(e) {
  const req = e.request, url = sleutel(req.url), c = await caches.open(GELUID), bereik = req.headers.get('range');
  const uitCache = async res => bereik ? stukje(res, bereik) : res;
  const hier = await c.match(url);
  if (hier) return uitCache(hier);
  if (bereik) {
    e.waitUntil(bewaar(url, c));
    try { const net = await fetch(url, { headers: { Range: bereik } }); if (net.ok) return net; } catch {}
  } else {
    if (await bewaar(url, c)) { const nu = await c.match(url); if (nu) return nu; }
    try { const net = await fetch(url); if (net.ok) return net; } catch {}
  }
  // Geen internet: dan een eerder bewaarde versie van deze opname, als die er is
  const oud = await c.match(url, { ignoreSearch: true });
  return oud ? uitCache(oud) : Response.error();
}
