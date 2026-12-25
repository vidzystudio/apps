// Les maps : leur plan (îles et ponts), leurs couleurs, leur décor et leur particularité.
import { TERRAIN as T } from './reglages.js';

const TAU = Math.PI * 2, rond = (a, d, r, amb) => ({ x: Math.cos(a) * d, z: Math.sin(a) * d, r, amb });
const amb = (sol, arbre) => ({ sol, arbre });
const suite = (l) => l.map((o, i) => [o, l[(i + 1) % l.length]]);

/** Le dessin d'anime : la même lumière franche partout, seule la couleur du ciel change d'une map à l'autre. */
const DESSIN = { net: true, soleil: 0xffffff, force: Math.PI, bas: 0xffffff, haut: 0xffffff, lueur: 0, sol: 0xffffff, decor: 0xffffff, fonce: 1, fond: 0xf6b8a4, ciel: 0xf9c0ac, brume: 0xf9c0ac, bord: 0xffffff, nuages: 0xffd9c4, halo: 0.55, sat: 1, contraste: 1, vignette: 0, ombre: [1, 1, 1], clair: [1, 1, 1], lampes: 0, heros: 0, angle: [-19, 27, 3] };
/** Les ambiances de lumière : ciel, soleil, ombres et couleurs de l'image finale. */
export const LUMIERES = {
  dessin: DESSIN,
  givre: { ...DESSIN, ciel: 0xb4dcf8, brume: 0xb4dcf8, fond: 0x9ccbf2, nuages: 0xe6f5ff },
  fournaise: { ...DESSIN, ciel: 0xf98d58, brume: 0xf98d58, fond: 0xf2643a, nuages: 0xffc06a },
  bonbon: { ...DESSIN, ciel: 0xaee8f4, brume: 0xaee8f4, fond: 0xa0e0f2, nuages: 0xffffff },
  cosmos: { ...DESSIN, ciel: 0x4434a0, brume: 0x4434a0, fond: 0x4434a0, nuages: 0x8a5ce0 },
};

export const MAPS = [
  {
    id: 'iles', lumiere: 'dessin', nom: 'ÎLES FLOTTANTES', texte: 'La map d\'origine : treize îles, des ponts et des coffres partout.', c: '#86c943', piege: 'AUCUN PIÈGE', arbre: 'touffu', motif: 'pres',
    ciel: { fond: 0xf9c0ac, brume: 0xf9c0ac, soleil: 0xffffff, bas: 0xffffff }, nuages: [0xffffff, 0xffffff, 0xffffff, 0xffffff], cotes: [0xf4e2cd, 0xd9bfb8, 0xc3a5b0, 0xb592a8, 0xb592a8], chemin: ['#fbe2c4', '#fdebd3', '#efcfab'], rocher: [0xf0ddcc, 0xf7e9da], pierre: [0xf3e0cd, 0xf9ebdc, 0xecd5c2, 0xf6e6d6],
    // Une ambiance par île : le sol, ses taches, ses brins d'herbe ; les feuillages, clair, moyen, foncé
    ambiances: [
      amb(['#b4dc7c', '#bfe48a', '#7fb352'], [0xd2ec4a, 0x8fce4a, 0x5fa845]), amb(['#f3c987', '#f8d69c', '#cf9452'], [0xffc24d, 0xf58a3c, 0xd9622f]), amb(['#e4f1f7', '#f2f9fc', '#a9c9dc'], [0xf6fcff, 0xbfe2f2, 0x8fc0dc]), amb(['#a2dfba', '#b2e8c8', '#62b088'], [0xa8f0c0, 0x4fc592, 0x2f9c78]),
      amb(['#f6e3a8', '#faedbf', '#d3b464'], [0xd8ec6a, 0x94cc50, 0x66a544]), amb(['#d3bff0', '#dfcff6', '#a184d0'], [0xe0b8ff, 0xb07af0, 0x8656cc]), amb(['#d0e673', '#dcee8c', '#98b845'], [0xffe45c, 0xf7bb35, 0xdd9328]),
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
    id: 'pole', lumiere: 'givre', nom: 'PÔLE GLAGLA', texte: 'Un grand lac gelé au milieu, des sapins de Noël et de la neige. Sur la glace, tout le monde patine.', c: '#8fd0ff', piege: 'ÇA GLISSE', arbre: 'sapin', motif: 'neige', meteo: 'neige', glace: true,
    ciel: { fond: 0x8cc4f0, brume: 0xb4dcf8, soleil: 0xffffff, bas: 0xffffff }, nuages: [0xffffff, 0xe6f5ff, 0xffffff, 0xd4ebfc], cotes: [0xffffff, 0xcfe4f6, 0xb0cfec, 0x9cc0e6, 0x9cc0e6], chemin: ['#b7cfea', '#d2e3f5', '#92b0d6'], rocher: [0xc2d8ee, 0xe4f1fc], pierre: [0xc6daf0, 0xe2effb, 0xd4e5f6, 0xf0f8ff], brise: [0xffffff, 0xd8f0ff, 0xffffff],
    ambiances: [
      amb(['#e6f1fa', '#f8fcff', '#a9c8e4'], [0x4cc08a, 0x2f9c74, 0x1f7a68]), amb(['#d8eafa', '#ecf6ff', '#9dc0e2'], [0x48b8a4, 0x2c948a, 0x1d7274]),
      amb(['#e6e0f8', '#f4f0ff', '#b8acde'], [0x7cc45c, 0x4ea04c, 0x348044]), amb(['#d2eeee', '#e8fafa', '#98cad0'], [0x4cc08a, 0x2f9c74, 0x1f7a68]),
    ],
    /** Un lac entouré d'un anneau de huit îles, et quatre grands icebergs au loin. */
    plan(al, A) {
      const dec = al() * TAU, centre = { x: 0, z: 0, r: 20, amb: A[0], lac: 14 }, anneau = [], loin = [];
      for (let i = 0; i < 8; i++) anneau.push(rond(dec + (i / 8) * TAU, 43 + (i % 2) * 3, 11 + al(), { ...A[1 + (i % 3)] }));
      for (let i = 0; i < 4; i++) loin.push({ ...rond(dec + ((i + 0.25) / 4) * TAU, 71, 13 + al(), A[1 + (i % 3)]), lac: 7.5 });
      return { iles: [centre, ...anneau, ...loin], ponts: [...anneau.filter((_, i) => i % 2 === 0).map((b) => [centre, b]), ...suite(anneau), ...loin.flatMap((o, i) => [[anneau[i * 2], o], [anneau[i * 2 + 1], o]])] };
    },
  },
  {
    id: 'marmite', lumiere: 'fournaise', nom: 'LA MARMITE', texte: 'Un volcan mal éteint. Des geysers de lave jaillissent sans prévenir, ou presque : surveille les cercles.', c: '#ff6a2a', piege: 'GEYSERS DE LAVE', arbre: 'brule', motif: 'braises', meteo: 'cendres', geysers: true,
    ciel: { fond: 0xf2643a, brume: 0xf9a068, soleil: 0xfff0c0, bas: 0xffffff }, nuages: [0xffc06a, 0xff9a4a, 0xffd88a, 0xf97c42], cotes: [0xc49aa0, 0x8c6276, 0x744c66, 0xc04a34, 0xff8a3a], chemin: ['#e2bfae', '#efd3c4', '#b98d86'], rocher: [0x8c6a80, 0xa98498], pierre: [0x9a7488, 0xb8909e, 0xa88092, 0xc8a2ac], brise: [0xffc23a, 0xff7a2a, 0xffe27a],
    ambiances: [
      amb(['#a37e90', '#b28e9f', '#7a5870'], [0xffb84a, 0xf97434, 0xd64630]), amb(['#ba8672', '#c99884', '#8c5c52'], [0xff8a4a, 0xe84e34, 0xb8302e]),
      amb(['#8f86aa', '#9f97ba', '#6a6088'], [0xffd95c, 0xffa632, 0xe07428]), amb(['#c6a076', '#d4b089', '#98744c'], [0xff9a5a, 0xf05a3a, 0xc23a34]),
    ],
    /** Un cratère d'où partent quatre bras en spirale. */
    plan(al, A) {
      const dec = al() * TAU, centre = { x: 0, z: 0, r: 19, amb: A[0] }, iles = [centre], ponts = [], bras = [];
      for (let i = 0; i < 4; i++) { const a = dec + (i / 4) * TAU, l = [rond(a, 38, 13 + al(), A[1 + (i % 3)]), rond(a + 0.62, 58, 11.5 + al(), A[1 + ((i + 1) % 3)]), rond(a + 1.12, 74, 11 + al(), A[1 + ((i + 2) % 3)])]; bras.push(l); iles.push(...l); ponts.push([centre, l[0]], [l[0], l[1]], [l[1], l[2]]); }
      bras.forEach((l, i) => ponts.push([l[1], bras[(i + 1) % 4][0]])); return { iles, ponts };
    },
  },
  {
    id: 'sucrerie', lumiere: 'bonbon', nom: 'LA SUCRERIE', texte: 'Des îles en gâteau et des arbres en sucette. Saute sur les gélatines pour t\'envoler d\'une île à l\'autre.', c: '#ff8fce', piege: 'TRAMPOLINES', arbre: 'sucette', motif: 'bonbons', passage: 'gelatine',
    ciel: { fond: 0x9adcf4, brume: 0xc0ecfa, soleil: 0xffffff, bas: 0xffffff }, nuages: [0xffffff, 0xffdcf0, 0xfff2d8, 0xd8f4ff], cotes: [0xffffff, 0xffdcae, 0xcf9266, 0xffdcae, 0xcf9266], chemin: ['#efbd8a', '#f8d3a8', '#cf9262'], rocher: [0xffb4d6, 0xffe6f3], pierre: [0xffffff, 0xff7a96, 0xffffff, 0xffd4e4], brise: [0xff8fc4, 0xffffff, 0xffe27a],
    ambiances: [
      amb(['#ffbfe0', '#ffd2ea', '#f58cc0'], [0xff6a96, 0xffffff, 0xff9cbc]), amb(['#aef0d6', '#c6f8e6', '#74cfae'], [0x3ed0ac, 0xffffff, 0x7ce8cc]),
      amb(['#ffeaa0', '#fff3be', '#eac05c'], [0xffb040, 0xffffff, 0xffd46a]), amb(['#d9c5ff', '#e6d8ff', '#ab8ce8'], [0xaa74ff, 0xffffff, 0xc8a4ff]),
    ],
    /** Un nid d'abeille : un gâteau central et deux couronnes serrées. */
    plan(al, A) {
      const dec = al() * TAU, centre = { x: 0, z: 0, r: 17, amb: A[0] }, un = [], deux = [];
      for (let i = 0; i < 6; i++) un.push(rond(dec + (i / 6) * TAU, 37, 13 + al(), A[1 + (i % 3)])); for (let i = 0; i < 6; i++) deux.push(rond(dec + ((i + (i % 2 ? 0.2 : -0.2)) / 6) * TAU, 71, 13 + al() * 1.5, A[(i + 2) % 4]));
      return { iles: [centre, ...un, ...deux], ponts: [...un.map((b) => [centre, b]), ...suite(un).filter((_, i) => i % 2), ...un.map((b, i) => [b, deux[i]]), ...suite(deux).filter((_, i) => i % 2 === 0)], passages: [[1, 4], [7, 9], [8, 11], [10, 12], [2, 12]] };
    },
  },
  {
    id: 'nebuleuse', lumiere: 'cosmos', nom: 'NÉBULEUSE', texte: 'Perdu dans l\'espace, entre des cristaux géants. Les portails te jettent à l\'autre bout de la map.', c: '#a97bff', piege: 'PORTAILS', arbre: 'cristal', motif: 'etoiles', meteo: 'etoiles', passage: 'portail',
    ciel: { fond: 0x3a2c8c, brume: 0x6a4cc8, soleil: 0xfff6d8, bas: 0xffffff }, nuages: [0x8a5ce0, 0x6a4cd0, 0xb070f0, 0x5a6ae0], cotes: [0xd4c8ff, 0x9a88ec, 0x7c6ad6, 0x6454bc, 0x5446a8], chemin: ['#bfeef8', '#dcfaff', '#84c4e2'], rocher: [0x9c8cec, 0xbcb0fa], pierre: [0x9080e4, 0xb8aafa, 0xa494f0, 0xd0c6ff], brise: [0xfff0a8, 0x9ff4ff, 0xffb8f8],
    ambiances: [
      amb(['#a592f2', '#b5a5f9', '#7562cc'], [0xc8fbff, 0x5ce4f6, 0x34b4e0]), amb(['#d69af2', '#e2aefa', '#a866cc'], [0xffd0fb, 0xff8cf0, 0xd85cd4]),
      amb(['#8aacf8', '#a0befd', '#5c7cd4'], [0xe0ffd4, 0x9cf48c, 0x5ccc78]), amb(['#bba0ee', '#cbb4f7', '#8a6cc8'], [0xfff6c0, 0xffdc66, 0xf4ae3c]),
    ],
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
