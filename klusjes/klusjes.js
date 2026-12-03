// Klusjes voor kinderen die (nog) niet lezen: grote pictogrammen, stap-pictogrammen in volgorde en één grote knop ✅.
// Een ouder keurt goed in Beheer; dan komt het zakgeld in het spaarpotje en de speeltijd bij het tegoed van vandaag.
import { sb } from '../sessie.js';
import { speeltijd } from '../speeltijd.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const euro = cent => '€ ' + (cent / 100).toFixed(2).replace('.', ',');

const ik = window.vdkIk || await new Promise(r => addEventListener('vdk-ingelogd', e => r(e.detail), { once: true }));
const GEZIEN = 'vdk-klusjes-gezien';
let data = null;

const beloningen = k => [
  k.zakgeld_cent ? `<span>🪙 ${euro(k.zakgeld_cent)}</span>` : '',
  k.speeltijd_min ? `<span>🎮 +${k.speeltijd_min}</span>` : '',
].join('');

function teken() {
  const kl = data.klussen;
  $('#pot').hidden = false;
  $('#pot').textContent = `🐷 ${euro(data.saldo_cent)}`;
  const v = data.vandaag;
  $('#vandaag').hidden = false;
  $('#vandaag').innerHTML = `<span class="spaar">🐷</span><span>${euro(data.saldo_cent)}</span>`
    + (v.zakgeld_cent || v.speeltijd_min ? `<span>⭐ ${[v.zakgeld_cent ? '🪙 +' + euro(v.zakgeld_cent) : '', v.speeltijd_min ? '🎮 +' + v.speeltijd_min : ''].filter(Boolean).join(' ')}</span>` : '');
  $('#melding').hidden = kl.length > 0;
  if (!kl.length) $('#melding').innerHTML = ik.rol === 'ouder'
    ? 'Er staan nog geen klusjes voor jou. Klusjes stel je in bij <a href="../#beheer">Beheer</a>.'
    : '<span style="font-size:3rem">😎</span>';
  $('#klussen').innerHTML = kl.map(k => `
    <div class="klus ${k.status === 'wacht' ? 'wacht' : k.status === 'goed' ? 'goed' : ''}" data-id="${k.id}">
      <div class="hoofd">${esc(k.icoon)}</div>
      ${k.stappen.length ? `<div class="stappen">${k.stappen.map(esc).join('<span class="pijl">➜</span>')}</div>` : ''}
      ${k.naam ? `<p class="naam">${esc(k.naam)}</p>` : ''}
      <div class="beloningen">${beloningen(k)}</div>
      ${k.status === 'goed' ? '<div class="status" title="Goedgekeurd">⭐</div>'
        : k.status === 'wacht' ? '<div class="status" title="Papa of mama kijkt">⏳</div><button class="terugknop" data-terug title="Toch nog niet klaar">↩️</button>'
        : '<button class="grootknop" data-klaar title="Klaar!" aria-label="Klaar">✅</button>'}
    </div>`).join('');
}

// Nieuw goedgekeurd sinds de vorige keer? Dan een feestje met de beloning.
function checkFeest() {
  let g = {}; try { g = JSON.parse(localStorage.getItem(GEZIEN) || '{}'); } catch {}
  const sleutel = ik.id + ':' + new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(new Date());
  const al = new Set(g[sleutel] || []);
  const nieuw = data.klussen.filter(k => k.status === 'goed' && !al.has(k.id));
  if (!nieuw.length) return;
  g = { [sleutel]: [...al, ...nieuw.map(k => k.id)] };
  try { localStorage.setItem(GEZIEN, JSON.stringify(g)); } catch {}
  const cent = nieuw.reduce((s, k) => s + k.zakgeld_cent, 0), min = nieuw.reduce((s, k) => s + k.speeltijd_min, 0);
  $('#feestIcoon').textContent = '⭐ ' + nieuw.map(k => k.icoon).join(' ');
  $('#feestBeloning').innerHTML = (cent ? `<span>🪙 +${euro(cent)}</span>` : '') + (min ? `<span>🎮 +${min}</span>` : '');
  $('#feest').hidden = false;
  if (min) speeltijd().then(st => st && st.sync()).catch(() => {});
}
$('#feestDicht').addEventListener('click', () => { $('#feest').hidden = true; });

async function laad(eerste) {
  const { data: d, error } = await sb.rpc('klusjes_mijn');
  if (error) { if (eerste) { $('#melding').hidden = false; $('#melding').textContent = 'Kon de klusjes niet ophalen: ' + error.message; } return; }
  data = d; teken(); checkFeest();
}

$('#klussen').addEventListener('click', async e => {
  const knop = e.target.closest('button'); if (!knop) return;
  const id = knop.closest('.klus').dataset.id;
  knop.disabled = true;
  const { data: d, error } = await sb.rpc(knop.hasAttribute('data-klaar') ? 'klusjes_klaar' : 'klusjes_terug', { p_klus: id });
  if (error) { knop.disabled = false; alert(error.message); return; }
  data = d; teken();
  const kaart = document.querySelector(`.klus[data-id="${id}"]`);
  if (kaart) kaart.animate([{ transform: 'scale(.92)' }, { transform: 'scale(1.04)' }, { transform: 'scale(1)' }], { duration: 350 });
});

await laad(true);
// Regelmatig kijken of papa of mama al heeft goedgekeurd
setInterval(() => { if (document.visibilityState === 'visible') laad(false); }, 20000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') laad(false); });
