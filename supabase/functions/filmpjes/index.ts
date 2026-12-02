// Filmpjes voor familie.vandokkumburg.com: haalt bij YouTube op wat de browser zelf niet mag ophalen.
// Zonder API-sleutel: kanaalpagina (naam, plaatje, kanaal-id), oEmbed (losse video) en de RSS-feed van een kanaal (nieuwste video's).
// verify_jwt uit; we controleren zelf via mijn_toegang / filmpjes_mijn met de inlog van de aanvrager.
//   { actie: 'zoek', invoer }  -> alleen ouders: { soort, yt_id, naam, kanaal, plaatje }
//   { actie: 'videos' }        -> { bronnen, videos: [{ id, titel, kanaal, bron_id, datum }] } voor wat jij mag zien
import { createClient } from 'npm:@supabase/supabase-js@2.45.4';

const TOEGESTAAN = /^https:\/\/([a-z0-9-]+\.)*vandokkumburg\.com$/;
const cors = (origin: string | null) => ({
  'Access-Control-Allow-Origin': origin && TOEGESTAAN.test(origin) ? origin : 'https://familie.vandokkumburg.com',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin',
});

const KOP = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
  'Accept-Language': 'nl-NL,nl;q=0.9,en;q=0.8',
  'Cookie': 'SOCS=CAI; CONSENT=YES+1', // geen cookie-toestemmingspagina
};
const KANAAL_ID = /^UC[A-Za-z0-9_-]{22}$/;
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

const ontsnap = (s: string) => s
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

class Fout extends Error {}

// Wat heeft de ouder geplakt? -> { video } | { kanaal } | { pagina }
function herken(invoer: string): { video?: string; kanaal?: string; pagina?: string } {
  let t = invoer.trim();
  if (!t) throw new Fout('Plak eerst een link of @naam');
  if (KANAAL_ID.test(t)) return { kanaal: t };
  if (/^@[^\s/?#]{2,100}$/.test(t)) return { pagina: 'https://www.youtube.com/@' + encodeURIComponent(t.slice(1)) };
  if (!/^https?:\/\//i.test(t) && /(youtube\.com|youtu\.be|youtubekids\.com)/i.test(t)) t = 'https://' + t;
  let u: URL;
  try { u = new URL(t); } catch {
    if (/^[\w.\-]{2,100}$/.test(t)) return { pagina: 'https://www.youtube.com/@' + t };
    throw new Fout('Dit herken ik niet. Plak de link van een YouTube-kanaal of -filmpje, of een @naam.');
  }
  const host = u.hostname.replace(/^(www|m|music)\./, '');
  const deel = u.pathname.split('/').filter(Boolean);
  if (host === 'youtu.be' && VIDEO_ID.test(deel[0] ?? '')) return { video: deel[0] };
  if (!/(^|\.)(youtube\.com|youtubekids\.com|youtube-nocookie\.com)$/.test(host)) throw new Fout('Dat is geen YouTube-link.');
  const v = u.searchParams.get('v');
  if (v && VIDEO_ID.test(v)) return { video: v };
  if (['shorts', 'embed', 'live', 'v'].includes(deel[0]) && VIDEO_ID.test(deel[1] ?? '')) return { video: deel[1] };
  if (deel[0] === 'channel' && KANAAL_ID.test(deel[1] ?? '')) return { kanaal: deel[1] };
  if (deel[0]?.startsWith('@')) return { pagina: 'https://www.youtube.com/' + deel[0] };
  if ((deel[0] === 'c' || deel[0] === 'user') && deel[1]) return { pagina: `https://www.youtube.com/${deel[0]}/${deel[1]}` };
  if (deel.length === 1 && !['watch', 'feed', 'results', 'playlist'].includes(deel[0])) return { pagina: 'https://www.youtube.com/' + deel[0] };
  throw new Fout('Dit herken ik niet. Plak de link van een kanaal (bijv. youtube.com/@naam) of van één filmpje.');
}

async function haal(url: string) {
  const r = await fetch(url, { headers: KOP, redirect: 'follow' });
  return { ok: r.ok, status: r.status, tekst: await r.text() };
}

async function kanaalPagina(url: string) {
  const { ok, tekst } = await haal(url);
  if (!ok) return null;
  const id = tekst.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/channel\/(UC[A-Za-z0-9_-]{22})"/)?.[1]
    ?? tekst.match(/<meta itemprop="identifier" content="(UC[A-Za-z0-9_-]{22})"/)?.[1]
    ?? tekst.match(/"externalId":"(UC[A-Za-z0-9_-]{22})"/)?.[1]
    ?? tekst.match(/"browseId":"(UC[A-Za-z0-9_-]{22})"/)?.[1];
  const naam = tekst.match(/<meta property="og:title" content="([^"]*)"/)?.[1];
  const plaatje = tekst.match(/<meta property="og:image" content="([^"]*)"/)?.[1];
  // kleiner plaatje (176 px) in plaats van 900 px
  return id ? { id, naam: naam ? ontsnap(naam) : null, plaatje: plaatje ? ontsnap(plaatje).replace(/=s\d+-/, '=s176-') : null } : null;
}

// RSS-feed van een kanaal: de 15 nieuwste video's. Een kwartier bewaren.
const feeds = new Map<string, { t: number; naam: string; videos: { id: string; titel: string; datum: string }[] }>();
async function feed(kanaal: string) {
  const oud = feeds.get(kanaal);
  if (oud && Date.now() - oud.t < 15 * 60_000) return oud;
  const { ok, tekst } = await haal('https://www.youtube.com/feeds/videos.xml?channel_id=' + kanaal);
  if (!ok) { if (oud) return oud; throw new Fout('Kanaal niet gevonden'); }
  const naam = ontsnap(tekst.match(/<author>\s*<name>([^<]*)<\/name>/)?.[1] ?? tekst.match(/<title>([^<]*)<\/title>/)?.[1] ?? '');
  const videos = [...tekst.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => ({
    id: e.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1] ?? '',
    titel: ontsnap(e.match(/<title>([^<]*)<\/title>/)?.[1] ?? ''),
    datum: e.match(/<published>([^<]+)<\/published>/)?.[1] ?? '',
  })).filter(v => VIDEO_ID.test(v.id));
  const nieuw = { t: Date.now(), naam, videos };
  feeds.set(kanaal, nieuw);
  return nieuw;
}

async function zoek(invoer: string) {
  const h = herken(invoer);
  if (h.video) {
    const r = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + h.video), { headers: KOP });
    if (r.status === 401 || r.status === 403) throw new Fout('Dit filmpje mag van de maker niet op een andere site afgespeeld worden. Kies een ander.');
    if (!r.ok) throw new Fout('Filmpje niet gevonden. Klopt de link?');
    const j = await r.json();
    return { soort: 'video', yt_id: h.video, naam: String(j.title ?? ''), kanaal: String(j.author_name ?? ''), plaatje: `https://i.ytimg.com/vi/${h.video}/mqdefault.jpg` };
  }
  let id = h.kanaal ?? null, naam: string | null = null, plaatje: string | null = null;
  const p = await kanaalPagina(h.pagina ?? 'https://www.youtube.com/channel/' + id).catch(() => null);
  if (p) { id = id ?? p.id; naam = p.naam; plaatje = p.plaatje; }
  if (!id) throw new Fout('Kanaal niet gevonden. Klopt de @naam? Plak anders de link uit de adresbalk van het kanaal.');
  const f = await feed(id);
  if (!plaatje && f.videos[0]) plaatje = `https://i.ytimg.com/vi/${f.videos[0].id}/mqdefault.jpg`;
  return { soort: 'kanaal', yt_id: id, naam: naam || f.naam || id, kanaal: null, plaatje, aantal: f.videos.length };
}

Deno.serve(async (req) => {
  const h = cors(req.headers.get('Origin'));
  const antwoord = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...h, 'Content-Type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response('ok', { headers: h });
  if (req.method !== 'POST') return antwoord(405, { fout: 'Alleen POST' });

  const sb = createClient(Deno.env.get('SUPABASE_URL')!, req.headers.get('apikey') ?? Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } }, auth: { persistSession: false },
  });
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return antwoord(400, { fout: 'Ongeldige aanvraag' }); }

  try {
    if (b.actie === 'zoek') {
      const { data: ik, error } = await sb.rpc('mijn_toegang');
      if (error || !ik || ik.rol !== 'ouder') return antwoord(403, { fout: 'Alleen een ouder mag filmpjes goedkeuren' });
      return antwoord(200, await zoek(String(b.invoer ?? '')));
    }
    if (b.actie === 'videos') {
      const { data: bronnen, error } = await sb.rpc('filmpjes_mijn');
      if (error) return antwoord(401, { fout: 'Niet ingelogd' });
      const videos: { id: string; titel: string; kanaal: string; bron_id: string; datum: string }[] = [];
      await Promise.all((bronnen as { id: string; soort: string; yt_id: string; naam: string; kanaal: string | null }[]).map(async (br) => {
        if (br.soort === 'video') { videos.push({ id: br.yt_id, titel: br.naam, kanaal: br.kanaal ?? '', bron_id: br.id, datum: '' }); return; }
        try {
          const f = await feed(br.yt_id);
          for (const v of f.videos) videos.push({ ...v, kanaal: br.naam, bron_id: br.id });
        } catch { /* kanaal even niet bereikbaar: overslaan */ }
      }));
      // Nieuwste eerst; losse video's (zonder datum) achteraan per goedkeuring
      videos.sort((a, b) => (b.datum || '').localeCompare(a.datum || ''));
      const gezien = new Set<string>();
      return antwoord(200, { bronnen, videos: videos.filter(v => !gezien.has(v.id) && gezien.add(v.id)) });
    }
    return antwoord(400, { fout: 'Onbekende actie' });
  } catch (e) {
    return antwoord(e instanceof Fout ? 400 : 500, { fout: e instanceof Fout ? e.message : 'Er ging iets mis bij YouTube. Probeer het zo nog eens.' });
  }
});
