// Meekijken als een ander gezinslid (troubleshooting). Alleen voor ouders, en alleen met kinderen.
// Controleert zelf of de aanvrager ouder is (verify_jwt uit). Body: { user_id }
// Antwoord: { token_hash, naam }. De browser wisselt de token_hash in voor een sessie van dat kind
// (sb.auth.verifyOtp) en bewaart de eigen sessie van de ouder apart, zodat "Terug" direct werkt.
// Er wordt geen mail verstuurd en het wachtwoord van het kind blijft onbekend.
import { createClient } from 'npm:@supabase/supabase-js@2.45.4';

const TOEGESTAAN = /^https:\/\/([a-z0-9-]+\.)*vandokkumburg\.com$/;
const cors = (origin: string | null) => ({
  'Access-Control-Allow-Origin': origin && TOEGESTAAN.test(origin) ? origin : 'https://familie.vandokkumburg.com',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin',
});

Deno.serve(async (req) => {
  const h = cors(req.headers.get('Origin'));
  const antwoord = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...h, 'Content-Type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response('ok', { headers: h });
  if (req.method !== 'POST') return antwoord(405, { fout: 'Alleen POST' });

  const url = Deno.env.get('SUPABASE_URL')!;
  const auth = req.headers.get('Authorization') ?? '';
  // De aanvrager, met zijn eigen rechten
  const alsOuder = createClient(url, req.headers.get('apikey') ?? Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data: { user: ouder } } = await alsOuder.auth.getUser(auth.replace(/^Bearer\s+/i, ''));
  const { data: ik, error: e1 } = await alsOuder.rpc('mijn_toegang');
  if (!ouder || e1 || !ik || ik.rol !== 'ouder') return antwoord(403, { fout: 'Alleen een ouder mag meekijken' });

  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return antwoord(400, { fout: 'Ongeldige aanvraag' }); }
  const doel = String(b.user_id ?? '');
  if (!doel || doel === ouder.id) return antwoord(400, { fout: 'Kies iemand anders dan jezelf' });

  // Zelfde lijst als in Beheer (toegang_overzicht controleert ook zelf of je ouder bent)
  const { data: mensen, error: e2 } = await alsOuder.rpc('toegang_overzicht');
  if (e2) return antwoord(403, { fout: e2.message });
  const p = (mensen as { user_id: string; email: string; naam: string | null; rol: string | null }[]).find((m) => m.user_id === doel);
  if (!p) return antwoord(404, { fout: 'Onbekend account' });
  if (p.rol !== 'kind') return antwoord(403, { fout: 'Meekijken kan alleen bij een kind' });

  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const { data: link, error: e3 } = await admin.auth.admin.generateLink({ type: 'magiclink', email: p.email });
  if (e3 || !link?.properties?.hashed_token) return antwoord(500, { fout: 'Meekijken lukte niet: ' + (e3?.message ?? 'geen sleutel') });

  console.log(`meekijken: ${ik.naam ?? ouder.email} (${ouder.id}) kijkt mee als ${p.naam ?? p.email} (${p.user_id})`);
  return antwoord(200, { token_hash: link.properties.hashed_token, naam: p.naam || p.email });
});
