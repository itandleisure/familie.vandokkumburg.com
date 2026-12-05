// Uitjeskaart: één gedeelde kaart met leuke plekken voor het gezin (speeltuinen, speelparken, restaurants, zwembaden …).
// Iedereen met het vinkje Uitjeskaart zet plekken op de kaart, voegt foto's toe, geeft een duimpje en schrijft een reactie.
// Per plek een kleine infohub: foto's van iedereen, duimpjes, reacties, route.
// Kaart: Leaflet met tegels van MapTiler (sleutel beperkt tot vandokkumburg.com), terugval op OpenStreetMap. Foto's: privé bucket 'uitjeskaart', verkleind op het toestel; bekijken via tijdelijke links.
// Database: supabase/uitjeskaart.sql (schema uitjeskaart, functies uitjeskaart_* in public).
import { sb } from '../sessie.js';
import * as L from 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet-src.esm.js';

// MapTiler: openbare sleutel voor de browser, in MapTiler beperkt tot familie.vandokkumburg.com.
const MAPTILER = 'zTJAnLb7girxwDE1YJoO';
const OSM = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
// Ondergrond: MapTiler Streets; lukt dat niet (sleutel, limiet), dan na een paar fouten vanzelf OpenStreetMap.
function ondergrond(map) {
  const laag = L.tileLayer('https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=' + MAPTILER, {
    tileSize: 512, zoomOffset: -1, minZoom: 1, maxZoom: 20, crossOrigin: true,
    attribution: '<a href="https://www.maptiler.com/copyright/" target="_blank">© MapTiler</a> <a href="https://www.openstreetmap.org/copyright" target="_blank">© OpenStreetMap</a>',
  }).addTo(map);
  let fouten = 0;
  laag.on('tileerror', () => {
    if (++fouten !== 4) return;
    map.removeLayer(laag);
    L.tileLayer(OSM, { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
  });
}

// Soorten met pictogram en kleur: één legenda voor de hele kaart. Een nieuwe soort? Zet hem hier vóór 'Overig'.
export const SOORTEN = [
// kort = naam op de soortknop (past op een telefoon).
  { id: 'Speeltuin', icoon: '🛝', kleur: '#2e7d32' },
  { id: 'Binnen spelen', kort: 'Binnen', icoon: '🤸', kleur: '#00897b' },
  { id: 'Pretpark', icoon: '🎢', kleur: '#8e24aa' },
  { id: 'Dieren', icoon: '🐐', kleur: '#ef6c00' },
  { id: 'Zwembad', icoon: '🏊', kleur: '#0277bd' },
  { id: 'Strand', icoon: '🏖️', kleur: '#e0a100' },
  { id: 'Natuur', icoon: '🌳', kleur: '#689f38' },
  { id: 'Grot', icoon: '🦇', kleur: '#4e342e' },
  { id: 'Wandelen', icoon: '🥾', kleur: '#8d6e63' },
  { id: 'Museum', icoon: '🏛️', kleur: '#3949ab' },
  { id: 'Cultuur', icoon: '🏰', kleur: '#c2185b' },
  { id: 'Restaurant met speelhoek', kort: 'Eten + spelen', icoon: '🧸', kleur: '#f06292' },
  { id: 'Restaurant', icoon: '🍽️', kleur: '#c4502b' },
  { id: 'Zorg', icoon: '🏥', kleur: '#b71c1c' },
  { id: 'Overig', icoon: '📍', kleur: '#546e7a' },
];
const OUDE_NAMEN = { Speelpark: 'Pretpark' };
const soort = id => SOORTEN.find(s => s.id === (OUDE_NAMEN[id] || id)) || SOORTEN[SOORTEN.length - 1];
const getal = (n, d = 0) => Number(n).toLocaleString('nl-NL', { minimumFractionDigits: d, maximumFractionDigits: d });

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BUCKET = 'uitjeskaart', OUD_BUCKET = 'fotos';
const GROOT = 2048, KLEIN = 400;
const START = [36.76, -4.0], START_ZOOM = 10;   // Axarquía, tussen Málaga en Nerja
const datumFmt = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });

await (window.vdkIk || new Promise(r => addEventListener('vdk-ingelogd', e => r(e.detail), { once: true })));

let plekken = [];
let weergave = localStorage.getItem('uitjeskaart.weergave') === 'lijst' ? 'lijst' : 'kaart';
let alleen = new Set(JSON.parse(localStorage.getItem('uitjeskaart.filter') || '[]'));   // gekozen soorten; leeg = alles
let ikHier = null;   // [lat, lng] als de telefoon het mocht weten

// ---------- Hulpjes ----------
export function leeftijdTekst(min, max) {
  if (min == null && max == null) return 'alle leeftijden';
  if (min == null || min === 0) return max == null ? 'alle leeftijden' : `tot ${max} jaar`;
  if (max == null) return `vanaf ${min} jaar`;
  return `${min}–${max} jaar`;
}
export function leesLeeftijd(s) {
  const t = String(s || '').toLowerCase().replace(/jaar|jr|\s/g, '');
  if (!t || t === 'alle' || t === 'iedereen' || t === 'alleleeftijden') return { min: null, max: null };
  let m;
  if ((m = t.match(/^(\d{1,2})[-–t/m]+(\d{1,2})$/))) return +m[1] <= +m[2] ? { min: +m[1], max: +m[2] } : null;
  if ((m = t.match(/^tot(\d{1,2})$/))) return { min: null, max: +m[1] };
  if ((m = t.match(/^(?:vanaf|\+)(\d{1,2})$/)) || (m = t.match(/^(\d{1,2})\+$/))) return { min: +m[1], max: null };
  return null;
}
const leeftijdInvul = p => p.leeftijd_min == null && p.leeftijd_max == null ? '' : p.leeftijd_min == null ? `tot ${p.leeftijd_max}` : p.leeftijd_max == null ? `vanaf ${p.leeftijd_min}` : `${p.leeftijd_min}-${p.leeftijd_max}`;
export const veiligeLink = u => /^https:\/\/[^\s"'<>]+$/i.test(String(u || '').trim()) ? String(u).trim() : '';
// Coördinaten uit een kaartlink halen (Apple: ll= of q=lat,lng; Google: @lat,lng of q=lat,lng). Korte links lukken niet.
export function coordsUitLink(u) {
  const s = decodeURIComponent(String(u || ''));
  const m = s.match(/[?&](?:ll|q|daddr|sll|query)=(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/) || s.match(/@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/)
    || s.match(/!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/);
  if (!m) return null;
  const lat = +m[1], lng = +m[2];
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? [lat, lng] : null;
}
// Naam en plek uit een lange Google Maps-link (…/maps/place/<naam>/@lat,lng…!3d<lat>!4d<lng>). Zelfde regels als de functie uitjeskaart-link.
export function uitGoogleLink(adres) {
  let u; try { u = new URL(adres); } catch { return null; }
  const pad = (() => { try { return decodeURIComponent(u.pathname.replace(/\+/g, ' ')); } catch { return u.pathname; } })();
  let naam = pad.match(/\/maps\/place\/([^/]+)/)?.[1] ?? null;
  const q = u.searchParams.get('q') ?? u.searchParams.get('query') ?? '';
  if (!naam && q && !/^\s*-?\d+\.\d+\s*,/.test(q)) naam = q.split(',')[0];
  const ll = coordsUitLink(adres);
  return { naam: naam ? naam.trim().slice(0, 120) : null, adres: q && !ll ? q.trim() : null, ll };
}
const isGoogle = u => /^https?:\/\/((maps\.app\.)?goo\.gl|g\.co|((www|maps)\.)?google\.[a-z.]{2,6})\//i.test(u);
const isKort = u => /^https?:\/\/(maps\.app\.goo\.gl|goo\.gl|g\.co)\//i.test(u);
const heeftPlek = p => p.lat != null && p.lng != null;
// Plek opzoeken op naam en plaats (OpenStreetMap Nominatim, gratis, zonder sleutel; alleen op een tik of één keer per plek).
// Eerst naam + plaats, lukt dat niet, dan alleen de plaats (dan staat de speld in het midden van het dorp).
async function zoekOpKaart(naam, plaats) {
  const vraag = async (q, plek = true) => {
    if (!q) return null;
    try {   // eerst MapTiler (vindt ook winkels, parken en zwembaden), in de buurt van Cómpeta
      const r = await fetch('https://api.maptiler.com/geocoding/' + encodeURIComponent(q) + '.json?limit=1&country=es&language=es&proximity=-3.976,36.833&key=' + MAPTILER);
      const f = r.ok ? (await r.json()).features?.[0] : null;
      // Bij naam + plaats alleen een echte plek (poi/adres) goedkeuren, niet het dorp zelf
      if (f?.center && (!plek || (f.place_type || []).some(t => ['poi', 'address', 'street'].includes(t)))) return [f.center[1], f.center[0]];
    } catch {}
    const r = await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=es&accept-language=nl&q=' + encodeURIComponent(q));
    const d = r.ok ? await r.json() : [];
    return d[0] ? [+d[0].lat, +d[0].lon] : null;
  };
  try {
    const ll = await vraag([naam, plaats].filter(Boolean).join(', '));
    if (ll) return { ll, precies: true };
    const ll2 = await vraag(plaats, false);
    return ll2 ? { ll: ll2, precies: false } : null;
  } catch { return null; }
}
const bewaarPlek = (p, ll) => sb.rpc('uitjeskaart_bewaar', {
  p_id: p.id, p_naam: p.naam, p_soort: p.soort, p_plaats: p.plaats, p_omschrijving: p.omschrijving,
  p_leeftijd_min: p.leeftijd_min, p_leeftijd_max: p.leeftijd_max, p_lat: ll[0], p_lng: ll[1], p_kaart_link: p.kaart_link || '',
});
function afstand(a, b) {   // km, hemelsbreed
  const r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLng = (b[1] - a[1]) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
const kmTekst = km => km < 1 ? `${Math.round(km * 1000)} m` : km < 10 ? `${km.toFixed(1).replace('.', ',')} km` : `${Math.round(km)} km`;
// Route: met coördinaten rechtstreeks, anders de geplakte link, anders zoeken op naam en plaats
const routeLink = p => heeftPlek(p) ? `https://maps.apple.com/?daddr=${p.lat},${p.lng}&q=${encodeURIComponent(p.naam)}`
  : veiligeLink(p.kaart_link) || 'https://maps.apple.com/?q=' + encodeURIComponent([p.naam, p.plaats].filter(Boolean).join(', '));
// Google Maps op deze plek (daar staan de sterren en reviews). Een gewone zoeklink, zonder sleutel en zonder kosten.
const googleLink = p => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([p.naam, p.plaats].filter(Boolean).join(', '));
const toast = t => { const el = $('#melding'); el.hidden = false; el.textContent = t; };

// ---------- Tijdelijke links naar de privé foto's ----------
const links = new Map();   // bucket|pad -> { url, tot }
const fotoPad = (plekId, f, klein) => f.oud_pad ? [OUD_BUCKET, f.oud_pad] : [BUCKET, `${plekId}/${f.id}${klein ? '_klein' : ''}.jpg`];
async function haalLinks(lijst) {   // lijst van [bucket, pad]
  const per = {};
  for (const [b, p] of lijst) if (!(links.get(b + '|' + p)?.tot > Date.now())) (per[b] ||= new Set()).add(p);
  await Promise.all(Object.entries(per).map(async ([b, set]) => {
    const paden = [...set];
    for (let i = 0; i < paden.length; i += 100) {
      const { data } = await sb.storage.from(b).createSignedUrls(paden.slice(i, i + 100), 3600);
      for (const d of data || []) if (d.signedUrl) links.set(b + '|' + d.path, { url: d.signedUrl, tot: Date.now() + 50 * 60 * 1000 });
    }
  }));
  return lijst.map(([b, p]) => links.get(b + '|' + p)?.url || '');
}

// ---------- Laden ----------
async function laad() {
  const { data, error } = await sb.rpc('uitjeskaart_lijst');
  if (error) throw error;
  plekken = data || [];
}

// ---------- Legenda (ook het filter) ----------
function tekenLegenda() {
  const tel = id => plekken.filter(p => soort(p.soort).id === id).length;
  const knop = (id, icoon, naam, n, kleur, aan) => `<button type="button" class="soortknop${aan ? ' aan' : ''}" data-soort="${esc(id)}" aria-pressed="${aan}" style="--k:${kleur}">
      <span class="stip">${icoon}${n ? `<small>${n}</small>` : ''}</span><span class="naam">${esc(naam)}</span></button>`;
  // Alleen soorten die ook echt op de kaart staan (of die je gekozen hebt), in de volgorde van SOORTEN.
  $('#legenda').innerHTML = knop('', '✨', 'Alles', plekken.length, '#1f4e79', !alleen.size)
    + SOORTEN.filter(s => tel(s.id) || alleen.has(s.id)).map(s => knop(s.id, s.icoon, s.kort || s.id, tel(s.id), s.kleur, alleen.has(s.id))).join('');
}
$('#legenda').addEventListener('click', e => {
  const b = e.target.closest('[data-soort]'); if (!b) return;
  const id = b.dataset.soort;
  // Tik = die soort erbij; nog een tik = weer eraf. "Alles" (of niets meer gekozen) = alles tonen.
  if (!id) alleen.clear(); else if (alleen.has(id)) alleen.delete(id); else alleen.add(id);
  localStorage.setItem('uitjeskaart.filter', JSON.stringify([...alleen]));
  sluitKaartje();
  eersteKeer = true;   // kaart past zich aan de gekozen soorten aan
  tekenOverzicht();
});
const zichtbaar = () => alleen.size ? plekken.filter(p => alleen.has(soort(p.soort).id)) : plekken;

// ---------- Kaart ----------
let kaart, laag, ikLaag;
function pin(p) {
  const s = soort(p.soort);
  return L.divIcon({ className: 'pin', iconSize: [40, 40], iconAnchor: [20, 40], popupAnchor: [0, -38],
    html: `<span style="--k:${s.kleur}"><i>${s.icoon}</i></span>${p.duimpjes ? `<b>👍${p.duimpjes}</b>` : ''}` });
}
function maakKaart() {
  kaart = L.map('kaart', { zoomControl: false, attributionControl: false }).setView(START, START_ZOOM);
  L.control.attribution({ position: 'bottomleft', prefix: false }).addTo(kaart);
  ondergrond(kaart);
  laag = L.layerGroup().addTo(kaart);
  ikLaag = L.layerGroup().addTo(kaart);
  kaart.on('zoomend', () => zetPins());
  kaart.on('click', () => sluitKaartje());
}
// Groepjes: plekken die op het scherm dicht bij elkaar liggen worden één rondje met een getal. Tik = inzoomen.
let opKaart = [], fotoVan = new Map();
const GROEP_PX = 52;
function zetPins() {
  if (!kaart) return;
  laag.clearLayers();
  const z = kaart.getZoom(), groepen = [];
  for (const p of opKaart) {
    const pt = kaart.project([p.lat, p.lng], z);
    const g = z < 16 && groepen.find(g => Math.abs(g.x - pt.x) < GROEP_PX && Math.abs(g.y - pt.y) < GROEP_PX);
    if (g) { g.ps.push(p); g.x = (g.x * (g.ps.length - 1) + pt.x) / g.ps.length; g.y = (g.y * (g.ps.length - 1) + pt.y) / g.ps.length; }
    else groepen.push({ x: pt.x, y: pt.y, ps: [p] });
  }
  for (const g of groepen) {
    if (g.ps.length === 1) {
      const p = g.ps[0];
      L.marker([p.lat, p.lng], { icon: pin(p), title: p.naam }).addTo(laag).on('click', () => toonKaartje(p));
      continue;
    }
    // Kleur en pictogrammen van de soorten die het meest in het groepje zitten
    const tel = new Map();
    for (const p of g.ps) { const s = soort(p.soort); tel.set(s, (tel.get(s) || 0) + 1); }
    const top = [...tel].sort((a, b) => b[1] - a[1]).map(([s]) => s);
    const maat = g.ps.length < 10 ? 48 : g.ps.length < 30 ? 56 : 64;
    const ll = kaart.unproject([g.x, g.y], z);
    L.marker(ll, { icon: L.divIcon({ className: 'groepje', iconSize: [maat, maat], iconAnchor: [maat / 2, maat / 2],
      html: `<span style="--k:${top[0].kleur}"><b>${g.ps.length}</b><i>${top.slice(0, 3).map(s => s.icoon).join('')}</i></span>` }),
      title: g.ps.length + ' plekken' }).addTo(laag).on('click', () => {
        sluitKaartje();
        const bb = L.latLngBounds(g.ps.map(p => [p.lat, p.lng]));
        if (bb.getNorthEast().equals(bb.getSouthWest())) kaart.setView(bb.getCenter(), 17);
        else kaart.fitBounds(bb.pad(0.3), { maxZoom: 17 });
      });
  }
}
let eersteKeer = true;
async function tekenKaart() {
  if (!kaart) maakKaart();
  opKaart = zichtbaar().filter(heeftPlek);
  const metFoto = opKaart.filter(p => p.foto);
  const urls = await haalLinks(metFoto.map(p => fotoPad(p.id, p.foto, true))).catch(() => []);
  fotoVan = new Map(metFoto.map((p, i) => [p.id, urls[i] || '']));
  if (eersteKeer && opKaart.length) { eersteKeer = false; kaart.fitBounds(L.latLngBounds(opKaart.map(p => [p.lat, p.lng])).pad(0.1), { maxZoom: 14 }); }
  zetPins();
  setTimeout(() => kaart.invalidateSize(), 50);
}
// Kaartje onderin de kaart als je op een speld tikt (in plaats van een klein ballonnetje)
function toonKaartje(p) {
  const s = soort(p.soort), url = fotoVan.get(p.id);
  const km = ikHier ? kmTekst(afstand(ikHier, [p.lat, p.lng])) : '';
  const k = $('#kaartje');
  k.style.setProperty('--k', s.kleur);
  k.innerHTML = `<button type="button" class="kaartjedicht rond" aria-label="Sluiten">✕</button>
    <button type="button" class="kaartjeplek" data-open="${esc(p.id)}">
      <span class="foto" ${url ? `style="background-image:url('${esc(url)}')"` : ''}>${url ? '' : s.icoon}</span>
      <span class="tekst"><small class="soortnaam">${s.icoon} ${esc(s.id)}</small><b>${esc(p.naam)}</b>
        <small>${esc([plaatsKort(p.plaats), km].filter(Boolean).join(' · '))}</small>
        <small>${p.google_score != null ? `⭐ ${getal(p.google_score, 1)} · ` : ''}👍 ${p.duimpjes} · 💬 ${p.reacties}</small></span></button>
    <div class="kaartjeknoppen"><a class="knop licht" href="${esc(routeLink(p))}" target="_blank" rel="noopener">🧭 Route</a>
      <button type="button" data-open="${esc(p.id)}">Bekijk ›</button></div>`;
  k.hidden = false;
  $('#nieuw').hidden = true;   // de knop + Plek zou over het kaartje vallen
}
function sluitKaartje() { const k = $('#kaartje'); if (!k || k.hidden) return; k.hidden = true; $('#nieuw').hidden = $('#overzicht').hidden; }
$('#kaartje').addEventListener('click', e => {
  if (e.target.closest('.kaartjedicht')) return sluitKaartje();
  const b = e.target.closest('[data-open]'); if (b) open(b.dataset.open);
});
// Alleen het dorp of de stad uit "Calle …, Nerja" (de lijst en het kaartje worden er rustiger van)
const plaatsKort = t => String(t || '').split(',').map(x => x.trim()).filter(Boolean).pop() || '';
function tekenIk() {
  if (!ikLaag || !ikHier) return;
  ikLaag.clearLayers();
  L.circleMarker(ikHier, { radius: 8, color: '#fff', weight: 3, fillColor: '#1f4e79', fillOpacity: 1 }).bindTooltip('Hier ben jij').addTo(ikLaag);
}

// ---------- Zoeken op plaats of regio ----------
async function zoekGebied(q) {
  const vraag = async extra => {
    const r = await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=nl' + extra + '&q=' + encodeURIComponent(q));
    const d = r.ok ? await r.json() : [];
    return d[0] || null;
  };
  return (await vraag('&countrycodes=es')) || (await vraag(''));
}
$('#zoekForm').addEventListener('submit', async e => {
  e.preventDefault();
  const q = $('#zoekPlaats').value.trim(), t = $('#zoekTekst');
  if (!q) return;
  $('#zoekPlaats').blur();
  t.hidden = false; t.textContent = 'Zoeken…';
  let g = null;
  try { g = await zoekGebied(q); } catch {}
  if (!g) { t.textContent = `"${q}" niet gevonden. Probeer een andere schrijfwijze.`; return; }
  if (weergave !== 'kaart') { weergave = 'kaart'; localStorage.setItem('uitjeskaart.weergave', weergave); await tekenOverzicht(); }
  const bb = (g.boundingbox || []).map(Number);   // [zuid, noord, west, oost]
  if (bb.length === 4 && bb.every(isFinite)) kaart.fitBounds([[bb[0], bb[2]], [bb[1], bb[3]]], { maxZoom: 14 });
  else kaart.setView([+g.lat, +g.lon], 13);
  const midden = [+g.lat, +g.lon];
  t.textContent = '📍 ' + String(g.display_name || q).split(',').slice(0, 3).join(',');
  tekenBuurt(midden, g.name || q);
});

// ---------- In de buurt: dichtstbijzijnde plekken vanaf jouw locatie of een gezochte plaats ----------
let buurtVan = null;   // { ll, naam }
function tekenBuurt(ll, naam) {
  buurtVan = ll ? { ll, naam } : buurtVan;
  const b = $('#buurt');
  if (!buurtVan || weergave !== 'kaart') { b.hidden = true; return; }
  const dichtbij = zichtbaar().filter(heeftPlek).map(p => ({ p, km: afstand(buurtVan.ll, [p.lat, p.lng]) }))
    .sort((a, c) => a.km - c.km).slice(0, 8);
  b.hidden = false;
  b.innerHTML = `<h3 class="subkop">In de buurt van ${esc(buurtVan.naam)} <button type="button" class="link" id="buurtDicht" aria-label="Sluiten">✕</button></h3>`
    + (dichtbij.length ? dichtbij.map(({ p, km }) => { const s = soort(p.soort);
      return `<button type="button" class="buurtrij" data-open="${esc(p.id)}" style="--k:${s.kleur}"><span class="stip">${s.icoon}</span>
        <span><b>${esc(p.naam)}</b><small>${esc([p.plaats, `👍 ${p.duimpjes}`].filter(Boolean).join(' · '))}</small></span><em>${kmTekst(km)}</em></button>`; }).join('')
      : '<p class="zacht">Nog geen plekken op de kaart.</p>');
}
$('#buurt').addEventListener('click', e => {
  if (e.target.closest('#buurtDicht')) { buurtVan = null; $('#buurt').hidden = true; return; }
  const b = e.target.closest('[data-open]'); if (b) open(b.dataset.open);
});
async function inDeBuurt() {
  const t = $('#zoekTekst');
  t.hidden = false; t.textContent = 'Locatie zoeken…';
  if (weergave !== 'kaart') { weergave = 'kaart'; localStorage.setItem('uitjeskaart.weergave', weergave); await tekenOverzicht(); }
  const ll = await waarBenIk(false);
  if (!ll) { t.hidden = true; return; }
  t.hidden = true;
  tekenIk();
  const dichtbij = zichtbaar().filter(heeftPlek).map(p => [p.lat, p.lng]).sort((a, c) => afstand(ll, a) - afstand(ll, c)).slice(0, 3);
  if (dichtbij.length) kaart.fitBounds(L.latLngBounds([ll, ...dichtbij]).pad(0.25), { maxZoom: 14 });
  else kaart.setView(ll, 13);
  tekenBuurt(ll, 'jou');
}
$('#inDeBuurt').addEventListener('click', () => inDeBuurt());

function waarBenIk(naarKaart) {
  if (!navigator.geolocation) { toast('Deze telefoon kan geen locatie geven'); return Promise.resolve(null); }
  return new Promise(ok => navigator.geolocation.getCurrentPosition(pos => {
    ikHier = [pos.coords.latitude, pos.coords.longitude];
    if (naarKaart && kaart) {
      kaart.setView(ikHier, 13);
      tekenIk();
    }
    if (weergave === 'lijst') tekenLijst();
    ok(ikHier);
  }, () => { toast('Locatie niet gelukt. Sta locatie toe voor deze site in de instellingen van je telefoon.'); ok(null); },
  { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }));
}

// ---------- Lijst ----------
async function tekenLijst() {
  const z = zichtbaar().slice().sort((a, b) => ikHier && heeftPlek(a) && heeftPlek(b)
    ? afstand(ikHier, [a.lat, a.lng]) - afstand(ikHier, [b.lat, b.lng])
    : (b.duimpjes - a.duimpjes) || (a.gemaakt < b.gemaakt ? 1 : -1));
  const fotos = await haalLinks(z.filter(p => p.foto).map(p => fotoPad(p.id, p.foto, true))).catch(() => []);
  let i = 0;
  $('#lijst').innerHTML = z.map(p => {
    const url = p.foto ? fotos[i++] : '', s = soort(p.soort);
    const km = ikHier && heeftPlek(p) ? kmTekst(afstand(ikHier, [p.lat, p.lng])) : '';
    return `<button type="button" class="plekkaart" data-open="${esc(p.id)}" style="--k:${s.kleur}">
      <span class="foto" ${url ? `style="background-image:url('${esc(url)}')"` : ''}>${url ? '' : s.icoon}</span>
      <span class="tekst"><small class="soortnaam">${s.icoon} ${esc(s.id)}</small><b>${esc(p.naam)}</b>
        <small>${esc([plaatsKort(p.plaats), km, p.leeftijd_min != null || p.leeftijd_max != null ? leeftijdTekst(p.leeftijd_min, p.leeftijd_max) : ''].filter(Boolean).join(' · '))}</small>
        <span class="tellers">${p.google_score != null ? `<span>⭐ ${getal(p.google_score, 1)}</span>` : ''}<span>👍 ${p.duimpjes}</span><span>💬 ${p.reacties}</span>${p.fotos ? `<span>📷 ${p.fotos}</span>` : ''}${heeftPlek(p) ? '' : '<span>nog niet op de kaart</span>'}</span></span>
      <span class="pijltje" aria-hidden="true">›</span></button>`;
  }).join('');
}
$('#lijst').addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (b) open(b.dataset.open); });

function tekenZonderPlek() {
  const z = zichtbaar().filter(p => !heeftPlek(p));
  $('#zonderPlek').hidden = weergave !== 'kaart' || !z.length;
  $('#zonderPlek').innerHTML = `<p class="klein"><b>${z.length === 1 ? '1 plek staat' : z.length + ' plekken staan'} nog niet op de kaart.</b> Open de plek, tik op ✏️ Aanpassen en tik op de kaart waar hij ligt:</p>`
    + z.map(p => `<button type="button" class="licht" data-open="${esc(p.id)}">${soort(p.soort).icoon} ${esc(p.naam)}</button>`).join(' ');
}
$('#zonderPlek').addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (b) open(b.dataset.open); });

// Plekken zonder locatie (bijv. met een korte Apple-link): één keer per plek opzoeken op naam en plaats en opslaan.
async function zetOpKaart() {
  const geprobeerd = new Set(JSON.parse(localStorage.getItem('uitjeskaart.gezocht') || '[]'));
  let gelukt = 0;
  for (const p of plekken.filter(p => !heeftPlek(p) && !geprobeerd.has(p.id) && (p.naam || p.plaats))) {
    geprobeerd.add(p.id);
    localStorage.setItem('uitjeskaart.gezocht', JSON.stringify([...geprobeerd]));
    const g = await zoekOpKaart(p.naam, p.plaats);
    if (!g) continue;
    const { error } = await bewaarPlek(p, g.ll);
    if (!error) { p.lat = g.ll[0]; p.lng = g.ll[1]; gelukt++; }
  }
  return gelukt;
}

async function tekenOverzicht() {
  $('#titel').textContent = '🗺️ Uitjeskaart';
  $('#terug').textContent = '← Terug';
  $('#overzicht').hidden = false; $('#plek').hidden = true; $('#nieuw').hidden = false;
  for (const b of document.querySelectorAll('[data-weergave]')) b.setAttribute('aria-selected', b.dataset.weergave === weergave);
  $('#kaartVak').hidden = weergave !== 'kaart';
  $('#lijst').hidden = weergave !== 'lijst';
  tekenLegenda();
  $('#melding').hidden = plekken.length > 0;
  $('#melding').textContent = 'Nog geen plekken. Tik op "＋ Plek toevoegen" en zet de eerste speeltuin, het lekkerste restaurant of het leukste zwembad op de kaart.';
  tekenZonderPlek();
  if (weergave === 'kaart') { await tekenKaart(); tekenIk(); } else await tekenLijst();
  tekenBuurt();
}
for (const b of document.querySelectorAll('[data-weergave]')) b.addEventListener('click', () => {
  sluitKaartje(); weergave = b.dataset.weergave; localStorage.setItem('uitjeskaart.weergave', weergave); tekenOverzicht();
});

// ---------- Eén plek: de mini-infohub ----------
const plekUitAdres = () => location.hash.startsWith('#p=') ? location.hash.slice(3) : null;
function open(id) { history.pushState(null, '', '#p=' + id); teken(); scrollTo(0, 0); }
let huidig = null;   // { plek, info }

async function tekenPlek(p) {
  $('#overzicht').hidden = true; $('#plek').hidden = false; $('#nieuw').hidden = true; sluitKaartje();
  $('#titel').textContent = soort(p.soort).icoon + ' ' + p.naam;
  $('#terug').textContent = '← Kaart';
  const { data: info, error } = await sb.rpc('uitjeskaart_plek', { p_id: p.id });
  if (error) { $('#plek').innerHTML = `<p class="melding">${esc(error.message)}</p>`; return; }
  huidig = { plek: p, info };
  const s = soort(p.soort);
  const urls = await haalLinks(info.fotos.map(f => fotoPad(p.id, f, true))).catch(() => []);
  const duimTekst = info.duimen.length ? 'Duimpje van ' + info.duimen.map(esc).join(', ') : 'Nog geen duimpjes';
  $('#plek').innerHTML = `
    <div class="strook">${info.fotos.length ? info.fotos.map((f, i) => `<button type="button" data-foto="${i}"><img src="${esc(urls[i])}" alt="" loading="lazy"></button>`).join('')
      : `<div class="held" style="--k:${s.kleur}" aria-hidden="true">${s.icoon}</div>`}
      <label class="fotoerbij">📷<span>Foto toevoegen</span><input id="fotoKiezer" class="verstopt" type="file" accept="image/*" multiple></label></div>
    <p id="fotoVoortgang" class="voortgang" hidden></p>
    <div class="infokaart" style="--k:${s.kleur}">
      <span class="soortlabel">${s.icoon} ${esc(s.id)}</span>
      <h2>${esc(p.naam)}</h2>
      <p class="zacht">${esc([p.plaats, leeftijdTekst(p.leeftijd_min, p.leeftijd_max)].filter(Boolean).join(' · '))}${ikHier && heeftPlek(p) ? ' · ' + kmTekst(afstand(ikHier, [p.lat, p.lng])) + ' hiervandaan' : ''}</p>
      ${p.omschrijving ? `<p class="omschrijving">${esc(p.omschrijving)}</p>` : ''}
      <div class="acties">
        <button type="button" id="duim" class="duim${p.mijn_duim ? ' aan' : ''}" aria-pressed="${p.mijn_duim}">👍 <b>${p.duimpjes}</b></button>
        <a class="knop" href="${esc(routeLink(p))}" target="_blank" rel="noopener">🧭 Route</a>
        ${veiligeLink(p.info_link) ? `<a class="knop licht" href="${esc(veiligeLink(p.info_link))}" target="_blank" rel="noopener">ℹ️ Meer info</a>` : ''}
        ${info.mag_aanpassen ? '<button type="button" id="pasAan" class="licht">✏️ Aanpassen</button>' : ''}
      </div>
      <div class="scores">
        <div><small>Bij ons</small><b>👍 ${p.duimpjes} · 💬 ${p.reacties}</b></div>
        <a href="${esc(googleLink(p))}" target="_blank" rel="noopener"><small>Op Google</small>${p.google_score != null
          ? `<b>⭐ ${getal(p.google_score, 1)}${p.google_aantal ? ` <span>(${getal(p.google_aantal)})</span>` : ''}</b>${p.google_datum ? `<small>${new Date(p.google_datum + 'T12:00').toLocaleDateString('nl-NL', { month: 'short', year: 'numeric' })}</small>` : ''}`
          : '<b class="leeg">Bekijk ›</b>'}</a>
      </div>
      <p class="zacht klein">${duimTekst}${p.door_naam && p.door ? ` · Toegevoegd door ${esc(p.door_naam)}` : ''}${heeftPlek(p) ? '' : ' · Staat nog niet op de kaart'}</p>
    </div>
    <h3 class="subkop">💬 Reacties</h3>
    <form id="reactieForm" class="reactieform">
      <textarea name="tekst" rows="2" maxlength="1000" placeholder="Hoe was het? Bijv. superleuk, veel schaduw, toiletten, parkeren lastig…" required></textarea>
      <button type="submit">Plaatsen</button>
    </form>
    <div class="reacties">${info.reacties.length ? info.reacties.map(r => `<div class="reactie">
        <div><b>${esc(r.door_naam)}</b> <small>${datumFmt.format(new Date(r.gemaakt))}</small>
        ${r.mag_weg ? `<button type="button" class="link weg" data-reactieweg="${esc(r.id)}" aria-label="Reactie weghalen">🗑</button>` : ''}</div>
        <p>${esc(r.tekst)}</p></div>`).join('') : '<p class="zacht">Nog geen reacties. Ben jij er geweest? Laat weten hoe het was.</p>'}</div>`;

  $('#duim').addEventListener('click', async () => {
    const { data: aan, error } = await sb.rpc('uitjeskaart_duim', { p_plek: p.id });
    if (error) { alert(error.message); return; }
    p.mijn_duim = aan; p.duimpjes += aan ? 1 : -1;
    tekenPlek(p);
  });
  $('#pasAan')?.addEventListener('click', () => bewerk(p));
  $('#reactieForm').addEventListener('submit', async e => {
    e.preventDefault();
    const tekst = e.target.tekst.value.trim(); if (!tekst) return;
    const knop = e.target.querySelector('button'); knop.disabled = true;
    const { error } = await sb.rpc('uitjeskaart_reactie', { p_plek: p.id, p_tekst: tekst });
    knop.disabled = false;
    if (error) { alert(error.message); return; }
    p.reacties++;
    tekenPlek(p);
  });
  for (const b of $('#plek').querySelectorAll('[data-reactieweg]')) b.addEventListener('click', async () => {
    if (!confirm('Deze reactie weghalen?')) return;
    const { error } = await sb.rpc('uitjeskaart_reactie_weg', { p_id: b.dataset.reactieweg });
    if (error) { alert(error.message); return; }
    p.reacties--;
    tekenPlek(p);
  });
  for (const b of $('#plek').querySelectorAll('[data-foto]')) b.addEventListener('click', () => kijk(+b.dataset.foto));
  $('#fotoKiezer').addEventListener('change', async e => {
    const files = [...e.target.files]; e.target.value = '';
    if (!files.length) return;
    await uploadAlles(p.id, files, $('#fotoVoortgang'));
    p.fotos += files.length;
    tekenPlek(p);
  });
}

async function teken() {
  sluitKijker();
  const id = plekUitAdres();
  const p = id && plekken.find(x => x.id === id);
  try { p ? await tekenPlek(p) : await tekenOverzicht(); }
  catch (e) { toast('Laden mislukt: ' + e.message); }
}
addEventListener('popstate', () => { if (!$('#kijker').hidden) sluitKijker(); else teken(); });
$('#terug').addEventListener('click', e => { if (plekUitAdres()) { e.preventDefault(); history.back(); } });

// ---------- Grote foto ----------
let kijkI = 0;
async function kijk(i) {
  const fotos = huidig?.info.fotos; if (!fotos?.length) return;
  kijkI = (i + fotos.length) % fotos.length;
  const f = fotos[kijkI];
  $('#kijker').hidden = false;
  $('#groot').src = (await haalLinks([fotoPad(huidig.plek.id, f, false)]))[0];
  $('#kijkTekst').textContent = `${kijkI + 1}/${fotos.length} · ${f.door_naam} · ${datumFmt.format(new Date(f.gemaakt))}`;
  $('#fotoWeg').hidden = !f.mag_weg;
  $('#vorige').hidden = $('#volgende').hidden = fotos.length < 2;
}
function sluitKijker() { $('#kijker').hidden = true; $('#groot').removeAttribute('src'); }
$('#dicht').addEventListener('click', sluitKijker);
$('#vorige').addEventListener('click', () => kijk(kijkI - 1));
$('#volgende').addEventListener('click', () => kijk(kijkI + 1));
let veegX = null;
$('#kijker').addEventListener('touchstart', e => { veegX = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
$('#kijker').addEventListener('touchend', e => {
  if (veegX == null) return;
  const d = e.changedTouches[0].clientX - veegX; veegX = null;
  if (Math.abs(d) > 50) kijk(kijkI + (d < 0 ? 1 : -1));
});
$('#fotoWeg').addEventListener('click', async () => {
  const f = huidig.info.fotos[kijkI];
  if (!confirm('Deze foto weghalen?')) return;
  const { error } = await sb.rpc('uitjeskaart_foto_weg', { p_id: f.id });
  if (error) { alert(error.message); return; }
  if (!f.oud_pad) await sb.storage.from(BUCKET).remove([fotoPad(huidig.plek.id, f, false)[1], fotoPad(huidig.plek.id, f, true)[1]]).catch(() => {});
  huidig.plek.fotos--;
  sluitKijker();
  tekenPlek(huidig.plek);
});

// ---------- Foto's: verkleinen op het toestel en uploaden ----------
function laadBeeld(file) {
  return new Promise((ok, fout) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => ok({ img, klaar: () => URL.revokeObjectURL(url) });
    img.onerror = () => { URL.revokeObjectURL(url); fout(new Error('Kan deze foto niet openen')); };
    img.src = url;
  });
}
function verklein(img, max, kwaliteit) {
  const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * s), h = Math.round(img.naturalHeight * s);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, w, h);
  return new Promise((ok, fout) => c.toBlob(b => b ? ok({ blob: b, w, h }) : fout(new Error('Verkleinen mislukt')), 'image/jpeg', kwaliteit));
}
async function uploadEen(plekId, file) {
  const { img, klaar } = await laadBeeld(file);
  try {
    const groot = await verklein(img, GROOT, 0.82), klein = await verklein(img, KLEIN, 0.75);
    const id = crypto.randomUUID(), opslag = sb.storage.from(BUCKET);
    const a = await opslag.upload(`${plekId}/${id}.jpg`, groot.blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
    if (a.error) throw a.error;
    const b = await opslag.upload(`${plekId}/${id}_klein.jpg`, klein.blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
    if (b.error) { await opslag.remove([`${plekId}/${id}.jpg`]).catch(() => {}); throw b.error; }
    const { error } = await sb.rpc('uitjeskaart_foto_erbij', { p_plek: plekId, p_id: id, p_breed: groot.w, p_hoog: groot.h });
    if (error) { await opslag.remove([`${plekId}/${id}.jpg`, `${plekId}/${id}_klein.jpg`]).catch(() => {}); throw error; }
  } finally { klaar(); }
}
async function uploadAlles(plekId, files, v) {
  let fout = 0;
  if (v) v.hidden = false;
  for (let i = 0; i < files.length; i++) {
    if (v) v.textContent = `Foto ${i + 1} van ${files.length} uploaden…`;
    try { await uploadEen(plekId, files[i]); } catch (e) { fout++; console.warn(e); }
  }
  if (v) { v.textContent = fout ? `${fout} foto('s) lukten niet.` : ''; v.hidden = !fout; }
}

// GPS uit de foto zelf (EXIF), als de telefoon die meestuurt. Geeft [lat, lng] of null.
export async function fotoGps(file) {
  try {
    const v = new DataView(await file.slice(0, 256 * 1024).arrayBuffer());
    if (v.getUint16(0) !== 0xFFD8) return null;
    let o = 2;
    while (o + 4 < v.byteLength) {
      const m = v.getUint16(o), len = v.getUint16(o + 2);
      if (m === 0xFFE1 && v.getUint32(o + 4) === 0x45786966) {
        const t = o + 10, le = v.getUint16(t) === 0x4949;
        const u16 = p => v.getUint16(t + p, le), u32 = p => v.getUint32(t + p, le);
        const zoek = (ifd, tag) => { const n = u16(ifd); for (let i = 0; i < n; i++) { const e = ifd + 2 + i * 12; if (u16(e) === tag) return e; } return null; };
        const gpsPtr = zoek(u32(4), 0x8825); if (gpsPtr == null) return null;
        const gps = u32(gpsPtr + 8);
        const graden = tag => { const e = zoek(gps, tag); if (e == null) return null; const p = u32(e + 8);
          const r = k => u32(p + k * 8) / (u32(p + k * 8 + 4) || 1); return r(0) + r(1) / 60 + r(2) / 3600; };
        const ref = tag => { const e = zoek(gps, tag); return e == null ? '' : String.fromCharCode(v.getUint8(t + e + 8)); };
        let lat = graden(0x0002), lng = graden(0x0004);
        if (lat == null || lng == null || (lat === 0 && lng === 0)) return null;
        if (ref(0x0001) === 'S') lat = -lat;
        if (ref(0x0003) === 'W') lng = -lng;
        return [lat, lng];
      }
      if ((m & 0xFF00) !== 0xFF00 || m === 0xFFDA) return null;
      o += 2 + len;
    }
  } catch {}
  return null;
}

// ---------- Toevoegen en aanpassen ----------
let kiesKaart, kiesPin, gekozen = null, bewerkt = null;
$('#soortKeuze').innerHTML = SOORTEN.map(s => `<option value="${esc(s.id)}">${s.icoon} ${esc(s.id)}</option>`).join('');
function zetGekozen(ll, bron) {
  gekozen = ll;
  if (!kiesKaart) return;
  if (!ll) { if (kiesPin) { kiesPin.remove(); kiesPin = null; } $('#locatieTekst').textContent = 'Nog geen plek gekozen'; return; }
  const s = soort($('#soortKeuze').value);
  if (!kiesPin) kiesPin = L.marker(ll, { icon: pin({ soort: s.id }), draggable: true }).addTo(kiesKaart)
    .on('dragend', () => { const q = kiesPin.getLatLng(); gekozen = [q.lat, q.lng]; $('#locatieTekst').textContent = '✓ Plek gekozen (versleept)'; });
  else { kiesPin.setLatLng(ll); kiesPin.setIcon(pin({ soort: s.id })); }
  kiesKaart.setView(ll, Math.max(kiesKaart.getZoom(), 15));
  $('#locatieTekst').textContent = '✓ ' + (bron || 'Plek gekozen') + '. Je kunt de speld nog verslepen.';
}
$('#soortKeuze').addEventListener('change', () => { if (kiesPin) kiesPin.setIcon(pin({ soort: $('#soortKeuze').value })); });

function bewerk(p = null) {
  bewerkt = p;
  const f = $('#plekForm');
  f.reset();
  $('#vensterTitel').textContent = p ? 'Plek aanpassen' : 'Plek toevoegen';
  $('#vensterMelding').textContent = '';
  $('#plekWeg').hidden = !p;
  $('#fotoVeld').hidden = !!p;   // bij aanpassen voeg je foto's toe op de plek zelf
  f.naam.value = p?.naam || '';
  $('#plakBlok').hidden = !!p; plakBezig = '';
  $('#plakTekst').innerHTML = 'In Google Maps: tik op de plek, dan <b>Delen</b> en <b>Link kopiëren</b>. Naam en plek vullen zich dan vanzelf in.';
  f.soort.value = p ? soort(p.soort).id : (alleen.size === 1 && [...alleen][0]) || 'Speeltuin';
  f.plaats.value = p?.plaats || '';
  f.omschrijving.value = p?.omschrijving || '';
  f.leeftijd.value = p ? leeftijdInvul(p) : '';
  f.kaart_link.value = p?.kaart_link || '';
  f.info_link.value = p?.info_link || '';
  f.google_score.value = p?.google_score != null ? getal(p.google_score, 1) : '';
  f.google_aantal.value = p?.google_aantal ?? '';
  $('#plaatsen').innerHTML = [...new Set(plekken.map(x => x.plaats).filter(Boolean))].map(x => `<option value="${esc(x)}">`).join('');
  $('#venster').showModal();
  if (!kiesKaart) {
    kiesKaart = L.map('kiesKaart').setView(START, START_ZOOM);
    ondergrond(kiesKaart);
    kiesKaart.on('click', e => zetGekozen([e.latlng.lat, e.latlng.lng], 'Plek gekozen op de kaart'));
  }
  setTimeout(() => {
    kiesKaart.invalidateSize();
    if (p && heeftPlek(p)) zetGekozen([p.lat, p.lng], 'Huidige plek');
    else { zetGekozen(null); kiesKaart.setView(ikHier || (kaart ? kaart.getCenter() : START), ikHier ? 14 : (kaart ? kaart.getZoom() : START_ZOOM)); }
  }, 60);
}
$('#nieuw').addEventListener('click', () => bewerk());
$('#annuleer').addEventListener('click', () => $('#venster').close());
$('#hierNu').addEventListener('click', async () => {
  $('#locatieTekst').textContent = 'Locatie zoeken…';
  const ll = await waarBenIk(false);
  if (ll) zetGekozen(ll, 'Waar je nu staat'); else $('#locatieTekst').textContent = 'Locatie lukte niet. Tik op de kaart.';
});
$('#zoekNaam').addEventListener('click', async () => {
  const f = $('#plekForm');
  if (!f.naam.value.trim() && !f.plaats.value.trim()) { $('#locatieTekst').textContent = 'Vul eerst een naam of plaats in'; return; }
  $('#locatieTekst').textContent = 'Zoeken…';
  const g = await zoekOpKaart(f.naam.value.trim(), f.plaats.value.trim());
  if (g) zetGekozen(g.ll, g.precies ? 'Gevonden op naam' : 'Midden van de plaats gekozen');
  else $('#locatieTekst').textContent = 'Niet gevonden. Tik op de kaart waar het is.';
});
// Google Maps-link plakken: lange link lezen we zelf, een korte (maps.app.goo.gl) klapt de functie uitjeskaart-link open.
let plakBezig = '';
async function googlePlak() {
  const f = $('#plekForm'), tekst = $('#plakTekst');
  const url = f.google_plak.value.match(/https?:\/\/\S+/)?.[0];
  if (!url || url === plakBezig) return;
  if (!isGoogle(url)) { tekst.textContent = 'Dat lijkt geen Google Maps-link. Kopieer hem via Delen in Google Maps.'; return; }
  plakBezig = url;
  let lang = url, info = uitGoogleLink(url);
  if (isKort(url) || !info?.ll) {
    tekst.textContent = 'Link openen…';
    try {
      const { data, error } = await sb.functions.invoke('uitjeskaart-link', { body: { url } });
      if (error || data?.fout) throw new Error(data?.fout || error.message);
      lang = data.url;
      info = { naam: data.naam, adres: data.adres, ll: data.lat != null && data.lng != null ? [data.lat, data.lng] : null };
    } catch { plakBezig = ''; tekst.textContent = 'Die link lukte niet. Vul de naam in en tik op de kaart.'; return; }
  }
  if (plakBezig !== url) return;
  if (info?.naam && !f.naam.value.trim()) f.naam.value = info.naam;
  f.kaart_link.value = lang.replace(/^http:/, 'https:');
  if (!info?.ll && (info?.adres || info?.naam)) {   // alleen een naam of adres in de link: dan zoeken we hem op de kaart op
    tekst.textContent = 'Plek zoeken…';
    const g = await zoekOpKaart(info.adres || info.naam, '');
    if (g?.precies) info.ll = g.ll;
  }
  if (info?.ll) zetGekozen(info.ll, 'Plek uit de Google-link');
  tekst.textContent = info?.ll || info?.naam
    ? '✓ ' + [info.naam && 'Naam', info.ll && 'plek'].filter(Boolean).join(' en ') + ' overgenomen. Kies nog de soort en vul aan wat leuk is.'
    : 'In deze link stond geen plek. Tik op de kaart waar het is.';
}
$('#plekForm').google_plak.addEventListener('input', googlePlak);
$('#plekForm').google_plak.addEventListener('change', googlePlak);
$('#plekForm').kaart_link.addEventListener('change', e => { const ll = coordsUitLink(e.target.value); if (ll) zetGekozen(ll, 'Plek uit de kaartlink'); });
$('#plekForm').fotos.addEventListener('change', async e => {
  if (gekozen) return;
  for (const file of e.target.files) { const ll = await fotoGps(file); if (ll) { zetGekozen(ll, 'Plek uit de foto'); break; } }
});

$('#plekForm').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, m = $('#vensterMelding');
  const leeftijd = leesLeeftijd(f.leeftijd.value);
  if (!f.naam.value.trim()) { m.textContent = 'Vul een naam in'; return; }
  if (!leeftijd) { m.textContent = 'Leeftijd snap ik niet. Schrijf bijv. 2-10, tot 12 of vanaf 6'; return; }
  if (f.kaart_link.value && !veiligeLink(f.kaart_link.value)) { m.textContent = 'De kaartlink moet beginnen met https://'; return; }
  if (f.info_link.value && !veiligeLink(f.info_link.value)) { m.textContent = 'De infolink moet beginnen met https://'; return; }
  const gScore = f.google_score.value.trim() ? Number(f.google_score.value.trim().replace(',', '.')) : null;
  const gAantal = f.google_aantal.value.trim() ? parseInt(f.google_aantal.value.replace(/\D/g, ''), 10) : null;
  if (gScore != null && !(gScore >= 1 && gScore <= 5)) { m.textContent = 'Google-score is een getal van 1 tot 5, bijv. 4,6'; return; }
  const files = bewerkt ? [] : [...f.fotos.files];
  $('#bewaar').disabled = true; m.textContent = 'Opslaan…';
  let gezocht = null;
  if (!gekozen) {   // geen speld gezet (een korte Apple-link snappen we niet): zoek op naam en plaats
    m.textContent = 'Plek opzoeken op de kaart…';
    gezocht = await zoekOpKaart(f.naam.value.trim(), f.plaats.value.trim());
    if (gezocht) gekozen = gezocht.ll;
  }
  const { data: id, error } = await sb.rpc('uitjeskaart_bewaar', {
    p_id: bewerkt?.id || null, p_naam: f.naam.value, p_soort: f.soort.value, p_plaats: f.plaats.value, p_omschrijving: f.omschrijving.value,
    p_leeftijd_min: leeftijd.min, p_leeftijd_max: leeftijd.max, p_lat: gekozen?.[0] ?? null, p_lng: gekozen?.[1] ?? null, p_kaart_link: f.kaart_link.value.trim(), p_info_link: f.info_link.value.trim(),
  });
  if (error) { $('#bewaar').disabled = false; m.textContent = error.message; return; }
  if (gScore !== (bewerkt?.google_score ?? null) || (gAantal ?? null) !== (bewerkt?.google_aantal ?? null)) {
    const g = await sb.rpc('uitjeskaart_google', { p_id: id, p_score: gScore, p_aantal: gAantal });
    if (g.error) toast('Google-score opslaan lukte niet: ' + g.error.message);
  }
  if (files.length) await uploadAlles(id, files, m);
  $('#bewaar').disabled = false;
  $('#venster').close();
  await laad();
  if (!bewerkt) open(id); else teken();
  if (gezocht) toast(gezocht.precies ? 'Op de kaart gezet op naam. Klopt de speld niet? Tik op ✏️ Aanpassen en versleep hem.'
    : 'Op de kaart gezet in het midden van de plaats. Tik op ✏️ Aanpassen en versleep de speld naar de goede plek.');
});
$('#plekWeg').addEventListener('click', async () => {
  if (!bewerkt || !confirm(`"${bewerkt.naam}" met alle foto's en reacties weghalen? Dit kan niet ongedaan worden.`)) return;
  const id = bewerkt.id;
  const { data: ids, error } = await sb.rpc('uitjeskaart_weg', { p_id: id });
  if (error) { $('#vensterMelding').textContent = error.message; return; }
  const paden = (ids || []).flatMap(f => [`${id}/${f}.jpg`, `${id}/${f}_klein.jpg`]);
  for (let i = 0; i < paden.length; i += 100) await sb.storage.from(BUCKET).remove(paden.slice(i, i + 100)).catch(() => {});
  $('#venster').close();
  await laad();
  history.replaceState(null, '', location.pathname);
  teken();
});

// ---------- Start ----------
try { await laad(); } catch (e) { toast('Laden mislukt: ' + e.message); }
await teken();
zetOpKaart().then(n => { if (n) { eersteKeer = true; teken(); } }).catch(() => {});

// Versienummer onderaan (uitjeskaart/index.html, ophogen bij elke wijziging) en knop "Zoek naar updates"
import('../updates.js').then(m => m.updates({
  huidig: Number($('#versieNr').textContent.match(/\d+/)[0]),
  bron: 'index.html', patroon: /id="versieNr">versie (\d+)/, knop: $('#updates'), sleutel: 'uitjeskaart',
})).catch(() => {});
