// Fotoalbum: privé foto's en video's van het gezin. Alleen zichtbaar met het vinkje Fotoalbum; ouders uploaden en verwijderen.
// Foto's worden op het toestel verkleind (lange kant 2048 px) met een klein voorbeeld (400 px) voordat ze naar
// de privé bucket 'fotoalbum' in Supabase gaan. Een video gaat ongewijzigd mee (max 50 MB), met het eerste beeld
// als .jpg en als klein voorbeeld. Bekijken gaat via tijdelijke links (signed URLs).
import { sb } from '../sessie.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BUCKET = 'fotoalbum';
const GROOT = 2048, KLEIN = 400;
const MAX_VIDEO = 50 * 1024 * 1024; // maximum per bestand van het gratis Supabase-abonnement
const VERKLEIN_VANAF = 15 * 1024 * 1024; // grotere video's eerst op het toestel kleiner maken
const VIDEO_MAX_KANT = 1280;               // lange kant van een verkleinde video (720p)
const MEDIABUNNY = 'https://cdn.jsdelivr.net/npm/mediabunny@1.66.4/dist/bundles/mediabunny.min.mjs';
const VIDEO_EXT = ['mp4', 'mov', 'webm'];
const VIDEO_TYPE = { mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm' };
const datumFmt = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
const maandFmt = new Intl.DateTimeFormat('nl-NL', { month: 'long', year: 'numeric' });
const kortFmt = new Intl.DateTimeFormat('nl-NL', { month: 'short', year: 'numeric' });
const hoofd = t => t.charAt(0).toUpperCase() + t.slice(1);
// "3 foto's", "1 video", "3 foto's · 1 video"
function telling(lijst) {
  const v = lijst.filter(f => f.video).length, f = lijst.length - v;
  const delen = [];
  if (f || !v) delen.push(`${f} foto${f === 1 ? '' : "'s"}`);
  if (v) delen.push(`${v} video${v === 1 ? '' : "'s"}`);
  return delen.join(' · ');
}
const duurTekst = s => s == null ? '' : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const maandSleutel = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
// Periode van een album: "dec 2026" of "nov 2026 – jan 2027"
function periode(a) {
  if (!a.van) return '';
  const v = new Date(a.van), t = new Date(a.tot || a.van);
  return maandSleutel(v) === maandSleutel(t) ? kortFmt.format(v) : `${kortFmt.format(v)} – ${kortFmt.format(t)}`;
}

await (window.vdkIk || new Promise(r => addEventListener('vdk-ingelogd', e => r(e.detail), { once: true })));
const { data: beheer } = await sb.rpc('fotoalbum_beheer');

let albums = [];
let album = null;      // gekozen album
let fotos = [];        // foto's van dat album
let bezig = false;     // aan het uploaden

// ---------- Tijdelijke links naar de privé bestanden ----------
const links = new Map(); // pad -> { url, tot }
const pad = (albumId, fotoId, klein) => `${albumId}/${fotoId}${klein ? '_klein' : ''}.jpg`;
const videoPad = (albumId, f) => `${albumId}/${f.id}.${f.video}`;
// Alle bestanden van een foto of video (bij onbekend soort: alle mogelijke video-extensies, weghalen van iets dat niet bestaat is geen probleem)
const allePaden = (albumId, id, video) => [pad(albumId, id, false), pad(albumId, id, true),
  ...(video === undefined ? VIDEO_EXT : video ? [video] : []).map(e => `${albumId}/${id}.${e}`)];
async function haalLinks(paden) {
  const nodig = paden.filter(p => !(links.get(p)?.tot > Date.now()));
  for (let i = 0; i < nodig.length; i += 100) {
    const { data, error } = await sb.storage.from(BUCKET).createSignedUrls(nodig.slice(i, i + 100), 3600);
    if (error) throw error;
    for (const d of data) if (d.signedUrl) links.set(d.path, { url: d.signedUrl, tot: Date.now() + 50 * 60 * 1000 });
  }
  return paden.map(p => links.get(p)?.url || '');
}

// ---------- Albums ----------
async function laadAlbums() {
  const { data, error } = await sb.rpc('fotoalbum_albums');
  if (error) throw error;
  albums = data;
}

async function tekenAlbums() {
  album = null; fotos = [];
  $('#titel').textContent = '📷 Fotoalbum';
  $('#terug').textContent = '← Terug';
  $('#fotos').innerHTML = '';
  $('#balk').hidden = !beheer;
  $('#nieuwAlbum').hidden = false;
  for (const id of ['#toevoegen', '#hernoem', '#albumWeg']) $(id).hidden = true;
  $('#melding').hidden = albums.length > 0;
  $('#melding').textContent = beheer ? 'Nog geen albums. Maak er een met "Nieuw album", bijvoorbeeld "Zomer 2026".' : 'Er staan nog geen foto\'s in het album.';
  const omslagen = await haalLinks(albums.filter(a => a.omslag).map(a => pad(a.id, a.omslag, true))).catch(() => []);
  let i = 0;
  $('#albums').innerHTML = albums.map(a => {
    const url = a.omslag ? omslagen[i++] : '';
    return `<button class="album" data-id="${a.id}">
      <span class="omslag" ${url ? `style="background-image:url('${esc(url)}')"` : ''}>${url ? '' : '🖼️'}${a.nieuw ? `<span class="nieuw">${a.nieuw} nieuw</span>` : ''}</span>
      <b>${esc(a.naam)}</b><small>${esc(telling(Array.from({ length: a.aantal }, (_, j) => ({ video: j < (a.videos || 0) }))))}${periode(a) ? ' · ' + esc(periode(a)) : ''}</small></button>`;
  }).join('');
  for (const b of $('#albums').querySelectorAll('.album')) b.addEventListener('click', () => kies(b.dataset.id));
}

// ---------- Eén album ----------
async function tekenAlbum() {
  $('#albums').innerHTML = '';
  $('#titel').textContent = album.naam;
  $('#terug').textContent = '← Albums';
  $('#balk').hidden = !beheer;
  $('#nieuwAlbum').hidden = true;
  for (const id of ['#toevoegen', '#hernoem', '#albumWeg']) $(id).hidden = !beheer;
  const { data, error } = await sb.rpc('fotoalbum_fotos', { p_album: album.id });
  if (error) { $('#melding').hidden = false; $('#melding').textContent = error.message; return; }
  fotos = data;
  // Album bekeken: de nieuwe foto's houden in dit rooster nog hun label, daarna zijn ze niet meer nieuw
  sb.rpc('fotoalbum_gezien', { p_album: album.id }).then(({ error }) => { if (!error) album.nieuw = 0; }, () => {});
  $('#melding').hidden = fotos.length > 0;
  $('#melding').textContent = beheer ? 'Nog leeg. Tik op "Media toevoegen" en kies foto\'s en video\'s van je telefoon.' : 'Dit album is nog leeg.';
  await tekenRooster();
}

// Het rooster: per maand een kopje ("December 2026"), met de naam van de foto eronder als die er is
async function tekenRooster() {
  const urls = await haalLinks(fotos.map(f => pad(album.id, f.id, true)));
  let html = '', huidig = null, blok = false;
  fotos.forEach((f, i) => {
    const d = f.genomen ? new Date(f.genomen) : null;
    const sleutel = d ? maandSleutel(d) : 'onbekend';
    if (sleutel !== huidig) {
      if (blok) html += '</div>';
      const n = fotos.filter(g => (g.genomen ? maandSleutel(new Date(g.genomen)) : 'onbekend') === sleutel);
      html += `<h2 class="maand">${d ? esc(hoofd(maandFmt.format(d))) : 'Zonder datum'} <small>${esc(telling(n))}</small></h2><div class="rooster">`;
      huidig = sleutel; blok = true;
    }
    html += `<button data-i="${i}"><img src="${esc(urls[i])}" alt="${esc(f.naam || '')}" loading="lazy">${f.video ? `<span class="speel">▶${f.duur != null ? ' ' + esc(duurTekst(f.duur)) : ''}</span>` : ''}${album.omslag_gekozen && album.omslag === f.id ? '<span class="ster">⭐</span>' : ''}${f.nieuw ? '<span class="nieuw">nieuw</span>' : ''}${f.naam ? `<span class="onderschrift">${esc(f.naam)}</span>` : ''}</button>`;
  });
  if (blok) html += '</div>';
  $('#fotos').innerHTML = html;
  for (const b of $('#fotos').querySelectorAll('button')) b.addEventListener('click', () => open(+b.dataset.i));
}

// Het gekozen album staat in het adres (#a=...), zodat de terugknop werkt
const albumUitAdres = () => location.hash.startsWith('#a=') ? location.hash.slice(3).split('&')[0] : null;
function kies(id) {
  if (id) history.pushState(null, '', '#a=' + id);
  else if (albumUitAdres()) { history.back(); return; }
  teken();
  scrollTo(0, 0);
}
async function teken() {
  sluitKijker(true);
  const id = albumUitAdres();
  album = albums.find(a => a.id === id) || null;
  try { album ? await tekenAlbum() : await tekenAlbums(); }
  catch (e) { $('#melding').hidden = false; $('#melding').textContent = 'Laden mislukt: ' + e.message; }
}
addEventListener('popstate', () => {
  if (location.hash.endsWith('&f')) return;
  if (!$('#kijker').hidden && albumUitAdres() === album?.id) sluitKijker(true); // terug uit de grote foto
  else teken();
});
$('#terug').addEventListener('click', e => { if (album) { e.preventDefault(); kies(null); } });

// ---------- Beheer: albums ----------
$('#nieuwAlbum').addEventListener('click', async () => {
  const naam = prompt('Naam van het nieuwe album, bijv. "Zomer 2026"');
  if (!naam?.trim()) return;
  const { data: id, error } = await sb.rpc('fotoalbum_album_maak', { p_naam: naam });
  if (error) { alert(error.message); return; }
  await laadAlbums();
  kies(id);
});
$('#hernoem').addEventListener('click', async () => {
  const naam = prompt('Nieuwe naam van het album', album.naam);
  if (!naam?.trim() || naam === album.naam) return;
  const { error } = await sb.rpc('fotoalbum_album_naam', { p_album: album.id, p_naam: naam });
  if (error) { alert(error.message); return; }
  album.naam = naam.trim();
  $('#titel').textContent = album.naam;
});
$('#albumWeg').addEventListener('click', async () => {
  if (!confirm(`Album "${album.naam}" met ${telling(fotos)} verwijderen? Dit kan niet ongedaan worden.`)) return;
  const id = album.id;
  const { data: ids, error } = await sb.rpc('fotoalbum_album_weg', { p_album: id });
  if (error) { alert(error.message); return; }
  await verwijderBestanden(ids.flatMap(f => allePaden(id, f)));
  await laadAlbums();
  kies(null);
});
async function verwijderBestanden(paden) {
  for (let i = 0; i < paden.length; i += 100) await sb.storage.from(BUCKET).remove(paden.slice(i, i + 100)).catch(() => {});
}

// ---------- Uploaden: verkleinen op het toestel ----------
function laadBeeld(file) {
  return new Promise((ok, fout) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => ok({ img, klaar: () => URL.revokeObjectURL(url) });
    img.onerror = () => { URL.revokeObjectURL(url); fout(new Error('Kan deze foto niet openen')); };
    img.src = url;
  });
}
function verklein(img, max, kwaliteit) {
  const bw = img.naturalWidth || img.videoWidth || img.width, bh = img.naturalHeight || img.videoHeight || img.height;
  const s = Math.min(1, max / Math.max(bw, bh));
  const w = Math.round(bw * s), h = Math.round(bh * s);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, 0, 0, w, h); // de browser draait de foto al goed (EXIF-oriëntatie)
  return new Promise((ok, fout) => c.toBlob(b => b ? ok({ blob: b, w, h }) : fout(new Error('Verkleinen mislukt')), 'image/jpeg', kwaliteit));
}

// Datum waarop de foto gemaakt is (EXIF DateTimeOriginal), of null
async function fotoDatum(file) {
  try {
    const v = new DataView(await file.slice(0, 256 * 1024).arrayBuffer());
    if (v.getUint16(0) !== 0xFFD8) return null;
    let o = 2;
    while (o + 4 < v.byteLength) {
      const m = v.getUint16(o), len = v.getUint16(o + 2);
      if (m === 0xFFE1 && v.getUint32(o + 4) === 0x45786966) { // "Exif"
        const t = o + 10, le = v.getUint16(t) === 0x4949;
        const u16 = p => v.getUint16(t + p, le), u32 = p => v.getUint32(t + p, le);
        const zoek = (ifd, tag) => { const n = u16(ifd); for (let i = 0; i < n; i++) { const e = ifd + 2 + i * 12; if (u16(e) === tag) return e; } return null; };
        const exifPtr = zoek(u32(4), 0x8769);
        const e = exifPtr != null ? zoek(u32(exifPtr + 8), 0x9003) : null;
        if (e == null) return null;
        const s = String.fromCharCode(...new Uint8Array(v.buffer, t + u32(e + 8), 19));
        const d = s.match(/^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)$/);
        return d ? new Date(+d[1], d[2] - 1, +d[3], +d[4], +d[5], +d[6]).toISOString() : null;
      }
      if ((m & 0xFF00) !== 0xFF00 || m === 0xFFDA) return null;
      o += 2 + len;
    }
  } catch {}
  return null;
}

// ---------- Video's: eerste beeld als voorbeeld, het bestand zelf gaat ongewijzigd mee ----------
const isVideo = file => /^video\//.test(file.type) || /\.(mp4|mov|m4v|webm)$/i.test(file.name);
function videoExt(file) {
  if (file.type === 'video/quicktime' || /\.mov$/i.test(file.name)) return 'mov';
  if (file.type === 'video/webm' || /\.webm$/i.test(file.name)) return 'webm';
  return 'mp4';
}
// Geeft { beeld (canvas), w, h, duur } of null als deze browser de video niet kan openen
function videoBeeld(file) {
  return new Promise(ok => {
    const v = document.createElement('video');
    const url = URL.createObjectURL(file);
    let klaar = false;
    const einde = r => { if (klaar) return; klaar = true; clearTimeout(t); v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); ok(r); };
    const t = setTimeout(() => einde(null), 15000);
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.onerror = () => einde(null);
    v.onloadedmetadata = () => { v.currentTime = Math.min(0.5, (v.duration || 1) / 4); };
    v.onseeked = () => {
      try {
        if (!v.videoWidth) return einde(null);
        const c = document.createElement('canvas');
        c.width = v.videoWidth; c.height = v.videoHeight;
        c.getContext('2d').drawImage(v, 0, 0);
        einde({ beeld: c, w: v.videoWidth, h: v.videoHeight, duur: isFinite(v.duration) ? Math.round(v.duration) : null });
      } catch { einde(null); }
    };
    v.src = url;
  });
}
// Neutraal voorbeeldplaatje als het eerste beeld niet te maken is
function leegBeeld() {
  const c = document.createElement('canvas');
  c.width = 640; c.height = 360;
  const g = c.getContext('2d');
  g.fillStyle = '#1f4e79'; g.fillRect(0, 0, 640, 360);
  g.fillStyle = '#fff'; g.font = '120px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('▶', 320, 190);
  return { beeld: c, w: 640, h: 360, duur: null };
}

// Video op het toestel kleiner maken (720p, H.264 in mp4) met Mediabunny en de WebCodecs van de browser.
// Geeft een nieuw File, of null als het niet lukt of niet kleiner wordt. Mediabunny wordt pas geladen als het nodig is.
async function verkleinVideo(file, stap) {
  if (!('VideoEncoder' in window)) return null;
  try {
    const mb = await import(MEDIABUNNY);
    const input = new mb.Input({ source: new mb.BlobSource(file), formats: mb.ALL_FORMATS });
    const spoor = await input.getPrimaryVideoTrack();
    if (!spoor) return null;
    const liggend = spoor.displayWidth >= spoor.displayHeight;
    const kant = Math.min(VIDEO_MAX_KANT, Math.max(spoor.displayWidth, spoor.displayHeight));
    const even = n => Math.round(n / 2) * 2;
    const target = new mb.BufferTarget();
    const output = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: 'in-memory' }), target });
    const conversion = await mb.Conversion.init({
      input, output,
      video: { ...(liggend ? { width: even(kant) } : { height: even(kant) }), codec: 'avc', bitrate: 2_500_000, forceTranscode: true },
      // geluid: overnemen zoals het is (AAC van de iPhone past in mp4), anders opnieuw coderen
    });
    // nooit een video zonder geluid opslaan: lukt het geluid niet, dan het origineel gebruiken
    if (!conversion.isValid || conversion.discardedTracks.some(d => d.track.type === 'audio' && d.reason !== 'max_track_count_of_type_reached')) {
      console.warn('Video verkleinen overgeslagen', conversion.discardedTracks.map(d => d.track.type + ': ' + d.reason));
      return null;
    }
    conversion.onProgress = p => stap?.(`Video kleiner maken: ${Math.round(p * 100)}%… Laat deze pagina open.`);
    await conversion.execute();
    if (!target.buffer || target.buffer.byteLength >= file.size) return null;
    return new File([target.buffer], file.name.replace(/\.[^.]+$/, '') + '.mp4', { type: 'video/mp4', lastModified: file.lastModified });
  } catch (e) {
    console.warn('Video verkleinen mislukt', e);
    return null;
  }
}

async function uploadVideo(origineel, albumId, stap) {
  let file = origineel;
  if (file.size > VERKLEIN_VANAF) file = await verkleinVideo(origineel, stap) || origineel;
  if (file.size > MAX_VIDEO) throw new Error(`te groot (${Math.round(file.size / 1048576)} MB, max 50 MB) en kleiner maken lukte niet op dit toestel. Kort de video in met Wijzig in de Foto's-app`);
  stap?.('Video uploaden… Laat deze pagina open.');
  const ext = videoExt(file);
  const b = await videoBeeld(origineel) || leegBeeld();
  const groot = await verklein(b.beeld, GROOT, 0.82);
  const klein = await verklein(b.beeld, KLEIN, 0.75);
  const id = crypto.randomUUID();
  const paden = allePaden(albumId, id, ext);
  const opslag = sb.storage.from(BUCKET);
  try {
    const v = await opslag.upload(`${albumId}/${id}.${ext}`, file, { contentType: VIDEO_TYPE[ext], cacheControl: '31536000' });
    if (v.error) throw v.error;
    const a = await opslag.upload(pad(albumId, id, false), groot.blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
    if (a.error) throw a.error;
    const k = await opslag.upload(pad(albumId, id, true), klein.blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
    if (k.error) throw k.error;
    const datum = file.lastModified ? new Date(file.lastModified).toISOString() : null;
    const { error } = await sb.rpc('fotoalbum_foto_erbij', { p_album: albumId, p_id: id, p_breed: b.w, p_hoog: b.h, p_genomen: datum, p_video: ext, p_duur: b.duur });
    if (error) throw error;
  } catch (e) { await verwijderBestanden(paden); throw e; }
}

async function uploadEen(file, albumId, stap) {
  if (isVideo(file)) return uploadVideo(file, albumId, stap);
  const datum = await fotoDatum(file) || (file.lastModified ? new Date(file.lastModified).toISOString() : null);
  const { img, klaar } = await laadBeeld(file);
  try {
    const groot = await verklein(img, GROOT, 0.82);
    const klein = await verklein(img, KLEIN, 0.75);
    const id = crypto.randomUUID();
    const opslag = sb.storage.from(BUCKET);
    const a = await opslag.upload(pad(albumId, id, false), groot.blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
    if (a.error) throw a.error;
    const b = await opslag.upload(pad(albumId, id, true), klein.blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
    if (b.error) { await verwijderBestanden([pad(albumId, id, false)]); throw b.error; }
    const { error } = await sb.rpc('fotoalbum_foto_erbij', { p_album: albumId, p_id: id, p_breed: groot.w, p_hoog: groot.h, p_genomen: datum });
    if (error) { await verwijderBestanden([pad(albumId, id, false), pad(albumId, id, true)]); throw error; }
  } finally { klaar(); }
}

$('#kiezer').addEventListener('change', async e => {
  const files = [...e.target.files];
  e.target.value = '';
  if (!files.length || !album || bezig) return;
  bezig = true;
  const albumId = album.id, v = $('#voortgang');
  v.hidden = false;
  let goed = 0; const mis = [];
  for (let i = 0; i < files.length; i++) {
    const kop = `${i + 1} van ${files.length}: `;
    v.textContent = `Bezig met uploaden: ${i + 1} van ${files.length}… Laat deze pagina open.`;
    try { await uploadEen(files[i], albumId, t => { v.textContent = kop + t; }); goed++; }
    catch (err) { mis.push(`${files[i].name}: ${err.message}`); }
  }
  bezig = false;
  v.textContent = `${goed} ${goed === 1 ? 'bestand' : 'bestanden'} toegevoegd ✓` + (mis.length ? ` · ${mis.length} mislukt (${mis.join('; ')})` : '');
  setTimeout(() => { if (!bezig) v.hidden = true; }, mis.length ? 15000 : 5000);
  await laadAlbums();
  if (album?.id === albumId) { album = albums.find(a => a.id === albumId); await tekenAlbum(); }
});
addEventListener('beforeunload', e => { if (bezig) e.preventDefault(); });

// ---------- Foto groot bekijken (vegen of pijltjes) ----------
let nu = 0;
async function toon(i) {
  nu = (i + fotos.length) % fotos.length;
  const f = fotos[nu];
  $('#teller').textContent = `${nu + 1} / ${fotos.length}`;
  $('#datum').innerHTML = (f.naam ? `<b>${esc(f.naam)}</b>` : '') + (f.genomen ? `<span>${esc(datumFmt.format(new Date(f.genomen)))}</span>` : '');
  const isOmslag = album.omslag_gekozen && album.omslag === f.id;
  $('#omslag').textContent = isOmslag ? '★' : '☆';
  $('#omslag').classList.toggle('aan', isOmslag);
  const film = $('#film'), el = $('#groot');
  if (f.video) {
    const [groot, bestand] = await haalLinks([pad(album.id, f.id, false), videoPad(album.id, f)]);
    if (fotos[nu] !== f) return;
    el.hidden = true; el.removeAttribute('src');
    film.hidden = false;
    film.poster = groot;
    if (film.dataset.id !== f.id) { film.dataset.id = f.id; film.src = bestand; }
    return;
  }
  film.pause(); film.hidden = true; film.removeAttribute('src'); film.dataset.id = ''; film.load();
  el.hidden = false;
  const [klein, groot] = await haalLinks([pad(album.id, f.id, true), pad(album.id, f.id, false)]);
  el.src = klein; // eerst het kleine plaatje, dan het scherpe
  const scherp = new Image();
  scherp.onload = () => { if (fotos[nu] === f) el.src = groot; };
  scherp.src = groot;
  klaarzettenVoorDelen(f, groot);
  // alvast de volgende klaarzetten
  const n = fotos[(nu + 1) % fotos.length];
  if (n) haalLinks([pad(album.id, n.id, false)]).then(([u]) => { new Image().src = u; }).catch(() => {});
}
function open(i) {
  $('#kijker').hidden = false;
  $('#fotoWeg').hidden = !beheer;
  $('#omslag').hidden = !beheer;
  $('#fotoInfo').hidden = !beheer;
  document.body.style.overflow = 'hidden';
  history.pushState(null, '', location.hash + '&f');
  toon(i);
}
function sluitKijker(stil) {
  if ($('#kijker').hidden) return;
  $('#kijker').hidden = true;
  $('#infoVak').hidden = true;
  $('#groot').removeAttribute('src');
  const film = $('#film');
  film.pause(); film.removeAttribute('src'); film.dataset.id = ''; film.load();
  document.body.style.overflow = '';
  if (!stil && location.hash.endsWith('&f')) history.back();
}
$('#dicht').addEventListener('click', () => sluitKijker());
$('#vorige').addEventListener('click', () => toon(nu - 1));
$('#volgende').addEventListener('click', () => toon(nu + 1));
addEventListener('keydown', e => {
  if ($('#kijker').hidden || !$('#infoVak').hidden) return;
  if (e.key === 'ArrowLeft') toon(nu - 1);
  else if (e.key === 'ArrowRight') toon(nu + 1);
  else if (e.key === 'Escape') sluitKijker();
});
let veegX = null, veegY = null;
$('#beeld').addEventListener('touchstart', e => { if (e.touches.length === 1) { veegX = e.touches[0].clientX; veegY = e.touches[0].clientY; } else veegX = null; }, { passive: true });
$('#beeld').addEventListener('touchend', e => {
  if (veegX == null) return;
  const dx = e.changedTouches[0].clientX - veegX, dy = e.changedTouches[0].clientY - veegY;
  veegX = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) toon(nu + (dx < 0 ? 1 : -1));
  else if (dy > 100 && Math.abs(dy) > Math.abs(dx)) sluitKijker();
});
$('#fotoWeg').addEventListener('click', async () => {
  const f = fotos[nu];
  if (!confirm(f.video ? 'Deze video verwijderen?' : 'Deze foto verwijderen?')) return;
  const { error } = await sb.rpc('fotoalbum_foto_weg', { p_id: f.id });
  if (error) { alert(error.message); return; }
  await verwijderBestanden(allePaden(album.id, f.id, f.video || null));
  fotos.splice(nu, 1);
  if (!fotos.length) { sluitKijker(); await laadAlbums(); album = albums.find(a => a.id === album.id); await tekenAlbum(); return; }
  toon(nu);
  laadAlbums().then(() => { album = albums.find(a => a.id === album.id) || album; tekenAlbumStil(); });
});
// ---------- Naam en maand van een foto ----------
$('#fotoInfo').addEventListener('click', () => {
  const f = fotos[nu];
  const d = f.genomen ? new Date(f.genomen) : new Date();
  $('#infoNaam').value = f.naam || '';
  $('#infoMaand').value = maandSleutel(d);
  $('#infoVak').hidden = false;
});
$('#infoTerug').addEventListener('click', () => { $('#infoVak').hidden = true; });
$('#infoVak').addEventListener('submit', async e => {
  e.preventDefault();
  const f = fotos[nu];
  const naam = $('#infoNaam').value.trim();
  const oud = f.genomen ? new Date(f.genomen) : null;
  let genomen = oud;
  const m = $('#infoMaand').value.match(/^(\d{4})-(\d\d)$/);
  if (m && (!oud || maandSleutel(oud) !== m[0])) {
    // andere maand gekozen: de dag doet er niet toe, we houden de dag als die bestaat (anders de laatste van de maand)
    const laatste = new Date(+m[1], +m[2], 0).getDate();
    genomen = new Date(+m[1], m[2] - 1, Math.min(oud ? oud.getDate() : 15, laatste), 12);
    if (genomen > new Date()) genomen = new Date();
  }
  const knop = $('#infoOpslaan');
  knop.disabled = true;
  const { error } = await sb.rpc('fotoalbum_foto_info', { p_id: f.id, p_naam: naam, p_genomen: genomen ? genomen.toISOString() : null });
  knop.disabled = false;
  if (error) { meld(error.message); return; }
  f.naam = naam || null;
  if (genomen) f.genomen = genomen.toISOString();
  fotos.sort((a, b) => new Date(a.genomen || 0) - new Date(b.genomen || 0));
  $('#infoVak').hidden = true;
  toon(fotos.indexOf(f));
  tekenRooster();
  laadAlbums().then(() => { album = albums.find(a => a.id === album.id) || album; }).catch(() => {});
  meld('Opgeslagen ✓');
});

// ---------- Omslagfoto kiezen ----------
$('#omslag').addEventListener('click', async () => {
  const f = fotos[nu];
  const weg = album.omslag_gekozen && album.omslag === f.id; // nog eens tikken = weer automatisch
  const { error } = await sb.rpc('fotoalbum_omslag', { p_album: album.id, p_foto: weg ? null : f.id });
  if (error) { meld(error.message); return; }
  await laadAlbums();
  album = albums.find(a => a.id === album.id) || album;
  toon(nu);
  tekenAlbumStil();
  meld(weg ? 'Omslag weer automatisch (nieuwste foto)' : 'Dit is nu de omslagfoto ⭐');
});

// ---------- Delen (WhatsApp, Berichten, Mail, opslaan in Foto's...) ----------
// De foto wordt alvast opgehaald zodra hij groot in beeld staat: de iPhone wil dat het deelvenster
// direct na de tik opent, zonder wachten.
let deel = null; // { id, file }
async function klaarzettenVoorDelen(f, url) {
  if (deel?.id === f.id && (deel.file || deel.bezig)) return;
  deel = { id: f.id, file: null, bezig: true };
  const mijn = deel;
  try {
    const blob = await (await fetch(url)).blob();
    const d = f.genomen ? new Date(f.genomen) : new Date();
    const ext = f.video || 'jpg';
    const naam = `${f.video ? 'video' : 'foto'}-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.${ext}`;
    if (deel === mijn) deel.file = new File([blob], naam, { type: f.video ? VIDEO_TYPE[ext] : 'image/jpeg' });
  } catch {}
  mijn.bezig = false;
}
function meld(tekst) {
  const m = $('#kijkMelding');
  m.textContent = tekst; m.hidden = false;
  clearTimeout(meld.t); meld.t = setTimeout(() => { m.hidden = true; }, 2500);
}
$('#delen').addEventListener('click', async () => {
  const f = fotos[nu];
  if (deel?.id !== f.id || !deel.file) {
    meld(f.video ? 'Even geduld, de video wordt opgehaald…' : 'Even geduld, de foto wordt nog geladen…');
    const [groot] = await haalLinks([f.video ? videoPad(album.id, f) : pad(album.id, f.id, false)]);
    if (deel?.id === f.id) deel.bezig = false;
    await klaarzettenVoorDelen(f, groot);
    if (!deel?.file) { meld('Delen lukt nu niet, probeer het nog eens'); return; }
    meld('Klaar, tik nog een keer op 📤');
    return;
  }
  const file = deel.file;
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); }
    catch (e) { if (e.name !== 'AbortError') meld('Delen lukte niet: ' + e.message); }
    return;
  }
  // Geen deelknop in deze browser (bijv. op een computer): dan downloaden
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = file.name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  meld(f.video ? 'Video gedownload' : 'Foto gedownload');
});

// Het rooster achter de kijker bijwerken zonder te knipperen
async function tekenAlbumStil() {
  await tekenRooster();
}

try { await laadAlbums(); } catch (e) {
  $('#melding').textContent = /fotoalbum_albums/.test(e.message) ? 'Het fotoalbum staat nog niet in de database (supabase/fotoalbum.sql).' : 'Laden mislukt: ' + e.message;
}
teken();
