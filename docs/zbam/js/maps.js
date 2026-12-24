// Les maps : leur plan (îles et ponts), leurs couleurs, leur décor et leur particularité.
import { TERRAIN as T } from './reglages.js';

const TAU = Math.PI * 2, rond = (a, d, r, amb) => ({ x: Math.cos(a) * d, z: Math.sin(a) * d, r, amb });
const amb = (sol, arbre) => ({ sol, arbre });
const suite = (l) => l.map((o, i) => [o, l[(i + 1) % l.length]]);

/** Les ambiances de lumière : ciel, soleil, ombres et couleurs de l'image finale. */
export const LUMIERES = {
  jour: { soleil: 0xffe9c4, force: 3.1, bas: 0x8f7fe0, haut: 0xc9d4ff, lueur: 1.15, sol: 0xf2f0f6, decor: 0xffffff, fonce: 0.5, fond: 0x6d55a8, ciel: 0xb79ae6, brume: 0xc3a4ea, bord: 0xffe2b0, nuages: 0xd9c4f6, halo: 0.9, sat: 1.08, contraste: 1.12, vignette: 0.35, ombre: [0.92, 0.9, 1.16], clair: [1.03, 1, 0.97], lampes: 0.9, heros: 0.1, angle: [-20, 30, 14] },
  soir: { soleil: 0xffc79a, force: 3.3, bas: 0x5c58c8, haut: 0x9aa4f0, lueur: 1.45, sol: 0xaab2c6, decor: 0xd2d2e2, fonce: 0.42, fond: 0x33225c, ciel: 0x4c3a86, brume: 0x5b4594, bord: 0xffb87c, nuages: 0x7f68c0, halo: 1.1, sat: 1.0, contraste: 1.12, vignette: 0.45, ombre: [0.86, 0.9, 1.24], clair: [1.05, 1, 0.94], lampes: 1.4, heros: 0.3, angle: [-26, 26, 10] },
  nuit: { soleil: 0xb4ccff, force: 2.7, bas: 0x3f4cb0, haut: 0x6f92e4, lueur: 1.5, sol: 0xa2aac8, decor: 0xb8c0e0, fonce: 0.38, fond: 0x141a44, ciel: 0x1c2458, brume: 0x26306c, bord: 0x9adcff, nuages: 0x4a5aa8, halo: 1.3, sat: 0.98, contraste: 1.12, vignette: 0.5, ombre: [0.82, 0.92, 1.24], clair: [1, 1.01, 1.03], lampes: 2, heros: 0.55, angle: [-20, 28, -16] },
};

export const MAPS = [
  {
    id: 'iles', lumiere: 'soir', nom: 'ÎLES FLOTTANTES', texte: 'La map d\'origine : treize îles, des ponts et des coffres partout.', c: '#86c943', piege: 'AUCUN PIÈGE', arbre: 'feuille', motif: 'fleurs',
    ciel: { fond: 0xe7a6dc, brume: 0xf0b4dc, soleil: 0xfff0d8, bas: 0xd9a0e0 }, nuages: [0xffd3ea, 0xf5b4dc, 0xd9a4ea, 0xffe3e6], cotes: [0xa8e05a, 0xc08496, 0xa06a8a, 0x82517c, 0x64406f], chemin: ['#c99763', '#dcae78', '#b98556'], rocher: [0xa9a3b5, 0xc2bccb], pierre: [0xb8b2c0, 0xd6d0da, 0xc8c2cf, 0xdcd6e0],
    // Une ambiance par île : trois teintes de sol, trois teintes de feuillage
    ambiances: [
      amb(['#86c943', '#96d651', '#76b83a'], [0xff9fc8, 0xff83b5, 0xffbcd8]), amb(['#e0a13e', '#edb655', '#cf8d31'], [0xff8a3a, 0xf56a2f, 0xffb04a]), amb(['#dcefff', '#f4fbff', '#bcdcf5'], [0xbfe6ff, 0xe9f8ff, 0x93cdf5]), amb(['#58b98a', '#6accA0', '#46a378'], [0x2fa37a, 0x3dbd8a, 0x258a68]),
      amb(['#efd78c', '#f8e6a6', '#dfc173'], [0x7cc24a, 0x9ada5c, 0x62a83c]), amb(['#a98ae0', '#bca0f0', '#9676cf'], [0x8f6bff, 0xb38cff, 0x7450e0]), amb(['#b4d94a', '#c6e85c', '#a0c63c'], [0xffd447, 0xffe27a, 0xf5b92e]),
    ],
    /** Une grande île au centre, un anneau de six îles, puis un deuxième anneau plus loin. */
    plan(al, A) {
      const dec = al() * TAU, n = T.iles, centre = { x: 0, z: 0, r: T.centre, amb: A[0] }, pres = [], loin = [], ponts = [];
      for (let i = 0; i < n; i++) pres.push(rond(dec + (i / n) * TAU, T.distance + (al() - 0.5) * 2, T.rayonIle + al() * 1.2, A[1 + i]));
      for (let i = 0; i < n; i++) loin.push(rond(dec + ((i + 0.5) / n) * TAU, T.loin + (al() - 0.5) * 3, T.rayonLoin + al() * 1.5, A[1 + ((i + 3) % n)])); // décalé d'un demi-cran
      for (const b of pres) ponts.push([centre, b]); for (let i = 0; i < n; i++) { if (i % 2) ponts.push([pres[i], pres[(i + 1) % n]]); ponts.push([pres[i], loin[i]], [pres[(i + 1) % n], loin[i]]); }
      return { iles: [centre, ...pres, ...loin], ponts };
    },
  },
  {
    id: 'pole', lumiere: 'soir', nom: 'PÔLE GLAGLA', texte: 'Un grand lac gelé au milieu, des sapins de Noël et de la neige. Sur la glace, tout le monde patine.', c: '#8fd0ff', piege: 'ÇA GLISSE', arbre: 'sapin', motif: 'neige', meteo: 'neige', glace: true,
    ciel: { fond: 0x5f8fd8, brume: 0x86b0ec, soleil: 0xfff4e4, bas: 0x9cb8f0 }, nuages: [0x86aeea, 0x6c98e0, 0x9cc0f4, 0x5c88d2], cotes: [0xf4faff, 0xa8cdf0, 0x7ba8dc, 0x5c82c4, 0x4a62a8], chemin: ['#a4bfe0', '#c0d6f0', '#8fb0d8'], rocher: [0x9fb4d4, 0xe8f2ff], pierre: [0xa8c0e0, 0xe4f0ff, 0xc4dcf6, 0xf4faff],
    ambiances: [amb(['#d8e6f8', '#e8f2fd', '#c4d6ee'], [0x2f8a5c, 0x3a9c68, 0x267850]), amb(['#d0e2f6', '#e2eefc', '#bcd2ec'], [0x2a7a6a, 0x349080, 0x20685a]), amb(['#dcd8f4', '#ebe8fc', '#cac4ea'], [0x3c8a4a, 0x4aa05a, 0x2f7a3e]), amb(['#cce8ec', '#e0f4f6', '#b8dce4'], [0x2f8a5c, 0x3a9c68, 0x267850])],
    /** Un lac entouré d'un anneau de huit îles, et quatre grands icebergs au loin. */
    plan(al, A) {
      const dec = al() * TAU, centre = { x: 0, z: 0, r: 20, amb: A[0], lac: 14 }, anneau = [], loin = [];
      for (let i = 0; i < 8; i++) anneau.push(rond(dec + (i / 8) * TAU, 43 + (i % 2) * 3, 11 + al(), { ...A[1 + (i % 3)] }));
      for (let i = 0; i < 4; i++) loin.push({ ...rond(dec + ((i + 0.25) / 4) * TAU, 71, 13 + al(), A[1 + (i % 3)]), lac: 7.5 });
      return { iles: [centre, ...anneau, ...loin], ponts: [...anneau.filter((_, i) => i % 2 === 0).map((b) => [centre, b]), ...suite(anneau), ...loin.flatMap((o, i) => [[anneau[i * 2], o], [anneau[i * 2 + 1], o]])] };
    },
  },
  {
    id: 'marmite', lumiere: 'soir', nom: 'LA MARMITE', texte: 'Un volcan mal éteint. Des geysers de lave jaillissent sans prévenir, ou presque : surveille les cercles.', c: '#ff6a2a', piege: 'GEYSERS DE LAVE', arbre: 'brule', motif: 'braises', meteo: 'cendres', geysers: true,
    ciel: { fond: 0x7a2a3a, brume: 0xa8402e, soleil: 0xffe0c0, bas: 0xff8a5a }, nuages: [0xe0561c, 0xb8301a, 0xff8a26, 0x942016], cotes: [0x9a8290, 0x5a4654, 0x463542, 0xa03a22, 0xff7a1f], chemin: ['#9c8690', '#b8a2a8', '#7c6872'], rocher: [0x4a3c4c, 0x6a5666], pierre: [0x5a4a5c, 0x7c6a7c, 0x6a586a, 0x8c788a],
    ambiances: [amb(['#6e5a6a', '#7d6878', '#5f4c5c'], [0xff7a2a, 0xe8481f, 0xffb52a]), amb(['#7a5652', '#8c645e', '#6a4844'], [0xe8481f, 0xc42a1a, 0xff7a2a]), amb(['#5c5670', '#6b6480', '#4e4860'], [0xffb52a, 0xff8a2a, 0xffd75a]), amb(['#80684e', '#94795a', '#6e5842'], [0xff5a3a, 0xd9361f, 0xff8a4a])],
    /** Un cratère d'où partent quatre bras en spirale. */
    plan(al, A) {
      const dec = al() * TAU, centre = { x: 0, z: 0, r: 19, amb: A[0] }, iles = [centre], ponts = [], bras = [];
      for (let i = 0; i < 4; i++) { const a = dec + (i / 4) * TAU, l = [rond(a, 38, 13 + al(), A[1 + (i % 3)]), rond(a + 0.62, 58, 11.5 + al(), A[1 + ((i + 1) % 3)]), rond(a + 1.12, 74, 11 + al(), A[1 + ((i + 2) % 3)])]; bras.push(l); iles.push(...l); ponts.push([centre, l[0]], [l[0], l[1]], [l[1], l[2]]); }
      bras.forEach((l, i) => ponts.push([l[1], bras[(i + 1) % 4][0]])); return { iles, ponts };
    },
  },
  {
    id: 'sucrerie', lumiere: 'jour', nom: 'LA SUCRERIE', texte: 'Des îles en gâteau et des arbres en sucette. Saute sur les gélatines pour t\'envoler d\'une île à l\'autre.', c: '#ff8fce', piege: 'TRAMPOLINES', arbre: 'sucette', motif: 'bonbons', passage: 'gelatine',
    ciel: { fond: 0x9adcf4, brume: 0xc0ecfa, soleil: 0xfff4e0, bas: 0xffc0e4 }, nuages: [0xffffff, 0xffdcf0, 0xfff2d8, 0xd8f4ff], cotes: [0xffffff, 0xffce94, 0xa8623e, 0xffce94, 0xa8623e], chemin: ['#a8623e', '#c47c52', '#8a4c30'], rocher: [0xffa8d0, 0xfff0f8], pierre: [0xffffff, 0xff5f7d, 0xffffff, 0xffe0ec],
    ambiances: [amb(['#ffb0d8', '#ffc4e4', '#ff9ccc'], [0xff4d7d, 0xffffff, 0xff7fa8]), amb(['#a4ecd0', '#bcf6e0', '#8adcbc'], [0x2ec4a0, 0xffffff, 0x5fe0c0]), amb(['#ffe48c', '#fff0ac', '#fad470'], [0xffa21f, 0xffffff, 0xffc84a]), amb(['#d0b8ff', '#e0ccff', '#bca0f4'], [0x9a5cff, 0xffffff, 0xb98cff])],
    /** Un nid d'abeille : un gâteau central et deux couronnes serrées. */
    plan(al, A) {
      const dec = al() * TAU, centre = { x: 0, z: 0, r: 17, amb: A[0] }, un = [], deux = [];
      for (let i = 0; i < 6; i++) un.push(rond(dec + (i / 6) * TAU, 37, 13 + al(), A[1 + (i % 3)])); for (let i = 0; i < 6; i++) deux.push(rond(dec + ((i + (i % 2 ? 0.2 : -0.2)) / 6) * TAU, 71, 13 + al() * 1.5, A[(i + 2) % 4]));
      return { iles: [centre, ...un, ...deux], ponts: [...un.map((b) => [centre, b]), ...suite(un).filter((_, i) => i % 2), ...un.map((b, i) => [b, deux[i]]), ...suite(deux).filter((_, i) => i % 2 === 0)], passages: [[1, 4], [7, 9], [8, 11], [10, 12], [2, 12]] };
    },
  },
  {
    id: 'nebuleuse', lumiere: 'nuit', nom: 'NÉBULEUSE', texte: 'Perdu dans l\'espace, entre des cristaux géants. Les portails te jettent à l\'autre bout de la map.', c: '#a97bff', piege: 'PORTAILS', arbre: 'cristal', motif: 'etoiles', meteo: 'etoiles', passage: 'portail',
    ciel: { fond: 0x2a1a5c, brume: 0x3c2880, soleil: 0xf4ecff, bas: 0x9a7bff }, nuages: [0x5a34b8, 0x8a44d8, 0x3448b8, 0xc05ae0], cotes: [0xa894ff, 0x5a48b4, 0x483894, 0x382a78, 0x281e5c], chemin: ['#3f9cd0', '#6cd4ee', '#2f7cb4'], rocher: [0x6a5cb8, 0x9a8ae8], pierre: [0x5f50b0, 0x9484ec, 0x7a6ad0, 0xb0a2ff],
    ambiances: [amb(['#6a5ac4', '#7a6ad6', '#5b4cb2'], [0x5cf0ff, 0x2fc8e8, 0xb8fbff]), amb(['#8a52c0', '#9c62d2', '#7844ac'], [0xff7af0, 0xe04fd0, 0xffb8f8]), amb(['#4a70c8', '#5a82da', '#3e60b4'], [0x9dff8a, 0x5fe06a, 0xd4ffc4]), amb(['#7a5ea8', '#8c70ba', '#6a5096'], [0xffd75a, 0xffb52a, 0xfff0a8])],
    /** Deux anneaux d'îles : quatre grandes autour du centre, huit petites au loin. */
    plan(al, A) {
      const dec = al() * TAU, centre = { x: 0, z: 0, r: 18, amb: A[0] }, un = [], deux = [];
      for (let i = 0; i < 4; i++) un.push(rond(dec + (i / 4) * TAU, 41, 15.5 + al(), A[1 + (i % 3)])); for (let i = 0; i < 8; i++) deux.push(rond(dec + ((i + 0.5) / 8) * TAU, 72, 10.5 + al(), A[(i + 1) % 4]));
      return { iles: [centre, ...un, ...deux], ponts: [...un.map((b) => [centre, b]), ...un.flatMap((b, i) => [[b, deux[i * 2]], [b, deux[(i * 2 + 7) % 8]]]), ...suite(deux).filter((_, i) => i % 2 === 0)], passages: [[5, 9], [7, 11], [0, 6], [1, 3], [8, 12]] };
    },
  },
];
export const mapDe = (id) => MAPS.find((m) => m.id === id) ?? MAPS[Math.floor(Math.random() * MAPS.length)];

/** Un ciel peint pour les scènes de fin, assorti à la map. Les îles d'origine gardent leur image. */
export function peindreCiel(map) {
  const c = document.createElement('canvas'), L = c.width = 2048, H = c.height = 640, x = c.getContext('2d'), hex = (v, a = '') => '#' + v.toString(16).padStart(6, '0') + a, { fond, brume } = map.ciel, g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, hex(fond)); g.addColorStop(0.62, hex(brume)); g.addColorStop(1, hex(map.nuages[1])); x.fillStyle = g; x.fillRect(0, 0, L, H);
  const disque = (px, py, r, f) => { x.fillStyle = f; for (const d of [-L, 0, L]) { x.beginPath(); x.arc(px + d, py, r, 0, 7); x.fill(); } };
  if (map.meteo) for (let i = 0; i < 260; i++) disque(Math.random() * L, Math.random() * H * 0.6, 0.8 + Math.random() * 2.4, map.id === 'marmite' ? '#ffc23acc' : '#ffffffdd'); // étoiles, flocons ou étincelles
  disque(L * 0.3, H * 0.24, 70, '#ffffff33'); disque(L * 0.3, H * 0.24, 50, hex(map.ciel.soleil));
  for (let k = 0; k < 3; k++) for (let i = 0; i < 15; i++) { const px = ((i + Math.random() * 0.6) / 15) * L, y = H * (0.66 + k * 0.13); for (let n = 0; n < 5; n++) disque(px + (n - 2) * 38, y + Math.abs(n - 2) * 13, 34 + Math.random() * 26, hex(map.nuages[(k + 1) % 4])); }
  return c;
}
