// Les tenues des héros : chaque skin remplace des couleurs du modèle, ajoute des accessoires et parfois une aura. Purement visuel.
import * as THREE from './lib/three.module.js';
import { G } from './toon.js';
import { teintureDe } from './teinture.js';
import { boyau, etoilePlate, feuille, tour } from './sculpture.js';

export const PRIX = [300, 700, 1500];
export const NIVEAUX_SKIN = [{ nom: 'RARE', c: '#5cc8ff' }, { nom: 'ÉPIQUE', c: '#c07bff' }, { nom: 'LÉGENDAIRE', c: '#ffd21f' }];

// Les couleurs d'origine de chaque modèle, rangées par partie. Un skin donne une nouvelle couleur par partie (0 : on garde).
const PARTIES = {
  robot: [[0xdcd8de], [0x7b798c], [0x4b4a5c], [0xffc21a], [0xffd84a], [0x4be8ff]], // tête, casque, corps, gants, pouces, yeux
  cactus: [[0x74c22e, 0x5fae2a], [0x4c9a2a, 0x3f7f1f], [0xe92f3f], [0xc41f35], [0xa4532a], [0x6e3520], [0xff5f7d], [0xffc022]], // peau, rayures, foulard x2, chapeau x2, fleur, or
  etoile: [[0x3450e0], [0x4f2a9c], [0x35196e], [0xffcf33, 0xffc022, 0xffd84a], [0xffd83a, 0xffee5a], [0xfff1d6], [0xfff27a, 0xffd21f]], // corps, cape x2, couronne, mains, col, yeux
  renard: [[0xf77f2a], [0x6b3a2a, 0x5f3a2e], [0xf6dfc0], [0xea2437], [0xc91a30], [0x3c9a4a], [0xffc022], [0xd4d3e6]], // poil, bout des oreilles, ventre, foulard x2, yeux, garde, lame
  scarabee: [[0x15807f, 0x15908c], [0x23a09c], [0xf4dcb4], [0xffc022], [0xffd83a], [0x5b5a70, 0x3f4258], [0xb4aec6]], // armure, casque, visage, or, yeux, pieds, marteau
  crabe: [[0xf4432f], [0xe03428], [0x37343f], [0xf9cf8e], [0xf6dfc0], [0x9c1c1c]], // carapace, pattes, bandana, ventre, os, creux
  raton: [[0xa8959c, 0x85747f], [0x574a54, 0x5a4c56], [0x4d8f2c], [0x66ab38, 0x7cc53e], [0x3b7022], [0xf0e4dc, 0xd6c0ba, 0xeadcd6], [0xb9a4a8], [0xd8f04a]], // poil, masque, habit x3, museau, queue, yeux
  chouette: [[0x413f98, 0x3f3f96], [0x302d70], [0xa593a2], [0xeadbd8, 0xf7ece8, 0xe2d3d6], [0xffc022], [0xffb52a], [0x39c0ff]], // capuche, doublure, tête, plumes, or, yeux, gemmes
  pingouin: [[0x3c3a58], [0x1f78d8], [0xf3f1f8, 0xe6e4f0], [0xf3dfc0], [0xe8cfab], [0xffa21f, 0xff9a1f], [0xff8a1f], [0x4fd0ff], [0x2fb4ff]], // plumes, habit, ventre, col x2, bec, lunettes, verres, yeux
  sorciere: [[0xa0d92e], [0x7a35c0], [0x4d2085], [0x5b3a98], [0xffc022], [0xffcf33], [0x9a35e0], [0xff8a22], [0xffd23a], [0x8a2ad0], [0xf3e8a8]], // peau, robe x2, pieds, or, joues, flamme x3, yeux, ventre
  citrouille: [[0xff8a1f], [0xd9660f], [0x4a3560], [0xa02a8c], [0xf6efee], [0xff7a1a], [0xfff04a], [0x8a4a22], [0x5aa82c], [0xffc022], [0xb6f52e]], // écorce x2, cape x2, corps, yeux x2, tige, feuille, or, lanterne
  axolotl: [[0xfaaac4, 0xf7a0bc], [0xf4566e], [0xffa3b4], [0xf98ba6], [0x3c4cb4], [0x26307c], [0x5567d6], [0xfbe3c4], [0xa65c2c], [0x25c4f4], [0x2f7dff], [0x6ff0ff]], // peau, branchies x2, queue, habit x3, motifs, bâton, perle, yeux x2
};

const PI = Math.PI, W = 0xffffff, cotes = [-1, 1], NEIGE = 0xf4f8ff, OR = 0xffc93a;
const CORNE = boyau([[0, 0, 0], [0.18, 0.2, 0], [0.24, 0.5, 0], [0.06, 0.82, 0]], [0.17, 0.15, 0.1, 0.01], { n: 12, tour: 10 });
const PIC = new THREE.ConeGeometry(0.2, 0.95, 5), PAN = feuille(1, 0.24, 0.06), ASTRE = etoilePlate(0.26, 0.11, 0.07);
const AILE = new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [0.5, 0.75], [1.35, 1.05], [1.15, 0.6], [1.3, 0.25], [0.95, 0.12], [0.95, -0.3], [0.55, -0.2], [0.3, -0.5]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.07, bevelEnabled: false });
/** Accessoires posés sur le corps. Chaque fonction reçoit les pièces, puis ses réglages. */
const bonnet = (y, k = 1, z = 0, rouge = 0xe92f3f) => (P) => P.add(boyau([[0, 0, 0], [0.02, 0.32, -0.02], [-0.16, 0.68, -0.1], [-0.55, 0.78, -0.14], [-0.82, 0.5, -0.1]].map((p) => p.map((v) => v * k)), [0.74, 0.62, 0.4, 0.24, 0.12].map((v) => v * k), { n: 16, tour: 18 }), rouge, { p: [0, y, z] })
  .add(G.anneau, NEIGE, { p: [0, y + 0.02, z], s: [0.68 * k, 0.68 * k, 0.62 * k], r: [PI / 2, 0, 0] }).add(G.boule, NEIGE, { p: [-0.86 * k, y + 0.42 * k, z - 0.1 * k], s: 0.24 * k });
const cornes = (x, y, z, c = 0x2a1a24, k = 1) => (P) => { for (const q of cotes) P.add(CORNE, c, { p: [q * x, y, z], s: k, r: [0, q < 0 ? PI : 0, 0] }); };
const couronne = (y, k = 1, z = 0, c = OR, gemme = 0xff3d6e) => (P) => {
  P.add(tour([[0.44, 0], [0.5, 0.2], [0.46, 0.2], [0.4, 0]].map((p) => p.map((v) => v * k)), { n: 20 }), c, { p: [0, y, z] });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; P.add(G.cone, c, { p: [Math.sin(a) * 0.48 * k, y + 0.36 * k, z + Math.cos(a) * 0.48 * k], s: [0.16 * k, 0.4 * k, 0.12 * k], r: [0, a, 0] }).add(G.petite, i % 2 ? W : gemme, { p: [Math.sin(a) * 0.5 * k, y + 0.12 * k, z + Math.cos(a) * 0.5 * k], s: 0.08 * k, contour: false }); }
};
const aureole = (y, c = 0xffe27a, k = 1) => (P) => P.add(new THREE.TorusGeometry(0.62 * k, 0.085, 8, 32), c, { p: [0, y, -0.1], r: [PI / 2 - 0.2, 0, 0] });
const ailes = (y, z, c, k = 1) => (P) => { for (const q of cotes) P.add(AILE, c, { p: [q * 0.25, y, z], s: k, r: [0, q < 0 ? PI - 0.45 : 0.45, 0] }); };
const pics = (c, y, z, n = 3, k = 1) => (P) => { for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.55; P.add(PIC, c, { p: [Math.sin(a) * 0.75, y + Math.cos(a) * 0.25, z], s: k * (i % 2 === (n >> 1) % 2 ? 1.35 : 0.95), r: [-0.75, 0, -a], flat: true }); } };
const noeud = (x, y, z, c, k = 1) => (P) => { for (const q of cotes) P.add(G.boule, c, { p: [x + q * 0.24 * k, y, z], s: [0.25 * k, 0.19 * k, 0.12 * k], r: [0, 0, q * 0.45] }); P.add(G.boule, c, { p: [x, y, z + 0.05], s: 0.12 * k }); };
const lunettes = (y, z, x = 0.36, k = 1) => (P) => { for (const q of cotes) P.add(G.cube, 0x14141f, { p: [q * x, y, z], s: [0.52 * k, 0.32 * k, 0.12], r: [0, q * 0.32, 0] }).add(G.cube, W, { p: [q * x - 0.12, y + 0.05, z + 0.075], s: [0.06, 0.2 * k, 0.02], r: [0, q * 0.32, -0.5], contour: false }); P.add(G.cube, 0x14141f, { p: [0, y + 0.06, z + 0.05], s: [0.3, 0.08, 0.1] }); };
const astres = (l) => (P) => { for (const [x, y, z, s, c] of l) P.add(ASTRE, c, { p: [x, y, z], s, r: [0, Math.atan2(x, z), 0.2] }); };

// id du héros : trois tenues (rare, épique, légendaire). c : une couleur par partie. acc : accessoires. aura : couleurs des particules. ton : couleur de l'interface.
export const SKINS = {
  robot: [
    { n: 'TÊTE BRÛLÉE', c: [0x4a4f63, 0x2c3042, 0x232636, 0xff4a2f, 0xff7a4a, 0xff5a3a], ton: '#ff5a3a', habit: 0x3a3f52 },
    { n: 'PÈRE ZBAM', c: [0xfff0e2, 0xe92f3f, 0xc41f35, 0x2fae5a, 0x54cf7c, 0x4be8ff], ton: '#e92f3f', noel: true, habit: 0xf4f8ff, tete: [bonnet(0.4, 0.74, -0.04)] },
    { n: 'TOUT EN OR', c: [0xffd84a, 0xf0a51e, 0xa8661a, 0xfff3b8, 0xffffff, 0xffffff], ton: '#ffd21f', aura: [0xffd21f, 0xfff6c0], habit: 0xffe9a0, tete: [couronne(0.46, 0.8, -0.05)] },
  ],
  cactus: [
    { n: 'SHÉRIF DE NUIT', c: [0x5b62c9, 0x3f3f96, 0xffd21f, 0xe09a12, 0x2a2d4a, 0x1a1c30, 0xb98cff, 0xdfe6ff], ton: '#7f86ff', pantalon: 0x34385c },
    { n: 'CACTUS GIVRÉ', c: [0x8fdcf2, 0x55b4e0, 0x2f7dff, 0x1f5cc8, 0xeef6ff, 0x9cc4ea, 0xffffff, 0xdfe6ff], ton: '#8fdcf2', pantalon: 0x6f9cc8, dos: [pics(0xd6f6ff, 0.12, -0.3, 5, 0.62)] },
    { n: 'EL DIABLO', c: [0xd8283a, 0x9c1426, 0x26202c, 0x15121a, 0x26202c, 0xff7a1a, 0xffb52a, 0xffb52a], ton: '#ff3a3a', aura: [0xff5a1f, 0xffd21f], pantalon: 0x4a2028, tete: [cornes(0.4, 0.42, 0.05, 0xf6e6c8, 0.75)] },
  ],
  etoile: [
    { n: 'ÉTOILE BONBON', c: [0xff7fc0, 0x8fe3d8, 0x55bfb4, 0xfff0a8, 0xffb6de, 0xffffff, 0xffffff], ton: '#ff7fc0', pantalon: 0x7c3f86 },
    { n: 'ÉTOILE DE MER', c: [0xff7a3a, 0x1f9fc0, 0x146a90, 0xffe0c0, 0xffb07a, 0xfff1d6, 0xffffff], ton: '#ff8a4a', pantalon: 0x1c5a78 },
    { n: 'TROU NOIR', c: [0x1d1730, 0x5a1fc0, 0x260a5c, 0xc07bff, 0xe0a8ff, 0x8a4dff, 0xff7af0], ton: '#c07bff', pantalon: 0x2c2246, aura: [0x8a4dff, 0xff7af0], tete: [aureole(1.02, 0xff7af0, 0.95)] },
  ],
  renard: [
    { n: 'RENARD POLAIRE', c: [0xf2f7ff, 0x8fb4e0, 0xffffff, 0x2f8fff, 0x1f68c8, 0x2f8fff, 0xdfe6ff, 0xbfeaff], ton: '#9fd0ff', habit: 0xeaf2ff },
    { n: 'OMBRE NINJA', c: [0x34324a, 0x1c1a2a, 0x8a88a8, 0xe92f3f, 0xb01a30, 0xff4a5a, 0x7b798c, 0xeef0ff], ton: '#ff4a5a', habit: 0x5c5878, front: 0xe92f3f },
    { n: 'NEUF QUEUES', c: [0xd92a2a, 0xffc93a, 0xfff0d0, 0xffc93a, 0xe09a12, 0xffb52a, 0xffe27a, 0xffe27a], ton: '#ff5a2a', aura: [0xff7a1a, 0xffd21f], habit: 0xffe9b8, queues: 8 },
  ],
  scarabee: [
    { n: 'COCCINELLE', c: [0xe0303a, 0xf04a4a, 0xf4dcb4, 0x26242e, 0xffffff, 0x26242e, 0x4a4656], ton: '#ff5a5a', cuir: 0x2a2632, habit: 0x34303e },
    { n: 'CHEVALIER ROYAL', c: [0x3450c8, 0xf0f2fa, 0xf4dcb4, 0xffd21f, 0x6fd0ff, 0x8a8fb0, 0xffe27a], ton: '#6f8fff', cuir: 0x26305e, tete: [astres([[0, 0.36, 0.4, 0.62, 0xffd21f]])] },
    { n: 'SCARABÉE MAUDIT', c: [0x3a2458, 0x5a2f8c, 0x8a7aa0, 0x7dff5a, 0x9dff6a, 0x241838, 0x7dff5a], ton: '#8dff6a', cuir: 0x2e2240, aura: [0x7dff5a, 0x5a2f8c], habit: 0x8a7aa0, dos: [pics(0x7dff5a, 0.2, -0.32, 5, 0.6)] },
  ],
  crabe: [
    { n: 'CRABE DES GLACES', c: [0x4fb0f0, 0x2f8bd6, 0xeef6ff, 0xe6f6ff, 0x2f5f9c, 0x1f5c9c], ton: '#5cc8ff', pal: { peau: 0x4fb4f4, habit: 0x27509c, chemise: 0xd4ecff, cuir: 0x1f3a70, or: 0xd4f0ff } },
    { n: 'CRABE STAR', c: [0xff6fae, 0xe04f92, 0xffffff, 0xffe0c8, 0xffc93a, 0xa82a68], ton: '#ff7fc0', pal: { peau: 0xff6fae, habit: 0x7a35b8, chemise: 0xffe6f2, cuir: 0x7a3a8c, or: 0xffd24a }, tete: [astres([[-0.36, 0.5, 0.3, 0.6, 0xffc93a]])] },
    { n: 'CRABE DE LAVE', c: [0x3a2a30, 0x2a1c22, 0xff5a1f, 0xffb52a, 0xffe04a, 0xff7a1a], ton: '#ff7a2a', aura: [0xff5a1f, 0xffd21f], pal: { peau: 0x43333c, habit: 0xd8421a, chemise: 0xffb52a, cuir: 0x3a2024, or: 0xff8a1f }, dos: [pics(0xff7a1a, 0.24, -0.42, 5, 0.6)] },
  ],
  raton: [
    { n: 'PANDA ROUX', c: [0xe0703a, 0x6a2a20, 0x2f6fa8, 0x4a94d0, 0x1f4c78, 0xfff0e0, 0xf6b27a, 0xffe27a], ton: '#ff8a4a', pal: { poil: 0xe0703a, masque: 0x6a2a20, habit: 0x2f6fa8, feuille: 0x5cb0ec, creme: 0xfff0e0, manche: 0x24507a, cuir: 0x5a3426 } },
    { n: 'LUTIN CHAPARDEUR', c: [0xb9a08c, 0x6a4a3a, 0xd92a3a, 0xf4f8ff, 0x9c1a2a, 0xfff0e0, 0xd9c0a8, 0x8dff6a], ton: '#ff4d5e', noel: true, pal: { poil: 0xb9a08c, masque: 0x6a4a3a, habit: 0xd92a3a, feuille: 0x3fa84a, creme: 0xf8f8ff, manche: 0x9c1a2a, cuir: 0x5a3a24 }, tete: [(P) => { P.add(G.boule, 0xffd21f, { p: [0, 0.68, -0.05], s: 0.1 }); for (const q of cotes) P.add(G.boule, 0xffd21f, { p: [q * 0.6, 0.16, 0.02], s: 0.085 }); }] },
    { n: 'ROI DES VOLEURS', c: [0x8a84b8, 0x2c2446, 0x6a2fc0, 0x8f55e8, 0x43207c, 0xece6ff, 0xb8a8f0, 0xffd21f], ton: '#a87bff', aura: [0xffd21f, 0xb98cff], pal: { poil: 0x9a94c8, masque: 0x2c2446, habit: 0x6a2fc0, feuille: 0xa870ff, creme: 0xece6ff, manche: 0x43207c, cuir: 0x3a2a4c }, tete: [couronne(0.5, 0.62, -0.04)] },
  ],
  chouette: [
    { n: 'HARFANG', c: [0xeaf2ff, 0xa8c8f0, 0xcfdcf0, 0xffffff, 0x5ca8ff, 0x5cc8ff, 0xffffff], ton: '#a8d4ff', pal: { habit: 0xdce8f8, plumes: 0xffffff, bas: 0x7f98c4, cuir: 0x5a74a8, or: 0x5ca8ff, gemme: 0x2f7dff } },
    { n: 'CUPIDON', c: [0xff7fae, 0xd04f84, 0xffd8e0, 0xffffff, 0xffc93a, 0xff5f9c, 0xff3d6e], ton: '#ff7fae', pal: { habit: 0xff7fae, plumes: 0xfff4f6, bas: 0xa83a6c, cuir: 0x9c4a5c, gemme: 0xff3d6e }, tete: [aureole(1.02, 0xffe27a, 0.72)] },
    { n: 'NUIT SANS LUNE', c: [0x1c2036, 0x0a4a5c, 0x3a4060, 0x6a7498, 0x2ef0d8, 0x2ef0d8, 0xffffff], ton: '#2ef0d8', aura: [0x2ef0d8, 0x9ffff0], pal: { habit: 0x262b48, plumes: 0x7a86b0, bas: 0x181b2e, cuir: 0x10333c, or: 0x2ef0d8, gemme: 0xffffff }, tete: [cornes(0.3, 0.55, -0.08, 0x2ef0d8, 0.55)] },
  ],
  pingouin: [
    { n: 'FLAMANT ROSE', c: [0xff8ab4, 0xffffff, 0xfff0f5, 0xffd0e0, 0xffb0cc, 0xff6a3a, 0x7a35c0, 0xffe04a, 0xc0408a], ton: '#ff8ab4', pal: { plumes: 0xff8ab4, habit: 0xf4f0fa, fourrure: 0xffc4da, bas: 0xc05890, lunettes: 0x8a45d0, glace: 0xffe04a, cuir: 0x9c3a6c } },
    { n: 'BONNET D\'HIVER', c: [0x2f4a78, 0xe92f3f, 0xffffff, 0xffffff, 0xe6eefa, 0xffa21f, 0x2fae5a, 0xc8ffb0, 0x2fb4ff], ton: '#ff5a5a', noel: true, pal: { plumes: 0x2f4a78, habit: 0xe02f3f, fourrure: 0xffffff, bas: 0x27407a, lunettes: 0x2fae5a, glace: 0xc8ffb0, cuir: 0x4a2c22 }, tete: [bonnet(0.42, 0.6, -0.14)] },
    { n: 'EMPEREUR', c: [0x241f3a, 0x7a2fc0, 0xfff6e0, 0xffe27a, 0xf0b52a, 0xffb01f, 0xffc93a, 0xff5fd0, 0xb04dff], ton: '#c07bff', aura: [0xffd21f, 0xc07bff], pal: { plumes: 0x241f3a, habit: 0x7a2fc0, fourrure: 0xffe27a, bas: 0x35195c, lunettes: 0xffc93a, glace: 0xff5fd0, cuir: 0x4a2466 }, tete: [couronne(0.5, 0.62, -0.14)] },
  ],
  sorciere: [
    { n: 'CRAPAUD BLEU', c: [0x3f9ff0, 0x26304a, 0x141a2c, 0x26304a, 0xffd21f, 0xffe04a, 0x2f7dff, 0x5cd8ff, 0xffffff, 0x1f4fc0, 0xbfe8ff], ton: '#5cb8ff', cheveux: 0xffe04a, habit: 0xbfe8ff },
    { n: 'BONNE FÉE', c: [0xb8f0a0, 0xff8fce, 0xd05fa0, 0xffffff, 0xffe27a, 0xff8fb0, 0xff7fc0, 0xffc0e4, 0xffffff, 0xe04f9c, 0xffffff], ton: '#ff9fd4', cheveux: 0xffd84a, habit: 0xffffff, dos: [ailes(0.2, -0.42, 0xe6fbff, 0.95)] },
    { n: 'REINE DES MARAIS', c: [0x3f6a3a, 0x1c1a26, 0x0e2a1c, 0x1c1a26, 0x9dff4a, 0x9dff4a, 0x1fa04a, 0x7dff3a, 0xe6ffb0, 0x2a8a2a, 0x8ab86a], ton: '#9dff4a', aura: [0x7dff3a, 0x1fa04a], cheveux: 0x9dff4a, habit: 0x4a5a40, tete: [cornes(0.5, 0.42, 0.05, 0x9dff4a, 0.7)] },
  ],
  citrouille: [
    { n: 'PASTÈQUE', c: [0x58b83c, 0x2f7a30, 0xe0344c, 0xff8a96, 0xffe6e6, 0xff3d5e, 0xffe0e4, 0x6a8a3a, 0x9ad84a, 0x26242e, 0xff5a6e], ton: '#6fd44a', pal: { ecorce: 0x4cae3a, cape: 0xe0344c, doublure: 0xff8a96, corps: 0x2f5a34, feuille: 0xb4e85a, feu: 0xff7a8c, or: 0xffe6e6, cuir: 0x2a4a2a } },
    { n: 'BOULE DE NEIGE', c: [0xf6faff, 0xc4dcf4, 0xd92a3a, 0xffffff, 0xf6faff, 0x2f8fff, 0xbff0ff, 0x7a4a2a, 0x3fa84a, 0xffd21f, 0xbff0ff], ton: '#bfe4ff', noel: true, pal: { ecorce: 0xf2f8ff, cape: 0xd92a3a, doublure: 0xf0b8c0, corps: 0x4a5a80, feuille: 0x3fa84a, feu: 0x9fe6ff }, tete: [bonnet(0.42, 0.66, -0.02)] },
    { n: 'FEU FOLLET', c: [0x2a2440, 0x1a1530, 0x0f4a5a, 0x2ef0d8, 0xc8fff6, 0x1fc8d8, 0xe6ffff, 0x4a4460, 0x2ef0d8, 0x2ef0d8, 0x2ef0d8], ton: '#2ef0d8', aura: [0x2ef0d8, 0xc8fff6], pal: { ecorce: 0x3a3258, cape: 0x0f5a6a, doublure: 0x1fc8b8, corps: 0x1e1a34, feuille: 0x2ef0d8, feu: 0x2ef0d8, or: 0x2ef0d8, cuir: 0x2c2a4c }, tete: [cornes(0.36, 0.34, -0.02, 0x2ef0d8, 0.62)] },
  ],
  axolotl: [
    { n: 'CITRON', c: [0xffe07a, 0xff9a3a, 0xffc46a, 0xffd05a, 0x2f9a6a, 0x1c6a48, 0x54c48c, 0xffffff, 0x8a5a2a, 0xffb52a, 0x2f9a4a, 0xb8ff8a], ton: '#ffe07a', pal: { peau: 0xffe07a, branchies: 0xff9a3a, habit: 0x2f9a6a, creme: 0xffffff, eau: 0xffd02a } },
    { n: 'PETIT DRAGON', c: [0x5cc46a, 0xe04a3a, 0xff9a6a, 0x4aa858, 0x8c2434, 0x5a1424, 0xffc93a, 0xffe27a, 0x4a2a24, 0xff5a1f, 0xff8a1f, 0xffe04a], ton: '#6fe07a', pal: { peau: 0x5cc46a, branchies: 0xe04a3a, habit: 0x9c2838, creme: 0xffe6b0, eau: 0xff6a1f, cuir: 0x4a2a24 }, tete: [cornes(0.22, 0.36, 0.0, 0xfff0c8, 0.5)], dos: [ailes(0.2, -0.42, 0xe04a3a, 0.8)] },
    { n: 'VOIE LACTÉE', c: [0x3a2f7c, 0xff5fd0, 0xffa8ea, 0x5a48b0, 0x14123a, 0x0a0820, 0x7f6bff, 0xffffff, 0xc8d0ff, 0xffffff, 0xff5fd0, 0xffd0f6], ton: '#ff7fe0', aura: [0xff7fe0, 0x7fd0ff], pal: { peau: 0x5a48b0, branchies: 0xff5fd0, habit: 0x1e1a50, creme: 0xd0c8ff, eau: 0xe0f0ff, or: 0xffd0f6, cuir: 0xa8b0f0 }, tete: [astres([[0.3, 0.36, 0.28, 0.42, 0xffffff], [-0.34, 0.3, 0.3, 0.34, 0xffe27a], [0.02, 0.42, 0.24, 0.28, 0x7fd0ff]])] },
  ],
};

const HUMAINS = new Set(['renard', 'robot', 'cactus', 'etoile', 'scarabee', 'sorciere', 'crabe', 'raton', 'chouette', 'pingouin', 'citrouille', 'axolotl']); // héros à corps humain : teints par familles de couleurs
const cle = (r, g, b) => (Math.round(r * 1000) << 20) ^ (Math.round(g * 1000) << 10) ^ Math.round(b * 1000);
for (const [id, l] of Object.entries(SKINS)) l.forEach((s, i) => {
  const c = new THREE.Color(), table = new Map(); PARTIES[id].forEach((vieux, k) => { if (s.c[k]) for (const v of vieux) { c.set(v); table.set(cle(c.r, c.g, c.b), new THREE.Color(s.c[k])); } });
  Object.assign(s, { id, i, cle: `${id}:${i}`, niveau: i, prix: PRIX[i], teinte: (r, g, b) => table.get(cle(r, g, b)) });
  if (HUMAINS.has(id)) { const f = s.pixel = teintureDe(id, s), n = new THREE.Color(); s.teinte = (r, g, b) => { const e = c.setRGB(r, g, b).getRGB({}, THREE.SRGBColorSpace), q = f(e.r, e.g, e.b); return q ? n.setRGB(...q, THREE.SRGBColorSpace) : null; }; }
});
export const TOUS = Object.values(SKINS).flat();
export const skinDe = (cleSkin) => TOUS.find((s) => s.cle === cleSkin) ?? null;
/** La tenue d'un combattant : 0 pour l'originale, sinon 1 à 3. */
export const tenueDe = (id, n) => (n ? SKINS[id][n - 1] : null);
