// Beheer van Klusjes (alleen ouders): goedkeuren, spaarpotjes en klusjes met pictogrammen instellen.
import { sb } from '../sessie.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const euro = cent => '€ ' + (cent / 100).toFixed(2).replace('.', ',');
const naarCent = t => { const n = Number(String(t || '0').replace(/[€\s]/g, '').replace(',', '.')); return Number.isFinite(n) ? Math.round(n * 100) : NaN; };

// Pictogrammen om uit te kiezen (een eigen emoji kan ook via het toetsenbord)
const PICTOGRAMMEN = [
  ['Kamer', '🛏️ 🧸 📦 👕 👖 🧦 🧺 📚 🧩 🚗 🎒 🧥'],
  ['Schoonmaken', '🧹 🧽 🧼 🪣 🧻 🗑️ ♻️ 💧 🫧 ✨ 🪥 🛁'],
  ['Keuken', '🍽️ 🍴 🥄 🥛 🍳 🥣 🫖 🍞 🥕 🍎 🛒 🧊'],
  ['Buiten en dieren', '🐶 🐱 🐟 🐰 🦴 🌱 🪴 🌻 🍂 🚲 📬 👟'],
  ['Overig', '➡️ ✅ ⭐ 👍 🔁 ⏰ ✏️ 🎵 🪑 🚪 🪟 💡'],
].map(([naam, s]) => [naam, s.split(' ')]);

let overzicht = null;

export async function laadKlusjes() {
  const { data, error } = await sb.rpc('klusjes_overzicht');
  if (error) {
    $('#klusjesLijst').innerHTML = `<p class="melding">${esc(/klusjes_overzicht/.test(error.message) ? 'Klusjes staat nog niet in de database (supabase/klusjes.sql).' : error.message)}</p>`;
    return null;
  }
  overzicht = data;
  tekenWacht(); tekenPot(); tekenLijst();
  return data;
}

// ---------- Wacht op goedkeuring ----------
function tekenWacht() {
  const w = overzicht.wacht;
  // Aantal dat wacht op de knop Klusjes bovenaan Beheer
  const t = $('#klusjesTeller'); if (t) { t.textContent = w.length; t.hidden = !w.length; }
  $('#klusjesWacht').innerHTML = w.length ? `<h3 class="subkop">⏳ Wacht op jou</h3>` + w.map(g => `
    <div class="persoon klwacht" data-id="${g.id}">
      <div class="rij"><span class="klicoon">${esc(g.icoon)}</span>
        <div class="klnaam"><b>${esc(g.kind || '?')}</b><span class="zacht">${esc(g.naam)} · ${new Date(g.gemeld).toLocaleString('nl-NL', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</span>
          <span class="zacht">${beloningTekst(g) || 'geen beloning'}</span></div>
        <button type="button" class="klein" data-goed="1">✓ Goed</button>
        <button type="button" class="klein licht" data-goed="0">✗ Nog niet</button>
      </div>
    </div>`).join('') : '';
  for (const el of $('#klusjesWacht').querySelectorAll('.klwacht')) for (const b of el.querySelectorAll('[data-goed]')) b.addEventListener('click', async () => {
    b.disabled = true;
    const { error } = await sb.rpc('klusjes_beoordeel', { p_gedaan: el.dataset.id, p_goed: b.dataset.goed === '1' });
    if (error) { b.disabled = false; alert(error.message); return; }
    laadKlusjes();
  });
}
const beloningTekst = k => [k.zakgeld_cent ? '🪙 ' + euro(k.zakgeld_cent) : '', k.speeltijd_min ? `🎮 +${k.speeltijd_min} min` : ''].filter(Boolean).join(' · ');

// ---------- Spaarpotjes ----------
function tekenPot() {
  const kinderen = overzicht.kinderen.filter(k => k.rol === 'kind' || k.saldo_cent);
  $('#klusjesPot').innerHTML = (kinderen.length ? kinderen.map(k => `
    <form class="persoon klpot" data-id="${k.user_id}">
      <div class="rij"><b class="kindnaam">${esc(k.naam)}</b><span class="klsaldo">🐷 ${euro(k.saldo_cent)}</span></div>
      <div class="rij"><label class="getal">€ <input type="text" name="bedrag" inputmode="decimal" placeholder="0,00" size="6"></label>
        <button type="button" class="klein" data-teken="-1">Uitbetaald</button>
        <button type="button" class="klein licht" data-teken="1">Erbij</button><span class="opgeslagen"></span></div>
    </form>`).join('') : '<p class="zacht">Nog geen kinderen.</p>')
    + (overzicht.recent.length ? `<details class="klrecent"><summary>Laatste bijschrijvingen</summary>${overzicht.recent.map(r =>
      `<div><span class="${r.cent < 0 ? 'min' : 'plus'}">${r.cent < 0 ? '−' : '+'}${euro(Math.abs(r.cent))}</span> ${esc(r.kind)} · ${esc(r.omschrijving)} · <span class="zacht">${new Date(r.wanneer).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' })}</span></div>`).join('')}</details>` : '');
  for (const f of $('#klusjesPot').querySelectorAll('.klpot')) {
    f.addEventListener('submit', e => e.preventDefault());
    for (const b of f.querySelectorAll('[data-teken]')) b.addEventListener('click', async () => {
      const m = f.querySelector('.opgeslagen'), cent = naarCent(f.bedrag.value);
      if (!cent || cent < 0) { m.textContent = 'Vul een bedrag in, bijv. 2,50'; return; }
      m.textContent = 'Bezig…';
      const { error } = await sb.rpc('klusjes_saldo_zet', { p_user: f.dataset.id, p_cent: cent * +b.dataset.teken, p_omschrijving: '' });
      if (error) { m.textContent = error.message; return; }
      laadKlusjes();
    });
  }
}

// ---------- Klusjes ----------
const kindVinkjes = gekozen => overzicht.kinderen.map(k =>
  `<label class="vink"><input type="checkbox" name="kind" value="${k.user_id}" ${gekozen.includes(k.user_id) ? 'checked' : ''}> ${esc(k.naam || 'naamloos')}${k.rol === 'ouder' ? ' (ouder)' : ''}</label>`).join('');

function tekenLijst() {
  const zonder = overzicht.kinderen.filter(k => k.rol === 'kind' && !k.mag).map(k => esc(k.naam));
  $('#klusjesLijst').innerHTML = (zonder.length ? `<p class="zacht">Nog zonder vinkje Klusjes (ziet de tegel nog niet): ${zonder.join(', ')}.</p>` : '')
    + (overzicht.klussen.length ? overzicht.klussen.map(k => `
    <div class="persoon klbeheer" data-id="${k.id}">
      <div class="rij"><span class="klicoon">${esc(k.icoon)}</span>
        <div class="klnaam"><span class="klstappen">${k.stappen.map(esc).join(' ➜ ')}</span>
          <span class="zacht">${esc(k.naam)}${k.naam ? ' · ' : ''}${beloningTekst(k) || 'geen beloning'}</span>
          <span class="zacht">Voor: ${k.kinderen.map(id => esc(overzicht.kinderen.find(p => p.user_id === id)?.naam || '?')).join(', ') || 'niemand'}</span></div>
        <button type="button" class="klein licht" data-pas>✏️ Aanpassen</button>
        <button type="button" class="klein licht" data-weg>🗑</button>
      </div>
    </div>`).join('') : '<p class="zacht">Nog geen klusjes.</p>');
  for (const el of $('#klusjesLijst').querySelectorAll('.klbeheer')) {
    const k = overzicht.klussen.find(x => x.id === el.dataset.id);
    el.querySelector('[data-pas]').addEventListener('click', () => bewerk(el, k));
    el.querySelector('[data-weg]').addEventListener('click', async () => {
      if (!confirm(`Klus ${k.icoon} ${k.naam} verwijderen? Het verdiende zakgeld blijft staan.`)) return;
      const { error } = await sb.rpc('klusjes_verwijder', { p_id: k.id });
      if (error) { alert(error.message); return; }
      laadKlusjes();
    });
  }
}

let nieuwOpen = false;
$('#klusErbij').addEventListener('click', () => {
  if (nieuwOpen || !overzicht) return;
  nieuwOpen = true;
  const el = document.createElement('div');
  el.className = 'persoon klbeheer';
  $('#klusjesLijst').append(el);
  bewerk(el, { id: null, icoon: '', stappen: [], naam: '', zakgeld_cent: 0, speeltijd_min: 0,
    kinderen: overzicht.kinderen.filter(k => k.rol === 'kind').map(k => k.user_id) });
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
});

// Editor: tik op een pictogram uit de set. Bovenaan kies je of het het grote pictogram wordt of een stap.
function bewerk(el, k) {
  const st = { icoon: k.icoon, stappen: [...k.stappen], doel: k.icoon ? 'stap' : 'icoon' };
  el.classList.add('klbewerk');
  el.innerHTML = `
    <div class="rij"><b>${k.id ? 'Klus aanpassen' : 'Nieuwe klus'}</b></div>
    <div class="rij klvoorbeeld">
      <button type="button" class="klslot" data-doel="icoon" title="Groot pictogram"></button>
      <div class="klstapslots"></div>
    </div>
    <div class="rij klkies">
      <label class="vink"><input type="radio" name="doel" value="icoon"> Groot pictogram</label>
      <label class="vink"><input type="radio" name="doel" value="stap"> Stap erbij</label>
      <span class="zacht klein">Tik op een stap hierboven om hem weg te halen.</span>
    </div>
    <div class="klset">${PICTOGRAMMEN.map(([n, lijst]) => `<div class="klgroep"><span class="zacht klein">${n}</span><div>${lijst.map(p => `<button type="button" class="klpict">${p}</button>`).join('')}</div></div>`).join('')}
      <div class="klgroep"><span class="zacht klein">Eigen pictogram (emoji van het toetsenbord)</span><div class="rij"><input type="text" name="eigen" maxlength="8" size="4" placeholder="🙂"><button type="button" class="klein licht" data-eigen>Gebruik</button></div></div>
    </div>
    <div class="rij"><input type="text" name="naam" maxlength="60" placeholder="Naam (klein, voor jullie), bijv. Kamer opruimen" value="${esc(k.naam)}"></div>
    <div class="rij">
      <label class="getal">🪙 Zakgeld € <input type="text" name="zakgeld" inputmode="decimal" size="5" value="${k.zakgeld_cent ? (k.zakgeld_cent / 100).toFixed(2).replace('.', ',') : ''}" placeholder="0,00"></label>
      <label class="getal">🎮 Speeltijd <input type="number" name="minuten" min="0" max="240" value="${k.speeltijd_min || ''}" placeholder="0"> min</label>
    </div>
    <div class="rij">Voor: ${kindVinkjes(k.kinderen)}</div>
    <div class="rij"><button type="button" data-bewaar>Opslaan</button><button type="button" class="licht" data-annuleer>Annuleren</button><span class="opgeslagen"></span></div>`;
  const slots = () => {
    el.querySelector('[data-doel=icoon]').textContent = st.icoon || '＋';
    el.querySelector('[data-doel=icoon]').classList.toggle('actief', st.doel === 'icoon');
    el.querySelector('.klstapslots').innerHTML = st.stappen.map((p, i) => `<button type="button" class="klstap" data-i="${i}" title="Weghalen">${esc(p)}</button>`).join('<span class="pijl">➜</span>')
      + `<button type="button" class="klstap leeg ${st.doel === 'stap' ? 'actief' : ''}" data-doel="stap" title="Stap erbij">＋</button>`;
    for (const r of el.querySelectorAll('input[name=doel]')) r.checked = r.value === st.doel;
  };
  const kies = p => {
    p = p.trim(); if (!p) return;
    if (st.doel === 'icoon') { st.icoon = p; st.doel = 'stap'; }
    else if (st.stappen.length < 8) st.stappen.push(p);
    slots();
  };
  slots();
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('klpict')) kies(b.textContent);
    else if (b.dataset.doel) { st.doel = b.dataset.doel; slots(); }
    else if (b.dataset.i != null) { st.stappen.splice(+b.dataset.i, 1); slots(); }
    else if (b.hasAttribute('data-eigen')) { kies(el.querySelector('[name=eigen]').value); el.querySelector('[name=eigen]').value = ''; }
    else if (b.hasAttribute('data-annuleer')) { if (!k.id) nieuwOpen = false; laadKlusjes(); }
    else if (b.hasAttribute('data-bewaar')) bewaar(b);
  });
  for (const r of el.querySelectorAll('input[name=doel]')) r.addEventListener('change', () => { st.doel = r.value; slots(); });
  async function bewaar(knop) {
    const m = el.querySelector('.opgeslagen');
    const cent = naarCent(el.querySelector('[name=zakgeld]').value);
    if (!st.icoon) { m.textContent = 'Kies eerst een groot pictogram.'; return; }
    if (!Number.isFinite(cent) || cent < 0 || cent > 10000) { m.textContent = 'Zakgeld klopt niet (bijv. 0,50).'; return; }
    m.textContent = 'Bezig…'; knop.disabled = true;
    const { error } = await sb.rpc('klusjes_bewaar', {
      p_id: k.id, p_icoon: st.icoon, p_stappen: st.stappen, p_naam: el.querySelector('[name=naam]').value,
      p_zakgeld_cent: cent, p_speeltijd_min: Math.max(0, Math.min(240, +el.querySelector('[name=minuten]').value || 0)),
      p_kinderen: [...el.querySelectorAll('input[name=kind]:checked')].map(i => i.value),
    });
    knop.disabled = false;
    if (error) { m.textContent = error.message; return; }
    if (!k.id) nieuwOpen = false;
    laadKlusjes();
  }
}
