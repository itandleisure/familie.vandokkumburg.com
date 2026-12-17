// Zet de oefeningen van Innerlijke reis (systemisch/inhoud.js) om naar mp3 met ElevenLabs, met echte stiltes bij [pauze].
// Elk stukje tussen twee pauzes wordt apart ingesproken; ffmpeg plakt ze aan elkaar met STILTE seconden ertussen.
// Alleen oefeningen waarvan de tekst, stem of het model veranderde kosten tegoed (bijgehouden in systemisch/geluid/lijst.json).
// Draait in GitHub Actions (.github/workflows/oefeningen.yml). Nodig: secret ELEVENLABS_API_KEY.
//   ELEVENLABS_STEM_INNERLIJK  optioneel: voice_id (standaard Daantje, dezelfde stem als in Leren)
//   ELEVENLABS_MODEL         optioneel: standaard eleven_v4
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
// Per onderdeel: de teksten en de map voor de mp3's (Innerlijke reis en Meditatie)
const ONDERDELEN = ['systemisch', 'meditatie'];
const SLEUTEL = process.env.ELEVENLABS_API_KEY;
const STEM = process.env.ELEVENLABS_STEM_INNERLIJK || '5pgkLSuItdAOUCjok3EW'; // Daantje
const MODEL = process.env.ELEVENLABS_MODEL || 'eleven_v4';
const STILTE = 6; // seconden stilte bij elke [pauze] ([pauze 30] = 30 seconden), tenzij de oefening zelf 'stilte' opgeeft (slaapmeditaties: langer)
if (!SLEUTEL) { console.log('Geen ELEVENLABS_API_KEY; niets te doen.'); process.exit(0); }


async function spreek(tekst, uit) {
  const body = { text: '[softly] ' + tekst, model_id: MODEL, language_code: 'nl', voice_settings: { stability: 0.5, similarity_boost: 0.75 } };
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${STEM}?output_format=mp3_44100_128`, {
    method: 'POST', headers: { 'xi-api-key': SLEUTEL, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`ElevenLabs ${r.status}: ${(await r.text()).slice(0, 300)}`);
  await writeFile(uit, Buffer.from(await r.arrayBuffer()));
}

for (const deel of ONDERDELEN) {
const { OEFENINGEN } = await import(join(ROOT, deel, 'inhoud.js'));
const MAP = join(ROOT, deel, 'geluid'), LIJST = join(MAP, 'lijst.json'), tmp = join(MAP, '.tmp');
await mkdir(MAP, { recursive: true });
const lijst = JSON.parse(await readFile(LIJST, 'utf8').catch(() => '{}'));
for (const o of OEFENINGEN) {
  const stilte = o.stilte || STILTE;
  const sleutel = createHash('sha256').update([o.tekst, STEM, MODEL, stilte].join('|')).digest('hex').slice(0, 16);
  if (lijst[o.id] === sleutel) { console.log('Al klaar:', o.id); continue; }
  // [pauze] = standaard stilte; [pauze 30] = 30 seconden (voor de lange meditaties)
  const delen = [], re = /\[pauze(?:\s+(\d+))?\]/g;
  let vanaf = 0, m;
  while ((m = re.exec(o.tekst))) { const t = o.tekst.slice(vanaf, m.index).trim(); if (t) delen.push({ t, s: m[1] ? +m[1] : stilte }); vanaf = re.lastIndex; }
  const rest = o.tekst.slice(vanaf).trim();
  if (rest) delen.push({ t: rest, s: 0 });
  await rm(tmp, { recursive: true, force: true });
  await mkdir(tmp, { recursive: true });
  const stil = async sec => {
    const f = join(tmp, `stil-${sec}.mp3`);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', String(sec), '-q:a', '4', f]);
    return f;
  };
  const regels = [], stiltes = {};
  for (let i = 0; i < delen.length; i++) {
    const f = join(tmp, `${i}.mp3`);
    await spreek(delen[i].t, f);
    regels.push(`file '${f}'`);
    if (i < delen.length - 1 && delen[i].s) regels.push(`file '${stiltes[delen[i].s] ||= await stil(delen[i].s)}'`);
  }
  await writeFile(join(tmp, 'lijst.txt'), regels.join('\n'));
  // Opnieuw coderen (mono, 96 kbit/s) zodat stukjes met verschillende instellingen netjes aansluiten
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', join(tmp, 'lijst.txt'), '-ac', '1', '-ar', '44100', '-b:a', '96k', join(MAP, `${o.id}.mp3`)]);
  lijst[o.id] = sleutel;
  await writeFile(LIJST, JSON.stringify(lijst, null, 2) + '\n');
  console.log('Gemaakt:', deel, o.id, `(${delen.length} stukjes)`);
}
await rm(tmp, { recursive: true, force: true });
}
