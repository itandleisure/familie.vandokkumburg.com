import { sb, APPS, mijnToegang, offlineToegang, SUPABASE_URL, SUPABASE_KEY, uitloggen, kijkMeeAls, meekijkInfo } from './sessie.js';
import { speeltijd, reken } from './speeltijd.js';
import { laadKlusjes } from './klusjes/beheer.js';
import { icoon } from './iconen.js';

const $ = s => document.querySelector(s);
const params = new URLSearchParams(location.search);
let herstel = false;

// Alleen terugsturen naar onze eigen apps
function veiligTerug() {
  const t = params.get('terug');
  if (!t) return null;
  try {
    const u = new URL(t);
    const ok = u.protocol === 'https:' && (u.hostname === 'vandokkumburg.com' || u.hostname.endsWith('.vandokkumburg.com'));
    return ok ? u.href : null;
  } catch { return null; }
}

function toon(id) {
  for (const s of ['laden', 'inlog', 'start']) $('#' + s).hidden = s !== id;
  $('#uit').hidden = id !== 'start';
  if (id !== 'start') $('#beheerKnop').hidden = true;
}

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function laad() {
  if (herstel) { toon('inlog'); return; }
  let ik;
  try { ik = await mijnToegang(); } catch (e) {
    // Geen internet: start met de laatst bekende toegang op dit apparaat, zodat het icoon ook offline opent
    ik = offlineToegang();
    if (!ik) { toon('start'); $('#hallo').textContent = 'Kon je toegang niet ophalen: ' + e.message; return; }
  }
  if (!ik) { toon('inlog'); return; }

  const terug = veiligTerug();
  const geen = params.get('geen');
  if (terug && !geen) {
    const app = APPS.find(a => terug.startsWith(a.url));
    if (!app || ik.apps.includes(app.id)) { location.replace(terug); return; }
  }

  toon('start');
  $('#hallo').textContent = `Hoi ${ik.naam || ik.email || ''}!` + (ik.offline ? ' (zonder internet)' : '');
  $('#hallo').title = ik.volledige_naam || '';
  const geenApp = APPS.find(a => a.id === geen);
  $('#geen').hidden = !geenApp;
  if (geenApp) $('#geen').textContent = `Je hebt (nog) geen toegang tot ${geenApp.naam}. Vraag het aan een ouder.`;

  const mijn = APPS.filter(a => ik.apps.includes(a.id));
  $('#tegels').innerHTML = (mijn.length
    ? mijn.map(a => `<a class="tegel" data-app="${a.id}" href="${a.url}" ${ik.rol === 'ouder' && verborgen().includes(a.id) ? 'hidden' : ''} title="${esc(a.uitleg)}"><div class="icoon">${icoon(a.id) || a.icoon}</div><b>${a.naam}</b>${a.id === 'fotoalbum' ? '<span class="wacht" hidden></span>' : ''}</a>`).join('')
    : '<p class="zacht">Je hebt nog nergens toegang toe. Vraag een ouder om je toegang te geven.</p>')
    + snelTegels(ik)
    + (ik.rol === 'ouder' ? `<a class="tegel" data-app="beheer" href="#beheer" id="beheerTegel" title="Accounts, rechten, speeltijd, filmpjes en klusjes"><div class="icoon">${icoon('beheer')}</div><b>Beheer</b><span class="wacht" hidden></span></a>` : '');
  const bt = $('#beheerTegel');
  if (bt) bt.addEventListener('click', e => { e.preventDefault(); history.pushState(null, '', '#beheer'); toonBeheer(true); });
  // Wachten er klusjes op goedkeuring? Dan staat het aantal als bolletje op de tegel Beheer.
  if (bt) sb.rpc('klusjes_overzicht').then(({ data }) => {
    const n = data?.wacht?.length || 0;
    const w = bt.querySelector('.wacht');
    if (n) { w.textContent = n; w.title = `${n} ${n === 1 ? 'klusje wacht' : 'klusjes wachten'} op goedkeuring`; w.hidden = false; }
  }).catch(() => {});
  // Nieuwe foto's of video's in het fotoalbum (door een ander toegevoegd sinds je dat album open had)? Bolletje op de tegel.
  const ft = $('#tegels .tegel[data-app=fotoalbum]:not(.snel)');
  if (ft && !ik.offline) sb.rpc('fotoalbum_nieuw').then(({ data }) => {
    const n = Number(data) || 0;
    const w = ft.querySelector('.wacht');
    if (n) { w.textContent = n > 99 ? '99+' : n; w.title = `${n} ${n === 1 ? 'nieuwe foto' : 'nieuwe foto\'s'}`; w.hidden = false; }
  }).catch(() => {});
  toonVersies(mijn);
  toonMijnSpeeltijd(ik);
  toonSnelKiezen(ik);
  markeerOffline();

  $('#beheerKnop').hidden = ik.rol !== 'ouder';
  toonBeheer(ik.rol === 'ouder' && location.hash === '#beheer', ik.id);
}

// Snelkoppelingen: een onderdeel van Gezin of Eten als eigen tegel op de beginpagina (bijv. Documenten).
// Keuze per toestel in localStorage 'snel-tegels'; alleen onderdelen van apps waar je toegang toe hebt.
const SNEL = [
  { id: 'documenten', app: 'gezin', naam: 'Documenten', icoon: '🛂', url: 'gezin/#documenten' },
  { id: 'coouder', app: 'gezin', naam: 'Co-ouderschap', icoon: '🔁', url: 'gezin/#coouder' },
  { id: 'taken', app: 'gezin', naam: 'Taken', icoon: '🔄', url: 'gezin/#taken' },
  { id: 'notities', app: 'gezin', naam: 'Notities', icoon: '📝', url: 'gezin/#notities' },
  { id: 'nummers', app: 'gezin', naam: 'Nummers', icoon: '📞', url: 'gezin/#nummers' },
  { id: 'cadeaus', app: 'gezin', naam: 'Cadeaus', icoon: '🎁', url: 'gezin/#cadeaus' },
  { id: 'klussen', app: 'gezin', naam: 'Klussen', icoon: '🔨', url: 'gezin/#klussen' },
  { id: 'kijken', app: 'gezin', naam: 'Kijken', icoon: '📺', url: 'gezin/#kijken' },
  { id: 'dagvragen', app: 'gezin', naam: 'Dagvragen', icoon: '💭', url: 'gezin/#dagvragen' },
  { id: 'weer', app: 'gezin', naam: 'Weer', icoon: '🌦️', url: 'gezin/#weer' },
  { id: 'bonnetjes', app: 'gezin', naam: 'Bonnetjes', icoon: '🧾', url: 'gezin/#bonnetjes' },
  { id: 'financieel', app: 'gezin', naam: 'Financieel', icoon: '💶', url: 'gezin/#financieel' },
  { id: 'lasten', app: 'gezin', naam: 'Vaste lasten', icoon: '📅', url: 'gezin/#lasten' },
  { id: 'luisterbeheer', app: 'gezin', naam: 'Luisterboeken beheren', icoon: '🎧', url: 'gezin/luisteren/#beheer' },
  { id: 'menu', app: 'eten', naam: 'Weekmenu', icoon: '🍝', url: 'eten/#menu' },
  { id: 'boodschappen', app: 'eten', naam: 'Boodschappen', icoon: '🛒', url: 'eten/#boodschappen' },
  { id: 'gezond', app: 'eten', naam: 'Gezond', icoon: '⚖️', url: 'eten/#gezond' },
  { id: 'sporten', app: 'eten', naam: 'Sporten', icoon: '🏋️', url: 'eten/#sporten' },
  { id: 'recepten', app: 'eten', naam: 'Recepten', icoon: '📖', url: 'eten/#recepten' },
];
const SNEL_KEY = 'snel-tegels';
function snelGekozen() { try { const v = JSON.parse(localStorage.getItem(SNEL_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } }
// Vaste tegels (Gezin, Games, Leren, Eten …) die je op dit toestel niet wilt zien; toegang blijft gewoon bestaan
const VERBORGEN_KEY = 'verborgen-tegels';
function verborgen() { try { const v = JSON.parse(localStorage.getItem(VERBORGEN_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } }
const snelMag = ik => SNEL.filter(s => ik.apps.includes(s.app));
function snelTegels(ik) {
  if (ik.rol !== 'ouder') return ''; // kinderen zien gewoon de tegels die ze toebedeeld krijgen
  const mag = snelMag(ik);
  return snelGekozen().map(id => mag.find(s => s.id === id)).filter(Boolean)
    .map(s => `<a class="tegel snel" data-app="${s.app}" data-snel="${s.id}" href="${s.url}"><div class="icoon">${icoon(s.id) || s.icoon}</div><b>${esc(s.naam)}</b></a>`).join('');
}
function toonSnelKiezen(ik) {
  const mag = snelMag(ik), box = $('#snelKiezen'), knop = $('#snelKnop');
  const mijn = APPS.filter(a => ik.apps.includes(a.id)), weg = verborgen();
  knop.hidden = ik.rol !== 'ouder' || (!mag.length && !mijn.length);
  if (knop.hidden) { box.hidden = true; return; }
  const gekozen = snelGekozen();
  const vast = mijn.length ? `<h3>Vaste tegels</h3><p class="zacht">Haal het vinkje weg om een tegel op deze telefoon te verbergen. Je houdt gewoon toegang.</p><div class="snelvinkjes">${mijn.map(a => `<label class="vink"><input type="checkbox" data-vast value="${a.id}" ${weg.includes(a.id) ? '' : 'checked'}> ${a.icoon} ${esc(a.naam)}</label>`).join('')}</div>` : '';
  const groep = app => { const l = mag.filter(s => s.app === app); return l.length ? `<h3>${APPS.find(a => a.id === app)?.naam || app}</h3><div class="snelvinkjes">${l.map(s => `<label class="vink"><input type="checkbox" value="${s.id}" ${gekozen.includes(s.id) ? 'checked' : ''}> ${s.icoon} ${esc(s.naam)}</label>`).join('')}</div>` : ''; };
  box.innerHTML = `<p class="zacht">Kies welke tegels je op deze pagina ziet. Dit geldt alleen voor deze telefoon.</p>${vast}${mag.length ? '<h3 class="snelkop">Onderdelen als eigen tegel</h3><p class="zacht">Een nieuwe tegel komt achteraan.</p>' : ''}${groep('gezin')}${groep('eten')}<p><button type="button" class="link" id="snelKlaar">Klaar</button></p>`;
  box.querySelectorAll('input[data-vast]').forEach(cb => cb.addEventListener('change', () => {
    const l = verborgen().filter(id => id !== cb.value);
    if (!cb.checked) l.push(cb.value);
    try { localStorage.setItem(VERBORGEN_KEY, JSON.stringify(l)); } catch {}
    const t = $(`#tegels .tegel:not(.snel)[data-app="${cb.value}"]`); if (t) t.hidden = !cb.checked;
  }));
  box.querySelectorAll('input[type=checkbox]:not([data-vast])').forEach(cb => cb.addEventListener('change', () => {
    let l = snelGekozen().filter(id => id !== cb.value);
    if (cb.checked) l.push(cb.value);
    try { localStorage.setItem(SNEL_KEY, JSON.stringify(l)); } catch {}
    $('#tegels').querySelectorAll('.tegel.snel').forEach(t => t.remove());
    const html = snelTegels(ik), bt = $('#beheerTegel');
    if (bt) bt.insertAdjacentHTML('beforebegin', html); else $('#tegels').insertAdjacentHTML('beforeend', html);
  }));
  $('#snelKlaar').addEventListener('click', () => { box.hidden = true; knop.setAttribute('aria-expanded', 'false'); });
}
$('#snelKnop').addEventListener('click', () => { const b = $('#snelKiezen'); b.hidden = !b.hidden; $('#snelKnop').setAttribute('aria-expanded', String(!b.hidden)); });

// Versienummer per onderdeel, onderaan de pagina, uit versies.json (maakt de workflow Site samenstellen bij elke publicatie).
// Dit is wat er nu live staat; staat een onderdeel bij jou op een lager nummer, dan helpt "Zoek naar updates" in dat onderdeel.
async function toonVersies(mijn) {
  try {
    const v = await (await fetch('versies.json?v=' + Date.now(), { cache: 'no-store' })).json();
    const regel = mijn.filter(a => Number(v[a.id])).map(a => `${a.naam} ${Number(v[a.id])}`).join(' · ');
    $('#versiesOnderdelen').textContent = regel ? 'Versies: ' + regel : '';
  } catch {}
}

// Beheer (alleen ouders) staat achter de knop Beheer, op #beheer
let mijnIdVoorBeheer = null;
function toonBeheer(aan, mijnId) {
  if (mijnId) mijnIdVoorBeheer = mijnId;
  $('#beheer').hidden = !aan;
  $('#tegels').hidden = aan;
  $('#snelRij').hidden = aan;
  $('#hallo').hidden = aan;
  $('#mijnSpeeltijd').hidden = aan || !$('#mijnSpeeltijd').textContent;
  if (aan) laadBeheer(mijnIdVoorBeheer);
}
$('#beheerKnop').addEventListener('click', () => { history.pushState(null, '', '#beheer'); toonBeheer(true); });
$('#terugKnop').addEventListener('click', () => { history.pushState(null, '', location.pathname + location.search); toonBeheer(false); });
// Knoppen bovenaan Beheer: één onderdeel tegelijk. De laatst gekozen knop wordt onthouden.
function kiesTab(naam) {
  if (!document.querySelector(`.beheertabs [data-tab="${naam}"]`)) naam = 'speeltijd';
  for (const b of document.querySelectorAll('.beheertabs [data-tab]')) b.setAttribute('aria-selected', b.dataset.tab === naam);
  for (const t of document.querySelectorAll('.tabblad')) t.hidden = t.dataset.tab !== naam;
  try { localStorage.setItem('beheer.tab', naam); } catch {}
}
for (const b of document.querySelectorAll('.beheertabs [data-tab], [data-naar]')) b.addEventListener('click', () => { kiesTab(b.dataset.tab || b.dataset.naar); scrollTo(0, 0); });
try { kiesTab(localStorage.getItem('beheer.tab') || 'speeltijd'); } catch { kiesTab('speeltijd'); }

window.addEventListener('popstate', () => { if (!$('#beheerKnop').hidden) toonBeheer(location.hash === '#beheer'); });

// Leerstof per kind: het scherm komt uit Leren zelf (/leren/js/leerstof-beheer.js), zodat de lijst
// met spellen en niveaus maar op één plek staat.
async function laadLeerstof() {
  const el = $('#leerstof');
  try {
    const { toonLeerstof } = await import('/leren/js/leerstof-beheer.js');
    await toonLeerstof(el, { client: sb });
  } catch (e) {
    console.warn(e);
    el.innerHTML = '<p class="melding">Kon Leerstof niet laden. Open het anders in Leren via 👪 Leerstof per kind.</p>';
  }
}

async function laadBeheer(mijnId) {
  laadSpeeltijd();
  laadFilmpjes();
  laadKlusjes();
  laadLeerstof();
  zetNieuwAccount();
  const { data, error } = await sb.rpc('toegang_overzicht');
  if (error) { $('#mensen').innerHTML = `<p class="melding">${esc(error.message)}</p>`; return; }
  $('#mensen').innerHTML = data.map(p => `
    <form class="persoon" data-id="${p.user_id}">
      <div class="rij">
        <input type="text" name="naam" value="${esc(p.naam || '')}" placeholder="Roepnaam, bijv. Sven" maxlength="40" required>
        <input type="text" name="volledig" value="${esc(p.volledige_naam || '')}" placeholder="Volledige naam" maxlength="80">
        <select name="rol" ${p.user_id === mijnId ? 'disabled' : ''}>
          <option value="ouder" ${p.rol === 'ouder' ? 'selected' : ''}>Ouder</option>
          <option value="kind" ${p.rol !== 'ouder' ? 'selected' : ''}>Kind</option>
        </select>
      </div>
      <div class="email">${esc(p.email)}${p.rol ? '' : ' · nog niet ingesteld'}</div>
      <div class="rij">
        ${APPS.map(a => `<label class="vink"><input type="checkbox" name="app" value="${a.id}" ${p.apps.includes(a.id) ? 'checked' : ''}> ${a.icoon} ${a.naam}</label>`).join('')}
        <button type="submit">Opslaan</button><span class="opgeslagen"></span>
        ${p.rol === 'kind' && p.user_id !== mijnId ? `<button type="button" class="meekijk" title="Zie de beginpagina en apps precies zoals ${esc(p.naam || 'dit kind')} ze ziet">👀 Meekijken als ${esc(p.naam || 'dit kind')}</button>` : ''}
      </div>
    </form>`).join('');
  for (const f of document.querySelectorAll('#mensen .persoon')) {
    f.querySelector('.meekijk')?.addEventListener('click', async e => {
      const m = f.querySelector('.opgeslagen');
      e.target.disabled = true; m.textContent = 'Bezig…';
      try { await kijkMeeAls(f.dataset.id); }
      catch (err) { m.textContent = err.message; e.target.disabled = false; }
    });
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const m = f.querySelector('.opgeslagen'); m.textContent = 'Bezig…';
      const { error } = await sb.rpc('toegang_zet', {
        p_user: f.dataset.id,
        p_naam: f.naam.value,
        p_rol: f.rol.value,
        p_apps: [...f.querySelectorAll('input[name=app]:checked')].map(i => i.value),
        p_volledige_naam: f.volledig.value,
      });
      m.textContent = error ? error.message : 'Opgeslagen ✓';
      if (!error && f.dataset.id === mijnId) laad();
    });
  }
}

$('#inlogForm').addEventListener('submit', async e => {
  e.preventDefault();
  $('#inlogMelding').textContent = 'Bezig…';
  const { error } = await sb.auth.signInWithPassword({ email: $('#email').value.trim(), password: $('#wachtwoord').value });
  $('#inlogMelding').textContent = error ? 'Inloggen mislukt. Controleer je e-mail en wachtwoord.' : '';
});
$('#vergeten').addEventListener('click', async () => {
  const email = $('#email').value.trim();
  if (!email) { $('#inlogMelding').textContent = 'Vul eerst je e-mailadres in.'; return; }
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/' });
  $('#inlogMelding').textContent = error ? 'Versturen mislukt: ' + error.message : 'Check je mail voor een link om een nieuw wachtwoord in te stellen.';
});
$('#nieuwForm').addEventListener('submit', async e => {
  e.preventDefault();
  const { error } = await sb.auth.updateUser({ password: $('#nieuw').value });
  if (error) { $('#inlogMelding').textContent = 'Opslaan mislukt: ' + error.message; return; }
  herstel = false; $('#nieuwForm').hidden = true; $('#inlogForm').hidden = false; $('#inlogMelding').textContent = '';
  laad();
});
$('#uit').addEventListener('click', async () => {
  if (meekijkInfo()) return uitloggen(); // tijdens meekijken: terug naar je eigen account
  await sb.auth.signOut(); location.replace(location.pathname);
});

sb.auth.onAuthStateChange(event => {
  if (event === 'PASSWORD_RECOVERY') {
    herstel = true; toon('inlog');
    $('#inlogForm').hidden = true; $('#nieuwForm').hidden = false;
    $('#inlogMelding').textContent = 'Kies een nieuw wachtwoord.';
  } else if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') {
    setTimeout(laad, 0);
  }
});
laad();

// ---------- Speeltijd ----------
const mmss = sec => { const m = Math.floor(sec / 60), s = Math.floor(sec % 60); return s ? `${m}:${String(s).padStart(2, '0')}` : `${m} min`; };

// Kind op de startpagina: hoeveel speeltijd is er nog vandaag?
let speeltijdUit = null;
async function toonMijnSpeeltijd(ik) {
  const el = $('#mijnSpeeltijd');
  if (ik.rol !== 'kind') { el.hidden = true; return; }
  const st = await speeltijd().catch(() => null);
  if (!st) return;
  const teken = s => {
    if (!s.beperkt) { el.hidden = true; el.textContent = ''; return; }
    el.hidden = location.hash === '#beheer';
    if (s.leerNogSec > 0) {
      el.innerHTML = `<span class="speelrij"><span>📚 Eerst nog leren</span><b>${mmss(s.leerNogSec)}</b></span>`
        + `<span class="speeltip">Daarna krijg je ${s.dagMin} minuten speeltijd.` + (s.tegoedSec > 0 ? ` Je hebt nu al ${mmss(s.tegoedSec)} verdiend.` : '') + `</span>`;
      return;
    }
    const totaalSec = (s.dagMin + s.verdiendTotaal + (s.extraMin - s.bonusMin) + s.meeMin) * 60;
    const deel = totaalSec > 0 ? Math.min(100, Math.round(s.tegoedSec / totaalSec * 100)) : 0;
    const tip = s.tegoedSec > 0
      ? (s.meeMin ? `Waarvan ${s.meeMin} min gespaarde tijd. ` : '') + (s.maxBereikt || !s.minPerBeloning ? '' : `Nog ${s.nogGoed} goed in Leren voor +${s.minPerBeloning} min.`)
      : (!s.minPerBeloning ? `Morgen weer, of maak je stickerboek vol in Leren (+${s.boekMin} min).` : s.maxBereikt ? 'Morgen weer!' : `Doe ${s.nogGoed} oefeningen goed in Leren voor +${s.minPerBeloning} minuten.`);
    el.innerHTML = `<span class="speelrij"><span>Speeltijd vandaag</span><b>${s.tegoedSec > 0 ? mmss(s.tegoedSec) + ' over' : 'op'}</b></span>`
      + `<span class="balk"><i style="width:${deel}%"></i></span>`
      + (tip.trim() ? `<span class="speeltip">${tip.trim()}</span>` : '');
  };
  if (speeltijdUit) speeltijdUit();
  speeltijdUit = st.op(teken);
  teken(st.stand());
  st.sync();
}

// Ouder in Beheer: per kind instellen en bijsturen
const DAGNAMEN = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'];
const SOORT = { school: '🏫 Schooldag', vrij: '🏖️ Vrije dag' };
const datumTekst = d => new Date(d + 'T12:00:00Z').toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
let speeltijdKinderen = [];

async function laadSpeeltijd() {
  const box = $('#speeltijd');
  const [{ data, error }, uitz] = await Promise.all([sb.rpc('speeltijd_overzicht'), sb.rpc('speeltijd_dagsoorten')]);
  if (error) { box.innerHTML = `<p class="melding">${esc(error.message)}</p>`; return; }
  if (!data.length) { box.innerHTML = '<p class="zacht">Nog geen kinderen. Zet bij iemand de rol op Kind.</p>'; return; }
  speeltijdKinderen = data;
  box.innerHTML = vrijeDagenBlok(uitz.data || [], uitz.error) + data.map(k => {
    const s = k.stand, r = reken(s);
    const ro = s.rooster || { schooldagen: [1, 2, 3, 4, 5], school: { dag_min: s.dag_min_standaard ?? s.dag_min, leer_min: 0, max_extra_min: s.max_extra_min }, vrij: {} };
    const vrij = { dag_min: ro.vrij?.dag_min ?? ro.school.dag_min, leer_min: ro.vrij?.leer_min ?? 0, max_extra_min: ro.vrij?.max_extra_min ?? ro.school.max_extra_min };
    const boekOpties = [0, 5, 10, 15, 20, 25, 30, 45, 60];
    const veld = (naam, w, max) => `<input type="number" name="${naam}" min="0" max="${max}" value="${w ?? 0}">`;
    return `
    <form class="persoon kindtijd" data-id="${k.user_id}">
      <div class="rij"><b class="kindnaam">${esc(k.naam)}</b>
        <label class="vink"><input type="checkbox" name="aan" ${k.aan ? 'checked' : ''}> Speeltijd bijhouden</label></div>

      <div class="blok">
        <h3>Vandaag${s.dagsoort ? ` · ${SOORT[s.dagsoort]}` : ''}${s.dagsoort_uitzondering ? ' <span class="zacht klein">(aangewezen)</span>' : ''}</h3>
        <div class="cijfers">
          <span>Nog over: <b>${r.beperkt ? mmss(r.tegoedSec) : 'onbeperkt'}</b></span>
          <span>Gespeeld: ${mmss(s.gebruikt_sec)}</span>
          ${r.leerMin ? `<span>Geleerd: ${mmss(Math.min(r.geleerdSec, 86400))} van ${r.leerMin} min${r.leerNogSec ? '' : ' ✅'}</span>` : (s.geleerd_sec ? `<span>Geleerd: ${mmss(s.geleerd_sec)}</span>` : '')}
          ${s.mee_min ? `<span>Gespaarde tijd: +${s.mee_min} min</span>` : ''}
          ${s.bonus_min ? `<span>Stickerboek: +${s.bonus_min} min</span>` : ''}
          ${s.extra_min ? `<span>Van jullie: ${s.extra_min > 0 ? '+' : ''}${s.extra_min} min</span>` : ''}
        </div>
        ${r.beperkt && r.leerNogSec > 0 ? `<p class="zacht klein">De gewone speeltijd (${r.dagMin} min) komt vrij na nog ${mmss(r.leerNogSec)} leren.</p>` : ''}
        <div class="rij">
          <span class="zacht">Snel bijgeven:</span>
          <button type="button" class="klein licht" data-extra="-5">−5 min</button>
          <button type="button" class="klein licht" data-extra="5">+5 min</button>
          <button type="button" class="klein licht" data-extra="15">+15 min</button>
        </div>
        <div class="rij"><label class="getal">Alleen vandaag, totale speeltijd <input type="number" name="vandaag" min="0" max="900" value="${s.dag_min_vandaag ?? ''}" placeholder="${s.dag_min_standaard ?? s.dag_min}"> min</label>
          ${s.dag_min_vandaag != null ? '<button type="button" class="klein licht" data-vandaag="terug">Terug naar rooster</button>' : '<span class="zacht klein">leeg = volgens rooster</span>'}</div>
      </div>

      <div class="blok">
        <h3>Rooster</h3>
        <table class="rooster">
          <thead><tr><th></th><th>🏫 Schooldag</th><th>🏖️ Vrije dag</th></tr></thead>
          <tbody>
            <tr><th>🎮 Speeltijd per dag</th><td>${veld('s_dag', ro.school.dag_min, 600)} min</td><td>${veld('v_dag', vrij.dag_min, 600)} min</td></tr>
            <tr><th>📚 Eerst leren</th><td>${veld('s_leer', ro.school.leer_min, 240)} min</td><td>${veld('v_leer', vrij.leer_min, 240)} min</td></tr>
            <tr><th>⭐ Max. extra te verdienen</th><td>${veld('s_max', ro.school.max_extra_min, 600)} min</td><td>${veld('v_max', vrij.max_extra_min, 600)} min</td></tr>
          </tbody>
        </table>
        <p class="zacht klein">Eerst leren: zoveel minuten oefenen in Leren, daarna komt de speeltijd van die dag vrij (0 = meteen). Verdiende en gegeven minuten mogen altijd.</p>
        <div class="rij"><span class="zacht">Schooldagen:</span>
          ${DAGNAMEN.map((n, i) => `<label class="vink"><input type="checkbox" name="schooldag" value="${i + 1}" ${(ro.schooldagen || []).includes(i + 1) ? 'checked' : ''}> ${n}</label>`).join('')}</div>
        <span class="zacht klein">De andere dagen zijn vrije dagen. Een losse vrije dag (studiedag, vakantie) wijs je bovenaan aan.</span>
      </div>

      <div class="blok">
        <h3>Beloning</h3>
        <div class="rij"><label class="getal">Vol stickerboek in Leren = <select name="boek">${boekOpties.map(n => `<option value="${n}" ${n === (s.boek_min ?? 15) ? 'selected' : ''}>${n}</option>`).join('')}</select> min extra</label></div>
        <input type="hidden" name="goed" value="${s.goed_per_beloning}"><input type="hidden" name="min" value="${s.min_per_beloning}">
        <div class="rij"><button type="submit">Opslaan</button><span class="opgeslagen"></span></div>
      </div>
    </form>`;
  }).join('');

  koppelVrijeDagen(box);
  for (const f of box.querySelectorAll('form.kindtijd[data-id]')) {
    const m = f.querySelector('.opgeslagen');
    f.addEventListener('submit', async e => {
      e.preventDefault(); m.textContent = 'Bezig…';
      const { error } = await sb.rpc('speeltijd_zet', {
        p_user: f.dataset.id, p_aan: f.aan.checked, p_dag_min: +f.s_dag.value,
        p_goed_per_beloning: +f.goed.value, p_min_per_beloning: +f.min.value, p_max_extra_min: +f.s_max.value, p_boek_min: +f.boek.value,
      });
      if (error) { m.textContent = error.message; return; }
      const { error: e1 } = await sb.rpc('speeltijd_rooster_zet', { p_user: f.dataset.id, p_rooster: {
        schooldagen: [...f.querySelectorAll('[name=schooldag]:checked')].map(c => +c.value),
        school: { dag_min: +f.s_dag.value, leer_min: +f.s_leer.value, max_extra_min: +f.s_max.value },
        vrij: { dag_min: +f.v_dag.value, leer_min: +f.v_leer.value, max_extra_min: +f.v_max.value },
      } });
      if (e1) { m.textContent = e1.message; return; }
      // Alleen vandaag: leeg = rooster
      const vandaag = f.vandaag.value === '' ? null : +f.vandaag.value;
      if (vandaag !== (f.vandaag.defaultValue === '' ? null : +f.vandaag.defaultValue)) {
        const { error: e2 } = await sb.rpc('speeltijd_vandaag', { p_user: f.dataset.id, p_min: vandaag });
        if (e2) { m.textContent = e2.message; return; }
      }
      laadSpeeltijd();
    });
    for (const b of f.querySelectorAll('[data-vandaag]')) b.addEventListener('click', async () => {
      m.textContent = 'Bezig…';
      const { error } = await sb.rpc('speeltijd_vandaag', { p_user: f.dataset.id, p_min: null });
      if (error) { m.textContent = error.message; return; }
      laadSpeeltijd();
    });
    for (const b of f.querySelectorAll('[data-extra]')) b.addEventListener('click', async () => {
      m.textContent = 'Bezig…';
      const { error } = await sb.rpc('speeltijd_extra', { p_user: f.dataset.id, p_min: +b.dataset.extra });
      if (error) { m.textContent = error.message; return; }
      laadSpeeltijd();
    });
  }
}

// Losse dagen aanwijzen als vrije dag (schoolvrij, vakantie) of als schooldag, voor alle of enkele kinderen.
function vrijeDagenBlok(lijst, fout) {
  const morgen = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
  // per datum + soort samenvoegen: "ma 8 dec · Vrije dag · Sven, Zoë"
  const groepen = {};
  for (const r of lijst) (groepen[r.datum + '|' + r.soort] ||= { datum: r.datum, soort: r.soort, kids: [] }).kids.push(r);
  const regels = Object.values(groepen).map(g => `
    <li><b>${datumTekst(g.datum)}</b> · ${SOORT[g.soort]} · ${g.kids.length === speeltijdKinderen.length ? 'alle kinderen' : g.kids.map(k => esc(k.naam)).join(', ')}
      <button type="button" class="klein licht" data-weg="${g.datum}" data-ids="${g.kids.map(k => k.user_id).join(',')}">Weghalen</button></li>`).join('');
  return `
  <form class="persoon kindtijd" id="vrijeDagen">
    <h3>📅 Vrije dagen en uitzonderingen</h3>
    <p class="zacht klein">Is er een dag geen school (studiedag, vakantie), wijs die dan aan als vrije dag: dan geldt het rooster voor vrije dagen. Andersom kan ook, bijv. een schooldag op zaterdag.</p>
    <div class="rij">
      <label class="getal">Van <input type="date" name="van" value="${morgen}" required></label>
      <label class="getal">t/m <input type="date" name="tot" value="${morgen}"></label>
      <select name="soort"><option value="vrij">🏖️ Vrije dag</option><option value="school">🏫 Schooldag</option></select>
    </div>
    <div class="rij"><span class="zacht">Voor:</span>
      ${speeltijdKinderen.map(k => `<label class="vink"><input type="checkbox" name="kind" value="${k.user_id}" checked> ${esc(k.naam)}</label>`).join('')}
      <button type="submit">Aanwijzen</button><span class="opgeslagen"></span></div>
    ${fout ? `<p class="melding">${esc(fout.message)}</p>` : regels ? `<ul class="vrijlijst">${regels}</ul>` : '<p class="zacht klein">Nog geen dagen aangewezen.</p>'}
  </form>`;
}

function koppelVrijeDagen(box) {
  const f = box.querySelector('#vrijeDagen');
  if (!f) return;
  const m = f.querySelector('.opgeslagen');
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const ids = [...f.querySelectorAll('[name=kind]:checked')].map(c => c.value);
    if (!ids.length) { m.textContent = 'Kies minstens één kind'; return; }
    const van = f.van.value, tot = f.tot.value && f.tot.value >= van ? f.tot.value : van;
    const dagen = [];
    for (let d = new Date(van + 'T12:00:00Z'); d.toISOString().slice(0, 10) <= tot && dagen.length < 60; d.setUTCDate(d.getUTCDate() + 1)) dagen.push(d.toISOString().slice(0, 10));
    m.textContent = 'Bezig…';
    for (const d of dagen) {
      const { error } = await sb.rpc('speeltijd_dagsoort_zet', { p_datum: d, p_soort: f.soort.value, p_users: ids });
      if (error) { m.textContent = error.message; return; }
    }
    laadSpeeltijd();
  });
  for (const b of f.querySelectorAll('[data-weg]')) b.addEventListener('click', async () => {
    m.textContent = 'Bezig…';
    const { error } = await sb.rpc('speeltijd_dagsoort_zet', { p_datum: b.dataset.weg, p_soort: null, p_users: b.dataset.ids.split(',') });
    if (error) { m.textContent = error.message; return; }
    laadSpeeltijd();
  });
}

// ---------- Filmpjes (goedgekeurde YouTube-kanalen en -video's) ----------
async function filmpjesVraag(body) {
  const { data: { session } } = await sb.auth.getSession();
  const r = await fetch(SUPABASE_URL + '/functions/v1/filmpjes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: 'Bearer ' + session.access_token },
    body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.fout) throw new Error(j.fout || 'Ophalen bij YouTube mislukt');
  return j;
}

let filmpjesKinderen = [];
const kindVinkjes = (gekozen, naam) => filmpjesKinderen.map(k =>
  `<label class="vink"><input type="checkbox" name="${naam}" value="${k.user_id}" ${gekozen.includes(k.user_id) ? 'checked' : ''}> ${esc(k.naam || 'naamloos')}${k.rol === 'ouder' ? ' (ouder)' : ''}</label>`).join('');

async function laadFilmpjes() {
  const lijst = $('#filmpjesLijst');
  const { data, error } = await sb.rpc('filmpjes_overzicht');
  if (error) { lijst.innerHTML = `<p class="melding">${esc(/filmpjes_overzicht/.test(error.message) ? 'Filmpjes staat nog niet in de database (supabase/filmpjes.sql).' : error.message)}</p>`; return; }
  filmpjesKinderen = data.kinderen;
  const zonder = data.kinderen.filter(k => !k.mag).map(k => esc(k.naam));
  const vorige = [...document.querySelectorAll('#filmpjeKinderen input:checked')].map(i => i.value);
  $('#filmpjeKinderen').innerHTML = data.kinderen.length
    ? 'Voor: ' + kindVinkjes($('#filmpjeKinderen').dataset.klaar ? vorige : data.kinderen.filter(k => k.rol === 'kind').map(k => k.user_id), 'kind')
    : '<span class="zacht">Nog geen accounts.</span>';
  $('#filmpjeKinderen').dataset.klaar = '1';
  lijst.innerHTML = (zonder.length ? `<p class="zacht">Nog zonder vinkje Filmpjes (ziet de tegel nog niet): ${zonder.join(', ')}.</p>` : '')
    + (data.bronnen.length ? data.bronnen.map(b => `
    <div class="persoon bron" data-id="${b.id}">
      <div class="rij">
        ${b.plaatje ? `<img class="bronplaatje ${b.soort}" src="${esc(b.plaatje)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}
        <div class="bronnaam"><b>${esc(b.naam)}</b><span class="zacht">${b.soort === 'kanaal' ? 'Kanaal · nieuwe filmpjes komen vanzelf' : 'Eén filmpje' + (b.kanaal ? ' · ' + esc(b.kanaal) : '')}</span></div>
        <button type="button" class="klein licht" data-weg>🗑 Verwijder</button>
      </div>
      <div class="rij">${kindVinkjes(b.kinderen, 'bronkind')}<span class="opgeslagen"></span></div>
    </div>`).join('') : '<p class="zacht">Nog niets goedgekeurd.</p>');
  for (const el of lijst.querySelectorAll('.bron')) {
    const m = el.querySelector('.opgeslagen');
    el.querySelector('[data-weg]').addEventListener('click', async () => {
      m.textContent = 'Bezig…';
      const { error } = await sb.rpc('filmpjes_verwijder', { p_bron: el.dataset.id });
      if (error) { m.textContent = error.message; return; }
      el.remove();
    });
    for (const i of el.querySelectorAll('input[name=bronkind]')) i.addEventListener('change', async () => {
      m.textContent = 'Bezig…';
      const { error } = await sb.rpc('filmpjes_kinderen', { p_bron: el.dataset.id, p_kinderen: [...el.querySelectorAll('input[name=bronkind]:checked')].map(x => x.value) });
      m.textContent = error ? error.message : 'Opgeslagen ✓';
    });
  }
}

$('#filmpjeErbij').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, m = f.querySelector('.opgeslagen');
  m.textContent = 'Even bij YouTube kijken…';
  try {
    const b = await filmpjesVraag({ actie: 'zoek', invoer: f.invoer.value });
    const { error } = await sb.rpc('filmpjes_toevoegen', {
      p_soort: b.soort, p_yt_id: b.yt_id, p_naam: b.naam, p_kanaal: b.kanaal, p_plaatje: b.plaatje,
      p_kinderen: [...f.querySelectorAll('input[name=kind]:checked')].map(i => i.value),
    });
    if (error) throw error;
    m.textContent = `${b.naam} toegevoegd ✓`;
    f.invoer.value = '';
    laadFilmpjes();
  } catch (err) { m.textContent = err.message; }
});

// ---------- Nieuw account ----------
let nieuwKlaar = false;
function zetNieuwAccount() {
  if (nieuwKlaar) return; nieuwKlaar = true;
  const f = $('#nieuwAccount');
  const tekenApps = () => {
    const kind = f.rol.value === 'kind';
    $('#nieuwApps').innerHTML = APPS.filter(a => a.id !== 'klusjes' && a.id !== 'uitjeskaart' && a.id !== 'systemisch' && a.id !== 'meditatie').map(a => `<label class="vink"><input type="checkbox" name="app" value="${a.id}" ${a.id === 'filmpjes' || a.id === 'fotoalbum' ? '' : !kind || (a.id !== 'gezin' && a.id !== 'eten') ? 'checked' : ''}> ${a.icoon} ${a.naam}</label>`).join('');
  };
  tekenApps();
  f.rol.addEventListener('change', tekenApps);
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const m = f.querySelector('.opgeslagen'); m.textContent = 'Bezig…';
    const { data: { session } } = await sb.auth.getSession();
    try {
      const r = await fetch(SUPABASE_URL + '/functions/v1/account-aanmaken', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: 'Bearer ' + session.access_token },
        body: JSON.stringify({ naam: f.naam.value, rol: f.rol.value, email: f.email.value, wachtwoord: f.wachtwoord.value,
          apps: [...f.querySelectorAll('input[name=app]:checked')].map(i => i.value) }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || j.fout) { m.textContent = j.fout || 'Aanmaken mislukt'; return; }
      m.textContent = j.waarschuwing || `Account voor ${f.naam.value} gemaakt ✓ Inloggen met ${f.email.value}.`;
      f.reset(); tekenApps();
      laadBeheer(mijnIdVoorBeheer);
    } catch (err) { m.textContent = 'Geen verbinding: ' + err.message; }
  });
}

// Altijd de nieuwste versie: service worker zonder cache (sw.js); bij een nieuwe sw.js één keer herladen.
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  const had = !!navigator.serviceWorker.controller;
  let herladen = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !herladen) { herladen = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => {});
}

// Knop "Zoek naar updates" en automatisch herladen bij een nieuwere versie (updates.js, ook gebruikt door Gezin en Games).
import('./updates.js').then(m => m.updates({
  huidig: Number(document.getElementById('versieNr').textContent.match(/\d+/)[0]),
  bron: 'index.html', patroon: /id="versieNr">versie (\d+)/, knop: document.getElementById('updates'), sleutel: 'familie',
})).catch(() => {});

// Zonder internet (vliegtuigmodus): tegels die gegevens van internet nodig hebben grijs, met "Niet zonder internet".
// Getest offline: Klusjes, Fotoalbum, Uitjeskaart en Filmpjes blijven anders op "Even laden…" staan; Beheer ook.
// Games, Leren en Eten werken wel offline. Zodra er weer internet is, worden de tegels vanzelf weer normaal.
const ALLEEN_ONLINE = ['klusjes', 'fotoalbum', 'uitjeskaart', 'filmpjes', 'systemisch', 'beheer'];
function markeerOffline() {
  const offline = navigator.onLine === false;
  document.querySelectorAll('#tegels .tegel:not(.snel)').forEach(t => {
    if (!ALLEEN_ONLINE.includes(t.dataset.app)) return;
    t.classList.toggle('offline', offline);
    let l = t.querySelector('.offlineLabel');
    if (offline && !l) t.insertAdjacentHTML('beforeend', '<span class="offlineLabel">Niet zonder internet</span>');
    if (!offline && l) l.remove();
  });
}
window.addEventListener('online', markeerOffline);
window.addEventListener('offline', markeerOffline);
// Tik je toch op een grijze tegel, dan gebeurt er niets behalve een korte uitleg op de tegel zelf
document.addEventListener('click', e => {
  const t = e.target.closest?.('#tegels .tegel.offline');
  if (!t) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const l = t.querySelector('.offlineLabel');
  if (l) { l.textContent = 'Werkt alleen met internet'; setTimeout(() => { l.textContent = 'Niet zonder internet'; }, 2000); }
}, true);
