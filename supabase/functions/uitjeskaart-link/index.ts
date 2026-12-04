// Uitjeskaart: een gedeelde Google Maps-link omzetten naar naam en locatie, zonder Google-API en zonder sleutel.
// Een korte link (maps.app.goo.gl/…) kan de browser zelf niet openklappen; deze functie volgt de doorverwijzing
// (zonder de Google-pagina zelf te laden) en leest naam en coördinaten uit het lange adres.
// verify_jwt uit; we controleren zelf met de inlog van de aanvrager (uitjeskaart_mag).
//   POST { url } -> { url, naam, adres, lat, lng }  (alles behalve url kan null zijn)
import { createClient } from 'npm:@supabase/supabase-js@2.45.4';

const TOEGESTAAN = /^https:\/\/([a-z0-9-]+\.)*vandokkumburg\.com$/;
const cors = (origin: string | null) => ({
  'Access-Control-Allow-Origin': origin && TOEGESTAAN.test(origin) ? origin : 'https://familie.vandokkumburg.com',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin',
});
const KOP = {
  'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  'Accept-Language': 'nl-NL,nl;q=0.9,es;q=0.8,en;q=0.7',
  'Cookie': 'SOCS=CAI; CONSENT=YES+1',
};
// Alleen links van Google Maps volgen
const GOOGLE = /^(maps\.app\.goo\.gl|goo\.gl|g\.co|(www\.|maps\.)?google\.[a-z.]{2,6})$/;

export function lees(adres: string) {
  const u = new URL(adres);
  const pad = decodeURIComponent(u.pathname.replace(/\+/g, ' '));
  let naam: string | null = pad.match(/\/maps\/place\/([^/]+)/)?.[1] ?? null;
  let lat: number | null = null, lng: number | null = null;
  const zet = (a: string, b: string) => { const x = +a, y = +b; if (Math.abs(x) <= 90 && Math.abs(y) <= 180) { lat = x; lng = y; } };
  const heel = decodeURIComponent(adres);
  const precies = heel.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);          // de plek zelf
  const q = u.searchParams.get('q') ?? u.searchParams.get('query') ?? u.searchParams.get('daddr') ?? '';
  const qll = q.match(/^\s*(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)\s*$/);
  const ll = (u.searchParams.get('ll') ?? '').match(/^(-?\d+\.\d+),(-?\d+\.\d+)$/);
  const beeld = pad.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);                // midden van het kaartbeeld
  if (precies) zet(precies[1], precies[2]);
  else if (qll) zet(qll[1], qll[2]);
  else if (ll) zet(ll[1], ll[2]);
  else if (beeld) zet(beeld[1], beeld[2]);
  if (!naam && q && !qll) naam = q.split(',')[0];
  if (naam && /^-?\d+\.\d+,\s*-?\d+\.\d+$/.test(naam)) naam = null;
  const adres = q && !qll ? q.trim().slice(0, 300) : null;   // "Naam, straat, plaats" om op te zoeken als er geen coördinaten in staan
  return { naam: naam ? naam.trim().slice(0, 120) : null, adres, lat, lng };
}

async function openklappen(start: string) {
  let url = new URL(start);
  for (let i = 0; i < 8; i++) {
    if (!GOOGLE.test(url.hostname)) {
      if (/^consent\.google\./.test(url.hostname) && url.searchParams.get('continue')) { url = new URL(url.searchParams.get('continue')!); continue; }
      throw new Error('Dat is geen Google Maps-link');
    }
    // Lang adres met naam of coördinaten? Dan zijn we er.
    if (/\/maps\/(place|search|dir)\//.test(url.pathname) || /[?&](q|query|ll|daddr)=/.test(url.search) || /@-?\d+\.\d+,/.test(url.pathname)) break;
    const r = await fetch(url, { headers: KOP, redirect: 'manual' });
    await r.body?.cancel();
    const loc = r.headers.get('location');
    if (r.status >= 300 && r.status < 400 && loc) { url = new URL(loc, url); continue; }
    break;
  }
  return url.toString();
}

Deno.serve(async (req) => {
  const h = { ...cors(req.headers.get('origin')), 'Content-Type': 'application/json' };
  if (req.method === 'OPTIONS') return new Response(null, { headers: h });
  const antwoord = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: h });
  try {
    const sb = createClient(Deno.env.get('SUPABASE_URL')!, req.headers.get('apikey') ?? Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } }, auth: { persistSession: false },
    });
    const { data: mag } = await sb.rpc('uitjeskaart_mag');
    if (mag !== true) return antwoord({ fout: 'Je hebt geen toegang tot de Uitjeskaart' }, 403);
    const { url } = await req.json().catch(() => ({}));
    const t = String(url ?? '').trim().match(/https?:\/\/\S+/)?.[0];   // ook als er tekst omheen staat ("Bekijk … op Google Maps: https://…")
    if (!t) return antwoord({ fout: 'Plak een link uit Google Maps' }, 400);
    const lang = await openklappen(t.replace(/^http:/, 'https:'));
    return antwoord({ url: lang, ...lees(lang) });
  } catch (e) {
    return antwoord({ fout: e instanceof Error ? e.message : String(e) }, 400);
  }
});
