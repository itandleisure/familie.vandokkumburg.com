// Nieuw account aanmaken vanuit Beheer op familie.vandokkumburg.com. Alleen voor ouders.
// Controleert zelf of de aanvrager ouder is (verify_jwt uit). Body: { email, wachtwoord, naam, rol: 'ouder'|'kind', apps: string[] }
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
  const { data: ik, error: e1 } = await alsOuder.rpc('mijn_toegang');
  if (e1 || !ik || ik.rol !== 'ouder') return antwoord(403, { fout: 'Alleen een ouder mag accounts aanmaken' });

  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return antwoord(400, { fout: 'Ongeldige aanvraag' }); }
  const email = String(b.email ?? '').trim().toLowerCase();
  const wachtwoord = String(b.wachtwoord ?? '');
  const naam = String(b.naam ?? '').trim();
  const rol = b.rol === 'ouder' ? 'ouder' : 'kind';
  const apps = Array.isArray(b.apps) ? b.apps.filter((a) => ['gezin', 'eten', 'games', 'leren', 'filmpjes', 'fotoalbum'].includes(String(a))).map(String) : [];
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return antwoord(400, { fout: 'Vul een geldig e-mailadres in' });
  if (wachtwoord.length < 8) return antwoord(400, { fout: 'Het wachtwoord moet minstens 8 tekens hebben' });
  if (!naam || naam.length > 40) return antwoord(400, { fout: 'Vul een roepnaam in (max 40 tekens)' });

  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const { data: nieuw, error: e2 } = await admin.auth.admin.createUser({ email, password: wachtwoord, email_confirm: true });
  if (e2 || !nieuw.user) {
    const bestaat = /already|registered|exists/i.test(e2?.message ?? '');
    return antwoord(400, { fout: bestaat ? 'Er bestaat al een account met dit e-mailadres' : 'Aanmaken mislukt: ' + (e2?.message ?? 'onbekend') });
  }
  // Naam, rol en apps zetten met de rechten van de ouder (zelfde controle als in Beheer)
  const { error: e3 } = await alsOuder.rpc('toegang_zet', { p_user: nieuw.user.id, p_naam: naam, p_rol: rol, p_apps: apps, p_volledige_naam: null });
  if (e3) return antwoord(200, { id: nieuw.user.id, waarschuwing: 'Account gemaakt, maar rechten zetten mislukte: ' + e3.message });
  return antwoord(200, { id: nieuw.user.id });
});
