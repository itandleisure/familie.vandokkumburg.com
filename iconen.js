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

  beheer: schaduw() +
    `<path d="${tandwiel(32, 32, 19, 25)}" fill="#4f5d7d" stroke="#4f5d7d" stroke-width="3" stroke-linejoin="round" transform="translate(0 3)"/>` +
    `<path d="${tandwiel(32, 32, 19, 25)}" fill="#7184ad" stroke="#7184ad" stroke-width="3" stroke-linejoin="round"/>` +
    '<circle cx="32" cy="32" r="14" fill="#8a9cc4"/>' +
    '<circle cx="32" cy="32" r="8.5" fill="#ffd43b"/>' +
    '<circle cx="32" cy="32" r="4" fill="#fff"/>' +
    glans('M21 24c1.6-2.4 3.8-4.2 6.4-5.2'),
};

export const icoon = id => PADEN[id] ? `<svg viewBox="0 0 64 64" aria-hidden="true">${PADEN[id]}</svg>` : '';
export const iconenIds = Object.keys(PADEN);
