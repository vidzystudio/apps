// Les neuf persos ajoutés après le premier test. Chacun est décrit par ses pièces, une même animation les fait tous bouger.
// Ils regardent vers +Z, comme les autres.
import * as THREE from './lib/three.module.js';
import { SORTS } from './sorts.js';
import { G, forme } from './toon.js';
import { REGARDS } from './regards.js';
import { boyau, cotele, decoupe, drape, feuille, ovale, plaque, tour } from './sculpture.js';

const W = 0xffffff, NOIR = 0x14141f, OR = 0xffc022, BOIS = 0x9a5a30, BOIS2 = 0x6f4530, ACIER = 0xd4d3e6, CREME = 0xf6dfc0, PI = Math.PI, sin = Math.sin, abs = Math.abs;
const cotes = [-1, 1];
/** Une grande bouche ouverte et sa langue. */
const bouche = (P, [c, s], y, l, h) => {
  P.add(plaque(c, s, -l, l, (x) => y + 0.05 * (x / l) ** 2, (x) => y - h * Math.sqrt(Math.max(0, 1 - (x / l) ** 2)), { d: 0.025 }), 0x8e1f3a, { contour: false })
    .add(plaque(c, s, -l * 0.62, l * 0.62, (x) => y - h * 0.62 + h * 0.14 * Math.cos(x / l * 2.5), (x) => y - h * 0.94 * Math.sqrt(Math.max(0, 1 - (x / l) ** 2)), { d: 0.04 }), 0xff8a8a, { contour: false });
};
const joues = (P, [c, s], x, y, r, coul) => { for (const k of cotes) P.add(ovale(c, s, k * x, y, r, r * 0.85, 0.02), coul, { contour: false }); };
const PAN = feuille(1, 0.24, 0.06), LARME = boyau([[0, 0, 0], [0.02, 0.35, 0], [-0.1, 0.72, 0], [0.1, 1.05, 0]], [0.16, 0.3, 0.16, 0.01], { plat: 0.8 });
const flamme = (P) => P.add(LARME, 0x9a35e0, { p: [0, 0.18, 0], s: 0.85 }).add(LARME, 0xff8a22, { p: [0, 0.2, 0.09], s: [0.52, 0.55, 0.72], contour: false }).add(LARME, 0xff8a22, { p: [0, 0.2, -0.09], s: [0.52, 0.55, 0.72], contour: false }).add(LARME, 0xffd23a, { p: [0, 0.22, 0.17], s: [0.28, 0.32, 0.5], contour: false });

const PATTES = [-1, 1].map((k) => boyau([[-0.2 * k, 0.42, -0.02], [0.12 * k, 0.3, 0.02], [0.24 * k, 0.02, 0.06], [0.14 * k, -0.2, 0.1]], [0.12, 0.17, 0.15, 0.01], { n: 9, tour: 8 }));
const FIN = new THREE.TorusGeometry(1, 0.085, 8, 32);
const PINCE_H = boyau([[0.02, 0, 0.12], [0.5, 0, 0.55], [0.66, 0, 1.15], [0.36, 0, 1.75], [-0.22, 0, 2.0]], [0.3, 0.46, 0.44, 0.3, 0.02], { haut: [0, 1, 0], n: 18, tour: 14 }), PINCE_B = boyau([[-0.02, 0, 0.2], [-0.42, 0, 0.55], [-0.58, 0, 1.0], [-0.36, 0, 1.45]], [0.26, 0.28, 0.23, 0.02], { haut: [0, 1, 0], n: 12, tour: 12 });
const lobes = (l, w) => decoupe([[0, -w * 0.3], [l * 0.3, -w * 0.75], [l * 0.42, -w * 0.62], [l * 0.6, -w], [l * 0.74, -w * 0.76], [l * 0.92, -w * 0.6], [l, 0], [l * 0.92, w * 0.6], [l * 0.74, w * 0.76], [l * 0.6, w], [l * 0.42, w * 0.62], [l * 0.3, w * 0.75], [0, w * 0.3]], 0.09, { rond: true, biseau: 0.04 }), BRANCHIE = lobes(0.92, 0.24), BRANCHIE2 = (() => { const g = lobes(0.7, 0.11); g.scale(1, 1, 1.9); g.translate(0.02, 0, 0); return g; })();

// arme : comment la main droite bouge. lame (balaye), marteau (écrase), tir (recule), mage (pousse). bras : couleur et grosseur des bras.
const DEFS = {
  renard: {
    arme: 'lame', pied: 0x5f3a2e, main: 0xf77f2a, bras: [0xf77f2a, 0.13], arriere: [0, 0.75, -0.5],
    corps(P) {
      const O = 0xf77f2a, c = [0, 1.62, 0], s = [0.94, 0.8, 0.82], T = [c, s];
      P.add(G.boule, O, { p: [0, 0.72, 0], s: [0.56, 0.52, 0.5] }).add(ovale([0, 0.72, 0], [0.56, 0.52, 0.5], 0, 0.64, 0.38, 0.36, 0.02), CREME, { contour: false })
        .add(G.tete, O, { p: c, s }).add(plaque(c, s, -0.78, 0.78, (x) => 1.36 + 0.13 * Math.cos(abs(x) * 5.2 + 2.6), () => 0.95, { d: 0.02, n: 22 }), CREME, { contour: false }).add(G.petite, NOIR, { p: [0, 1.44, 0.83], s: [0.085, 0.06, 0.06], contour: false });
      for (const k of cotes) P.add(boyau([[0, 0, 0], [0, 0.45, 0], [k * 0.02, 0.98, 0]], [0.42, 0.33, 0.02], { plat: 0.45, coul: (t) => (t > 0.3 ? 0x6b3a2a : O) }), null, { p: [k * 0.52, 2.0, -0.05], r: [0, 0, -k * 0.26] }).add(boyau([[0, 0, 0], [0, 0.4, 0], [0, 0.72, 0]], [0.26, 0.2, 0.01], { plat: 0.4 }), CREME, { p: [k * 0.53, 2.08, 0.1], r: [0, 0, -k * 0.26], contour: false });
      REGARDS.renard(P, T);
      P.add(G.anneau, 0xea2437, { p: [0, 1.0, 0.02], s: [0.52, 0.5, 0.62], r: [PI / 2, 0, 0] }).add(drape({ dos: 0, arc: 2, y0: 1.08, y1: 0.86, r0: 0.6, r1: 0.7, bas: (u) => -0.3 * (1 - abs(2 * u - 1)), ext: 0xea2437, n: 14, m: 4 }), null)
        .add(PAN, 0xea2437, { p: [0.5, 1.06, -0.36], s: [1.2, 1.25, 1], r: [-0.35, 0, -1.15] }).add(PAN, 0xc91a30, { p: [0.5, 1.0, -0.38], s: [1.1, 1.15, 1], r: [-0.35, 0, -1.8] }).add(G.boule, 0xea2437, { p: [0.5, 1.02, -0.36], s: 0.15 });
    },
    dos: (P) => P.add(boyau([[0, 0, 0], [0, -0.02, -0.45], [0, 0.3, -0.95], [0, 0.85, -1.1]], [0.14, 0.36, 0.42, 0.02], { haut: [1, 0, 0], n: 14, tour: 14, coul: (t) => (t > 0.64 ? CREME : 0xf77f2a) }), null),
    outil: (P) => P.add(G.tube, 0x5f3a2e, { p: [0, 0, 0.1], s: [0.09, 0.5, 0.09], r: [PI / 2, 0, 0] }).add(G.boule, OR, { p: [0, 0, 0.36], s: [0.34, 0.16, 0.13] }).add(boyau([[0, 0, 0.4], [0, 0, 1.1], [0, 0, 1.75], [0, 0, 2.25]], [0.2, 0.25, 0.3, 0.01], { plat: 0.32, haut: [0, 1, 0], tour: 4, n: 8 }), ACIER, { flat: true }),
    gauche: (P) => P.add(G.tube, 0x5f3a2e, { p: [0.05, 0, -0.18], s: [0.2, 0.14, 0.2], r: [PI / 2, 0, 0] }),
  },
  scarabee: {
    arme: 'marteau', pied: 0x5b5a70, pointu: true, main: OR, bras: [0x3f4258, 0.12], arriere: null,
    corps(P) {
      const T = 0x15807f, T2 = 0x23a09c, B = 0xf4dcb4, c = [0, 1.5, 0.16], s = [0.7, 0.52, 0.62];
      P.add(tour([[0, 1.42], [0.5, 1.36], [0.7, 1.05], [0.84, 0.72], [0.9, 0.5], [0.84, 0.36], [0, 0.3]], { n: 24, sz: 0.88, vague: (a, v) => (v > 0.5 && v < 0.9 ? 0.07 * abs(sin(a * 3)) : 0), coul: (a, v) => (v > 0.57 && v < 0.86 ? B : T) }), null).add(plaque([0, 0.9, 0], [0.86, 0.75, 0.76], -0.05, 0.05, () => 1.3, () => 0.62, { d: 0.03, n: 2 }), B, { contour: false })
        .add(G.tete, B, { p: c, s }).add(tour([[0, 0.56], [0.42, 0.46], [0.68, 0.2], [0.77, 0.0], [0.72, -0.1], [0, -0.1]], { n: 28, sz: 0.93, vague: (a, v) => -0.16 * Math.max(0, Math.cos(a)) ** 14 * v ** 2 + (v > 0.5 ? -0.12 * Math.max(0, -Math.cos(a)) : 0) }), T2, { p: [0, 1.76, 0.08] });
      P.add(boyau([[0, 1.62, 0.74], [0, 1.95, 0.76], [0, 2.32, 0.6], [0, 2.62, 0.5]], [0.16, 0.24, 0.23, 0.24], { plat: 0.6 }), T2).add(boyau([[-0.5, 3.42, 0.46], [-0.72, 3.02, 0.5], [-0.42, 2.64, 0.52], [0, 2.52, 0.52], [0.42, 2.64, 0.52], [0.72, 3.02, 0.5], [0.5, 3.42, 0.46]], [0.01, 0.15, 0.24, 0.27, 0.24, 0.15, 0.01], { plat: 0.62, n: 22 }), T2);
      for (const k of cotes) P.add(G.boule, T, { p: [k * 0.37, 1.2, -0.44], s: [0.46, 0.76, 0.46], r: [0.12, 0, k * 0.1] }).add(G.boule, T2, { p: [k * 0.74, 1.36, -0.05], s: [0.32, 0.24, 0.36], r: [0, 0, -k * 0.5] });
      REGARDS.scarabee(P, [c, s]);
    },
    outil: (P) => P.add(G.tube, BOIS2, { p: [0, 0, 0.7], s: [0.1, 2, 0.1], r: [PI / 2, 0, 0] }).add(decoupe([[-0.4, -0.22], [-0.22, -0.4], [0.22, -0.4], [0.4, -0.22], [0.4, 0.22], [0.22, 0.4], [-0.22, 0.4], [-0.4, 0.22]], 1.25, { biseau: 0.09 }), 0xb4aec6, { p: [0, 0, 1.75], r: [PI / 2, 0, 0], flat: true }).add(decoupe([[-0.4, -0.22], [-0.22, -0.4], [0.22, -0.4], [0.4, -0.22], [0.4, 0.22], [0.22, 0.4], [-0.22, 0.4], [-0.4, 0.22]], 0.22, { biseau: 0.13 }), OR, { p: [0, 0, 1.75], r: [PI / 2, 0, 0], flat: true }),
    gauche(P) {
      P.add(tour([[0, 0.24], [0.4, 0.2], [0.64, 0.1], [0.66, 0.12], [0.8, 0.08], [0.82, -0.04], [0.6, -0.08], [0, -0.06]], { n: 28, coul: (a, v) => (v < 0.36 ? 0x15908c : 0xf4dcb4) }), null, { p: [0, -0.08, 0.28], r: [PI / 2, 0, 0], s: [0.86, 1, 0.86] }).add(G.boule, OR, { p: [0, -0.08, 0.48], s: [0.22, 0.22, 0.14] });
      for (let i = 0; i < 4; i++) P.add(G.petite, OR, { p: [sin(i * PI / 2) * 0.42, -0.08 + Math.cos(i * PI / 2) * 0.42, 0.46], s: [0.09, 0.09, 0.07], contour: false });
    },
  },
  crabe: {
    arme: 'lame', pied: 0xe03428, main: 0xf4432f, bras: [0xe03428, 0.17], arriere: null, pattes: true,
    corps(P) {
      const R = 0xf4432f, N = 0x37343f, c = [0, 1.08, 0], s = [1.02, 0.74, 0.82], T = [c, s];
      P.add(G.tete, R, { p: c, s }).add(ovale(c, s, 0, 0.72, 0.62, 0.24, 0.02), 0xf9cf8e, { contour: false })
        .add(G.calotte, N, { p: [0, 1.3, -0.04], s: [1.01, 0.72, 0.83], r: [-0.08, 0, 0.03] }).add(G.anneau, N, { p: [0, 1.31, -0.04], s: [0.86, 0.7, 0.3], r: [PI / 2 - 0.08, 0.03, 0] });
      for (const r of [0.62, -0.62]) { P.add(G.tube, CREME, { p: [0, 1.82, 0.6], s: [0.05, 0.56, 0.05], r: [-0.75, 0, r], contour: false }); for (const k of cotes) for (const q of cotes) P.add(G.petite, CREME, { p: [-Math.sin(r) * k * 0.29 + q * 0.045 * Math.cos(r), 1.83 + k * Math.cos(r) * 0.21 + q * 0.03 * sin(r), 0.61 - k * Math.cos(r) * 0.2], s: 0.075, contour: false }); }
      P.add(G.boule, N, { p: [0.86, 1.5, -0.42], s: 0.17 }).add(PAN, N, { p: [0.92, 1.52, -0.45], s: [1, 0.85, 1], r: [0.3, 0.5, -0.75] }).add(PAN, N, { p: [0.92, 1.48, -0.45], s: [0.9, 0.75, 1], r: [0.3, 0.5, -1.75] });
      REGARDS.crabe(P, T);
    },
    outil: (P) => P.add(PINCE_H, 0xf4432f).add(PINCE_B, 0xe03428).add(G.boule, 0x9c1c1c, { p: [0.02, 0, 0.95], s: [0.26, 0.2, 0.36], contour: false }),
    gauche: (P) => P.add(PINCE_H, 0xf4432f, { p: [-0.12, 0, -0.1], s: 0.42, r: [0, 0, PI] }).add(PINCE_B, 0xe03428, { p: [-0.12, 0, -0.1], s: 0.42, r: [0, 0, PI] }),
  },
  raton: {
    arme: 'tir', flanc: 0.68, pied: 0x5a4c56, main: 0x85747f, bras: [0x4d8f2c, 0.15], arriere: [0, 0.62, -0.42],
    corps(P) {
      const g = 0xa8959c, f = 0x574a54, v = 0x4d8f2c, v2 = 0x66ab38, c = [0, 1.56, 0], s = [0.94, 0.72, 0.8], T = [c, s];
      P.add(G.boule, 0xd6c0ba, { p: [0, 0.72, 0], s: [0.64, 0.54, 0.56] }).add(drape({ dos: PI, arc: 6.2, y0: 1.14, y1: 0.74, r0: 0.44, r1: 0.76, sz: 0.9, bas: (u) => -0.12 * abs(sin(u * PI * 5)), ext: v, int: 0x3b7022, n: 30, m: 5 }), null)
        .add(G.tete, g, { p: c, s });
      for (const k of cotes) P.add(plaque(c, s, Math.min(k * 0.14, k * 0.82), Math.max(k * 0.14, k * 0.82), (x) => 1.72 - 0.28 * (abs(x) - 0.36) ** 2 * 3, (x) => 1.38 - (abs(x) - 0.4) * 0.35, { d: 0.018 }), f, { contour: false }).add(plaque(c, s, Math.min(k * 0.1, k * 0.86), Math.max(k * 0.1, k * 0.86), (x) => 1.85 - 0.3 * (abs(x) - 0.3) ** 2 * 3, (x) => 1.74 - 0.3 * (abs(x) - 0.36) ** 2 * 3, { d: 0.022 }), 0xeadcd6, { contour: false })
        .add(G.boule, g, { p: [k * 0.7, 2.2, -0.1], s: [0.31, 0.38, 0.17], r: [0, 0, -k * 0.35] }).add(G.petite, f, { p: [k * 0.71, 2.2, 0.03], s: [0.19, 0.25, 0.08], r: [0, 0, -k * 0.35], contour: false });
      P.add(G.boule, 0xf0e4dc, { p: [0, 1.32, 0.52], s: [0.34, 0.22, 0.33], contour: false }).add(G.petite, NOIR, { p: [0, 1.44, 0.85], s: [0.1, 0.07, 0.07], contour: false });
      REGARDS.raton(P, T);
      P.add(tour([[0, 0.05], [0.6, 0.04], [0.86, 0.02], [1.1, 0.06], [1.12, 0], [0.8, -0.06], [0, -0.06]], { n: 26, sz: 0.94, vague: (a, q, r) => 0.16 * r * abs(sin(a)) ** 3 }), v, { p: [0, 2.0, 0], r: [-0.12, 0, 0.06] }).add(G.boule, v2, { p: [0.02, 2.12, -0.06], s: [0.7, 0.36, 0.62], r: [-0.1, 0, 0.06] }).add(G.anneau, 0x3b7022, { p: [0.01, 2.1, -0.04], s: [0.6, 0.55, 0.25], r: [PI / 2 - 0.12, 0.06, 0], contour: false })
        .add(feuille(1.05, 0.32), 0x7cc53e, { p: [-0.3, 2.22, 0.42], r: [-0.35, 0.2, 0.45] }).add(boyau([[0, 0.05, 0.05], [0.01, 0.5, 0.06], [0, 0.92, 0.05]], [0.03, 0.022, 0.01], { n: 4, tour: 5 }), v, { p: [-0.3, 2.22, 0.42], r: [-0.35, 0.2, 0.45], contour: false }).add(G.boule, OR, { p: [-0.3, 2.22, 0.5], s: 0.13 });
      P.add(G.tube, BOIS2, { p: [0, 0.62, 0], s: [0.67, 0.09, 0.59], r: [0, 0, 0.14], contour: false }).add(decoupe([[-0.24, -0.2], [0.24, -0.2], [0.24, 0.2], [-0.24, 0.2]], 0.2, { biseau: 0.05 }), BOIS, { p: [-0.62, 0.52, 0.3], r: [0, -0.8, 0] }).add(G.cube, OR, { p: [-0.73, 0.5, 0.41], s: [0.15, 0.16, 0.05], r: [0, -0.8, 0], contour: false }).add(G.cube, BOIS2, { p: [-0.75, 0.5, 0.43], s: [0.07, 0.08, 0.05], r: [0, -0.8, 0], contour: false });
    },
    dos: (P) => P.add(boyau([[0, -0.1, 0.05], [0.05, -0.08, -0.5], [0.1, 0.4, -0.95], [0.05, 1.1, -0.85], [0, 1.4, -0.6]], [0.18, 0.36, 0.42, 0.36, 0.04], { haut: [1, 0, 0], n: 21, tour: 14, coul: (t) => (Math.floor(t * 7) % 2 ? 0x574a54 : 0xb9a4a8) }), null),
    outil: (P) => P.add(G.boule, 0xc9742c, { p: [0, 0.02, 0.3], s: [0.15, 0.17, 0.18] }).add(G.boule, 0x8a4a22, { p: [0, 0.14, 0.3], s: [0.18, 0.1, 0.19] }).add(G.tube, 0x8a4a22, { p: [0, 0.25, 0.3], s: [0.03, 0.12, 0.03], contour: false }),
    gauche(P) {
      P.add(G.tube, 0xa4562a, { p: [0, 0.05, 0.06], s: [0.09, 0.72, 0.09] }); for (const k of cotes) P.add(boyau([[0, 0.3, 0.06], [k * 0.26, 0.46, 0.06], [k * 0.33, 0.8, 0.06]], [0.1, 0.09, 0.09], { n: 6, tour: 8 }), 0xa4562a).add(G.tube, 0xf6e6c8, { p: [k * 0.33, 0.7, 0.06], s: [0.115, 0.12, 0.115] }).add(boyau([[k * 0.33, 0.7, 0.04], [0, 0.08, -0.6]], [0.022, 0.022], { n: 1, tour: 5 }), 0xffd84a, { contour: false });
    },
  },
  chouette: {
    arme: 'tir', flanc: 0.72, pied: 0x4f4751, main: 0xe2d3d6, bras: [0x3f3f96, 0.16], arriere: [0, 1.12, -0.12],
    corps(P) {
      const b = 0x413f98, g = 0xa593a2, p = 0xeadbd8, c = [0, 1.6, 0.1], s = [0.82, 0.68, 0.76], T = [c, s];
      P.add(G.boule, p, { p: [0, 0.76, 0.02], s: [0.68, 0.58, 0.58] }); for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { const a = (i - 2 + (j % 2) * 0.5) * 0.38, y = 0.88 - j * 0.17, r = Math.sqrt(1 - ((y - 0.76) / 0.58) ** 2); P.add(G.petite, j % 2 ? p : 0xf7ece8, { p: [sin(a) * 0.63 * r, y, 0.02 + Math.cos(a) * 0.55 * r], s: [0.15, 0.12, 0.07], r: [0, a, 0], contour: false }); }
      P.add(tour([[0, 1.0], [0.4, 0.92], [0.76, 0.62], [0.95, 0.12], [0.93, -0.4], [0.72, -0.78], [0.5, -0.9], [0, -0.92]], { n: 30, sz: 0.93 }), b, { p: [0, 1.74, -0.22] }).add(boyau([[0, 2.42, -0.45], [0, 2.62, -0.8], [0, 2.42, -1.2], [0, 2.1, -1.35]], [0.52, 0.34, 0.17, 0.02], { haut: [1, 0, 0] }), b)
        .add(G.tete, g, { p: c, s }).add(FIN, OR, { p: [0, 1.66, 0.3], s: [0.86, 0.8, 1.3], r: [-0.1, 0, 0] });
      P.add(plaque(c, s, -0.68, 0.68, (x) => 1.52 + 0.1 * Math.cos(x * 9), () => 0.98, { d: 0.02, n: 24 }), p, { contour: false });
      for (const k of cotes) P.add(boyau([[k * 0.04, 1.7, 0.92], [k * 0.3, 1.86, 0.88], [k * 0.62, 2.04, 0.72], [k * 0.86, 2.36, 0.6]], [0.05, 0.12, 0.13, 0.01], { plat: 0.5, n: 10 }), 0xf7ece8);
      REGARDS.chouette(P, T); P.add(G.pointe, OR, { p: [0, 1.42, 0.9], s: [0.11, 0.24, 0.12], r: [2.7, 0, 0] });
      P.add(G.tube, BOIS, { p: [0, 0.98, 0.02], s: [0.66, 0.11, 0.56] }).add(G.cube, OR, { p: [0, 0.98, 0.59], s: [0.24, 0.2, 0.06] }).add(G.cube, BOIS, { p: [0, 0.98, 0.62], s: [0.13, 0.1, 0.05], contour: false })
        .add(G.tube, BOIS, { p: [-0.66, 1.0, -0.62], s: [0.22, 0.66, 0.22], r: [-0.25, 0, 0.35] }).add(G.tube, BOIS2, { p: [-0.76, 1.29, -0.7], s: [0.25, 0.1, 0.25], r: [-0.25, 0, 0.35] });
      for (const k of [-1, 0, 1]) P.add(G.tube, BOIS2, { p: [-0.86 + k * 0.09, 1.55, -0.78], s: [0.03, 0.5, 0.03], r: [-0.25, 0, 0.35], contour: false }).add(feuille(0.36, 0.1, 0.05), W, { p: [-0.9 + k * 0.11, 1.62, -0.8], r: [-0.25, 0.6, 0.35] });
    },
    dos: (P) => P.add(drape({ arc: 3.1, y0: 0, y1: -0.95, r0: 0.6, r1: 1.15, sz: 0.95, ondes: 0.07, nb: 4, bas: (u) => 0.1 * Math.cos(u * PI * 6), ext: 0x413f98, int: 0x302d70, bord: OR }), null),
    outil: (P) => P.add(G.tube, 0xfff2a0, { p: [0, 0.03, 0.75], s: [0.035, 1.5, 0.035], r: [PI / 2, 0, 0], contour: false }).add(G.pointe, 0xffe04a, { p: [0, 0.03, 1.6], s: [0.15, 0.34, 0.08], r: [PI / 2, 0, 0] }),
    gauche: (P) => P.add(boyau([[0, -1.42, 0.02], [0, -1.22, 0.3], [0, -0.75, 0.42], [0, -0.3, 0.26], [0, 0, 0.16], [0, 0.3, 0.26], [0, 0.75, 0.42], [0, 1.22, 0.3], [0, 1.42, 0.02]], [0.08, 0.1, 0.17, 0.13, 0.08, 0.13, 0.17, 0.1, 0.08], { haut: [1, 0, 0], plat: 0.7, n: 28 }), OR).add(G.boule, OR, { p: [0, 1.42, 0], s: 0.13 }).add(G.boule, OR, { p: [0, -1.42, 0], s: 0.13 })
      .add(G.caillou, 0x39c0ff, { p: [0.03, 0.75, 0.44], s: [0.17, 0.17, 0.12] }).add(G.caillou, 0x39c0ff, { p: [0.03, -0.75, 0.44], s: [0.13, 0.13, 0.1] }).add(boyau([[0, 1.4, 0], [0, 0, -0.72], [0, -1.4, 0]], [0.02, 0.02, 0.02], { n: 2, tour: 5 }), 0xfff4b0, { contour: false }),
  },
  pingouin: {
    arme: 'tir', deuxMains: true, pied: 0xffa21f, palme: true, main: 0xe6e4f0, bras: [0x1f78d8, 0.19], arriere: null,
    corps(P) {
      const n = 0x3c3a58, bl = 0x1f78d8, c = [0, 1.84, 0], s = [0.84, 0.76, 0.76], T = [c, s], B = [[0, 0.92, 0], [0.86, 0.8, 0.78]];
      P.add(G.tete, n, { p: B[0], s: B[1] }).add(ovale(...B, 0, 0.68, 0.6, 0.48, 0.02), 0xf3f1f8, { contour: false })
        .add(tour([[0, 0.3], [0.7, 0.26], [0.86, 0.06], [0.93, -0.16], [0.88, -0.24], [0, -0.24]], { n: 28, sz: 0.92 }), bl, { p: [0, 1.06, 0] }).add(G.tube, BOIS2, { p: [0, 0.8, 0], s: [0.9, 0.09, 0.83] }).add(G.tete, n, { p: c, s });
      for (const k of cotes) P.add(ovale(c, s, k * 0.3, 1.74, 0.31, 0.36, 0.018), 0xf3f1f8, { contour: false }).add(G.cube, BOIS, { p: [k * 0.52, 1.02, 0.74], s: [0.12, 0.52, 0.06], r: [0, k * 0.5, 0] });
      P.add(ovale(c, s, 0, 1.52, 0.38, 0.24, 0.022), 0xf3f1f8, { contour: false }).add(G.pointe, 0xff9a1f, { p: [0, 1.66, 0.86], s: [0.19, 0.34, 0.12], r: [PI / 2 + 0.25, 0, 0] }); REGARDS.pingouin(P, T);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; P.add(G.petite, i % 2 ? 0xf3dfc0 : 0xe8cfab, { p: [sin(a) * 0.74, 1.28, Math.cos(a) * 0.68], s: [0.25, 0.19, 0.22] }); }
      const L = [[-0.27, -0.17], [-0.17, -0.24], [0.17, -0.24], [0.27, -0.17], [0.27, 0.15], [0.17, 0.22], [-0.17, 0.22], [-0.27, 0.15]];
      P.add(G.tube, BOIS2, { p: [0, 2.24, -0.06], s: [0.78, 0.17, 0.7], r: [0.32, 0, 0] }); for (const k of cotes) P.add(decoupe(L, 0.18, { biseau: 0.07 }), 0xff8a1f, { p: [k * 0.32, 2.36, 0.56], r: [-0.62, k * 0.3, k * -0.08] }).add(decoupe(L, 0.08, { biseau: 0.02 }), 0x4fd0ff, { p: [k * 0.37, 2.46, 0.7], s: [0.82, 0.8, 1], r: [-0.62, k * 0.3, k * -0.08], contour: false }).add(G.cube, W, { p: [k * 0.37 - 0.08, 2.5, 0.75], s: [0.06, 0.2, 0.02], r: [-0.62, k * 0.3, -0.5], contour: false });
      P.add(tour([[0, 0.72], [0.3, 0.68], [0.42, 0.52], [0.44, 0], [0.42, -0.42], [0.3, -0.56], [0, -0.58]], { n: 20, sz: 0.9 }), bl, { p: [0, 1.28, -0.98] }).add(G.tube, 0xd4d3e6, { p: [0, 2.08, -0.98], s: [0.26, 0.24, 0.24] }).add(G.tube, 0xf3f1f8, { p: [0, 2.2, -0.98], s: [0.31, 0.09, 0.29] });
      for (let i = 0; i < 3; i++) P.add(G.cube, W, { p: [0, 1.34, -1.385], s: [0.06, 0.58, 0.04], r: [0, 0, i * PI / 3], contour: false });
      P.add(boyau([[0.3, 0.85, -1.1], [0.95, 0.7, -0.95], [1.12, 0.8, -0.2], [0.75, 0.95, 0.3]], [0.11, 0.11, 0.11, 0.11], { haut: [0, 1, 0], n: 12, tour: 8 }), 0x4a4763);
    },
    outil: (P) => P.add(tour([[0, -0.3], [0.28, -0.28], [0.32, -0.1], [0.32, 0.2], [0.26, 0.24], [0.26, 0.8], [0.36, 0.86], [0.46, 1.2], [0.47, 1.4], [0.38, 1.42], [0.3, 1.24], [0, 1.2]], { n: 22, coul: (a, v) => (v < 0.36 ? 0x5a5774 : v < 0.8 ? 0xe9e7f4 : 0x39c8ff) }), null, { p: [-0.55, 0.05, 0.1], r: [PI / 2, 0, 0] }).add(G.tube, 0x1f78d8, { p: [-0.55, 0.05, 0.84], s: [0.285, 0.12, 0.285], r: [PI / 2, 0, 0] }).add(G.cube, 0x39c8ff, { p: [-0.55, 0.3, 0.58], s: [0.16, 0.06, 0.26], contour: false }).add(G.boule, W, { p: [-0.55, 0.05, 1.32], s: [0.13, 0.13, 0.08], contour: false }),
  },
  sorciere: {
    arme: 'mage', pied: 0x5b3a98, main: 0xa0d92e, bras: [0xa0d92e, 0.1], arriere: [0, 1.08, -0.08],
    corps(P) {
      const v = 0xa0d92e, m = 0x7a35c0, c = [0, 1.55, 0], s = [0.98, 0.7, 0.82], T = [c, s];
      P.add(G.boule, v, { p: [0, 0.74, 0], s: [0.58, 0.56, 0.52] }).add(ovale([0, 0.74, 0], [0.58, 0.56, 0.52], 0, 0.64, 0.32, 0.34, 0.02), 0xf3e8a8, { contour: false }).add(G.tete, v, { p: c, s });
      joues(P, T, 0.62, 1.38, 0.17, 0xffcf33); bouche(P, T, 1.46, 0.21, 0.27); REGARDS.sorciere(P, T);
      P.add(drape({ dos: PI, arc: 6.1, y0: 1.12, y1: 0.86, r0: 0.4, r1: 0.7, sz: 0.92, ondes: 0.03, nb: 6, ext: m, int: 0x4d2085, m: 4 }), null).add(G.boule, OR, { p: [0, 1.0, 0.64], s: 0.16 })
        .add(tour([[0, 0.06], [0.7, 0.05], [1.05, 0.02], [1.42, 0.05], [1.44, -0.03], [1.0, -0.07], [0, -0.07]], { n: 32, sz: 0.93, vague: (a, q, r) => (r > 0.9 ? (r - 0.9) * (0.3 * Math.cos(2 * a + 0.6) - 0.1) : 0) }), m, { p: [0, 2.0, -0.04], r: [-0.14, 0, 0.05] })
        .add(boyau([[0, 1.98, -0.05], [0, 2.35, -0.1], [0.06, 2.85, -0.2], [0.02, 3.3, -0.36], [-0.3, 3.52, -0.5], [-0.66, 3.28, -0.55]], [0.8, 0.68, 0.46, 0.27, 0.17, 0.02], { n: 18, tour: 18 }), m).add(boyau([[0, 2.04, -0.05], [0, 2.32, -0.095]], [0.84, 0.78], { n: 2, tour: 20 }), OR);
    },
    dos: (P) => P.add(drape({ arc: 3, y0: 0, y1: -0.95, r0: 0.5, r1: 1.1, sz: 0.95, ondes: 0.09, nb: 5, bas: (u) => 0.13 * Math.cos(u * PI * 7), ext: 0x7a35c0, int: 0x4d2085 }), null),
    outil: flamme, gauche: flamme,
  },
  citrouille: {
    arme: 'mage', flotte: true, pied: null, main: 0xf6efee, bras: [0x4a3560, 0.17], arriere: [0, 1.16, -0.08],
    corps(P) {
      const v = 0x4a3560, d = 0xa02a8c, c = [0, 1.92, 0], s = [0.98, 0.76, 0.9];
      P.add(boyau([[0, 1.2, 0], [0, 0.75, 0.04], [0.02, 0.3, -0.02], [0.12, -0.02, -0.2], [0, -0.2, -0.5], [-0.22, -0.08, -0.62]], [0.42, 0.52, 0.4, 0.24, 0.13, 0.01], { n: 18, tour: 16 }), 0xf6efee).add(cotele(10, 0.13, 0xff8a1f, 0xd9660f, { bosse: 0.16 }), null, { p: c, s });
      const F = [c, [1.0, 0.78, 0.93]], haut = (x) => 1.83 + Math.min(0.34, abs(x) * 0.58), bas = (x) => 1.34 + 0.5 * (abs(x) / 0.76) ** 3; P.add(plaque(...F, -0.72, 0.72, haut, bas, { n: 24, d: 0.03 }), 0x2a1410, { contour: false });
      REGARDS.citrouille(P, F);
      P.add(boyau([[0, 2.5, 0], [0.02, 2.8, -0.02], [-0.12, 3.12, 0], [-0.46, 3.24, 0.05], [-0.7, 3.04, 0.08], [-0.56, 2.9, 0.08]], [0.28, 0.17, 0.15, 0.12, 0.08, 0.02], { n: 18 }), 0x8a4a22)
        .add(decoupe([[0, 0], [0.16, 0.12], [0.34, 0.1], [0.26, 0.28], [0.38, 0.46], [0.18, 0.46], [0, 0.72], [-0.18, 0.46], [-0.38, 0.46], [-0.26, 0.28], [-0.34, 0.1], [-0.16, 0.12]], 0.05), 0x5aa82c, { p: [-0.24, 2.6, 0.2], r: [-0.5, 0.2, 1.15] })
        .add(drape({ arc: 4.5, y0: 1.04, y1: 1.66, r0: 0.5, r1: 1.16, sz: 0.95, bas: (u) => 0.16 * abs(2 * u - 1) ** 3, ext: v, int: d, m: 6 }), null).add(drape({ dos: PI, arc: 6.1, y0: 1.1, y1: 0.72, r0: 0.46, r1: 0.84, sz: 0.94, bas: (u) => -0.1 * abs(sin(u * PI * 6)), ext: v, int: d, m: 5 }), null).add(G.boule, OR, { p: [0, 1.06, 0.6], s: [0.2, 0.2, 0.12] }).add(G.petite, 0xffe27a, { p: [0, 1.06, 0.7], s: [0.12, 0.12, 0.05], contour: false });
    },
    dos: (P) => P.add(drape({ arc: 3.3, y0: 0, y1: -1.05, r0: 0.5, r1: 1.2, sz: 0.95, ondes: 0.09, nb: 4, bas: (u) => -0.16 * abs(sin(u * PI * 5)), ext: 0x4a3560, int: 0xa02a8c }), null),
    gauche(P) {
      const z = 0x7a5226; P.add(G.anneau, z, { p: [0, -0.24, 0.1], s: [0.17, 0.17, 0.12] }).add(G.cone, z, { p: [0, -0.5, 0.1], s: [0.38, 0.24, 0.38], r: [0, PI / 4, 0] }).add(G.cube, z, { p: [0, -0.63, 0.1], s: [0.58, 0.09, 0.58] }).add(G.cube, 0xb6f52e, { p: [0, -0.92, 0.1], s: [0.42, 0.5, 0.42] }).add(G.cube, z, { p: [0, -1.21, 0.1], s: [0.6, 0.1, 0.6] });
      for (const a of cotes) for (const b of cotes) P.add(G.cube, z, { p: [a * 0.23, -0.92, 0.1 + b * 0.23], s: [0.08, 0.54, 0.08] }); for (const r of cotes) for (const b of cotes) P.add(G.cube, z, { p: [0, -0.92, 0.1 + b * 0.215], s: [0.04, 0.62, 0.02], r: [0, 0, r * 0.7], contour: false });
    },
  },
  axolotl: {
    arme: 'mage', pied: 0xf7a0bc, main: 0xfaaac4, bras: [0xfaaac4, 0.13], arriere: [0, 0.6, -0.3],
    corps(P) {
      const r = 0xfaaac4, f = 0xf4566e, b = 0x3c4cb4, c = [0, 1.62, 0], s = [0.98, 0.74, 0.82], T = [c, s];
      P.add(G.boule, r, { p: [0, 0.7, 0], s: [0.54, 0.5, 0.48] }).add(drape({ dos: PI, arc: 6.15, y0: 1.16, y1: 0.5, r0: 0.36, r1: 0.92, sz: 0.92, courbe: 0.85, bas: (u) => -0.14 * abs(2 * u - 1), ext: b, int: 0x26307c, bord: 0x5567d6, ourlet: 0.08, m: 6 }), null).add(G.tete, r, { p: c, s });
      const O = Array.from({ length: 11 }, (_, i) => { const a = i / 10 * 4.6, q = 0.02 + a * 0.028; return [Math.cos(a) * q, sin(a) * q, 0]; }); O.push([0.02, -0.16, 0], [0.2, -0.17, 0]);
      const V = boyau(O, [0.02, 0.028, 0.03, 0.03, 0.012], { n: 20, tour: 5 }); for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.62; if (i === 4) continue; P.add(V, 0xfbe3c4, { p: [sin(a) * 0.8, 0.72, Math.cos(a) * 0.735], s: [1.15, 1.15, 0.8], r: [-0.62, a, 0, 'YXZ'], contour: false }); }
      for (const k of cotes) [[0.62, 2.06, 1.02, 1.12], [0.9, 1.8, 0.42, 1.2], [0.94, 1.42, -0.2, 0.95]].forEach(([x, y, a, l]) => { const o = { p: [k * x * 0.9, y, -0.05], s: l, r: [0, k < 0 ? PI - 0.12 : 0.12, a] }; P.add(BRANCHIE, f, o).add(BRANCHIE2, 0xffa3b4, { ...o, contour: false }); });
      bouche(P, T, 1.5, 0.19, 0.23); REGARDS.axolotl(P, T); P.add(G.boule, 0xfff3e2, { p: [0, 1.1, 0.5], s: 0.16 });
    },
    dos: (P) => P.add(boyau([[0, 0, 0.05], [0, -0.12, -0.45], [0, 0.12, -0.95], [0, 0.68, -1.22]], [0.2, 0.3, 0.4, 0.02], { haut: [1, 0, 0], plat: 0.42, n: 14, tour: 12, coul: (t) => (t > 0.72 ? 0xf4566e : 0xf98ba6) }), null),
    outil: (P) => P.add(boyau([[0, -0.85, 0.05], [0.04, -0.2, 0.05], [-0.03, 0.5, 0.05], [0, 1.0, 0.05], [-0.34, 1.32, 0.05], [-0.32, 1.78, 0.05], [0.08, 2.0, 0.05], [0.34, 1.86, 0.05]], [0.07, 0.09, 0.09, 0.13, 0.13, 0.12, 0.09, 0.02], { n: 26, tour: 9 }), 0xa65c2c).add(boyau([[0, 0.98, 0.05], [0.26, 1.12, 0.05], [0.42, 1.36, 0.05]], [0.11, 0.1, 0.02], { n: 6, tour: 8 }), 0xa65c2c).add(G.boule, 0x25c4f4, { p: [0.03, 1.52, 0.05], s: 0.29 }),
  },
};

export class Perso {
  constructor(id) {
    const d = this.d = DEFS[id]; this.sorts = SORTS[id]; Object.assign(this, { racine: new THREE.Group(), corps: new THREE.Group(), ecrase: 0, pas: 0, marche: 0 }); this.racine.add(this.corps);
    this.corps.add(forme(id + '-corps', (P) => d.corps(P)));
    if (d.dos) { this.dos = forme(id + '-dos', (P) => d.dos(P)); this.dos.position.set(...d.arriere); this.corps.add(this.dos); }
    this.pieds = d.pied === null ? [] : (d.pattes ? [-0.75, -0.42, 0.42, 0.75] : [-0.32, 0.32]).map((x) => { const p = forme(id + '-pied' + (d.pattes ? Math.sign(x) : ''), (P) => (d.pattes ? P.add(PATTES[x < 0 ? 0 : 1], d.pied) : P.add(G.boule, d.pied, d.palme ? { p: [0, -0.04, 0.08], s: [0.34, 0.14, 0.42] } : { p: [0, 0.01, 0.06], s: d.pointu ? [0.27, 0.22, 0.42] : [0.26, 0.21, 0.35] }))); p.userData.x = x; p.position.set(x, 0.18, 0); this.racine.add(p); return p; });
    this.epaule = new THREE.Group(); this.epaule.position.y = 1.05; this.corps.add(this.epaule); // la main droite tourne autour de l'épaule
    this.droite = forme(id + '-droite', (P) => { P.add(G.boule, d.main, { s: 0.25 }); d.outil?.(P); }); this.epaule.add(this.droite);
    this.gauche = forme(id + '-gauche', (P) => { P.add(G.boule, d.main, { s: 0.25 }); d.gauche?.(P); }); this.corps.add(this.gauche);
    this._v = new THREE.Vector3(); this.bras = [0, 1].map(() => { const b = forme(id + '-bras', (P) => P.add(G.tube, d.bras[0], { p: [0, 0, 0.5], s: [d.bras[1], 1, d.bras[1]], r: [Math.PI / 2, 0, 0] }), 0.04); this.corps.add(b); return b; });
    const maj = this.racine.updateMatrixWorld; this.racine.updateMatrixWorld = (f) => { this.tendre(); maj.call(this.racine, f); };
  }

  /** Les bras relient toujours les épaules aux mains, y compris pendant les scènes de fin. */
  tendre() {
    const a = this.epaule.rotation.y, p = this.droite.position, q = this.gauche.position, v = this._v;
    this.bras.forEach((b, i) => {
      if (i) v.set(q.x, q.y, q.z); else v.set(p.x * Math.cos(a) + p.z * Math.sin(a), p.y + 1.05, p.z * Math.cos(a) - p.x * Math.sin(a));
      b.position.set(v.x < 0 ? -0.42 : 0.42, 0.95, 0.05); v.sub(b.position); b.scale.z = Math.max(0.05, v.length()); b.rotation.set(-Math.atan2(v.y, Math.hypot(v.x, v.z)), Math.atan2(v.x, v.z), 0, 'YXZ');
    });
  }

  animer(dt, e) {
    this.marche += (e.allure - this.marche) * Math.min(1, dt * 12); this.pas += dt * 14 * this.marche; this.ecrase *= Math.exp(-dt * 9);
    const d = this.d, m = this.marche, c = this.corps, dash = e.action === 'dash', s = e.action && !dash ? this.sorts[e.action] : null, E = this.epaule;
    c.position.y = d.flotte ? 0.32 + sin(e.t * 3.2) * 0.12 : Math.abs(sin(this.pas)) * 0.17 * m + sin(e.t * 3) * 0.03 * (1 - m) + (dash ? 0.2 : 0);
    c.rotation.set(e.penche.z * 0.18 + (dash ? 0.45 : 0), 0, -e.penche.x * 0.16 + (d.flotte ? 0 : sin(this.pas) * 0.07 * m)); c.scale.set(1 + this.ecrase * 0.3, 1 - this.ecrase * 0.35, 1 + this.ecrase * 0.3 + (dash ? 0.2 : 0));
    this.pieds.forEach((p, i) => { const ph = this.pas * (d.pattes ? 1.6 : 1) + i * Math.PI; p.position.z = sin(ph) * (d.pattes ? 0.2 : 0.4) * m; p.position.y = 0.18 + Math.max(0, Math.cos(ph)) * 0.24 * m; });
    if (this.dos) { this.dos.rotation.x = d.arriere[1] > 1 ? 0.08 + m * 0.42 + sin(e.t * 7) * 0.05 : sin(e.t * 4) * 0.1; this.dos.rotation.y = sin(e.t * 5) * (d.arriere[1] > 1 ? 0 : 0.25); }

    // k monte jusqu'à 1 à l'impact, puis redescend jusqu'à la fin du sort
    const im = s?.impact || 0.1, k = s ? (e.tAction < im ? e.tAction / im : Math.max(0, 1 - (e.tAction - im) / Math.max(0.05, s.duree - im))) : 0, avant = s && e.tAction < im, tient = d.arme === 'mage' || d.arme === 'tir';
    let x = tient && d.deuxMains ? 0.55 : 0.95, z = 0.55 + sin(this.pas) * 0.15 * m, y = sin(e.t * 3) * 0.04; E.rotation.set(0, 0, 0); this.droite.rotation.set(0, 0, 0);
    let gx = -0.95, gz = 0.55 - sin(this.pas) * 0.15 * m, gy = 1.05;
    if (d.arme === 'lame') {
      this.droite.rotation.set(-0.35, 0.25, 0); if (s) { x = 0.45; z = 1; this.droite.rotation.set(0, 0, 0); if (s.tourne) c.rotation.y = e.tAction * 17; else { const q = Math.min(1, e.tAction / (s.duree * 0.6)), sens = e.cote ? 1 : -1; E.rotation.y = sens * (1.5 - 3 * q * q * (3 - 2 * q)); } }
    } else if (d.arme === 'marteau') {
      this.droite.rotation.x = -0.9; if (s) { x = 0.35; z = 0.8; this.droite.rotation.x = avant ? -0.9 - k * 1.5 : 0.35 * Math.min(1, k * 2) - 0.9 * (1 - Math.min(1, k * 2)); y = avant ? k * 0.7 : 0; if (s.tourne) c.rotation.y = e.tAction * 14; }
    } else if (d.arme === 'tir') {
      gz = 1; gx = d.deuxMains ? -0.3 : -0.2; if (!d.deuxMains) { gx = x = d.flanc; gz = 1.1; z = 0.32 - (avant ? k * 0.4 : 0); } if (d.deuxMains) z = 0.6; const recul = avant ? 0 : k * 0.35; gz -= recul; if (d.deuxMains) z -= recul; if (e.action === 'ulti' || e.action === 'e') { y += k * 0.5; gy += k * 0.5; }
    } else if (s) { const haut = e.action === 'direct' ? 0.25 : 1.3; if (e.action !== 'direct' || e.cote || d.outil) { z += k * 0.6; y += k * haut; x -= k * 0.35; } if (e.action !== 'direct' || !e.cote) { gz += k * 0.6; gy += k * haut; gx += k * 0.35; } if (e.action === 'ulti') c.position.y += k * 0.8; }
    this.droite.position.set(x, y, z); this.gauche.position.set(gx, gy, gz); this.gauche.rotation.z = d.flanc ? -0.75 : 0;
  }
}
