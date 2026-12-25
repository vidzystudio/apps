// Mode Mon archipel : les couleurs, la lumière et les décors des mondes qui n'existent que dans ce mode.
import * as THREE from './lib/three.module.js';
import { LUMIERES } from './maps.js';
import { ARBRES, MOTIFS, TOUCHES, rocher } from './terrain.js';
import { G } from './toon.js';

const D = LUMIERES.dessin, TAU = Math.PI * 2, CONE7 = new THREE.ConeGeometry(1, 1, 7), CHAPEAU = new THREE.SphereGeometry(1, 16, 8, 0, TAU, 0, Math.PI * 0.5), FIN = new THREE.CylinderGeometry(1, 1, 1, 8);
/** Une couleur plus claire que le blanc : elle rayonne. */
export const vif = (n, k = 1.9) => new THREE.Color(n).multiplyScalar(k);
const ciel = (haut, bas, nuages) => ({ ...D, ciel: haut, brume: haut, fond: bas, nuages });
Object.assign(LUMIERES, {
  lagon: ciel(0x7fdcec, 0x58c8e4, 0xe8fbff), marais: ciel(0x2f7078, 0x265e6a, 0x4a9a92), canyon: ciel(0xffd694, 0xffc474, 0xfff0c4), jade: ciel(0xf9c6d8, 0xf4aecb, 0xffeaf2), rouages: ciel(0xb7a6b8, 0x9a8aa4, 0xdccbd0),
});
const amb = (sol, ...arbres) => arbres.map((arbre) => ({ sol, arbre }));

/** Les maps de ces mondes. Elles ne sont pas proposées dans les combats. */
export const CONTREES = [
  { id: 'lagon', lumiere: 'lagon', c: '#2fd0c8', arbre: 'palmier', motif: 'plage', cotes: [0xfdf0cc, 0xe8c88c, 0xd0a878, 0x3fbcc4, 0x2a9cb4], chemin: ['#e6c88e', '#f2d9a6', '#c9a566'], rocher: [0xe8a08c, 0xf8c4b0], pierre: [0xf6e8cc, 0xfff4e0, 0xe6d2ac, 0xfaeed6],
    ambiances: amb(['#f7e4b0', '#fdf0ca', '#d8ba78'], [0xb8ec5a, 0x5cc050, 0x2f9650], [0xd4f060, 0x7ccc48, 0x46a048], [0x9ce87a, 0x44b868, 0x268a5c], [0xe6ee5a, 0xa0cc44, 0x64a03c]) },
  { id: 'marais', lumiere: 'marais', c: '#35e0b0', arbre: 'champignon', motif: 'spores', meteo: 'spores', cotes: [0x8cb89a, 0x5a7c78, 0x46626a, 0x384e5c, 0x2c3e4c], chemin: ['#8a7a80', '#a08e92', '#6a5a66'], rocher: [0x5c6c80, 0x7c90a0], pierre: [0x6c8088, 0x88a09e, 0x7a9094, 0x9cb4ac],
    ambiances: amb(['#6fa58c', '#82b69a', '#4b7c6c'], [0xff5a9c, 0xffc4dc, 0xc42c78], [0x9a6cff, 0xdcc8ff, 0x6438c8], [0xff9440, 0xffe0b8, 0xcc5c20], [0x38c8e8, 0xd0f8ff, 0x1c88b4]) },
  { id: 'canyon', lumiere: 'canyon', c: '#ffa53a', arbre: 'saguaro', motif: 'desert', cotes: [0xf6c48c, 0xd9804e, 0xb85a40, 0xe0945c, 0xa24a3c], chemin: ['#f6d6a2', '#fde6bd', '#d6a468'], rocher: [0xc86a48, 0xe8966a], pierre: [0xe8a878, 0xf6c498, 0xd89064, 0xfad2a8],
    ambiances: amb(['#eda868', '#f6bc80', '#c67a48'], [0x9adc6a, 0x4ca85a, 0x2c7c50], [0xb0d864, 0x64a448, 0x3c7840], [0x7cd48c, 0x3a9c70, 0x246c58], [0xc4dc6c, 0x80a84c, 0x507c3c]) },
  { id: 'jade', lumiere: 'jade', c: '#3fc47c', arbre: 'bambou', motif: 'petales', meteo: 'petales', cotes: [0xf4fff0, 0xb4d8c0, 0x84b4a4, 0x6c9c94, 0x5c8888], chemin: ['#e4dcd4', '#f4eee8', '#bcb0aa'], rocher: [0xa8b4b0, 0xd0dcd4], pierre: [0xd84a40, 0xf0e4d8, 0xc03a38, 0xf8f0e8],
    ambiances: amb(['#b0dc98', '#c2e8ac', '#7cb470'], [0xa8e85c, 0x58bc4c, 0x2f9048], [0xffd0e4, 0xff94c0, 0xe0649c], [0xc4ec64, 0x7cc44c, 0x489440], [0xffe0ec, 0xffa8c8, 0xe87cac]) },
  { id: 'rouages', lumiere: 'rouages', c: '#e0a04a', arbre: 'cheminee', motif: 'ferraille', meteo: 'cendres', cotes: [0xd8dce4, 0x8890a4, 0x687088, 0xb87840, 0x4c5470], chemin: ['#d09a68', '#e4b484', '#a06c44'], rocher: [0x687084, 0x949cb0], pierre: [0x98a0b4, 0xc8ccd8, 0xb87c48, 0xdca868],
    ambiances: amb(['#aab2c0', '#bcc4d0', '#7a8496'], [0xe0904c, 0xb8683c, 0x8c4a34], [0xd8b45c, 0xb0883c, 0x806030], [0x7ab8b0, 0x4c9490, 0x346c74], [0xd87c60, 0xb0544c, 0x843c44]) },
];

// ---------- Les arbres ----------
Object.assign(ARBRES, {
  palmier(P, [clair, moyen, fonce], al, s) {
    let x = 0; for (let i = 0; i < 6; i++) { P.add(G.tube, i % 2 ? 0xc08a58 : 0xa87448, { p: [x * s, (0.3 + i * 0.58) * s, 0], s: [(0.3 - i * 0.022) * s, 0.64 * s, (0.3 - i * 0.022) * s], r: [0, 0, -0.05 - i * 0.035] }); x += 0.05 + i * 0.035; }
    const y = 3.6; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2, c = [clair, moyen, moyen, fonce][i % 4], bx = Math.cos(a), bz = Math.sin(a); for (const [d, h, l, t] of [[0.62, 0.16, 1.3, -0.12], [1.55, -0.16, 1.15, 0.62]]) P.add(G.boule, c, { p: [(x + bx * d) * s, (y + h) * s, bz * d * s], s: [l * 0.52 * s, 0.09 * s, 0.32 * s], r: [0, -a, -t], contour: true }); }
    P.add(G.petite, clair, { p: [x * s, (y + 0.12) * s, 0], s: 0.34 * s }); for (const a of [0.4, 2.5, 4.4]) P.add(G.petite, 0x7a4a34, { p: [(x + Math.cos(a) * 0.32) * s, (y - 0.3) * s, Math.sin(a) * 0.32 * s], s: 0.23 * s });
  },
  champignon(P, [chapeau, points, dessous], al, s) {
    const un = (x, z, h, r, a) => {
      P.add(G.tronc, 0xf4e8d4, { p: [x * s, h * 0.5 * s, z * s], s: [r * 0.34 * s, h * s, r * 0.34 * s], r: [0, 0, a] }); const cx = x - Math.sin(a) * h * 0.5; P.add(CHAPEAU, chapeau, { p: [cx * s, h * 0.93 * s, z * s], s: [r * s, r * 0.82 * s, r * s], r: [0, 0, a] }).add(G.tube, dessous, { p: [cx * s, h * 0.93 * s, z * s], s: [r * 0.97 * s, 0.1 * s, r * 0.97 * s], r: [0, 0, a] });
      for (const [t, e, q] of [[0.9, 0.35, 0.2], [2.2, 0.75, 0.17], [3.6, 0.6, 0.22], [5, 0.8, 0.15], [1.5, 0.95, 0.13], [0, 0.03, 0.2]]) P.add(G.petite, points, { p: [(cx + Math.cos(t) * Math.sin(e) * r * 0.98) * s, (h * 0.93 + Math.cos(e) * r * 0.8) * s, (z + Math.sin(t) * Math.sin(e) * r * 0.98) * s], s: [q * r * s, 0.07 * s, q * r * s], r: [Math.sin(t) * e, 0, -Math.cos(t) * e], contour: false });
    }; un(0, 0, 2.9, 1.5, 0.06); un(0.95, 0.5, 1.35, 0.68, -0.2); un(-0.8, 0.65, 0.95, 0.5, 0.22);
  },
  saguaro(P, [clair, moyen, fonce], al, s) {
    const col = (x, z, y, h, r) => { P.add(FIN, moyen, { p: [x * s, (y + h / 2) * s, z * s], s: [r * s, h * s, r * s] }).add(G.boule, moyen, { p: [x * s, (y + h) * s, z * s], s: [r * s, r * 0.9 * s, r * s] }); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; P.add(G.cube, i % 2 ? clair : fonce, { p: [(x + Math.cos(a) * r * 0.97) * s, (y + h * 0.52) * s, (z + Math.sin(a) * r * 0.97) * s], s: [0.09 * s, h * 0.95 * s, 0.09 * s], r: [0, -a, 0], contour: false }); } };
    col(0, 0, 0, 3, 0.5); for (const [k, y, h] of [[1, 1.5, 1.15], [-1, 1.05, 1.35]]) { P.add(FIN, moyen, { p: [k * 0.68 * s, y * s, 0], s: [0.29 * s, 0.8 * s, 0.29 * s], r: [0, 0, 1.57] }).add(G.petite, moyen, { p: [k * 1.06 * s, y * s, 0], s: 0.31 * s }); col(k * 1.06, 0, y, h, 0.29); }
    for (const [x, y, c] of [[0, 3.5, 0xff5f8d], [1.06, 2.95, 0xffd23a]]) { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; P.add(G.mini, c, { p: [(x + Math.cos(a) * 0.17) * s, y * s, Math.sin(a) * 0.17 * s], s: [0.15 * s, 0.09 * s, 0.15 * s] }); } P.add(G.mini, 0xfff0a8, { p: [x * s, (y + 0.07) * s, 0], s: 0.1 * s, contour: false }); }
  },
  bambou(P, [clair, moyen, fonce], al, s) {
    for (const [x, z, h, a] of [[0, 0, 4.2, 0.04], [0.5, 0.25, 3.3, -0.1], [-0.45, 0.3, 3.7, 0.12], [0.1, -0.45, 3.1, -0.03]]) {
      const n = 5, pas = h / n; for (let i = 0; i < n; i++) { const y = (i + 0.5) * pas, px = x - Math.sin(a) * y; P.add(FIN, 0x7cc454, { p: [px * s, y * s, z * s], s: [0.14 * s, pas * 0.96 * s, 0.14 * s], r: [0, 0, a] }).add(FIN, 0xd8f08c, { p: [(x - Math.sin(a) * i * pas) * s, (i * pas + 0.04) * s, z * s], s: [0.18 * s, 0.09 * s, 0.18 * s], r: [0, 0, a], contour: false }); }
      for (const [k, d] of [[0.62, 0.62], [0.8, 0.7], [1, 0.62]]) { const y = h * k, px = x - Math.sin(a) * y; for (let i = 0; i < 3; i++) { const t = i * 2.09 + k * 9; P.add(G.boule, [clair, moyen, fonce][(i + Math.round(k * 10)) % 3], { p: [(px + Math.cos(t) * d * 0.62) * s, (y + 0.1) * s, (z + Math.sin(t) * d * 0.62) * s], s: [d * 0.72 * s, 0.24 * s, 0.38 * s], r: [0, -t, -0.25] }); } }
    }
  },
  cheminee(P, [clair, moyen, fonce], al, s) {
    const tuyau = (x, z, h, r, c) => { P.add(G.tube, c, { p: [x * s, h * 0.5 * s, z * s], s: [r * s, h * s, r * s] }); for (const k of [0.12, 0.55, 0.98]) P.add(G.tube, clair, { p: [x * s, h * k * s, z * s], s: [r * 1.25 * s, 0.17 * s, r * 1.25 * s] }); P.add(G.tube, 0x2a1c30, { p: [x * s, (h + 0.03) * s, z * s], s: [r * 0.8 * s, 0.1 * s, r * 0.8 * s], contour: false }); };
    tuyau(0, 0, 3.1, 0.42, moyen); tuyau(0.8, 0.2, 2, 0.28, fonce); tuyau(-0.72, 0.28, 1.5, 0.26, moyen); P.add(G.tube, fonce, { p: [0.4 * s, 1.2 * s, 0.1 * s], s: [0.17 * s, 0.9 * s, 0.17 * s], r: [0, 0, 1.57] }); engrenage(P, 0, 1.75 * s, 0.5 * s, 0.52 * s, 0xffd05a);
    for (const [x, y, r] of [[0.05, 3.65, 0.42], [0.4, 4.15, 0.52], [0, 4.6, 0.4], [0.85, 2.5, 0.28]]) P.add(G.feuillage, 0xf4f0f6, { p: [x * s, y * s, 0], s: r * s });
  },
});
/** Une roue dentée debout, tournée vers la caméra. */
function engrenage(P, x, y, z, r, c, a = 0, couche = 0) { const X = couche ? 0 : Math.PI / 2; P.add(G.tube, c, { p: [x, y, z], s: [r * 0.8, r * 0.3, r * 0.8], r: [X, 0, 0] }).add(G.tube, 0x4a4058, { p: couche ? [x, y + r * 0.14, z] : [x, y, z + r * 0.14], s: [r * 0.32, r * 0.1, r * 0.32], r: [X, 0, 0], contour: false }); for (let i = 0; i < 8; i++) { const t = a + (i / 8) * TAU, u = Math.cos(t) * r * 0.86, v = Math.sin(t) * r * 0.86; P.add(G.cube, c, { p: couche ? [x + u, y, z + v] : [x + u, y + v, z], s: couche ? [r * 0.36, r * 0.3, r * 0.3] : [r * 0.36, r * 0.3, r * 0.3], r: couche ? [0, -t, 0] : [0, 0, t] }); } }

// ---------- Ce qui se récolte ----------
export const FILONS = {
  spore(P, al, s) { rocher(P, s * 0.62, al, [0x4c5c6c, 0x6a7c88]); for (const [x, z, h, r] of [[0, 0.1, 1.5, 0.58], [0.72, 0.3, 1, 0.42], [-0.7, 0.25, 1.15, 0.45], [0.15, 0.8, 0.7, 0.32]]) P.add(G.tube, 0xe8fff0, { p: [x * s, h * 0.5 * s, z * s], s: [r * 0.3 * s, h * s, r * 0.3 * s] }).add(CHAPEAU, vif(0x35f0a0, 1.6), { p: [x * s, h * s, z * s], s: [r * s, r * 0.9 * s, r * s] }).add(G.petite, vif(0xe8ffc0), { p: [x * s, (h + r * 0.85) * s, z * s], s: 0.1 * s, contour: false }); },
  ambre(P, al, s) { rocher(P, s, al, [0xa8503c, 0xd07c54]); for (const [x, y, z, r] of [[0, 1, 0.25, 0.46], [0.6, 0.7, 0.4, 0.34], [-0.58, 0.66, 0.35, 0.37], [0.1, 0.5, 0.85, 0.28]]) P.add(G.galet, 0xff9a1a, { p: [x * s, y * s, z * s], s: [r * s, r * 1.15 * s, r * s], flat: true }).add(G.petite, vif(0xffd84a), { p: [(x - 0.08) * s, (y + r * 0.5) * s, (z + r * 0.62) * s], s: r * 0.38 * s, contour: false }); },
  jade(P, al, s) { ARBRES.cristal(P, [0x4cd890, 0xb8f8cc, 0x1f9c68], al, s * 0.74); for (const [x, z] of [[0.85, 0.6], [-0.75, 0.7]]) P.add(G.anneau, 0x7cecac, { p: [x * s, 0.25 * s, z * s], s: [0.24 * s, 0.24 * s, 0.4 * s], r: [1.2, x, 0] }); },
  rouage(P, al, s) { rocher(P, s * 0.7, al, [0x5c6478, 0x8890a4]); engrenage(P, 0, 1.25 * s, 0.35 * s, 0.78 * s, 0xffc84a, 0.2); engrenage(P, 0.78 * s, 0.6 * s, 0.6 * s, 0.5 * s, 0xe08a4a); engrenage(P, -0.72 * s, 0.55 * s, 0.65 * s, 0.48 * s, 0xd8dce8, 0.3); },
};
export const MORCEAUX = {
  spore: (P) => P.add(G.tube, 0xe8fff0, { p: [0, -0.1, 0], s: [0.08, 0.28, 0.08] }).add(CHAPEAU, vif(0x35f0a0, 1.6), { p: [0, 0.02, 0], s: [0.26, 0.24, 0.26] }), ambre: (P) => P.add(G.galet, vif(0xffa81a, 1.5), { s: [0.24, 0.28, 0.22], flat: true }),
  jade: (P) => P.add(G.anneau, 0x4cd890, { s: [0.2, 0.2, 0.34] }), rouage: (P) => engrenage(P, 0, 0, 0, 0.3, 0xffc84a),
};

// ---------- Les touches peintes au sol et les petits décors ----------
Object.assign(TOUCHES, {
  plage(x, px, pz, t, sol, al) { x.strokeStyle = sol[2]; x.lineWidth = t * 0.07; const l = t * (0.3 + al() * 0.25); x.beginPath(); x.moveTo(px - l, pz); x.quadraticCurveTo(px - l / 2, pz - t * 0.16, px, pz); x.quadraticCurveTo(px + l / 2, pz + t * 0.16, px + l, pz); x.stroke(); },
  spores(x, px, pz, t, sol, al) { x.fillStyle = al() < 0.4 ? '#8cffd0' : sol[2]; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(px + (al() - 0.5) * t * 0.7, pz + (al() - 0.5) * t * 0.4, t * (0.05 + al() * 0.08), 0, 7); x.fill(); } },
  desert(x, px, pz, t, sol, al) { x.strokeStyle = sol[2]; x.lineWidth = t * 0.06; let a = al() * 6; x.beginPath(); x.moveTo(px, pz); for (let i = 0; i < 3; i++) { a += (al() - 0.5) * 1.6; px += Math.cos(a) * t * 0.28; pz += Math.sin(a) * t * 0.2; x.lineTo(px, pz); } x.stroke(); },
  petales(x, px, pz, t, sol, al) { x.fillStyle = al() < 0.6 ? '#ff9cc4' : '#ffe0ec'; x.beginPath(); x.ellipse(px, pz, t * 0.15, t * 0.075, al() * 3, 0, 7); x.fill(); },
  ferraille(x, px, pz, t, sol, al) { x.fillStyle = sol[2]; for (const d of [-0.22, 0.22]) { x.beginPath(); x.arc(px + d * t, pz, t * 0.07, 0, 7); x.fill(); } x.fillRect(px - t * 0.4, pz + t * 0.15, t * 0.8, t * 0.04); },
});
const semis = (n, al, f) => { for (let i = 0; i < n; i++) f((al() - 0.5) * 3, (al() - 0.5) * 3, i); };
const fleur = (P, x, z, c, coeur) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; P.add(G.mini, c, { p: [x + Math.cos(a) * 0.13, 0.12, z + Math.sin(a) * 0.13], s: [0.1, 0.045, 0.1], contour: false }); } P.add(G.mini, coeur, { p: [x, 0.15, z], s: 0.07, contour: false }); };
Object.assign(MOTIFS, {
  plage(P, k, al) {
    if (k < 2) semis(1, al, (x, z) => { const c = k ? 0xff8a5a : 0xffc04a; for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; P.add(G.boule, c, { p: [x + Math.cos(a) * 0.24, 0.08, z + Math.sin(a) * 0.24], s: [0.24, 0.08, 0.11], r: [0, -a, 0] }); } });
    else if (k === 2) semis(3, al, (x, z, i) => P.add(CONE7, [0xffe6d8, 0xffb0b8, 0xfff6e8][i], { p: [x, 0.09, z], s: [0.14, 0.36, 0.14], r: [1.4, 0, al() * 6], flat: true }));
    else if (k === 3) P.add(G.boule, 0xffffff, { p: [0, 0.36, 0], s: 0.38 }).add(G.tube, 0xff4d5e, { p: [0, 0.36, 0], s: [0.392, 0.16, 0.392], r: [0.5, 0, 0.3], contour: false });
    else if (k === 4) for (const [x, h, a] of [[0, 0.9, 0], [0.24, 0.65, -0.5], [-0.24, 0.7, 0.5]]) P.add(FIN, 0xff6a7a, { p: [x, h * 0.45, 0], s: [0.1, h, 0.1], r: [0, 0, a] }).add(G.mini, 0xffa0a8, { p: [x - Math.sin(a) * h * 0.5, h * 0.92, 0], s: 0.14 });
    else semis(3, al, (x, z) => P.add(G.galet, 0xfff0d0, { p: [x, 0.05, z], s: [0.36, 0.12, 0.28], flat: true, contour: false }));
  },
  spores(P, k, al) {
    if (k < 3) semis(3, al, (x, z) => P.add(FIN, 0xe8f4e0, { p: [x, 0.14, z], s: [0.045, 0.28, 0.045], contour: false }).add(CHAPEAU, [0xff5a9c, 0x9a6cff, 0xff9440][k], { p: [x, 0.24, z], s: [0.17, 0.14, 0.17] }));
    else if (k === 3) for (const [x, z, h] of [[0, 0, 0.9], [0.36, 0.2, 0.6]]) P.add(FIN, 0x3c6a5c, { p: [x, h * 0.5, z], s: [0.05, h, 0.05], contour: false }).add(G.petite, vif(0x8cffc8, 1.6), { p: [x, h, z], s: 0.15 });
    else if (k === 4) P.add(G.tube, 0x3aa89c, { p: [0, 0.05, 0], s: [0.85, 0.05, 0.62], contour: false }).add(G.tube, 0x7cc454, { p: [0.25, 0.1, 0.1], s: [0.26, 0.05, 0.26] }).add(G.petite, 0xff8ac0, { p: [0.25, 0.2, 0.1], s: [0.12, 0.1, 0.12], contour: false });
    else semis(4, al, (x, z) => P.add(G.cone, 0x4c9470, { p: [x, 0.25, z], s: [0.08, 0.55, 0.06], r: [0, 0, (al() - 0.5) * 0.8], contour: false }));
  },
  desert(P, k, al) {
    if (k < 2) semis(2, al, (x, z) => P.add(G.caillou, k ? 0xd07c54 : 0xf4c890, { p: [x, 0.1, z], s: 0.16 + al() * 0.14, flat: true }));
    else if (k === 2) P.add(G.boule, 0x5cb064, { p: [0, 0.32, 0], s: [0.38, 0.36, 0.38] }).add(G.petite, 0xff5f8d, { p: [0, 0.7, 0], s: [0.15, 0.1, 0.15] });
    else if (k === 3) { P.add(G.boule, 0xfff4e0, { p: [0, 0.24, 0], s: [0.34, 0.27, 0.36] }).add(G.cube, 0xfff4e0, { p: [0, 0.1, 0.32], s: [0.3, 0.18, 0.24] }); for (const q of [-1, 1]) P.add(G.mini, 0x3a2030, { p: [q * 0.14, 0.28, 0.3], s: 0.085, contour: false }).add(G.cone, 0xf4e2c0, { p: [q * 0.42, 0.42, 0], s: [0.1, 0.42, 0.1], r: [0, 0, -q * 0.9] }); }
    else if (k === 4) for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; P.add(G.cone, 0xb4b85c, { p: [Math.cos(a) * 0.2, 0.22, Math.sin(a) * 0.2], s: [0.09, 0.6, 0.05], r: [Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7], contour: false }); }
    else semis(2, al, (x, z) => P.add(G.tube, 0xf8cc94, { p: [x, 0.03, z], s: [0.55, 0.05, 0.3], contour: false }));
  },
  petales(P, k, al) {
    if (k < 2) semis(2, al, (x, z) => fleur(P, x, z, k ? 0xffffff : 0xff94c0, 0xffd24a));
    else if (k === 2) P.add(G.cube, 0xd8dcd4, { p: [0, 0.14, 0], s: [0.6, 0.28, 0.6] }).add(G.cube, 0xc4ccc4, { p: [0, 0.5, 0], s: [0.26, 0.5, 0.26] }).add(G.cube, vif(0xffd878, 1.4), { p: [0, 0.88, 0], s: [0.38, 0.3, 0.38] }).add(CONE7, 0x9ca8a4, { p: [0, 1.18, 0], s: [0.5, 0.34, 0.5], flat: true });
    else if (k === 3) semis(2, al, (x, z) => { for (const [d, a, h] of [[-0.12, 0.45, 0.5], [0, 0.05, 0.72], [0.13, -0.4, 0.55]]) P.add(G.cone, 0x5cb458, { p: [x + d, h * 0.42, z], s: [0.075, h, 0.05], r: [0, 0, a], contour: false }); });
    else if (k === 4) P.add(G.galet, 0xb8c4c0, { p: [0, 0.14, 0], s: [0.52, 0.2, 0.44], flat: true }).add(G.galet, 0xd4dcd8, { p: [0.03, 0.42, 0], s: [0.34, 0.16, 0.3], flat: true }).add(G.galet, 0xb8c4c0, { p: [0, 0.64, 0], s: [0.2, 0.11, 0.18], flat: true });
    else semis(5, al, (x, z) => P.add(G.mini, 0xffb4d0, { p: [x, 0.05, z], s: [0.12, 0.03, 0.08], contour: false }));
  },
  ferraille(P, k, al) {
    if (k < 2) semis(1, al, (x, z) => engrenage(P, x, 0.09, z, 0.34, k ? 0xe08a4a : 0xffc84a, al() * 3, 1));
    else if (k === 2) semis(3, al, (x, z) => P.add(new THREE.CylinderGeometry(1, 1, 1, 6), 0xd8dce8, { p: [x, 0.09, z], s: [0.15, 0.16, 0.15], flat: true }).add(FIN, 0x8890a4, { p: [x, 0.2, z], s: [0.07, 0.16, 0.07], contour: false }));
    else if (k === 3) P.add(G.tube, 0xd84a40, { p: [0, 0.42, 0], s: [0.34, 0.8, 0.34] }).add(G.tube, 0xf4f0e8, { p: [0, 0.44, 0], s: [0.355, 0.16, 0.355], contour: false }).add(G.tube, 0x8890a4, { p: [0, 0.84, 0], s: [0.37, 0.07, 0.37] });
    else if (k === 4) P.add(G.cube, 0xc8884c, { p: [0, 0.3, 0], s: [0.62, 0.6, 0.62], r: [0, 0.4, 0] }).add(G.cube, 0x8c5838, { p: [0, 0.3, 0], s: [0.66, 0.1, 0.66], r: [0, 0.4, 0], contour: false });
    else semis(3, al, (x, z) => P.add(G.caillou, 0x6c748c, { p: [x, 0.08, z], s: 0.13 + al() * 0.1, flat: true }));
  },
});
