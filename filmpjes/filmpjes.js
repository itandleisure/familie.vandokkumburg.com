// Filmpjes: alleen YouTube-video's van kanalen en losse filmpjes die een ouder in Beheer heeft goedgekeurd.
// Kijktijd gaat van hetzelfde speeltijdtegoed af als gamen (speeltijd.js).
import { sb, SUPABASE_URL, SUPABASE_KEY } from '../sessie.js';
import { speeltijd } from '../speeltijd.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mmss = sec => { const m = Math.floor(sec / 60), s = Math.floor(sec % 60); return `${m}:${String(s).padStart(2, '0')}`; };
const CACHE = 'vdk-filmpjes';

const ik = window.vdkIk || await new Promise(r => addEventListener('vdk-ingelogd', e => r(e.detail), { once: true }));
const st = await speeltijd().catch(() => null); // null voor ouders: geen limiet
let lijst = { bronnen: [], videos: [] };
let gekozenKanaal = null;

// ---------- Tegoed ----------
function stand() { return st ? st.stand() : { beperkt: false, tegoedSec: Infinity }; }
function tekenTegoed() {
  const s = stand();
  for (const el of [$('#tegoed'), $('#spelerTegoed')]) {
    el.hidden = !s.beperkt;
    el.textContent = s.beperkt ? `⏱ ${mmss(s.tegoedSec)}` : '';
  }
}
function toonOp() {
  const s = stand();
  $('#opTekst').textContent = s.maxBereikt ? 'Morgen mag je weer kijken!' : `Doe ${s.nogGoed} oefeningen goed in Leren, dan krijg je ${s.minPerBeloning} minuten erbij.`;
  $('#naarLeren').hidden = s.maxBereikt || !(ik.apps || []).includes('leren');
  $('#op').hidden = false;
}
$('#opDicht').addEventListener('click', () => { $('#op').hidden = true; });
if (st) { st.op(tekenTegoed); st.sync(); }
tekenTegoed();

// ---------- Lijst ophalen ----------
async function haalLijst() {
  const { data: { session } } = await sb.auth.getSession();
  const r = await fetch(SUPABASE_URL + '/functions/v1/filmpjes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: 'Bearer ' + session.access_token },
    body: JSON.stringify({ actie: 'videos' }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.fout) throw new Error(j.fout || 'Ophalen mislukt');
  return j;
}

// Eerst de kanalen als grote tegels; tik op een kanaal voor zijn filmpjes (met terugknop).
// Het gekozen kanaal staat in het adres (#k=...), zodat de terugknop van de tablet ook werkt.
const kanaalUitAdres = () => location.hash.startsWith('#k=') ? decodeURIComponent(location.hash.slice(3)) : null;
gekozenKanaal = kanaalUitAdres();

function kies(id) {
  gekozenKanaal = id;
  if (id) history.pushState(null, '', '#k=' + encodeURIComponent(id));
  else if (location.hash.startsWith('#k=')) history.back();
  teken();
  scrollTo(0, 0);
}

function teken() {
  const kanalen = lijst.bronnen.filter(b => b.soort === 'kanaal');
  const los = lijst.bronnen.filter(b => b.soort === 'video');
  const tegels = [...kanalen.map(b => ({ id: b.id, naam: b.naam, plaatje: b.plaatje })),
    ...(los.length ? [{ id: 'los', naam: 'Losse filmpjes', plaatje: null }] : [])];
  if (gekozenKanaal && !tegels.some(t => t.id === gekozenKanaal)) gekozenKanaal = null;

  if (!gekozenKanaal) {
    $('#videos').innerHTML = '';
    $('#kanaalKop').hidden = true;
    $('#melding').hidden = tegels.length > 0;
    if (!tegels.length) $('#melding').textContent = 'Er zijn nog geen filmpjes voor jou. Vraag papa of mama om er een paar uit te kiezen.';
    $('#kanalen').innerHTML = tegels.map(t => `
      <button class="kanaaltegel" data-k="${esc(t.id)}">
        ${t.plaatje ? `<img src="${esc(t.plaatje)}" alt="" referrerpolicy="no-referrer">` : '<span class="leeg">⭐</span>'}
        <b>${esc(t.naam)}</b>
      </button>`).join('');
    for (const b of $('#kanalen').querySelectorAll('button')) b.addEventListener('click', () => kies(b.dataset.k));
    return;
  }

  $('#kanalen').innerHTML = '';
  const t = tegels.find(x => x.id === gekozenKanaal);
  $('#kanaalKop').hidden = false;
  $('#kanaalNaam').textContent = t.naam;
  const losIds = new Set(los.map(b => b.id));
  const v = lijst.videos.filter(x => gekozenKanaal === 'los' ? losIds.has(x.bron_id) : x.bron_id === gekozenKanaal);
  $('#melding').hidden = v.length > 0;
  if (!v.length) $('#melding').textContent = 'Nog geen filmpjes gevonden.';
  $('#videos').innerHTML = v.map(x => `
    <button class="video" data-id="${esc(x.id)}">
      <img src="https://i.ytimg.com/vi/${esc(x.id)}/mqdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer">
      <span>${esc(x.titel)}</span>${gekozenKanaal === 'los' ? `<small>${esc(x.kanaal)}</small>` : ''}
    </button>`).join('');
  for (const b of $('#videos').querySelectorAll('.video')) b.addEventListener('click', () => open(b.dataset.id));
}
$('#alleKanalen').addEventListener('click', () => kies(null));

try { lijst = JSON.parse(localStorage.getItem(CACHE + ':' + ik.id) || 'null') || lijst; if (lijst.bronnen.length) teken(); } catch {}
async function ververs() {
  try {
    lijst = await haalLijst();
    try { localStorage.setItem(CACHE + ':' + ik.id, JSON.stringify(lijst)); } catch {}
    teken();
  } catch (e) {
    if (!lijst.bronnen.length) { $('#melding').hidden = false; $('#melding').textContent = 'Kon de filmpjes niet ophalen: ' + e.message; }
  }
}
ververs();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') ververs(); });

// ---------- Speler ----------
let speler = null, huidig = null, speelt = false;
const ytKlaar = new Promise(r => {
  window.onYouTubeIframeAPIReady = r;
  const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(s);
});

async function open(id) {
  const s = stand();
  if (s.beperkt && s.tegoedSec <= 0) { toonOp(); return; }
  if (!lijst.videos.some(v => v.id === id)) return;
  huidig = id;
  $('#speler').hidden = false;
  if (location.hash !== '#kijken') history.pushState(null, '', '#kijken');
  document.documentElement.requestFullscreen?.().catch(() => {});
  await ytKlaar;
  if (huidig !== id) return;
  if (speler) { speler.loadVideoById(id); return; }
  speler = new YT.Player('yt', {
    host: 'https://www.youtube-nocookie.com',
    videoId: id,
    playerVars: { autoplay: 1, rel: 0, playsinline: 1, iv_load_policy: 3, fs: 0, modestbranding: 1, hl: 'nl', origin: location.origin },
    events: {
      onReady: e => e.target.playVideo(),
      onStateChange: e => {
        speelt = e.data === YT.PlayerState.PLAYING;
        // Alleen het gekozen filmpje: begint er iets anders (bijv. via een suggestie), dan stoppen we.
        if (speelt && e.target.getVideoData?.().video_id && e.target.getVideoData().video_id !== huidig && !lijst.videos.some(v => v.id === e.target.getVideoData().video_id)) sluit();
        if (e.data === YT.PlayerState.ENDED) sluit(); // geen eindscherm met andere video's
      },
      onError: () => { sluit(); $('#melding').hidden = false; $('#melding').textContent = 'Dat filmpje doet het hier niet. Kies een ander.'; },
    },
  });
}

function sluit(viaTerug) {
  speelt = false; huidig = null;
  try { speler?.stopVideo(); } catch {}
  $('#speler').hidden = true;
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  if (!viaTerug && location.hash === '#kijken') history.back();
}
$('#dicht').addEventListener('click', () => sluit());
addEventListener('popstate', () => {
  if (!$('#speler').hidden && location.hash !== '#kijken') sluit(true);
  if (location.hash !== '#kijken' && kanaalUitAdres() !== gekozenKanaal) { gekozenKanaal = kanaalUitAdres(); teken(); }
});

// Elke seconde kijken gaat van het tegoed af. Op = stoppen.
setInterval(() => {
  if (!speelt || document.visibilityState !== 'visible' || !st) return;
  st.gebruik(1);
  const s = stand();
  if (s.beperkt && s.tegoedSec <= 0) { sluit(); toonOp(); st.sync(); }
}, 1000);

// Versienummer onderaan (filmpjes/index.html, ophogen bij elke wijziging aan Filmpjes) en knop "Zoek naar updates".
import('../updates.js').then(m => m.updates({
  huidig: Number(document.getElementById('versieNr').textContent.match(/\d+/)[0]),
  bron: 'index.html', patroon: /id="versieNr">versie (\d+)/, knop: document.getElementById('updates'), sleutel: 'filmpjes',
})).catch(() => {});
