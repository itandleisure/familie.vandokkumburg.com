// Speeltijd: dagtegoed om te gamen, extra minuten verdienen met goede antwoorden in Leren.
// Gedeeld door Games en Leren (zelfde adres, dus dezelfde opslag op de tablet).
// Werkt ook offline: de tablet telt zelf en stuurt de verschillen later naar Supabase.
//
//   import { speeltijd } from 'https://familie.vandokkumburg.com/speeltijd.js';
//   const st = await speeltijd();          // null voor ouders of als niemand is ingelogd
//   st.stand()   -> { beperkt, tegoedSec, verdiendMin, extraMin, meeMin, dagMin, goed, nogGoed, minPerBeloning, maxBereikt,
//                     dagsoort ('school'|'vrij'), leerMin, geleerdSec, leerNogSec }
//   st.gebruik(sec)   // Games: seconden gespeeld
//   st.goed()         // Leren: één goed antwoord; geeft { beloondMin, wasOp } terug
//   st.bonus(min)     // Leren: bonusminuten, bijv. voor een vol stickerboek
//   st.leer(sec)      // Leren: seconden actief geleerd (voor de leertijd)
//   st.op(fn)         // fn(stand) bij elke verandering, ook vanuit een ander tabblad
import { sb } from './sessie.js';

const SLEUTEL = 'vdk-speeltijd2';
const OUDE_SLEUTEL = 'vdk-speeltijd'; // eerdere versie zonder server: alleen bonusminuten per account
const STANDAARD = { beperkt: true, dag_min: 30, goed_per_beloning: 10, min_per_beloning: 0, max_extra_min: 45, boek_min: 15 };

const morgen = (d) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + 1); return t.toISOString().slice(0, 10); };

export const vandaag = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(new Date());

// Pure rekenregel, ook gebruikt door Beheer
// Rooster (schooldag / vrije dag): welke soort dag is het, en wat geldt er dan?
const ROOSTER_STANDAARD = { schooldagen: [1, 2, 3, 4, 5], school: { dag_min: 30, leer_min: 0, max_extra_min: 45 }, uitzonderingen: {} };
export function dagsoort(rooster, datum) {
  const r = rooster || ROOSTER_STANDAARD;
  if (r.uitzonderingen && r.uitzonderingen[datum]) return r.uitzonderingen[datum];
  const dow = new Date(datum + 'T12:00:00Z').getUTCDay() || 7; // 1 = maandag … 7 = zondag
  return (r.schooldagen || ROOSTER_STANDAARD.schooldagen).includes(dow) ? 'school' : 'vrij';
}
export function voorDag(server, datum) {
  const r = server && server.rooster;
  if (!r) return { dagsoort: null, dag_min: server?.dag_min_standaard ?? server?.dag_min ?? 30, leer_min: server?.leer_min ?? 0, max_extra_min: server?.max_extra_min ?? 45 };
  const soort = dagsoort(r, datum);
  return { dagsoort: soort, ...(r[soort] || r.school) };
}

export function reken(s, extraSec = 0, extraGoed = 0, extraBonus = 0, extraLeer = 0) {
  const goed = (s.goed || 0) + extraGoed;
  const per = Math.max(1, s.goed_per_beloning || 10);
  const verdiendMin = Math.min(s.max_extra_min ?? 45, Math.floor(goed / per) * (s.min_per_beloning ?? 0));
  // Verdiend (goede antwoorden + stickerboek) samen hoogstens max_extra_min per dag; minuten van ouders tellen altijd.
  const bonusMin = (s.bonus_min || 0) + extraBonus;
  const verdiendTotaal = Math.min(s.max_extra_min ?? 45, verdiendMin + bonusMin);
  const extraMin = (s.extra_min || 0) + bonusMin;
  const dagMin = s.dag_min ?? 30;
  // Gespaarde tijd: verdiende minuten die eerder niet zijn opgespeeld, blijven staan tot ze op zijn (server: mee_min).
  const meeMin = s.mee_min || 0;
  // Leertijd: eerst zoveel minuten leren, dan komt de gewone dagspeeltijd vrij. Verdiende, gespaarde en
  // gegeven minuten tellen altijd.
  const leerMin = s.leer_min || 0;
  const geleerdSec = (s.geleerd_sec || 0) + extraLeer;
  const leerNogSec = Math.max(0, leerMin * 60 - geleerdSec);
  const vrijDagMin = leerNogSec > 0 ? 0 : dagMin;
  const tegoedSec = Math.max(0, (vrijDagMin + verdiendTotaal + (s.extra_min || 0) + meeMin) * 60 - (s.gebruikt_sec || 0) - extraSec);
  const maxBereikt = verdiendTotaal >= (s.max_extra_min ?? 45);
  return { beperkt: !!s.beperkt, tegoedSec, verdiendMin, extraMin, meeMin, bonusMin, verdiendTotaal, dagMin, goed, nogGoed: per - (goed % per), minPerBeloning: s.min_per_beloning ?? 0, boekMin: s.boek_min ?? 15, maxBereikt,
    dagsoort: s.dagsoort || null, leerMin, geleerdSec, leerNogSec };
}

function leesAlles() { try { return JSON.parse(localStorage.getItem(SLEUTEL) || '{}'); } catch { return {}; } }
function bewaarAlles(a) { try { localStorage.setItem(SLEUTEL, JSON.stringify(a)); } catch {} }

const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => (Math.random() * 16 | 0).toString(16)));

let enkel = null;
export function speeltijd() { return enkel || (enkel = maak()); }

async function wieBenIk() {
  if (window.vdkIk) return window.vdkIk;
  const { data: { session } } = await sb.auth.getSession().catch(() => ({ data: {} }));
  if (!session) return null;
  let oud = null; try { oud = JSON.parse(localStorage.getItem('vdk-toegang') || 'null'); } catch {}
  return oud && oud.id === session.user.id ? oud : { id: session.user.id, rol: null };
}

async function maak() {
  const ik = await wieBenIk();
  if (!ik || ik.rol === 'ouder') return null;
  const uid = ik.id;

  // Per persoon: { server: laatste stand van Supabase, wacht: {datum: {sec, goed}}, onderweg: {id, items} }
  const lees = () => { const a = leesAlles(); return a[uid] || (a[uid] = { server: null, wacht: {}, onderweg: null }); };
  const schrijf = (mijn) => { const a = leesAlles(); a[uid] = mijn; bewaarAlles(a); };

  // nog niet verwerkte verschillen voor een datum (wachtrij + pakket dat onderweg is)
  function wachtOp(mijn, d) {
    let sec = 0, goed = 0, bonus = 0, leer = 0;
    for (const bron of [mijn.wacht, ...(mijn.onderweg ? [Object.fromEntries(mijn.onderweg.items.map(i => [i.datum, i]))] : [])]) {
      const v = bron && bron[d]; if (v) { sec += v.sec || 0; goed += v.goed || 0; bonus += v.bonus || 0; leer += v.leer || 0; }
    }
    return [sec, goed, bonus, leer];
  }

  // Nieuwe dag zonder verse stand van de server: waarden uit het rooster (schooldag of vrije dag)
  function nieuweDag(server, datum) {
    if (!server) return {};
    const w = voorDag(server, datum);
    return { dagsoort: w.dagsoort, dag_min: w.dag_min, leer_min: w.leer_min, max_extra_min: w.max_extra_min };
  }

  function basis(mijn) {
    const d = vandaag();
    const s = mijn.server && mijn.server.datum === d ? mijn.server
      : { ...STANDAARD, ...(mijn.server || {}), datum: d, gebruikt_sec: 0, goed: 0, extra_min: 0, bonus_min: 0, geleerd_sec: 0, dag_min_vandaag: null, mee_min: 0, ...nieuweDag(mijn.server, d) };
    // nieuwe dag (nog zonder internet): gespaarde tijd zelf doorrekenen vanaf de laatste stand van de server
    if (s !== mijn.server && mijn.server?.datum && mijn.server.datum < d) {
      let dag = mijn.server, n = 0;
      while (dag.datum < d && n++ < 60) {
        const [ys, yg, yb] = wachtOp(mijn, dag.datum);
        const g = reken({ ...dag, leer_min: 0 }, ys, yg, yb);
        const mee = Math.max(0, Math.min(g.verdiendTotaal + g.meeMin, Math.floor(g.tegoedSec / 60)));
        const volgende = morgen(dag.datum);
        dag = { ...STANDAARD, ...mijn.server, datum: volgende, gebruikt_sec: 0, goed: 0, extra_min: 0, bonus_min: 0, geleerd_sec: 0, dag_min_vandaag: null, mee_min: mee, ...nieuweDag(mijn.server, volgende) };
      }
      s.mee_min = dag.datum === d ? dag.mee_min : 0;
    }
    if (!mijn.server && ik.rol === 'kind') s.beperkt = true;
    if (!mijn.server && !ik.rol) s.beperkt = false; // onbekend en nog nooit online: niet blokkeren
    // nog niet verwerkte verschillen van vandaag erbij
    const [sec, goed, bonus, leer] = wachtOp(mijn, d);
    return reken(s, sec, goed, bonus, leer);
  }

  // Bonus uit de vorige versie (vol stickerboek, alleen op dit apparaat) eenmalig overnemen
  try {
    const oud = JSON.parse(localStorage.getItem(OUDE_SLEUTEL) || '{}');
    if (oud[uid]) {
      const min = Math.min(60, Math.round(oud[uid].bonus || 0));
      if (min > 0) tel('bonus', min);
      delete oud[uid];
      localStorage.setItem(OUDE_SLEUTEL, JSON.stringify(oud));
    }
  } catch {}

  const luisteraars = new Set();
  const meld = () => { const s = basis(lees()); for (const f of luisteraars) try { f(s); } catch {} };
  addEventListener('storage', (e) => { if (e.key === SLEUTEL) meld(); });

  function tel(veld, n) {
    const mijn = lees(); const d = vandaag();
    const v = mijn.wacht[d] || (mijn.wacht[d] = { sec: 0, goed: 0, bonus: 0, leer: 0 });
    v[veld] = (v[veld] || 0) + n;
    schrijf(mijn);
  }

  let bezig = null;
  async function sync() {
    if (bezig) return bezig;
    bezig = (async () => {
      const mijn = lees();
      if (!mijn.onderweg) {
        const items = Object.entries(mijn.wacht).filter(([, v]) => v.sec || v.goed || v.bonus || v.leer).map(([datum, v]) => ({ datum, sec: Math.round(v.sec || 0), goed: v.goed || 0, bonus: v.bonus || 0, leer: Math.round(v.leer || 0) })).slice(-14);
        if (items.length) { mijn.onderweg = { id: uuid(), items }; mijn.wacht = {}; schrijf(mijn); }
      }
      const nu = lees();
      const { data, error } = nu.onderweg
        ? await sb.rpc('speeltijd_sync', { p_pakket: nu.onderweg.id, p_items: nu.onderweg.items })
        : await sb.rpc('speeltijd_stand');
      if (error || !data) throw error || new Error('geen stand');
      const na = lees();
      if (nu.onderweg && na.onderweg && na.onderweg.id === nu.onderweg.id) na.onderweg = null;
      na.server = data;
      schrijf(na);
      meld();
      return basis(na);
    })().finally(() => { bezig = null; });
    return bezig;
  }

  const api = {
    stand: () => basis(lees()),
    gebruik(sec) { if (sec > 0 && basis(lees()).beperkt) { tel('sec', sec); meld(); } },
    goed() {
      const voor = basis(lees());
      tel('goed', 1);
      const na = basis(lees());
      meld();
      const beloondMin = na.verdiendMin - voor.verdiendMin;
      if (beloondMin > 0) sync().catch(() => {});
      return { beloondMin, wasOp: voor.beperkt && voor.tegoedSec <= 0, stand: na };
    },
    bonus(min) {
      const voor = basis(lees());
      if (min > 0) { tel('bonus', Math.min(60, Math.round(min))); meld(); sync().catch(() => {}); }
      return { wasOp: voor.beperkt && voor.tegoedSec <= 0, stand: basis(lees()) };
    },
    // Leren: seconden actief geleerd. Is de leertijd net af, dan meteen gelijkzetten.
    leer(sec) {
      const voor = basis(lees());
      if (!(sec > 0) || !voor.beperkt) return voor;
      tel('leer', sec);
      const na = basis(lees());
      if (voor.leerNogSec > 0) meld();
      if (voor.leerNogSec > 0 && na.leerNogSec <= 0) sync().catch(() => {});
      return na;
    },
    sync: () => sync().catch(() => basis(lees())),
    op(fn) { luisteraars.add(fn); return () => luisteraars.delete(fn); },
  };

  // Regelmatig gelijkzetten: bij start, elke 30 seconden, bij weer online en bij wegklikken.
  api.sync();
  setInterval(() => { if (navigator.onLine !== false) api.sync(); }, 30000);
  addEventListener('online', () => api.sync());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') api.sync(); });
  return api;
}
