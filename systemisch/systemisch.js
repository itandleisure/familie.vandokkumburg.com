// Innerlijke reis: persoonlijke plek voor familieopstellingen en systemisch werk.
// Inzicht van de dag, Reflectie (vraag van de dag met eigen aantekening), Oefeningen (ingesproken) en Luisteren en kijken.
// Gegevens per account in Supabase (supabase/systemisch.sql); de vaste teksten staan in inhoud.js.
import { sb } from '../sessie.js';
import { icoon } from '../iconen.js';
import { INZICHTEN, VRAGEN, OEFENINGEN, GROEPEN, dagNummer } from './inhoud.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const vandaag = new Date();
const datum = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const mooi = s => new Date(s + 'T12:00').toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' });
const dag = dagNummer(vandaag);
$('#kopIcoon').innerHTML = icoon('systemisch') || '🌱';
const melding = t => { $('#melding').textContent = t || ''; };

await (window.vdkIk ? null : new Promise(r => addEventListener('vdk-ingelogd', r, { once: true })));
let data = { links: [], reflecties: [] };

// ---------- Inzicht van de dag (met bladeren naar eerdere/volgende) ----------
let inzichtStap = 0;
function tekenInzicht() {
  const n = INZICHTEN.length, i = (((dag + inzichtStap) % n) + n) % n, z = INZICHTEN[i];
  $('#inzicht').innerHTML = esc(z.tekst) + (z.bron ? `<cite>${esc(z.bron)}</cite>` : '');
  $('#inzichtDag').textContent = inzichtStap === 0 ? 'Vandaag' : `${i + 1} van ${n}`;
}
$('#inzichtVorige').addEventListener('click', () => { inzichtStap--; tekenInzicht(); });
$('#inzichtVolgende').addEventListener('click', () => { inzichtStap++; tekenInzicht(); });
tekenInzicht();

// ---------- Reflectie ----------
const vraag = VRAGEN[((dag % VRAGEN.length) + VRAGEN.length) % VRAGEN.length];
$('#vraag').textContent = vraag;
let bewaarTimer = null;
$('#aantekening').addEventListener('input', () => {
  $('#bewaard').textContent = '…';
  clearTimeout(bewaarTimer);
  bewaarTimer = setTimeout(bewaarReflectie, 900);
});
$('#aantekening').addEventListener('blur', () => { if (bewaarTimer) { clearTimeout(bewaarTimer); bewaarReflectie(); } });
async function bewaarReflectie() {
  bewaarTimer = null;
  const tekst = $('#aantekening').value;
  const { error } = await sb.rpc('systemisch_reflectie_zet', { p_datum: datum(vandaag), p_vraag: vraag, p_tekst: tekst });
  $('#bewaard').textContent = error ? 'Niet bewaard: ' + error.message : (tekst.trim() ? '✓ Bewaard' : '');
  if (!error) {
    data.reflecties = data.reflecties.filter(r => r.datum !== datum(vandaag));
    if (tekst.trim()) data.reflecties.unshift({ datum: datum(vandaag), vraag, tekst });
    tekenEerder();
  }
}
function tekenEerder() {
  const l = data.reflecties.filter(r => r.datum !== datum(vandaag));
  $('#eerder').hidden = !l.length;
  $('#eerder summary').textContent = `Eerdere aantekeningen (${l.length})`;
  $('#eerderLijst').innerHTML = l.map(r => `<div class="notitie"><small>${esc(mooi(r.datum))}</small><i>${esc(r.vraag)}</i><p>${esc(r.tekst)}</p></div>`).join('');
}

// ---------- Oefeningen: mp3 uit geluid/ als die er is, anders leest de browser voor ----------
let speelt = null; // { id, stop() }
function tekenOefeningen() {
  const kaart = o => `
    <div class="oefening" data-id="${o.id}">
      <div class="oicoon">${o.icoon}</div>
      <div><b>${esc(o.titel)}</b><small>${esc(o.duur)} · ${esc(o.uitleg)}</small></div>
      <button type="button" class="speel" aria-label="Afspelen">▶</button>
      <div class="voortgang" hidden><i></i></div>
      <details><summary>Tekst lezen</summary><p>${esc(o.tekst.replace(/\s*\[pauze\]\s*/g, '\n\n'))}</p></details>
    </div>`;
  const ingedeeld = new Set(GROEPEN.flatMap(g => g.ids));
  const groepen = [...GROEPEN, { naam: 'Overig', ids: OEFENINGEN.filter(o => !ingedeeld.has(o.id)).map(o => o.id) }];
  $('#oefeningen').innerHTML = groepen.filter(g => g.ids.length).map((g, i) => {
    const l = g.ids.map(id => OEFENINGEN.find(o => o.id === id)).filter(Boolean);
    return l.length ? `<details class="groep" ${i === 0 ? 'open' : ''}><summary>${esc(g.naam)} <small>${l.length}</small></summary><div class="oefeningen">${l.map(kaart).join('')}</div></details>` : '';
  }).join('');
  for (const el of document.querySelectorAll('.oefening')) el.querySelector('.speel').addEventListener('click', () => speel(el));
}
function stopAlles() {
  if (!speelt) return;
  speelt.stop();
  const el = document.querySelector(`.oefening[data-id="${speelt.id}"]`);
  if (el) { el.querySelector('.speel').textContent = '▶'; el.querySelector('.voortgang').hidden = true; }
  speelt = null;
}
function speel(el) {
  const id = el.dataset.id, o = OEFENINGEN.find(x => x.id === id);
  if (speelt?.id === id) { stopAlles(); return; }
  stopAlles();
  const knop = el.querySelector('.speel'), balk = el.querySelector('.voortgang'), streep = balk.querySelector('i');
  knop.textContent = '■'; balk.hidden = false; streep.style.width = '0';
  const klaar = () => { if (speelt?.id === id) stopAlles(); };
  // Nog geen opname? Dan meteen voorlezen, nog binnen de tik (anders blokkeert de iPhone het voorlezen)
  if (opnames[id] === false) { const stem = leesVoor(o, streep, klaar); speelt = { id, stop: () => stem.stop() }; return; }
  const audio = new Audio(`geluid/${id}.mp3`);
  let stem = null;
  audio.addEventListener('timeupdate', () => { if (audio.duration) streep.style.width = (100 * audio.currentTime / audio.duration) + '%'; });
  audio.addEventListener('ended', klaar);
  audio.addEventListener('error', () => { if (speelt?.id === id && !stem) stem = leesVoor(o, streep, klaar); });
  speelt = { id, stop: () => { audio.pause(); stem?.stop(); } };
  audio.play().catch(() => { if (speelt?.id === id && !stem) stem = leesVoor(o, streep, klaar); });
}
// Terugval zonder mp3: de browser leest zin voor zin voor, met een stilte bij elke [pauze]
function leesVoor(o, streep, klaar) {
  const delen = o.tekst.split('[pauze]').map(s => s.trim()).filter(Boolean);
  let i = 0, gestopt = false, wacht = null;
  const nl = speechSynthesis.getVoices().find(v => v.lang?.startsWith('nl'));
  const volgende = () => {
    if (gestopt) return;
    if (i >= delen.length) { klaar(); return; }
    streep.style.width = (100 * i / delen.length) + '%';
    const u = new SpeechSynthesisUtterance(delen[i++]);
    u.lang = 'nl-NL'; u.rate = 0.85; if (nl) u.voice = nl;
    u.onend = () => { wacht = setTimeout(volgende, (o.stilte || 6) * 1000); };
    speechSynthesis.speak(u);
  };
  volgende();
  return { stop() { gestopt = true; clearTimeout(wacht); speechSynthesis.cancel(); } };
}
tekenOefeningen();
// Welke opnames staan er al? (geluid/lijst.json wordt bijgehouden door de workflow Oefeningen inspreken)
const opnames = {};
fetch('geluid/lijst.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : {}).catch(() => ({}))
  .then(l => { for (const o of OEFENINGEN) opnames[o.id] = !!l[o.id]; });

// ---------- Luisteren en kijken ----------
function soortVan(url) {
  if (/(^|\.)youtube\.com|youtu\.be/.test(url)) return 'youtube';
  if (/open\.spotify\.com/.test(url)) return 'spotify';
  if (/podcasts\.apple\.com|podcast|anchor\.fm|buzzsprout|soundcloud/.test(url)) return 'podcast';
  return 'link';
}
const ytId = url => (url.match(/(?:youtu\.be\/|v=|\/shorts\/|\/embed\/)([A-Za-z0-9_-]{11})/) || [])[1];
const SOORT = { youtube: ['▶️', 'YouTube'], spotify: ['🟢', 'Spotify'], podcast: ['🎙️', 'Podcast'], link: ['🔗', 'Website'] };
function tekenLinks() {
  $('#links').innerHTML = data.links.length ? data.links.map(l => {
    const yt = l.soort === 'youtube' && ytId(l.url);
    const plaatje = yt ? `<img class="plaatje" src="https://i.ytimg.com/vi/${yt}/mqdefault.jpg" alt="" loading="lazy">` : `<span class="plaatje">${SOORT[l.soort][0]}</span>`;
    return `<div class="item ${l.gezien ? 'gezien' : ''}" data-id="${l.id}">
      <a href="${esc(l.url)}" target="_blank" rel="noopener">${plaatje}</a>
      <div><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.titel)}</a><small>${SOORT[l.soort][1]}${l.notitie ? ' · ' + esc(l.notitie) : ''}</small></div>
      <div class="knoppen"><button type="button" class="licht" data-doe="gezien" aria-label="${l.gezien ? 'Nog niet gezien' : 'Gezien'}" title="${l.gezien ? 'Nog niet gezien' : 'Gezien'}">${l.gezien ? '↺' : '✓'}</button><button type="button" class="licht" data-doe="weg" aria-label="Verwijderen" title="Verwijderen">🗑</button></div>
    </div>`;
  }).join('') : '<p class="leeg">Nog niets bewaard. Voeg je eerste podcast of video toe.</p>';
}
$('#links').addEventListener('click', async e => {
  const b = e.target.closest('button[data-doe]'); if (!b) return;
  const l = data.links.find(x => x.id === b.closest('.item').dataset.id); if (!l) return;
  if (b.dataset.doe === 'weg') {
    if (!confirm(`"${l.titel}" verwijderen?`)) return;
    const { error } = await sb.rpc('systemisch_link_weg', { p_id: l.id });
    if (error) return melding(error.message);
    data.links = data.links.filter(x => x !== l);
  } else {
    const { error } = await sb.rpc('systemisch_link_zet', { p_id: l.id, p_titel: l.titel, p_url: l.url, p_soort: l.soort, p_notitie: l.notitie, p_gezien: !l.gezien });
    if (error) return melding(error.message);
    l.gezien = !l.gezien;
    data.links.sort((a, b) => a.gezien - b.gezien);
  }
  tekenLinks();
});
const form = $('#linkForm');
$('#linkErbij').addEventListener('click', () => { form.hidden = false; $('#linkErbij').hidden = true; form.url.focus(); });
$('#linkAnnuleer').addEventListener('click', () => { form.reset(); form.hidden = true; $('#linkErbij').hidden = false; });
form.url.addEventListener('change', () => {
  // Titel alvast invullen met de titel van een YouTube-video (oEmbed, geen sleutel nodig)
  const u = form.url.value.trim();
  if (form.titel.value || soortVan(u) !== 'youtube') return;
  fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(u)).then(r => r.ok ? r.json() : null)
    .then(j => { if (j?.title && !form.titel.value) form.titel.value = j.title; }).catch(() => {});
});
form.addEventListener('submit', async e => {
  e.preventDefault();
  let url = form.url.value.trim();
  if (!/^https:\/\//.test(url)) url = 'https://' + url.replace(/^http:\/\//, '');
  const nieuw = { titel: form.titel.value.trim(), url, soort: soortVan(url), notitie: form.notitie.value.trim() || null, gezien: false };
  const { data: id, error } = await sb.rpc('systemisch_link_zet', { p_id: null, p_titel: nieuw.titel, p_url: nieuw.url, p_soort: nieuw.soort, p_notitie: nieuw.notitie, p_gezien: false });
  if (error) return melding(error.message);
  data.links.unshift({ id, ...nieuw });
  form.reset(); form.hidden = true; $('#linkErbij').hidden = false; melding('');
  tekenLinks();
});

// ---------- Ophalen ----------
try {
  const { data: d, error } = await sb.rpc('systemisch_mijn');
  if (error) throw error;
  data = d || data;
} catch (e) { melding('Kon je gegevens niet ophalen: ' + (e.message || e)); }
$('#aantekening').value = data.reflecties.find(r => r.datum === datum(vandaag))?.tekst || '';
tekenEerder();
tekenLinks();
