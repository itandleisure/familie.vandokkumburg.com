// Gedeelde inlog voor alle apps onder vandokkumburg.com.
// Gebruik in een andere app (leren, games, gezin):
//   import { sb, eisToegang } from 'https://familie.vandokkumburg.com/sessie.js';
//   const ik = await eisToegang('leren');   // stuurt naar de inlogpagina als het niet mag
// De Supabase-sessie staat in een cookie op .vandokkumburg.com, zodat je één keer inlogt.
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm';

export const SUPABASE_URL = 'https://zopnuwnwceislikkvvsv.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_TfAtjPgAPcGi2t8iAHTUOQ_VfW_KHHW';
export const PORTAAL = 'https://familie.vandokkumburg.com/';

export const APPS = [
  { id: 'gezin', naam: 'Gezin', uitleg: 'Notities, taken, nummers en meer', icoon: '🏡', url: 'https://familie.vandokkumburg.com/gezin/' },
  { id: 'eten', naam: 'Eten', uitleg: 'Weekmenu, gezond, boodschappen en recepten', icoon: '🍽️', url: 'https://familie.vandokkumburg.com/eten/' },
  { id: 'games', naam: 'Games', uitleg: 'Spelletjes en highscores', icoon: '🎮', url: 'https://familie.vandokkumburg.com/games/' },
  { id: 'leren', naam: 'Leren', uitleg: 'Lezen en Spaans oefenen', icoon: '📚', url: 'https://familie.vandokkumburg.com/leren/' },
  { id: 'luisteren', naam: 'Luisterboeken', uitleg: 'Voorgelezen door papa en mama', icoon: '🎧', url: 'https://familie.vandokkumburg.com/gezin/luisteren/' },
  { id: 'filmpjes', naam: 'Filmpjes', uitleg: 'Kijken naar goedgekeurde kanalen', icoon: '📺', url: 'https://familie.vandokkumburg.com/filmpjes/' },
  { id: 'fotoalbum', naam: 'Fotoalbum', uitleg: 'Onze foto\'s, alleen voor de familie', icoon: '📷', url: 'https://familie.vandokkumburg.com/fotoalbum/' },
  { id: 'uitjeskaart', naam: 'Uitjeskaart', uitleg: 'Speeltuinen, zwembaden, restaurants en meer op de kaart, met foto\'s en tips', icoon: '🗺️', url: 'https://familie.vandokkumburg.com/uitjeskaart/' },
  { id: 'klusjes', naam: 'Klusjes', uitleg: 'Klusjes doen, zakgeld en speeltijd verdienen', icoon: '🧹', url: 'https://familie.vandokkumburg.com/klusjes/' },
  { id: 'systemisch', naam: 'Innerlijke reis', uitleg: 'Familieopstellingen en systemisch werk: inzicht, reflectie, oefeningen en links', icoon: '🌱', url: 'https://familie.vandokkumburg.com/systemisch/' },
  { id: 'meditatie', naam: 'Meditatie', uitleg: 'Ingesproken meditaties, ook om bij in slaap te vallen', icoon: '🧘', url: 'https://familie.vandokkumburg.com/meditatie/' },
];

const host = location.hostname;
const DOMEIN = host === 'vandokkumburg.com' || host.endsWith('.vandokkumburg.com') ? '; domain=.vandokkumburg.com' : '';
const VEILIG = location.protocol === 'https:' ? '; secure' : '';
const STUK = 3000; // tekens per cookie, ruim onder de grens van 4 kB
const JAAR = 60 * 60 * 24 * 365;

function leesCookie(naam) {
  const m = document.cookie.split('; ').find(c => c.startsWith(naam + '='));
  return m ? m.slice(naam.length + 1) : null;
}
function zetCookie(naam, waarde, maxAge) {
  document.cookie = `${naam}=${waarde}; path=/; max-age=${maxAge}; samesite=lax${DOMEIN}${VEILIG}`;
}

// Opslag voor supabase-js: de sessie verdeeld over een paar cookies (naam.0, naam.1, ...)
export const cookieOpslag = {
  getItem(key) {
    const n = parseInt(leesCookie(key + '.n') || '0', 10);
    if (!n) return null;
    let s = '';
    for (let i = 0; i < n; i++) { const d = leesCookie(`${key}.${i}`); if (d == null) return null; s += d; }
    try { return decodeURIComponent(s); } catch { return null; }
  },
  setItem(key, value) {
    const enc = encodeURIComponent(value);
    const oud = parseInt(leesCookie(key + '.n') || '0', 10);
    const n = Math.ceil(enc.length / STUK);
    for (let i = 0; i < n; i++) zetCookie(`${key}.${i}`, enc.slice(i * STUK, (i + 1) * STUK), JAAR);
    for (let i = n; i < oud; i++) zetCookie(`${key}.${i}`, '', 0);
    zetCookie(key + '.n', String(n), JAAR);
  },
  removeItem(key) {
    const n = parseInt(leesCookie(key + '.n') || '0', 10);
    for (let i = 0; i < n; i++) zetCookie(`${key}.${i}`, '', 0);
    zetCookie(key + '.n', '', 0);
  },
};

export const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { storage: cookieOpslag, storageKey: 'vdk-auth', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});

// Zonder internet: hoogstens ca. 6 s wachten, dan een fout (supabase-js blijft offline anders tot 30 s proberen)
const GEEN_NET = 'Geen internet';
function metTijd(p, ms = 6000) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return Promise.reject(new Error(GEEN_NET));
  return Promise.race([p, new Promise((_, nee) => setTimeout(() => nee(new Error(GEEN_NET)), ms))]);
}

// { naam, rol, apps: [...] } of null als je niet bent ingelogd.
// Gooit een fout als er geen internet is, zodat je kunt terugvallen op offlineToegang().
export async function mijnToegang() {
  const { data: { session }, error: sesFout } = await metTijd(sb.auth.getSession());
  if (!session) {
    // Verlopen token en geen verbinding om te verversen: dat is geen uitloggen
    if (sesFout && opgeslagenId()) throw new Error(GEEN_NET);
    return null;
  }
  const { data, error } = await metTijd(sb.rpc('mijn_toegang'));
  if (error) throw error;
  const ik = { ...(data || { naam: null, rol: null, apps: [] }), email: session.user.email, id: session.user.id };
  try { localStorage.setItem('vdk-toegang', JSON.stringify({ id: ik.id, apps: ik.apps, naam: ik.naam, rol: ik.rol, email: ik.email })); } catch {}
  return ik;
}

// Gebruikers-id uit de bewaarde sessiecookie, ook als het token verlopen is (dan kan supabase-js offline niets)
function opgeslagenId() {
  try { return JSON.parse(cookieOpslag.getItem('vdk-auth') || 'null')?.user?.id || null; } catch { return null; }
}

// Laatst bekende toegang op dit apparaat, voor als er geen internet is. null als je hier nooit bent ingelogd.
export function offlineToegang() {
  const id = opgeslagenId();
  let oud = null;
  try { oud = JSON.parse(localStorage.getItem('vdk-toegang') || 'null'); } catch {}
  return id && oud && oud.id === id ? { ...oud, apps: oud.apps || [], offline: true } : null;
}

// Voor de apps: niet ingelogd of geen recht? Dan naar het portaal (en daarna terug).
// Zonder internet geldt de laatst bekende toegang op dit apparaat, zodat spellen offline blijven werken.
export async function eisToegang(app) {
  let ik = null;
  try { ik = await mijnToegang(); }
  catch (e) {
    const oud = offlineToegang();
    if (oud && oud.apps.includes(app)) return oud;
  }
  if (ik && ik.apps.includes(app)) return ik;
  location.href = PORTAAL + '?terug=' + encodeURIComponent(location.href) + (ik ? '&geen=' + app : '');
  return new Promise(() => {}); // wacht op de doorverwijzing
}

// Zet dit bovenaan een app: verbergt de pagina tot de toegang is gecontroleerd.
export async function poort(app) {
  const ik = await eisToegang(app);
  document.documentElement.classList.add('vdk-ok');
  window.vdkIk = ik;
  window.vdkSb = sb;
  window.dispatchEvent(new CustomEvent('vdk-ingelogd', { detail: ik }));
  return ik;
}

export async function uitloggen() {
  if (meekijkInfo()) return stopMeekijken(); // nooit het kind zelf uitloggen
  await sb.auth.signOut();
  location.href = PORTAAL;
}

// ---------- Meekijken als een kind (troubleshooting voor ouders) ----------
// De ouder krijgt tijdelijk de inlog van het kind, dus alles (tegels, apps, speeltijd) is precies
// wat het kind ziet. De eigen sessie van de ouder staat zolang apart in cookie vdk-meekijk.
// Onderin elke app die sessie.js gebruikt staat dan een balk met "Terug naar <ouder>".
const MEEKIJK = 'vdk-meekijk';

// { als, ouder } als je nu meekijkt, anders null
export function meekijkInfo() {
  try { const m = JSON.parse(cookieOpslag.getItem(MEEKIJK) || 'null'); return m && m.terug ? { als: m.als, ouder: m.ouder } : null; } catch { return null; }
}

export async function kijkMeeAls(userId) {
  if (meekijkInfo()) throw new Error('Je kijkt al mee. Ga eerst terug naar je eigen account.');
  const { data: { session } } = await sb.auth.getSession();
  if (!session) throw new Error('Niet ingelogd');
  const ik = await mijnToegang();
  const r = await fetch(SUPABASE_URL + '/functions/v1/meekijken', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: 'Bearer ' + session.access_token },
    body: JSON.stringify({ user_id: userId }),
  });
  const res = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(res.fout || 'Meekijken lukte niet');
  // Eerst de eigen sessie veilig wegzetten, dan pas wisselen
  cookieOpslag.setItem(MEEKIJK, JSON.stringify({
    terug: { access_token: session.access_token, refresh_token: session.refresh_token },
    ouder: ik.naam || ik.email, als: res.naam,
  }));
  const { error } = await sb.auth.verifyOtp({ token_hash: res.token_hash, type: 'magiclink' });
  if (error) {
    cookieOpslag.removeItem(MEEKIJK);
    await sb.auth.setSession({ access_token: session.access_token, refresh_token: session.refresh_token }).catch(() => {});
    throw new Error('Meekijken lukte niet: ' + error.message);
  }
  location.href = PORTAAL;
}

export async function stopMeekijken() {
  let m = null;
  try { m = JSON.parse(cookieOpslag.getItem(MEEKIJK) || 'null'); } catch {}
  // Alleen deze meekijk-sessie beëindigen; het kind blijft op zijn eigen tablet ingelogd.
  await sb.auth.signOut({ scope: 'local' }).catch(() => {});
  cookieOpslag.removeItem(MEEKIJK);
  if (m?.terug) {
    const { error } = await sb.auth.setSession(m.terug);
    if (error) console.warn('Terugzetten mislukt, opnieuw inloggen', error);
  }
  try { localStorage.removeItem('vdk-toegang'); } catch {}
  location.href = PORTAAL + (m?.terug ? '#beheer' : '');
}

// De balk onderin, op elke pagina die sessie.js laadt
function toonMeekijkBalk() {
  const m = meekijkInfo();
  if (!m || document.getElementById('vdk-meekijkbalk')) return;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const balk = document.createElement('div');
  balk.id = 'vdk-meekijkbalk';
  balk.setAttribute('role', 'status');
  balk.style.cssText = 'position:fixed;left:0;right:0;margin:0 auto;width:max-content;bottom:calc(10px + env(safe-area-inset-bottom));z-index:2147483647;'
    + 'display:flex;align-items:center;gap:10px;padding:6px 8px 8px 14px;border-radius:999px;background:#7c2d12;color:#fff;'
    + 'font:600 15px/1.2 system-ui,-apple-system,sans-serif;box-shadow:0 4px 16px #0004;visibility:visible;max-width:calc(100vw - 20px)';
  balk.innerHTML = `<span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">👀 Je kijkt mee als <b>${esc(m.als)}</b></span>`
    + `<button type="button" style="font:inherit;border:0;border-radius:999px;padding:7px 12px;background:#fff;color:#7c2d12;cursor:pointer;white-space:nowrap">Terug naar ${esc(m.ouder)}</button>`;
  balk.querySelector('button').addEventListener('click', e => { e.target.disabled = true; e.target.textContent = 'Even…'; stopMeekijken(); });
  document.body.appendChild(balk);
}
if (typeof document !== 'undefined') {
  if (document.body) toonMeekijkBalk();
  else document.addEventListener('DOMContentLoaded', toonMeekijkBalk);
}
