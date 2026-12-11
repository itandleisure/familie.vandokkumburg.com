// Mijn opstellingen: een opstelling bewaren met opname, vraag, de zin die bleef hangen, aantekeningen en een terugblik.
// Strikt privé (supabase/opstellingen.sql): de opname staat in de privé bucket 'opstellingen' onder <user_id>/<id>.<ext>;
// alleen het eigen account kan hem openen, via een tijdelijke link die een uur geldig is.
import { sb } from '../sessie.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mooi = s => new Date(s + 'T12:00').toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
const vandaag = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const dagenGeleden = s => Math.round((Date.now() - new Date(s + 'T12:00')) / 864e5);
const TERUGBLIK_NA = 21; // dagen: daarna vraagt de app "hoe is het nu?"
const MAX = 50 * 1024 * 1024;
const SOORT = { mp3: 'audio/mpeg', m4a: 'audio/mp4', mp4: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', webm: 'audio/webm', ogg: 'audio/ogg', '3gp': 'audio/3gpp', amr: 'audio/amr' };

export async function startOpstellingen(melding) {
  let lijst = [];
  let bewerk = null; // opstelling die nu in het formulier staat (null = nieuw)
  const uid = (await sb.auth.getSession()).data.session?.user?.id;
  const form = $('#opstellingForm');
  const links = new Map(); // id -> tijdelijke link naar de opname

  function teken() {
    const box = $('#opstellingen');
    if (!lijst.length) { box.innerHTML = '<p class="leeg">Nog geen opstelling bewaard.</p>'; return; }
    box.innerHTML = lijst.map(o => {
      const oud = dagenGeleden(o.datum);
      const vraagTerug = !o.terugblik && oud >= TERUGBLIK_NA;
      return `<details class="opstelling" data-id="${o.id}">
        <summary><span><b>${esc(o.titel)}</b><small>${esc(mooi(o.datum))}${o.opname ? ' · 🎙️ opname' : ''}${vraagTerug ? ' · <em>terugblik?</em>' : ''}</small></span></summary>
        ${o.opname ? `<div class="opname" data-pad="${esc(o.opname)}"><button type="button" class="licht klein" data-doe="luister">▶️ Opname laden</button></div>` : ''}
        ${o.vraag ? `<div class="notitie"><small>Mijn vraag</small><p>${esc(o.vraag)}</p></div>` : ''}
        ${o.zin ? `<blockquote class="zin">${esc(o.zin)}</blockquote>` : ''}
        ${o.notitie ? `<div class="notitie"><small>Aantekeningen</small><p>${esc(o.notitie)}</p></div>` : ''}
        ${o.terugblik ? `<div class="notitie terug"><small>Terugblik${o.terugblik_op ? ' · ' + esc(mooi(o.terugblik_op)) : ''}</small><p>${esc(o.terugblik)}</p></div>` : ''}
        ${vraagTerug ? `<p class="terugvraag">Het is nu ${Math.round(oud / 7)} weken later. Hoe is het nu? Wat is er sindsdien in beweging gekomen?</p>` : ''}
        <div class="rij">
          <button type="button" class="licht klein" data-doe="terugblik">${o.terugblik ? '✎ Terugblik aanpassen' : '🔁 Terugblik schrijven'}</button>
          <button type="button" class="licht klein" data-doe="bewerk">✎ Bewerken</button>
          <button type="button" class="licht klein" data-doe="weg">🗑 Weghalen</button>
        </div>
      </details>`;
    }).join('');
  }

  function open(o, terugblik = false) {
    bewerk = o || null;
    form.reset();
    form.datum.value = o?.datum || vandaag();
    form.titel.value = o?.titel || '';
    form.vraag.value = o?.vraag || '';
    form.zin.value = o?.zin || '';
    form.notitie.value = o?.notitie || '';
    form.terugblik.value = o?.terugblik || '';
    $('#terugblikVeld').hidden = !o;
    $('#opnameNu').hidden = !o?.opname;
    $('#opnameNu').textContent = o?.opname ? 'Er staat al een opname bij. Kies alleen een bestand als je hem wilt vervangen.' : '';
    $('#opstellingBezig').textContent = '';
    form.hidden = false; $('#opstellingErbij').hidden = true;
    (terugblik ? form.terugblik : form.titel).focus();
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function sluit() { form.reset(); form.hidden = true; $('#opstellingErbij').hidden = false; bewerk = null; }

  $('#opstellingErbij').addEventListener('click', () => open(null));
  $('#opstellingAnnuleer').addEventListener('click', sluit);

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const knop = form.querySelector('button[type=submit]');
    const bezig = t => { $('#opstellingBezig').textContent = t; };
    const bestand = form.opname.files[0];
    if (bestand && bestand.size > MAX) return bezig(`Dit bestand is ${(bestand.size / 1048576).toFixed(0)} MB; het mag maximaal 50 MB zijn.`);
    if (!uid) return bezig('Je bent niet ingelogd.');
    knop.disabled = true;
    try {
      const id = bewerk?.id || crypto.randomUUID();
      let opname = bewerk?.opname || null;
      if (bestand) {
        const ext = (bestand.name.split('.').pop() || 'mp3').toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp3';
        const pad = `${uid}/${id}-${Date.now()}.${ext}`;
        bezig(`Opname uploaden (${(bestand.size / 1048576).toFixed(1)} MB)…`);
        const { error } = await sb.storage.from('opstellingen').upload(pad, bestand, { contentType: bestand.type || SOORT[ext] || 'audio/mpeg', upsert: false });
        if (error) throw error;
        if (opname) await sb.storage.from('opstellingen').remove([opname]); // oude opname weg
        opname = pad;
        links.delete(id);
      }
      bezig('Bewaren…');
      const { error } = await sb.rpc('systemisch_opstelling_zet', {
        p_id: bewerk?.id || null, p_nieuw_id: id, p_datum: form.datum.value || vandaag(), p_titel: form.titel.value.trim(),
        p_vraag: form.vraag.value, p_zin: form.zin.value, p_notitie: form.notitie.value, p_opname: opname, p_terugblik: form.terugblik.value,
      });
      if (error) throw error;
      await laad();
      sluit();
      document.querySelector(`.opstelling[data-id="${id}"]`)?.setAttribute('open', '');
    } catch (err) {
      bezig('Niet bewaard: ' + (err.message || err));
    } finally { knop.disabled = false; }
  });

  $('#opstellingen').addEventListener('click', async e => {
    const b = e.target.closest('button[data-doe]'); if (!b) return;
    const o = lijst.find(x => x.id === b.closest('.opstelling').dataset.id); if (!o) return;
    if (b.dataset.doe === 'bewerk') return open(o);
    if (b.dataset.doe === 'terugblik') return open(o, true);
    if (b.dataset.doe === 'luister') {
      b.disabled = true; b.textContent = 'Laden…';
      let url = links.get(o.id);
      if (!url) {
        const { data, error } = await sb.storage.from('opstellingen').createSignedUrl(o.opname, 3600);
        if (error) { b.disabled = false; b.textContent = '▶️ Opname laden'; return melding('Kon de opname niet openen: ' + error.message); }
        url = data.signedUrl; links.set(o.id, url);
      }
      b.parentElement.innerHTML = `<audio controls preload="metadata" src="${esc(url)}"></audio>`;
      return;
    }
    if (b.dataset.doe === 'weg') {
      if (!confirm(`"${o.titel}" weghalen${o.opname ? ', samen met de opname' : ''}? Dit kan niet ongedaan worden.`)) return;
      const { data: pad, error } = await sb.rpc('systemisch_opstelling_weg', { p_id: o.id });
      if (error) return melding(error.message);
      if (pad) await sb.storage.from('opstellingen').remove([pad]);
      lijst = lijst.filter(x => x !== o);
      teken();
    }
  });

  async function laad() {
    const { data, error } = await sb.rpc('systemisch_opstellingen');
    if (error) throw error;
    lijst = data || [];
    teken();
  }
  try { await laad(); }
  catch (e) {
    $('#opstellingen').innerHTML = `<p class="leeg">${navigator.onLine ? 'Kon je opstellingen niet ophalen: ' + esc(e.message || e) : 'Je opstellingen zijn alleen met internet te zien.'}</p>`;
  }
}
