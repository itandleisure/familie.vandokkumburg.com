// Speelse, gekleurde illustratie-iconen voor de tegels op de beginpagina (eigen ontwerp).
// Elk icoon is 64×64 en heeft een donkere 'onderlaag' (3 px lager) voor een stevig, bijna 3D gevoel.

// Ster en tandwiel worden uitgerekend, dan blijven de punten netjes gelijk.
const ster = (cx, cy, r, ri, n = 5) => 'M' + Array.from({ length: n * 2 }, (_, i) => {
  const hoek = Math.PI * i / n - Math.PI / 2, s = i % 2 ? ri : r;
  return `${(cx + s * Math.cos(hoek)).toFixed(1)} ${(cy + s * Math.sin(hoek)).toFixed(1)}`;
}).join('L') + 'Z';
const tandwiel = (cx, cy, r, rt, n = 8) => 'M' + Array.from({ length: n * 4 }, (_, i) => {
  const hoek = 2 * Math.PI * (i - 0.5) / (n * 4), s = (i % 4 === 1 || i % 4 === 2) ? rt : r;
  return `${(cx + s * Math.cos(hoek)).toFixed(1)} ${(cy + s * Math.sin(hoek)).toFixed(1)}`;
}).join('L') + 'Z';

const schaduw = (cx = 32, rx = 22) => `<ellipse cx="${cx}" cy="59" rx="${rx}" ry="3" fill="#000" opacity=".13"/>`;
const glans = d => `<path d="${d}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"/>`;

const PADEN = {
  gezin: schaduw() +
    '<rect x="41" y="10" width="8" height="16" rx="2" fill="#c93f3a"/>' +
    '<rect x="39.5" y="8" width="11" height="5" rx="2" fill="#a8312d"/>' +
    '<path d="M13 31 32 15l19 16v24a3 3 0 0 1-3 3H16a3 3 0 0 1-3-3z" fill="#f2d9b6"/>' +
    '<path d="M13 30 32 14l19 16v22a3 3 0 0 1-3 3H16a3 3 0 0 1-3-3z" fill="#fff6e8"/>' +
    '<path d="M43 23.3 51 30v22a3 3 0 0 1-3 3h-5z" fill="#f6e3c6"/>' +
    '<path d="M6 31.5 32 9l26 22.5a3.2 3.2 0 0 1-4.2 4.8L32 17.4 10.2 36.3A3.2 3.2 0 0 1 6 31.5z" fill="#c93f3a" transform="translate(0 3)"/>' +
    '<path d="M6 31.5 32 9l26 22.5a3.2 3.2 0 0 1-4.2 4.8L32 17.4 10.2 36.3A3.2 3.2 0 0 1 6 31.5z" fill="#ff6b57"/>' +
    glans('M11 30.5 30 14') +
    '<path d="M32 30.8c-2.6-3.3-7-1-5.2 2.4 1 1.9 5.2 4.6 5.2 4.6s4.2-2.7 5.2-4.6c1.8-3.4-2.6-5.7-5.2-2.4z" fill="#ff6b57"/>' +
    '<path d="M26 55V45a6 6 0 0 1 12 0v10z" fill="#4a8fe7"/>' +
    '<path d="M34 55V39.6a6 6 0 0 1 4 5.4v10z" fill="#3577d9"/>' +
    '<circle cx="34.5" cy="49" r="1.3" fill="#ffd43b"/>' +
    '<rect x="16.5" y="40" width="7" height="7" rx="1.8" fill="#ffd43b"/>' +
    '<rect x="40.5" y="40" width="7" height="7" rx="1.8" fill="#ffd43b"/>' +
    '<path d="M20 40v7M16.5 43.5h7M44 40v7M40.5 43.5h7" stroke="#f0a91a" stroke-width="1.4"/>',

  eten: schaduw() +
    '<path d="M43 30 56 9" stroke="#9aa3b5" stroke-width="4.5" stroke-linecap="round"/>' +
    '<ellipse cx="56.5" cy="8.5" rx="4" ry="5.5" fill="#c8cfdb" transform="rotate(32 56.5 8.5)"/>' +
    '<path d="M6 32h52c0 14.4-11.6 25-26 25S6 46.4 6 32z" fill="#e2601c"/>' +
    '<path d="M6 31h52c0 13.8-11.6 23-26 23S6 44.8 6 31z" fill="#ff8a3d"/>' +
    '<path d="M44 31h14c0 11-7.5 19.5-18.5 22.4C46 48 50 40 50 31z" fill="#f2712a"/>' +
    glans('M12 37c1.6 5 4.8 9 9.6 11.4') +
    '<circle cx="21" cy="44" r="1.8" fill="#fff" opacity=".55"/><circle cx="32" cy="46.5" r="1.8" fill="#fff" opacity=".55"/><circle cx="43" cy="44" r="1.8" fill="#fff" opacity=".55"/>' +
    '<ellipse cx="32" cy="31" rx="26" ry="7" fill="#ffb24d"/>' +
    '<ellipse cx="32" cy="31" rx="22.5" ry="5" fill="#ffd166"/>' +
    '<circle cx="22" cy="30.5" r="2.8" fill="#ff7a1a"/><circle cx="22" cy="30.5" r="1.1" fill="#ffb066"/>' +
    '<circle cx="36" cy="32.5" r="2.8" fill="#ff7a1a"/><circle cx="36" cy="32.5" r="1.1" fill="#ffb066"/>' +
    '<ellipse cx="29" cy="29.5" rx="2.6" ry="1.5" fill="#4cb84f" transform="rotate(-20 29 29.5)"/>' +
    '<ellipse cx="44" cy="31" rx="2.6" ry="1.5" fill="#4cb84f" transform="rotate(25 44 31)"/>' +
    '<path d="M43 30 50 18.5" stroke="#9aa3b5" stroke-width="4.5" stroke-linecap="round"/>' +
    '<path d="M18 22c-2-3 2-5 0-8M27 20c-2-3 2-5 0-8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".85"/>',

  games: schaduw() +
    '<path d="M18 19h28c7 0 11.2 5 12.6 12l2.5 12.5C62 49 58.6 53 54 53c-3 0-5-1.5-7-4l-3.2-4H20.2L17 49c-2 2.5-4 4-7 4-4.6 0-8-4-7.1-9.5L5.4 31C6.8 24 11 19 18 19z" fill="#5a3fd6" transform="translate(0 3)"/>' +
    '<path d="M18 19h28c7 0 11.2 5 12.6 12l2.5 12.5C62 49 58.6 53 54 53c-3 0-5-1.5-7-4l-3.2-4H20.2L17 49c-2 2.5-4 4-7 4-4.6 0-8-4-7.1-9.5L5.4 31C6.8 24 11 19 18 19z" fill="#8466ff"/>' +
    glans('M12 26c-2.4 2.2-3.6 5-4.2 8.5') +
    '<rect x="16" y="26" width="6" height="16" rx="1.8" fill="#3a2a99"/><rect x="11" y="31" width="16" height="6" rx="1.8" fill="#3a2a99"/>' +
    '<circle cx="45" cy="28.5" r="3.4" fill="#ffd43b"/><circle cx="51" cy="34" r="3.4" fill="#ff5c7a"/>' +
    '<circle cx="39" cy="34" r="3.4" fill="#3ccfff"/><circle cx="45" cy="39.5" r="3.4" fill="#5ce07a"/>' +
    '<rect x="27.5" y="23.5" width="9" height="3" rx="1.5" fill="#fff" opacity=".6"/>',

  leren: schaduw() +
    '<path d="M4 21c10-3 19-2 28 3 9-5 18-6 28-3v33c-10-3-19-2-28 3-9-5-18-6-28-3z" fill="#1d8a55" transform="translate(0 3)"/>' +
    '<path d="M4 21c10-3 19-2 28 3 9-5 18-6 28-3v33c-10-3-19-2-28 3-9-5-18-6-28-3z" fill="#2bb673"/>' +
    '<path d="M8 18c8-2 16-1 24 4v31c-8-5-16-6-24-4z" fill="#fff"/>' +
    '<path d="M56 18c-8-2-16-1-24 4v31c8-5 16-6 24-4z" fill="#eef2fb"/>' +
    '<path d="M13 27c5-1 9-.5 14 2M13 33c5-1 9-.5 14 2M13 39c5-1 9-.5 14 2" fill="none" stroke="#c9d3e6" stroke-width="2.2" stroke-linecap="round"/>' +
    '<path d="M37 29c4.5-2.5 9-3 14-2" fill="none" stroke="#ff6b57" stroke-width="2.6" stroke-linecap="round"/>' +
    '<path d="M37 35c4.5-2.5 9-3 14-2" fill="none" stroke="#4a8fe7" stroke-width="2.6" stroke-linecap="round"/>' +
    '<path d="M37 41c3-1.7 6-2.3 9-2.2" fill="none" stroke="#ffc233" stroke-width="2.6" stroke-linecap="round"/>' +
    `<path d="${ster(50, 13, 10, 4.4)}" fill="#e8a400" transform="translate(0 2)"/>` +
    `<path d="${ster(50, 13, 10, 4.4)}" fill="#ffd23f" stroke="#ffd23f" stroke-width="1.5" stroke-linejoin="round"/>` +
    '<circle cx="47.5" cy="11" r="1.6" fill="#fff" opacity=".7"/>',

  filmpjes: schaduw() +
    '<path d="M32 19 22 7M32 19 42 7" stroke="#6b5bd6" stroke-width="3" stroke-linecap="round"/>' +
    '<circle cx="21.5" cy="6.5" r="3" fill="#ff5c7a"/><circle cx="42.5" cy="6.5" r="3" fill="#ffd43b"/>' +
    '<rect x="5" y="18" width="54" height="37" rx="10" fill="#d9583a" transform="translate(0 3)"/>' +
    '<rect x="5" y="18" width="54" height="37" rx="10" fill="#ff7a59"/>' +
    '<rect x="11" y="23.5" width="35" height="26" rx="6" fill="#33285e"/>' +
    '<path d="M15 25h14l-14 22z" fill="#fff" opacity=".1"/>' +
    '<path d="M24.5 30.6v11.8a1.6 1.6 0 0 0 2.4 1.4l9.6-5.9a1.6 1.6 0 0 0 0-2.8l-9.6-5.9a1.6 1.6 0 0 0-2.4 1.4z" fill="#fff"/>' +
    '<circle cx="52.5" cy="29" r="3" fill="#ffd43b"/><circle cx="52.5" cy="37" r="3" fill="#fff" opacity=".85"/>' +
    '<path d="M50 44h5M50 47.5h5" stroke="#c94a2e" stroke-width="1.8" stroke-linecap="round"/>' +
    glans('M10 30c0-4 1.5-6.5 4-7.5'),

  fotoalbum: schaduw() +
    '<rect x="19" y="13" width="20" height="10" rx="3" fill="#1e5fc4"/>' +
    '<rect x="5" y="20" width="54" height="34" rx="9" fill="#1e6fd9" transform="translate(0 3)"/>' +
    '<rect x="5" y="20" width="54" height="34" rx="9" fill="#3b8cff"/>' +
    '<rect x="5" y="32" width="54" height="12" fill="#2f7ae8"/>' +
    '<rect x="46" y="24" width="8" height="4.5" rx="1.6" fill="#ffe066"/>' +
    '<circle cx="12" cy="26.5" r="2.2" fill="#ff5c7a"/>' +
    '<circle cx="32" cy="38" r="13" fill="#fff"/>' +
    '<circle cx="32" cy="38" r="9.6" fill="#2b2d5c"/>' +
    '<circle cx="32" cy="38" r="5.6" fill="#6a78ff"/>' +
    '<circle cx="28.6" cy="34.6" r="2.4" fill="#fff" opacity=".9"/><circle cx="35" cy="41" r="1.1" fill="#fff" opacity=".6"/>' +
    glans('M10 30c0-3 1-4.6 3-5.5'),

  uitjeskaart: schaduw() +
    '<g transform="translate(0 3)"><path d="M5 21l17-6v38L5 59z" fill="#2e9a57"/><path d="M22 15l20 6v38l-20-6z" fill="#237d45"/><path d="M42 21l17-6v38l-17 6z" fill="#2e9a57"/></g>' +
    '<path d="M5 21l17-6v38L5 59z" fill="#7fdc9c"/>' +
    '<path d="M22 15l20 6v38l-20-6z" fill="#5cc27d"/>' +
    '<path d="M42 21l17-6v38l-17 6z" fill="#7fdc9c"/>' +
    '<path d="M5 44c6-1 9-6 17-5s12 7 20 6 11-6 17-6" fill="none" stroke="#45c2ff" stroke-width="4"/>' +
    '<path d="M10 31c5-3 9 2 14 0" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="2.5 3.5"/>' +
    '<ellipse cx="41" cy="41" rx="6" ry="2" fill="#000" opacity=".18"/>' +
    '<path d="M41 5c-7.4 0-13.4 5.8-13.4 13C27.6 27.6 41 39 41 39s13.4-11.4 13.4-21C54.4 10.8 48.4 5 41 5z" fill="#d93356" transform="translate(1 1.5)"/>' +
    '<path d="M41 5c-7.4 0-13.4 5.8-13.4 13C27.6 27.6 41 39 41 39s13.4-11.4 13.4-21C54.4 10.8 48.4 5 41 5z" fill="#ff4d6d"/>' +
    '<circle cx="41" cy="18" r="5" fill="#fff"/>' +
    glans('M32 15c.6-2.6 2.2-4.6 4.6-5.8'),

  klusjes: schaduw() +
    '<path d="M14 26c0-15 36-15 36 0" fill="none" stroke="#7d879a" stroke-width="3.2"/>' +
    '<path d="M11 27h42l-4.2 26.4A4 4 0 0 1 44.8 57H19.2a4 4 0 0 1-4-3.6z" fill="#1688c9"/>' +
    '<path d="M11 26h42l-4.2 25.4A4 4 0 0 1 44.8 55H19.2a4 4 0 0 1-4-3.6z" fill="#29b6f6"/>' +
    '<path d="M43 26h10l-4.2 25.4A4 4 0 0 1 44.8 55H41z" fill="#1fa3e6"/>' +
    glans('M17 32l2.6 16') +
    '<rect x="8" y="22.5" width="48" height="7" rx="3.5" fill="#1a8fd4"/>' +
    '<g transform="rotate(-18 44 17)"><rect x="36" y="11" width="16" height="10" rx="3" fill="#e9b800"/><rect x="36" y="11" width="16" height="7.5" rx="3" fill="#ffd43b"/><circle cx="40.5" cy="14.5" r="1.3" fill="#e9b800"/><circle cx="46.5" cy="15.5" r="1.1" fill="#e9b800"/></g>' +
    '<g fill="#fff"><circle cx="17" cy="21" r="5.5"/><circle cx="25.5" cy="18" r="7"/><circle cx="34" cy="20.5" r="5.5"/><circle cx="51" cy="22" r="3.5"/></g>' +
    '<g fill="#e9f7ff" stroke="#bfe6fb" stroke-width="1"><circle cx="14" cy="9" r="3.2"/><circle cx="22" cy="5.5" r="2"/><circle cx="56" cy="9" r="2.4"/></g>',

  systemisch: schaduw() +
    // Jong plantje met wortels onder de grond: familie, afkomst, groei
    '<path d="M8 33h48v19a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5z" fill="#7a5233" transform="translate(0 2)"/>' +
    '<path d="M8 33h48v19a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5z" fill="#a8744a"/>' +
    '<path d="M8 33h48v5H8z" fill="#8a5d39"/>' +
    '<g fill="none" stroke="#f3d9b5" stroke-width="2.6" stroke-linecap="round"><path d="M32 33v19"/><path d="M32 40c-4 2-8 3-12 9"/><path d="M32 42c4 2 9 3 12 8"/><path d="M24 45c-3 0-5 2-6 4"/><path d="M40 46c3 0 5 1 6 3"/></g>' +
    '<path d="M32 34V18" stroke="#2e8a4e" stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M31 22C26 10 14 9 10 12c2 9 12 14 21 10z" fill="#3fa360" transform="translate(0 2)"/>' +
    '<path d="M31 22C26 10 14 9 10 12c2 9 12 14 21 10z" fill="#6fd38b"/>' +
    '<path d="M33 19c4-12 16-14 21-11-1 9-11 15-21 11z" fill="#3fa360" transform="translate(0 2)"/>' +
    '<path d="M33 19c4-12 16-14 21-11-1 9-11 15-21 11z" fill="#8be3a2"/>' +
    glans('M14 13c4 1 8 3 11 6') + glans('M50 9c-4 1-8 3-11 7'),

  meditatie: schaduw() +
    // Lotusbloem op water: rust en meditatie
    '<ellipse cx="32" cy="50" rx="24" ry="6" fill="#3d8fe0"/><ellipse cx="32" cy="49" rx="24" ry="5.5" fill="#6cb8ff"/>' +
    '<path d="M32 48C20 48 9 42 6 33c9-1 19 3 26 15z" fill="#c97bd6"/>' +
    '<path d="M32 48C44 48 55 42 58 33c-9-1-19 3-26 15z" fill="#c97bd6"/>' +
    '<path d="M32 48C22 44 15 34 16 22c8 3 15 13 16 26z" fill="#e7a2f0"/>' +
    '<path d="M32 48C42 44 49 34 48 22c-8 3-15 13-16 26z" fill="#e7a2f0"/>' +
    '<path d="M32 48c-6-6-8-18-0-31 8 13 6 25 0 31z" fill="#f6c6fb"/>' +
    '<path d="M32 46c-3-5-4-13 0-22" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"/>' +
    '<circle cx="32" cy="9" r="3" fill="#ffd43b"/>' +
    glans('M10 34c5 1 9 4 12 8'),

  beheer: schaduw() +
    `<path d="${tandwiel(32, 32, 19, 25)}" fill="#4f5d7d" stroke="#4f5d7d" stroke-width="3" stroke-linejoin="round" transform="translate(0 3)"/>` +
    `<path d="${tandwiel(32, 32, 19, 25)}" fill="#7184ad" stroke="#7184ad" stroke-width="3" stroke-linejoin="round"/>` +
    '<circle cx="32" cy="32" r="14" fill="#8a9cc4"/>' +
    '<circle cx="32" cy="32" r="8.5" fill="#ffd43b"/>' +
    '<circle cx="32" cy="32" r="4" fill="#fff"/>' +
    glans('M21 24c1.6-2.4 3.8-4.2 6.4-5.2'),
};

// Kalenderblaadje (Co-ouderschap, Vaste lasten): kleur van de kop en wat er op het blad staat.
const kalender = (kop, donker, blad) =>
  `<rect x="8" y="12" width="48" height="44" rx="7" fill="#b9c6d8" transform="translate(0 3)"/>` +
  `<rect x="8" y="12" width="48" height="44" rx="7" fill="#f4f7fc"/>` +
  `<path d="M8 19a7 7 0 0 1 7-7h34a7 7 0 0 1 7 7v6H8z" fill="${kop}"/>` +
  `<rect x="8" y="23" width="48" height="2.5" fill="${donker}"/>` +
  '<rect x="17" y="6" width="5.5" height="12" rx="2.75" fill="#6f7a8e"/><rect x="41.5" y="6" width="5.5" height="12" rx="2.75" fill="#6f7a8e"/>' +
  glans('M13 18c.6-1.6 1.6-2.4 3-2.8') + blad;
const munt = (cx, cy, r = 10) =>
  `<circle cx="${cx}" cy="${cy + 2.5}" r="${r}" fill="#d99600"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="#ffc233"/>` +
  `<circle cx="${cx}" cy="${cy}" r="${r - 2.6}" fill="none" stroke="#f0a91a" stroke-width="1.6"/>` +
  `<path d="M${cx + 3.6} ${cy - 3.6}a5 5 0 1 0 0 7.2M${cx - 5.5} ${cy - 1.3}h6M${cx - 5.5} ${cy + 1.5}h6" fill="none" stroke="#a86b00" stroke-width="2.2" stroke-linecap="round"/>`;

// Onderdelen van Gezin en Eten (snelkoppelingen op de beginpagina en de tegels in de Gezin-app).
Object.assign(PADEN, {
  cadeaus: schaduw() +
    '<rect x="10" y="29" width="44" height="27" rx="4" fill="#d93a5b"/>' +
    '<rect x="10" y="29" width="44" height="25" rx="4" fill="#ff5c7a"/>' +
    '<path d="M42 29h8a4 4 0 0 1 4 4v17a4 4 0 0 1-4 4h-8z" fill="#f04a6a"/>' +
    '<rect x="10" y="30" width="44" height="3" fill="#000" opacity=".1"/>' +
    '<rect x="6" y="20" width="52" height="11" rx="3.5" fill="#ff8fa6"/>' +
    '<rect x="28" y="20" width="8" height="34" fill="#ffd43b"/><rect x="33" y="20" width="3" height="34" fill="#f0b400"/>' +
    '<path d="M32 20c-4-9-16-11.5-16-4.5 0 5 10 5.5 16 4.5zM32 20c4-9 16-11.5 16-4.5 0 5-10 5.5-16 4.5z" fill="#ffc233"/>' +
    '<path d="M32 20c-3.5-5-10-7-11-4.5M32 20c3.5-5 10-7 11-4.5" fill="none" stroke="#e09a00" stroke-width="1.6" stroke-linecap="round"/>' +
    '<circle cx="32" cy="20" r="3.8" fill="#f0a91a"/>' +
    glans('M10 24.5h12'),

  notities: schaduw(28, 20) +
    '<rect x="9" y="10" width="38" height="47" rx="5" fill="#e0a800"/>' +
    '<rect x="9" y="10" width="38" height="45" rx="5" fill="#ffd84d"/>' +
    '<path d="M9 15a5 5 0 0 1 5-5h28a5 5 0 0 1 5 5v5H9z" fill="#ff8a3d"/>' +
    '<g fill="#8a94a6"><circle cx="16" cy="10" r="2.4"/><circle cx="24" cy="10" r="2.4"/><circle cx="32" cy="10" r="2.4"/><circle cx="40" cy="10" r="2.4"/></g>' +
    '<path d="M15 29h26M15 36h26M15 43h17" stroke="#e8b400" stroke-width="2.6" stroke-linecap="round"/>' +
    '<g transform="rotate(35 49 36)"><rect x="45" y="20" width="9" height="28" fill="#4a8fe7"/><rect x="50" y="20" width="4" height="28" fill="#2f6fd6"/>' +
    '<rect x="45" y="15" width="9" height="6" rx="2" fill="#ff8fb0"/><rect x="45" y="20" width="9" height="4" fill="#c8cfdb"/>' +
    '<path d="M45 48h9l-4.5 9z" fill="#f6d7a7"/><path d="M48.2 54.4h2.6l-1.3 2.6z" fill="#3a3a4a"/></g>',

  nummers: schaduw() +
    '<path d="M38 9a17 17 0 0 1 17 17M38 17a9 9 0 0 1 9 9" fill="none" stroke="#2fbf71" stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M19 9c3-1 6 0 7 3l3 8c1 3 0 5-2 6.5l-3 2c2.5 6 6.5 10 12.5 12.5l2-3c1.5-2 3.5-3 6.5-2l8 3c3 1 4 4 3 7l-1.5 4.5C54 54 50 56 46 55 28 51 12 35 8 17c-1-4 1-6.5 4.5-7.5z" fill="#1f9a58" transform="translate(0 3)"/>' +
    '<path d="M19 9c3-1 6 0 7 3l3 8c1 3 0 5-2 6.5l-3 2c2.5 6 6.5 10 12.5 12.5l2-3c1.5-2 3.5-3 6.5-2l8 3c3 1 4 4 3 7l-1.5 4.5C54 54 50 56 46 55 28 51 12 35 8 17c-1-4 1-6.5 4.5-7.5z" fill="#36cc7c"/>' +
    glans('M11.5 16c1.5 6 4 11.5 7.5 16.5'),

  taken: schaduw() +
    '<rect x="10" y="10" width="40" height="46" rx="5" fill="#8a5a3c" transform="translate(0 3)"/>' +
    '<rect x="10" y="10" width="40" height="46" rx="5" fill="#c08a5c"/>' +
    '<rect x="14" y="16" width="32" height="36" rx="3" fill="#fff"/>' +
    '<rect x="22" y="6" width="16" height="10" rx="3" fill="#8a94a6"/><rect x="26" y="8.5" width="8" height="3" rx="1.5" fill="#5f6a7e"/>' +
    '<g fill="#3fcf6e"><rect x="18" y="21" width="7" height="7" rx="2"/><rect x="18" y="31" width="7" height="7" rx="2"/></g><rect x="18" y="41" width="7" height="7" rx="2" fill="#dde3ee"/>' +
    '<path d="M19.6 24.6l1.6 1.6 2.8-3M19.6 34.6l1.6 1.6 2.8-3" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M29 24.5h12M29 34.5h12M29 44.5h8" stroke="#c9d3e6" stroke-width="2.6" stroke-linecap="round"/>' +
    '<circle cx="48" cy="49" r="10" fill="#2f6fd6" transform="translate(0 2)"/><circle cx="48" cy="49" r="10" fill="#4a8fe7"/>' +
    '<path d="M53 49a5 5 0 1 1-1.6-3.7" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M52.4 41.6v4h-4" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',

  klussen: schaduw() +
    '<g transform="rotate(-14 17 18)"><rect x="14.5" y="13" width="5" height="16" fill="#c8cfdb"/><rect x="12" y="4" width="10" height="13" rx="3.5" fill="#ffd43b"/><rect x="17" y="4" width="5" height="13" rx="2.5" fill="#f0b400"/></g>' +
    '<rect x="43.5" y="8" width="5" height="22" rx="2" fill="#b07a52"/>' +
    '<rect x="36" y="5" width="20" height="8" rx="2.5" fill="#6f7a8e"/><rect x="36" y="5" width="20" height="4" rx="2" fill="#8a94a6"/>' +
    '<path d="M22 27v-5a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v5" fill="none" stroke="#6f7a8e" stroke-width="4"/>' +
    '<rect x="6" y="26" width="52" height="29" rx="5" fill="#c0392b" transform="translate(0 3)"/>' +
    '<rect x="6" y="26" width="52" height="29" rx="5" fill="#ff5c4d"/>' +
    '<rect x="6" y="34" width="52" height="3" fill="#d9443a"/>' +
    '<rect x="27" y="31" width="10" height="9" rx="2.5" fill="#ffd43b"/><rect x="30" y="35" width="4" height="2" rx="1" fill="#c99700"/>' +
    glans('M11 31h10'),

  coouder: schaduw() + kalender('#4a8fe7', '#2f6fd6',
    '<path d="M18 52V34a4 4 0 0 1 4-4h20z" fill="#4a8fe7"/>' +
    '<path d="M46 30v18a4 4 0 0 1-4 4H18z" fill="#ff7a59"/>' +
    '<path d="M46 30 18 52" stroke="#fff" stroke-width="2.4"/>' +
    '<circle cx="25" cy="37" r="2.4" fill="#fff"/><circle cx="39" cy="45" r="2.4" fill="#fff"/>'),

  kijken: schaduw() +
    '<path d="M13 28h38l-4.2 27a3 3 0 0 1-3 2.5H20.2a3 3 0 0 1-3-2.5z" fill="#d9c9c9"/>' +
    '<path d="M13 27h38l-4.2 26.5a3 3 0 0 1-3 2.5H20.2a3 3 0 0 1-3-2.5z" fill="#fff3f3"/>' +
    '<path d="M19.5 27h6.3l1.2 29h-5.2zM29 27h6.3l-.4 29h-5.4zM38.6 27h6.3l-3.6 29h-5z" fill="#ff4d6d"/>' +
    '<g fill="#fff7d6" stroke="#ecc66a" stroke-width="1.2"><circle cx="18" cy="24" r="6"/><circle cx="47" cy="23" r="6"/><circle cx="25" cy="18" r="7"/><circle cx="39" cy="17" r="7"/><circle cx="32" cy="13" r="6.5"/><circle cx="32" cy="23" r="6.5"/></g>' +
    '<g fill="#ffd43b"><circle cx="24" cy="16" r="1.3"/><circle cx="38" cy="19" r="1.3"/><circle cx="31" cy="11" r="1.1"/><circle cx="46" cy="21" r="1.1"/></g>' +
    '<rect x="11" y="25.5" width="42" height="5" rx="2.5" fill="#e8364f"/>',

  dagvragen: schaduw() +
    '<path d="M12 9h40a6 6 0 0 1 6 6v24a6 6 0 0 1-6 6H30l-10 9.5V45h-8a6 6 0 0 1-6-6V15a6 6 0 0 1 6-6z" fill="#d9478f" transform="translate(0 3)"/>' +
    '<path d="M12 9h40a6 6 0 0 1 6 6v24a6 6 0 0 1-6 6H30l-10 9.5V45h-8a6 6 0 0 1-6-6V15a6 6 0 0 1 6-6z" fill="#ff6fb5"/>' +
    '<path d="M32 37s-11-6.5-11-13.5a5.5 5.5 0 0 1 11-1.5 5.5 5.5 0 0 1 11 1.5C43 30.5 32 37 32 37z" fill="#fff"/>' +
    glans('M11 20c0-3.5 1.4-5.5 4-6.2') +
    `<path d="${ster(55, 9, 7, 3)}" fill="#ffd23f" stroke="#ffd23f" stroke-width="1.2" stroke-linejoin="round"/>`,

  weer: schaduw() +
    '<g stroke="#ffb000" stroke-width="3.6" stroke-linecap="round"><path d="M24 3v4M24 37v4M5 22h4M39 22h4M10.6 8.6l2.8 2.8M34.6 32.6l2.8 2.8M10.6 35.4l2.8-2.8M34.6 11.4l2.8-2.8"/></g>' +
    '<circle cx="24" cy="22" r="12" fill="#ffc233"/><circle cx="24" cy="22" r="12" fill="none" stroke="#ffb000" stroke-width="2"/>' +
    '<circle cx="20" cy="18" r="3" fill="#fff" opacity=".55"/>' +
    '<path d="M21 56h28a10 10 0 0 0 1-20 13 13 0 0 0-25-2A11 11 0 0 0 21 56z" fill="#9fb4d0" transform="translate(0 2.5)"/>' +
    '<path d="M21 56h28a10 10 0 0 0 1-20 13 13 0 0 0-25-2A11 11 0 0 0 21 56z" fill="#dfe9f6"/>' +
    '<path d="M26 34.5a13 13 0 0 1 22 .3" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',

  bonnetjes: schaduw(30, 20) +
    '<path d="M12 6h36v48l-4.5-3-4.5 3-4.5-3-4.5 3-4.5-3-4.5 3-4.5-3-4.5 3z" fill="#b9c6d8" transform="translate(0 3)"/>' +
    '<path d="M12 6h36v48l-4.5-3-4.5 3-4.5-3-4.5 3-4.5-3-4.5 3-4.5-3-4.5 3z" fill="#f4f7fc"/>' +
    '<path d="M18 15h24M18 22h18M18 29h21" stroke="#c9d3e6" stroke-width="2.6" stroke-linecap="round"/>' +
    '<path d="M18 38h12" stroke="#4a8fe7" stroke-width="3" stroke-linecap="round"/>' +
    munt(46, 44, 11),

  documenten: schaduw(32, 20) +
    '<rect x="12" y="6" width="40" height="51" rx="5" fill="#10305a" transform="translate(0 3)"/>' +
    '<rect x="12" y="6" width="40" height="51" rx="5" fill="#2860a8"/>' +
    '<path d="M12 11a5 5 0 0 1 5-5h2v51h-2a5 5 0 0 1-5-5z" fill="#1d4e89"/>' +
    '<g fill="none" stroke="#ffd43b" stroke-width="2.2"><circle cx="35" cy="26" r="9.5"/><ellipse cx="35" cy="26" rx="4.2" ry="9.5"/><path d="M25.5 26h19M27 21h16M27 31h16"/></g>' +
    '<rect x="25" y="42" width="20" height="3.2" rx="1.6" fill="#ffd43b"/><rect x="28" y="48" width="14" height="2.6" rx="1.3" fill="#ffd43b" opacity=".7"/>' +
    glans('M47 12c1 1 1.5 2.5 1.5 4'),

  financieel: schaduw() +
    '<rect x="16" y="44" width="8" height="12" rx="3" fill="#d9557f"/><rect x="38" y="44" width="8" height="12" rx="3" fill="#d9557f"/>' +
    '<path d="M11 33c-4 0-5-5-1-5" fill="none" stroke="#ff7aa2" stroke-width="2.6" stroke-linecap="round"/>' +
    '<ellipse cx="31" cy="38" rx="21" ry="15" fill="#e5638a" transform="translate(0 2)"/>' +
    '<ellipse cx="31" cy="37" rx="21" ry="15" fill="#ff8fb0"/>' +
    '<path d="M19 26l1-10 9 6.5z" fill="#ff7aa2"/>' +
    '<ellipse cx="52" cy="38" rx="5.5" ry="6.5" fill="#ff7aa2"/><circle cx="50.5" cy="36.5" r="1.3" fill="#c94a78"/><circle cx="53.5" cy="39.5" r="1.3" fill="#c94a78"/>' +
    '<circle cx="43" cy="31" r="2.2" fill="#3a2a4a"/><circle cx="43.7" cy="30.3" r=".7" fill="#fff"/>' +
    '<rect x="25" y="23" width="12" height="3.2" rx="1.6" fill="#c94a78"/>' +
    glans('M15 34c.6-3 2.2-5.6 4.6-7.4') +
    munt(31, 11, 8),

  lasten: schaduw() + kalender('#2bb673', '#1d8a55',
    '<g fill="#c9d3e6"><rect x="15" y="31" width="7" height="6" rx="1.6"/><rect x="25" y="31" width="7" height="6" rx="1.6"/><rect x="35" y="31" width="7" height="6" rx="1.6"/><rect x="15" y="41" width="7" height="6" rx="1.6"/><rect x="25" y="41" width="7" height="6" rx="1.6"/></g>' +
    '<rect x="45" y="31" width="7" height="6" rx="1.6" fill="#ff7a59"/>') + munt(46, 47, 10),

  luisterbeheer: schaduw() +
    '<path d="M12 38v-6a20 20 0 0 1 40 0v6" fill="none" stroke="#5a3fd6" stroke-width="5.5" stroke-linecap="round"/>' +
    '<path d="M12 37v-5a20 20 0 0 1 40 0v5" fill="none" stroke="#8466ff" stroke-width="4.5" stroke-linecap="round"/>' +
    '<rect x="7" y="34" width="14" height="20" rx="6" fill="#5a3fd6" transform="translate(0 2.5)"/><rect x="7" y="34" width="14" height="20" rx="6" fill="#8466ff"/>' +
    '<rect x="43" y="34" width="14" height="20" rx="6" fill="#5a3fd6" transform="translate(0 2.5)"/><rect x="43" y="34" width="14" height="20" rx="6" fill="#8466ff"/>' +
    '<rect x="16" y="37" width="5" height="14" rx="2.5" fill="#3a2a99"/><rect x="43" y="37" width="5" height="14" rx="2.5" fill="#3a2a99"/>' +
    '<path d="M29 46V32l9-2.5v13" fill="none" stroke="#ff5c7a" stroke-width="2.6" stroke-linejoin="round"/>' +
    '<ellipse cx="26.6" cy="46" rx="3.4" ry="2.8" fill="#ff5c7a"/><ellipse cx="35.6" cy="42.5" rx="3.4" ry="2.8" fill="#ff5c7a"/>',

  menu: schaduw() +
    '<ellipse cx="32" cy="41" rx="27" ry="13" fill="#b9c6d8" transform="translate(0 2.5)"/>' +
    '<ellipse cx="32" cy="41" rx="27" ry="13" fill="#f4f7fc"/>' +
    '<ellipse cx="32" cy="41" rx="19" ry="8.5" fill="#e3eaf5"/>' +
    '<g fill="none" stroke="#ffcf5a" stroke-width="3" stroke-linecap="round"><path d="M17 41c4-6 8 4 12-2s8 4 12-1 6 2 7 3"/><path d="M19 45c4-5 8 3 12-2s8 3 12-1"/><path d="M20 37c3-3 7 2 11-1s7 1 10-1"/></g>' +
    '<circle cx="28" cy="38" r="4" fill="#e8364f"/><circle cx="37" cy="41" r="4" fill="#e8364f"/><circle cx="27" cy="37" r="1.2" fill="#ff8fa0"/>' +
    '<ellipse cx="33" cy="36" rx="2.4" ry="1.4" fill="#4cb84f" transform="rotate(-25 33 36)"/>' +
    '<g transform="rotate(20 46 20)"><rect x="44.5" y="8" width="3.5" height="26" rx="1.75" fill="#9aa3b5"/><path d="M41 6v8a5 5 0 0 0 10.5 0V6" fill="none" stroke="#9aa3b5" stroke-width="2.4" stroke-linecap="round"/><path d="M46.2 6v8" stroke="#9aa3b5" stroke-width="2.4" stroke-linecap="round"/></g>',

  boodschappen: schaduw() +
    '<path d="M4 12h8l6 30h32" fill="none" stroke="#6f7a8e" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<rect x="20" y="10" width="6" height="18" rx="2" fill="#f2c47c" transform="rotate(-18 23 19)"/>' +
    '<g fill="#4cb84f"><ellipse cx="34" cy="13" rx="3.5" ry="7" transform="rotate(-20 34 13)"/><ellipse cx="39" cy="12" rx="3.5" ry="7" transform="rotate(15 39 12)"/></g>' +
    '<circle cx="46" cy="18" r="6" fill="#ff5c4d"/><path d="M46 12.5v-3" stroke="#4cb84f" stroke-width="2" stroke-linecap="round"/>' +
    '<path d="M13 20h45l-4.5 17a3 3 0 0 1-3 2.2H18.5z" fill="#1a8fd4" transform="translate(0 2.5)"/>' +
    '<path d="M13 20h45l-4.5 17a3 3 0 0 1-3 2.2H18.5z" fill="#29b6f6"/>' +
    '<path d="M25 20l1.5 19M37 20v19M49 20l-2 19M15.5 29.5h40" stroke="#1a8fd4" stroke-width="2"/>' +
    '<circle cx="22" cy="50" r="5" fill="#3a4152"/><circle cx="46" cy="50" r="5" fill="#3a4152"/><circle cx="22" cy="50" r="1.8" fill="#c8cfdb"/><circle cx="46" cy="50" r="1.8" fill="#c8cfdb"/>',

  gezond: schaduw() +
    '<path d="M32 16c-6-5-20-4-22 9-2 12 6 30 15 31 3 .3 5-1.5 7-1.5s4 1.8 7 1.5c9-1 17-19 15-31-2-13-16-14-22-9z" fill="#c62c43" transform="translate(0 3)"/>' +
    '<path d="M32 16c-6-5-20-4-22 9-2 12 6 30 15 31 3 .3 5-1.5 7-1.5s4 1.8 7 1.5c9-1 17-19 15-31-2-13-16-14-22-9z" fill="#ff4d5e"/>' +
    '<path d="M32 17c-1-6 0-10 3-13" fill="none" stroke="#8a5a3c" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M34 10c3-6 11-7 15-4-3 5-10 7-15 4z" fill="#4cb84f"/>' +
    glans('M16 26c.8-4.5 3.4-7.6 7-8.6') + '<circle cx="18" cy="35" r="2" fill="#fff" opacity=".5"/>',

  sporten: schaduw() +
    '<rect x="14" y="29" width="36" height="6" rx="3" fill="#8a94a6"/><rect x="14" y="29" width="36" height="3" rx="1.5" fill="#b2bac8"/>' +
    '<g fill="#2f6fd6"><rect x="5" y="20" width="9" height="27" rx="3.5"/><rect x="50" y="20" width="9" height="27" rx="3.5"/></g>' +
    '<g fill="#4a8fe7"><rect x="5" y="18" width="9" height="26" rx="3.5"/><rect x="50" y="18" width="9" height="26" rx="3.5"/></g>' +
    '<g fill="#1e5fc4"><rect x="14" y="22" width="6" height="22" rx="2.5"/><rect x="44" y="22" width="6" height="22" rx="2.5"/></g>' +
    '<g fill="#3577d9"><rect x="14" y="22" width="6" height="20" rx="2.5"/><rect x="44" y="22" width="6" height="20" rx="2.5"/></g>' +
    glans('M8 22v8') + glans('M53 22v8'),

  recepten: schaduw(32, 20) +
    '<rect x="12" y="6" width="40" height="50" rx="5" fill="#d9583a" transform="translate(0 3)"/>' +
    '<rect x="46" y="9" width="6" height="47" rx="2" fill="#fff"/>' +
    '<rect x="12" y="6" width="38" height="50" rx="5" fill="#ff7a59"/>' +
    '<path d="M12 11a5 5 0 0 1 5-5h2v50h-2a5 5 0 0 1-5-5z" fill="#e8603f"/>' +
    '<circle cx="34" cy="28" r="11" fill="#fff"/>' +
    '<path d="M28.5 31.5h11v3.5h-11z" fill="#e3eaf5"/><path d="M28 31.5c-3.5 0-4.6-5.4-.8-6.3.6-3.3 4.2-4.6 6.8-2.6 2.6-2 6.2-.7 6.8 2.6 3.8.9 2.7 6.3-.8 6.3z" fill="#f4f7fc" stroke="#c9d3e6" stroke-width="1.2"/>' +
    '<rect x="25" y="44" width="18" height="3.2" rx="1.6" fill="#fff" opacity=".8"/>' +
    glans('M45 12c1 1 1.4 2.4 1.4 4'),
});

export const icoon = id => PADEN[id] ? `<svg viewBox="0 0 64 64" aria-hidden="true">${PADEN[id]}</svg>` : '';
export const iconenIds = Object.keys(PADEN);
