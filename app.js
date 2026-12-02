import { sb, APPS, mijnToegang } from './sessie.js';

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
  const { data: { session } } = await sb.auth.getSession();
  if (!session || herstel) { toon('inlog'); return; }
  let ik;
  try { ik = await mijnToegang(); } catch (e) { toon('start'); $('#hallo').textContent = 'Kon je toegang niet ophalen: ' + e.message; return; }

  const terug = veiligTerug();
  const geen = params.get('geen');
  if (terug && !geen) {
    const app = APPS.find(a => terug.startsWith(a.url));
    if (!app || ik.apps.includes(app.id)) { location.replace(terug); return; }
  }

  toon('start');
  $('#hallo').textContent = `Hoi ${ik.naam || ik.email}!`;
  $('#hallo').title = ik.volledige_naam || '';
  const geenApp = APPS.find(a => a.id === geen);
  $('#geen').hidden = !geenApp;
  if (geenApp) $('#geen').textContent = `Je hebt (nog) geen toegang tot ${geenApp.naam}. Vraag het aan een ouder.`;

  const mijn = APPS.filter(a => ik.apps.includes(a.id));
  $('#tegels').innerHTML = mijn.length
    ? mijn.map(a => `<a class="tegel" href="${a.url}"><div class="icoon">${a.icoon}</div><b>${a.naam}</b><span>${a.uitleg}</span></a>`).join('')
    : '<p class="zacht">Je hebt nog nergens toegang toe. Vraag een ouder om je toegang te geven.</p>';

  $('#beheerKnop').hidden = ik.rol !== 'ouder';
  toonBeheer(ik.rol === 'ouder' && location.hash === '#beheer', ik.id);
}

// Beheer (alleen ouders) staat achter de knop Beheer, op #beheer
let mijnIdVoorBeheer = null;
function toonBeheer(aan, mijnId) {
  if (mijnId) mijnIdVoorBeheer = mijnId;
  $('#beheer').hidden = !aan;
  $('#tegels').hidden = aan;
  $('#hallo').hidden = aan;
  if (aan) laadBeheer(mijnIdVoorBeheer);
}
$('#beheerKnop').addEventListener('click', () => { history.pushState(null, '', '#beheer'); toonBeheer(true); });
$('#terugKnop').addEventListener('click', () => { history.pushState(null, '', location.pathname + location.search); toonBeheer(false); });
window.addEventListener('popstate', () => { if (!$('#beheerKnop').hidden) toonBeheer(location.hash === '#beheer'); });

async function laadBeheer(mijnId) {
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
      </div>
    </form>`).join('');
  for (const f of document.querySelectorAll('.persoon')) {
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
$('#uit').addEventListener('click', async () => { await sb.auth.signOut(); location.replace(location.pathname); });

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

// Altijd de nieuwste versie: service worker zonder cache (sw.js); bij een nieuwe sw.js één keer herladen.
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  const had = !!navigator.serviceWorker.controller;
  let herladen = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !herladen) { herladen = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => {});
}
