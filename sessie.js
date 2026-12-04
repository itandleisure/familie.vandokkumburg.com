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
  { id: 'filmpjes', naam: 'Filmpjes', uitleg: 'Kijken naar goedgekeurde kanalen', icoon: '📺', url: 'https://familie.vandokkumburg.com/filmpjes/' },
  { id: 'fotoalbum', naam: 'Fotoalbum', uitleg: 'Onze foto\'s, alleen voor de familie', icoon: '📷', url: 'https://familie.vandokkumburg.com/fotoalbum/' },
  { id: 'uitjeskaart', naam: 'Uitjeskaart', uitleg: 'Speeltuinen, zwembaden, restaurants en meer op de kaart, met foto\'s en tips', icoon: '🗺️', url: 'https://familie.vandokkumburg.com/uitjeskaart/' },
  { id: 'klusjes', naam: 'Klusjes', uitleg: 'Klusjes doen, zakgeld en speeltijd verdienen', icoon: '🧹', url: 'https://familie.vandokkumburg.com/klusjes/' },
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

// { naam, rol, apps: [...] } of null als je niet bent ingelogd
export async function mijnToegang() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return null;
  const { data, error } = await sb.rpc('mijn_toegang');
  if (error) throw error;
  const ik = { ...(data || { naam: null, rol: null, apps: [] }), email: session.user.email, id: session.user.id };
  try { localStorage.setItem('vdk-toegang', JSON.stringify({ id: ik.id, apps: ik.apps, naam: ik.naam, rol: ik.rol })); } catch {}
  return ik;
}

// Voor de apps: niet ingelogd of geen recht? Dan naar het portaal (en daarna terug).
// Zonder internet geldt de laatst bekende toegang op dit apparaat, zodat spellen offline blijven werken.
export async function eisToegang(app) {
  let ik = null;
  try { ik = await mijnToegang(); }
  catch (e) {
    const { data: { session } } = await sb.auth.getSession().catch(() => ({ data: {} }));
    const oud = JSON.parse(localStorage.getItem('vdk-toegang') || 'null');
    if (session && oud && oud.id === session.user.id && oud.apps.includes(app)) return { ...oud, email: session.user.email, offline: true };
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
  await sb.auth.signOut();
  location.href = PORTAAL;
}
