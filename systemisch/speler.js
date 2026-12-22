// Speler voor ingesproken oefeningen, gedeeld door Innerlijke reis (systemisch/) en Meditatie (meditatie/).
// Speelt geluid/<id>.mp3 (relatief aan de pagina); is die er niet, dan leest de browser de tekst voor.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let speelt = null; // { id, stop() }
function tekenOefeningen(doel, OEFENINGEN, GROEPEN) {
  const kaart = o => `
    <div class="oefening" data-id="${o.id}">
      <div class="oicoon">${o.icoon}</div>
      <div><b>${esc(o.titel)}</b><small>${esc(o.duur)} · ${esc(o.uitleg)}</small><small class="offline" hidden>✓ Ook zonder internet</small><small class="melding" hidden></small></div>
      <button type="button" class="speel" aria-label="Afspelen">▶</button>
      <div class="voortgang" hidden><i></i></div>
      <details><summary>Tekst lezen</summary><p>${esc(o.tekst.replace(/\s*\[pauze(?:\s+\d+)?\]\s*/g, '\n\n'))}</p></details>
    </div>`;
  const ingedeeld = new Set(GROEPEN.flatMap(g => g.ids));
  const groepen = [...GROEPEN, { naam: 'Overig', ids: OEFENINGEN.filter(o => !ingedeeld.has(o.id)).map(o => o.id) }];
  doel.innerHTML = `<div class="bewaarbalk" hidden><span class="bewaartekst zacht klein"></span><button type="button" class="licht klein bewaarknop">⬇️ Alles bewaren voor zonder internet</button></div>` + groepen.filter(g => g.ids.length).map((g, i) => {
    const l = g.ids.map(id => OEFENINGEN.find(o => o.id === id)).filter(Boolean);
    return l.length ? `<details class="groep" ${i === 0 ? 'open' : ''}><summary>${esc(g.naam)} <small>${l.length}</small></summary><div class="oefeningen">${l.map(kaart).join('')}</div></details>` : '';
  }).join('');
  for (const el of doel.querySelectorAll('.oefening')) el.querySelector('.speel').addEventListener('click', () => speel(el, OEFENINGEN));
}
function stopAlles() {
  if (!speelt) return;
  speelt.stop();
  const el = document.querySelector(`.oefening[data-id="${speelt.id}"]`);
  if (el) { el.querySelector('.speel').textContent = '▶'; el.querySelector('.voortgang').hidden = true; }
  speelt = null;
}
function speel(el, OEFENINGEN) {
  const id = el.dataset.id, o = OEFENINGEN.find(x => x.id === id);
  if (speelt?.id === id) { stopAlles(); return; }
  stopAlles();
  const knop = el.querySelector('.speel'), balk = el.querySelector('.voortgang'), streep = balk.querySelector('i');
  const melding = el.querySelector('.melding');
  melding.hidden = true;
  const meld = tekst => { stopAlles(); knop.textContent = '▶'; balk.hidden = true; melding.textContent = tekst; melding.hidden = false; };
  knop.textContent = '■'; balk.hidden = false; streep.style.width = '0';
  const klaar = () => { if (speelt?.id === id) stopAlles(); };
  // Nog geen opname? Dan meteen voorlezen, nog binnen de tik (anders blokkeert de iPhone het voorlezen)
  if (opnames[id] === false) { const stem = leesVoor(o, streep, klaar); speelt = { id, stop: () => stem.stop() }; return; }
  // Er is wel een opname van Daantje: dan nooit de computerstem, maar zeggen wat er mis is
  if (opnames[id] && navigator.onLine === false && !bewaard.has(id)) { meld('Deze opname is nog niet bewaard voor zonder internet. Met internet kun je hem gewoon afspelen.'); return; }
  const audio = new Audio(adres(id));
  let stem = null, opnieuw = false;
  audio.preload = 'auto';
  audio.addEventListener('timeupdate', () => { if (audio.duration) streep.style.width = (100 * audio.currentTime / audio.duration) + '%'; });
  audio.addEventListener('ended', klaar);
  audio.addEventListener('playing', () => { melding.hidden = true; if (navigator.onLine !== false) setTimeout(() => kijkBewaard(OEFENINGEN), 3000); }, { once: true });
  const mislukt = () => {
    if (speelt?.id !== id || stem) return;
    if (opnames[id] === undefined) { stem = leesVoor(o, streep, klaar); return; } // lijst nog niet binnen: oude gedrag
    if (!opnieuw) { opnieuw = true; audio.load(); audio.play().catch(mislukt); return; } // één keer opnieuw proberen
    meld('De opname van Daantje laadt nu niet. Controleer je internet en tik nog eens op ▶.');
  };
  audio.addEventListener('error', mislukt);
  speelt = { id, stop: () => { audio.pause(); stem?.stop(); } };
  audio.play().catch(e => { if (e?.name !== 'AbortError') mislukt(); });
}
// Terugval zonder mp3: de browser leest zin voor zin voor, met een stilte bij elke [pauze] (of [pauze 30])
function leesVoor(o, streep, klaar) {
  // [pauze] = standaard stilte van de oefening, [pauze 30] = 30 seconden
  const delen = o.tekst.split(/(\[pauze(?:\s+\d+)?\])/).reduce((l, x) => {
    const m = x.match(/^\[pauze(?:\s+(\d+))?\]$/);
    if (m) { if (l.length) l[l.length - 1].s = m[1] ? +m[1] : (o.stilte || 6); } else if (x.trim()) l.push({ t: x.trim(), s: o.stilte || 6 });
    return l;
  }, []);
  let i = 0, gestopt = false, wacht = null;
  const nl = speechSynthesis.getVoices().find(v => v.lang?.startsWith('nl'));
  const volgende = () => {
    if (gestopt) return;
    if (i >= delen.length) { klaar(); return; }
    streep.style.width = (100 * i / delen.length) + '%';
    const u = new SpeechSynthesisUtterance(delen[i].t);
    const sec = delen[i++].s;
    u.lang = 'nl-NL'; u.rate = 0.85; if (nl) u.voice = nl;
    u.onend = () => { wacht = setTimeout(volgende, sec * 1000); };
    speechSynthesis.speak(u);
  };
  volgende();
  return { stop() { gestopt = true; clearTimeout(wacht); speechSynthesis.cancel(); } };
}
const opnames = {};
// Opnames die op dit toestel bewaard zijn (de service worker sw.js zet ze in cache 'familie-geluid' zodra ze een keer klinken)
const bewaard = new Set();
const GELUID = 'familie-geluid';
// ?h= is de code uit lijst.json: een nieuwe opname krijgt een nieuw adres, zodat de service worker nooit een oude versie geeft
const adres = id => new URL(`geluid/${id}.mp3${opnames[id] ? '?h=' + opnames[id] : ''}`, location.href).href;
let bezig = false;
async function kijkBewaard(OEFENINGEN) {
  if (!('caches' in window)) return;
  const c = await caches.open(GELUID).catch(() => null);
  if (!c) return;
  for (const o of OEFENINGEN) if (opnames[o.id] && await c.match(adres(o.id))) bewaard.add(o.id);
  tekenBewaard(OEFENINGEN);
}
function tekenBewaard(OEFENINGEN) {
  const met = OEFENINGEN.filter(o => opnames[o.id]), n = met.filter(o => bewaard.has(o.id)).length;
  for (const o of met) document.querySelector(`.oefening[data-id="${o.id}"] .offline`)?.toggleAttribute('hidden', !bewaard.has(o.id));
  const balk = document.querySelector('.bewaarbalk');
  if (!balk || !met.length || !navigator.serviceWorker?.controller) return;
  balk.hidden = false;
  balk.querySelector('.bewaartekst').textContent = n === met.length ? `✓ Alle ${n} opnames werken ook zonder internet.` : `${n} van ${met.length} opnames werken zonder internet.`;
  balk.querySelector('.bewaarknop').hidden = n === met.length || bezig;
}
// Alle opnames ophalen terwijl er internet is; de service worker bewaart ze
async function bewaarAlles(OEFENINGEN) {
  if (bezig) return;
  bezig = true;
  const balk = document.querySelector('.bewaarbalk'), tekst = balk.querySelector('.bewaartekst');
  balk.querySelector('.bewaarknop').hidden = true;
  const nog = OEFENINGEN.filter(o => opnames[o.id] && !bewaard.has(o.id));
  let i = 0, fout = 0;
  for (const o of nog) {
    tekst.textContent = `Bezig met bewaren: ${++i} van ${nog.length}…`;
    try { const r = await fetch(adres(o.id)); if (!r.ok) throw 0; await r.arrayBuffer(); bewaard.add(o.id); } catch { fout++; }
  }
  bezig = false;
  await kijkBewaard(OEFENINGEN);
  if (fout) tekst.textContent += ` ${fout} lukte niet; probeer het straks nog eens.`;
}
// Toon de oefeningen in groepjes in 'doel'. De mp3's staan in geluid/ naast de pagina;
// welke er al zijn, staat in geluid/lijst.json (bijgehouden door de workflow Oefeningen inspreken).
export function toonOefeningen(doel, OEFENINGEN, GROEPEN = []) {
  tekenOefeningen(doel, OEFENINGEN, GROEPEN);
  fetch('geluid/lijst.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : {}).catch(() => ({}))
    .then(l => { for (const o of OEFENINGEN) opnames[o.id] = l[o.id] || false; kijkBewaard(OEFENINGEN); });
  doel.querySelector('.bewaarknop').addEventListener('click', () => bewaarAlles(OEFENINGEN));
}

