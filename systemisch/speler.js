// Speler voor ingesproken oefeningen, gedeeld door Innerlijke reis (systemisch/) en Meditatie (meditatie/).
// Speelt geluid/<id>.mp3 (relatief aan de pagina); is die er niet, dan leest de browser de tekst voor.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let speelt = null; // { id, stop() }
function tekenOefeningen(doel, OEFENINGEN, GROEPEN) {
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
  doel.innerHTML = groepen.filter(g => g.ids.length).map((g, i) => {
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
const opnames = {};
// Toon de oefeningen in groepjes in 'doel'. De mp3's staan in geluid/ naast de pagina;
// welke er al zijn, staat in geluid/lijst.json (bijgehouden door de workflow Oefeningen inspreken).
export function toonOefeningen(doel, OEFENINGEN, GROEPEN = []) {
  tekenOefeningen(doel, OEFENINGEN, GROEPEN);
  fetch('geluid/lijst.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : {}).catch(() => ({}))
    .then(l => { for (const o of OEFENINGEN) opnames[o.id] = !!l[o.id]; });
}

