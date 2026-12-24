// Les têtes des héros humanoïdes : la forme du crâne, la peinture de la peau et les pièces posées dessus.
import * as THREE from './lib/three.module.js';
import { G } from './toon.js';
import { boyau, cotele, decoupe, feuille, surface, tour } from './sculpture.js';
import { bloc, boite, cone, etoile, fil, fondre, meche, ovale } from './volume.js';
import { tete, toile } from './visage.js';
const { sin, cos, PI, min, max, abs, exp } = Math, cotes = [-1, 1], cercle = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * PI * 2, i));
const OR = 0xffc22e, OR2 = 0xd98a12, OR3 = 0xffe07a;
/** Une étoile bombée à facettes, comme les bijoux des dessins. */
export function joyau(R, ep, k = 0.47, n = 5) { const p = []; for (let i = 0; i < n * 2; i++) { const f = (j) => { const r = j % 2 ? R * k : R, a = (j * PI) / n; return [sin(a) * r, cos(a) * r, 0]; }, a = f(i), b = f(i + 1); p.push(...b, ...a, 0, 0, ep, ...a, ...b, 0, 0, -ep * 0.4); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; }
export const clou = (P, p, r = 0.03, c = OR) => { P.add(G.petite, c, { p, s: [r, r, r * 0.7], contour: false }); };

const robot = tete({
  id: 'robot', partOeil: 5, plates: true, ecran: { l: 0.86, h: 0.42, t: 0.03, coin: 5, bord: 0.034, ecart: 0.21, bouche: true, fond: '#12121d', lueur: '#4be8ff', rage: '#ff6a4a', cadre: 0x3b3546 }, piecesTaille: [1.2, 1, 1.05], yeux: [0.17, 0.015], oeil: 1.06, pente: 0.2, couleurs: { brun: 0x3a3444, paupiere: 0xbdb5ba }, bouche: { a: -0.47, large: 0.36, h: 0.22 }, calme: { pupille: 0.78, ouvert: 1, pente: 0.55, bas: 0.06, sourcil: 0.05, g: 1.0, d: 1.25 },
  forme: boite(0, 0.07, -0.02, 0.5, 0.44, 0.44, 3.6),
  peinture: () => toile(({ x, P, fond, mir, trace, orbites }) => {
    fond('#efeaea', '#d9d2d4', '#a79ea6'); mir([[0.2, 0.75], [0.42, 0.55], [0.5, 0.72], [0.34, 0.95]], '#fbf8f7'); mir([[0.95, -0.35], [1.3, 0.1], [1.45, -0.3], [1.1, -0.7]], '#bdb4ba'); trace([[-0.24, -0.62], [0.24, -0.62], [0.12, -0.82], [-0.12, -0.82]], '#b3aab1');
    x.strokeStyle = '#8f8791'; x.lineWidth = 5; x.beginPath(); const l = [[-3.1, 0.95], [-1.6, 0.8], [0, 0.95], [1.6, 0.8], [3.1, 0.95]]; l.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](...P(...q))); x.stroke(); mir([[2.2, 0.5], [2.9, 0.5], [2.9, -0.1], [2.2, -0.1]], '#c6bec3', '#8f8791');
    orbites(0.42, 0.04, 'rgba(70,60,82,.6)', 'rgba(120,108,126,.14)'); for (const [a, b, r] of [[0.62, -0.3, 7], [0.7, -0.36, 5], [-0.66, 0.4, 5]]) { x.fillStyle = '#a0979f'; x.beginPath(); x.arc(...P(a, b), r, 0, 7); x.fill(); } }),
  pieces: (P) => {
    const N = 0x575064, N2 = 0x3b3546, N3 = 0x8d8597;
    for (const k of cotes) { P.add(tour([[0, 0.2], [0.13, 0.2], [0.15, 0.17], [0.15, 0.12], [0.22, 0.11], [0.235, 0.07], [0.235, 0.0], [0.2, -0.03], [0.17, -0.1], [0, -0.1]], { n: 26, coul: (a, v) => (v < 0.35 ? N2 : v < 0.55 ? N3 : N) }), null, { p: [k * 0.41, 0.04, -0.03], r: [0, 0, -k * PI / 2] });
      P.add(G.anneau, OR, { p: [k * 0.578, 0.04, -0.03], r: [0, PI / 2, 0], s: [0.1, 0.1, 0.05], contour: false }); P.add(etoile(0.05, 0.014), OR3, { p: [k * 0.605, 0.04, -0.03], r: [0, k * PI / 2, 0], contour: false }); for (const [y, z] of [[0.17, 0], [-0.17, 0], [0, 0.17], [0, -0.17]]) P.add(G.mini, N3, { p: [k * 0.525, 0.04 + y, -0.03 + z], s: 0.017, contour: false }); }
    P.add(boyau([[-0.45, 0.2, -0.05], [-0.36, 0.42, -0.07], [0, 0.545, -0.08], [0.36, 0.42, -0.07], [0.45, 0.2, -0.05]], [0.05, 0.05, 0.05, 0.05, 0.05], { plat: 0.5, haut: [0, 0, 1], n: 20, tour: 8 }), N2);
    P.add(tour([[0, 0.1], [0.07, 0.1], [0.085, 0.05], [0.12, 0.03], [0.13, -0.05], [0, -0.05]], { n: 18, coul: (a, v) => (v < 0.45 ? N3 : N) }), null, { p: [0, 0.55, -0.05] }); P.add(G.tube, N, { p: [0, 0.74, -0.05], s: [0.036, 0.34, 0.036] }); for (const y of [0.68, 0.72, 0.76]) P.add(G.anneau, N3, { p: [0, y, -0.05], r: [PI / 2, 0, 0], s: [0.042, 0.042, 0.03], contour: false });
    P.add(G.tube, OR2, { p: [0, 0.895, -0.05], s: [0.055, 0.05, 0.055] }); P.add(G.boule, OR, { p: [0, 1.02, -0.05], s: 0.145 }); P.add(G.petite, 0xfff2b8, { p: [-0.055, 1.075, 0.06], s: [0.035, 0.03, 0.02], contour: false });
  },
});

const fleur = (P, x, y, z, e, r) => { P.add(surfFleur(), 0xff5f8d, { p: [x, y, z], r, s: e }); };
let _fleur; const surfFleur = () => (_fleur ??= (() => { const pts = []; for (let i = 0; i < 48; i++) { const a = (i / 48) * PI * 2, r = 0.09 + 0.15 * abs(cos(a * 3)) ** 0.7; pts.push([sin(a) * r, cos(a) * r]); } return decoupe(pts, 0.03, { biseau: 0.018 }); })());
const cactus = tete({
  id: 'cactus', plates: true, dessin: 'blase', front: 0.4, piecesHaut: 0.04, rond: true, froncer: 0.55, yeux: [0.185, 0.03], oeil: 1.42, pente: 0.0, couleurs: { brun: 0x2f4a12, paupiere: 0x74ae22 }, bouche: { a: -0.47, large: 0.4, h: 0.24 }, calme: { pupille: 0.78, ouvert: 0.64, pente: 0.12, bas: 0.02, sourcil: -0.35, g: 1.25, d: 1.0 },
  forme: fondre([[boite(0, 0.05, -0.02, 0.41, 0.5, 0.4, 2.7)]]),
  peinture: () => toile(({ x, P, fond, mir, trace, orbites }) => {
    fond('#9ad63a', '#84c526', '#5c9a1c'); for (let i = -7; i <= 7; i++) { if (abs(i) < 2) continue; const l = i * 0.42; trace([[l - 0.03, -0.9], [l, 0.9], [l + 0.03, -0.9]], '#5a9a22'); } mir([[0.9, -0.3], [1.35, 0.0], [1.4, -0.4], [1.0, -0.62]], '#6fb01f'); trace([[-0.26, -0.68], [0.26, -0.68], [0.1, -0.95], [-0.1, -0.95]], '#6fae20'); mir([[0.1, 0.42], [0.4, 0.38], [0.6, 0.5], [0.3, 0.52]], '#b4e65a');
    orbites(0.43, 0.02, 'rgba(40,74,18,.7)', 'rgba(74,120,26,.16)'); for (const [a, b] of [[0.62, -0.24], [0.74, -0.3], [0.68, -0.38], [-0.64, -0.26], [-0.76, -0.33], [-0.6, -0.36]]) { const [u, v] = P(a, b); x.fillStyle = '#4d7d17'; x.beginPath(); x.ellipse(u, v, 9, 7, 0, 0, 7); x.fill(); x.fillStyle = '#ffd34a'; x.beginPath(); x.ellipse(u, v, 5, 5, 0, 0, 7); x.fill(); } }),
  pieces: (P) => {
    const V = 0x84c526, V2 = 0x5a9a22, CU = 0x96502c, CU2 = 0x6b3522, CU3 = 0xb56a3a;
    for (const k of cotes) { P.add(meche([k * 0.33, 0.02, -0.03], [k * 0.5, 0.06, -0.06], [k * 0.6, 0.2, -0.1], 0.085), V); P.add(meche([k * 0.37, 0.03, 0.03], [k * 0.49, 0.07, 0.0], [k * 0.56, 0.16, -0.05], 0.04), V2, { contour: false }); for (const [y, l] of [[-0.12, 0.13], [-0.22, 0.11]]) P.add(G.pointe, OR, { p: [k * (0.41 + y * 0.2), y, 0.05], r: [0, 0, -k * 1.75], s: [0.026, l, 0.026], contour: false }); }
    for (const [x, y, z, r] of [[0, -0.05, -0.43, -PI / 2], [0.2, -0.12, -0.37, -PI / 2], [-0.2, -0.1, -0.37, -PI / 2]]) P.add(G.pointe, OR, { p: [x, y, z], r: [r, 0, 0], s: [0.028, 0.13, 0.028], contour: false });
    // chapeau de cow-boy : bord relevé sur les côtés, calotte pincée, ruban et grande étoile
    const r = [-0.17, 0, 0.03], o = [0, 0.29, -0.03]; P.add(tour([[0, 0.035], [0.4, 0.035], [0.55, 0.02], [0.72, 0.03], [0.8, 0.05], [0.815, 0.025], [0.8, 0], [0.7, -0.015], [0.5, -0.025], [0, -0.025]], { n: 44, sz: 0.88, vague: (a, v, q) => (q > 0.4 ? ((q - 0.4) / 0.4) ** 1.6 * (0.24 * sin(a) ** 2 - 0.05 - 0.02 * cos(a)) : 0), coul: (a, v) => (v > 0.55 ? CU2 : CU) }), null, { p: o, r });
    P.add(tour([[0, 0.44], [0.12, 0.47], [0.26, 0.475], [0.34, 0.42], [0.375, 0.28], [0.4, 0.1], [0.425, 0], [0, 0]], { n: 32, sz: 0.94, vague: (a, v, q) => (v < 0.5 ? -0.13 * exp(-((sin(a) * q / 0.1) ** 2)) - 0.05 * max(0, cos(a)) * q : 0), plis: (a, v) => (v > 0.3 && v < 0.75 ? 1 - 0.09 * exp(-(((abs(((a + PI) % (PI * 2)) - PI) - 0.75) / 0.28) ** 2)) : 1) }), CU, { p: [0, 0.3, -0.03], r });
    P.add(tour([[0.405, 0], [0.435, 0.01], [0.432, 0.09], [0.4, 0.1]], { n: 32, sz: 0.94 }), CU2, { p: [0, 0.31, -0.035], r }); for (const y of [0.025, 0.085]) P.add(G.anneau, CU3, { p: [0, 0.31 + y, -0.04 - y * 0.17], r: [PI / 2 - 0.17, 0.03, 0], s: [0.437, 0.41, 0.014], contour: false });
    P.add(joyau(0.165, 0.06), OR, { p: [0.03, 0.45, 0.375], r: [-0.3, 0.05, 0.05], flat: true }); P.add(joyau(0.09, 0.05), OR3, { p: [0.03, 0.455, 0.395], r: [-0.3, 0.05, 0.05], contour: false, flat: true });
    // le petit cactus et sa fleur
    P.add(cotele(9, 0.14, 0x7cc42a, 0x3f8a1c, { n: 5, m: 12 }), null, { p: [-0.43, 0.57, 0.0], s: [0.185, 0.21, 0.185], r: [0, 0, 0.18] }); for (let i = 0; i < 12; i++) { const a = i * 2.4, y = -0.6 + (i / 12) * 1.3, q = Math.sqrt(1 - min(0.95, y * y)); P.add(G.pointe, 0xfff0b0, { p: [-0.43 + sin(a) * q * 0.2, 0.57 + y * 0.2, cos(a) * q * 0.2], r: [cos(a) * 1.5, 0, -sin(a) * 1.5], s: [0.011, 0.06, 0.011], contour: false }); }
    fleur(P, -0.47, 0.785, 0.07, 1, [-0.95, 0, 0.15]); fleur(P, -0.47, 0.8, 0.075, 0.62, [-0.95, 0, 0.65]); P.add(G.petite, OR, { p: [-0.47, 0.83, 0.09], s: [0.055, 0.04, 0.055], contour: false });
  },
});

const COURONNE = surface(60, 6, (u, v) => { const a = (Math.round(u * 60) % 60) / 60 * PI * 2, w = v < 0.5 ? v * 2 : 2 - v * 2, pic = 1 - abs(1 - (((a / (PI * 2)) * 5 + 0.5) % 1) * 2), h = w * (0.13 + 0.27 * pic ** 1.25), r = 0.335 + h * 0.18 - (v < 0.5 ? 0 : 0.045 * min(1, w * 3) * (1 - w * 0.9)); return [sin(a) * r, h, cos(a) * r]; }, (u, v) => (v < 0.5 ? 0xffc022 : 0xb8791a));
const pointeTete = (k) => surface(16, 18, (u, v) => { const a = u * PI * 2, t = v, q = (1 - t) ** 0.95, x = 0.12 + 0.76 * t, y = 0.09 + 0.09 * t, f = abs(cos(a)) ** 0.8 * Math.sign(cos(a)), g = abs(sin(a)) ** 0.8 * Math.sign(sin(a)); return [k * x, y + f * (0.335 * q + 0.001) * (f < 0 ? 1.0 : 1), g * (0.33 * q ** 1.1 + 0.001) - 0.05 * t - 0.03]; });
const etoileTete = tete({
  id: 'etoile', plates: true, dessin: 'etoile', partOeil: 6, iris: 0xffc428, front: 0.1, piecesHaut: 0.05, rond: true, froncer: 0.5, yeux: [0.2, 0.03], oeil: 1.46, pente: 0.06, couleurs: { brun: 0xffc22e, paupiere: 0x2f28a8 }, bouche: { a: -0.45, large: 0.4, h: 0.3 }, calme: { pupille: 0.78, ouvert: 1.2, pente: 0.2, bas: 0.0, sourcil: 0.5, g: 1.35, d: 1.35, bouche: 0.42, dents: 1 }, sourireBlanc: true,
  forme: fondre([[ovale(0, 0.07, -0.04, 0.47, 0.39, 0.4)], [cone([0, 0.03, 0.0], [0, -0.27, 0.12], 0.36, 0.15), 0.1], [ovale(0, -0.1, 0.395, 0.022, 0.03, 0.04), 0.05]]),
  peinture: () => toile(({ fond, mir, trace, orbites }) => { fond('#4a42dc', '#3d34c8', '#2a2396'); mir([[0.05, 0.3], [0.3, 0.75], [0.62, 0.6], [0.45, 0.34]], '#5850ea'); mir([[0.75, -0.05], [1.2, 0.2], [1.3, -0.2], [0.85, -0.5]], '#322ab0'); trace([[-0.2, -0.78], [0.2, -0.78], [0.08, -0.98], [-0.08, -0.98]], '#5850ea'); orbites(0.44, 0.06, 'rgba(16,12,70,.8)', 'rgba(26,20,110,.2)'); }),
  pieces: (P) => {
    for (const k of cotes) { P.add(pointeTete(k), 0x3d34c8); P.add(meche([k * 0.4, 0.2, 0.17], [k * 0.6, 0.2, 0.08], [k * 0.8, 0.185, -0.03], 0.018), 0x6a62f0, { contour: false }); }
    P.add(COURONNE, null, { p: [0, 0.31, -0.04], r: [-0.05, 0, 0] }); P.add(boyau(cercle(17, (a) => [sin(a * 17 / 16) * 0.345, 0.335, cos(a * 17 / 16) * 0.345 - 0.04]), [0.032, 0.032], { haut: [0, 1, 0], n: 40, tour: 7 }), OR3, { contour: false }); P.add(boyau(cercle(17, (a) => [sin(a * 17 / 16) * 0.355, 0.42, cos(a * 17 / 16) * 0.355 - 0.045]), [0.012, 0.012], { haut: [0, 1, 0], n: 40, tour: 5 }), OR2, { contour: false });
    cercle(5, (a) => { P.add(G.boule, OR, { p: [sin(a) * 0.41, 0.755 + (a ? 0 : 0.03), cos(a) * 0.41 - 0.075], s: a ? 0.062 : 0.08 }); P.add(G.mini, 0xfff2b8, { p: [sin(a) * 0.42 - 0.02, 0.785, cos(a) * 0.42 - 0.03], s: 0.017, contour: false }); }); cercle(10, (a, i) => { if (i % 2) P.add(G.caillou, 0x6a4ae8, { p: [sin(a) * 0.365, 0.385, cos(a) * 0.365 - 0.045], s: 0.032, contour: false }); });
    P.add(new THREE.OctahedronGeometry(1), 0x4a3ae0, { p: [0, 0.505, 0.335], r: [-0.18, 0, 0], s: [0.055, 0.105, 0.04], flat: true }); P.add(new THREE.OctahedronGeometry(1), 0xa8a0ff, { p: [-0.012, 0.53, 0.362], r: [-0.18, 0, 0], s: [0.018, 0.04, 0.02], contour: false, flat: true });
  },
});

const scarabee = tete({
  id: 'scarabee', partOeil: 4, plates: true, ecran: { l: 0.92, h: 0.225, t: 0.05, coin: 3, creux: 0.25, bord: 0.026, ecart: 0.215, fond: '#141b28', lueur: '#ffd83a', rage: '#ff9a2a', cadre: 0x1d5c68 }, yeux: [0.17, 0.02], oeil: 1.04, pente: 0.24, couleurs: { brun: 0x174850, paupiere: 0x24707a }, iris: 0xffd21f, bouche: { a: -0.47, large: 0.46, h: 0.22 }, calme: { pupille: 0.78, ouvert: 1, pente: 0.6, bas: 0.06, sourcil: 0.05, g: 1.05, d: 1.3 },
  forme: fondre([[boite(0, 0.09, -0.03, 0.4, 0.38, 0.4, 2.5)], ...cotes.map((k) => [ovale(k * 0.2, 0.17, 0.24, 0.17, 0.06, 0.1), 0.12]), [boite(0, -0.2, 0.08, 0.27, 0.2, 0.27, 3.2), 0.1], [ovale(0, -0.1, 0.4, 0.035, 0.035, 0.045), 0.05]]),
  peinture: () => toile(({ x, fond, mir, trace, orbites }) => {
    fond('#3c98a2', '#2c7f8b', '#1d5c68'); mir([[0, -0.19], [0.1, -0.24], [0.3, -0.24], [0.55, -0.2], [0.86, -0.1], [1.02, -0.28], [1.0, -0.6], [1.3, -1.1], [0, -1.5]], '#fbe2c4', '#143c44'); mir([[0, -0.2], [0.09, -0.26], [0.28, -0.26], [0.55, -0.23], [0.84, -0.14], [0.98, -0.3], [0.96, -0.6], [1.2, -1.1], [0, -1.5]], '#fbe2c4'); trace([[-0.24, -0.68], [0.24, -0.68], [0.14, -0.84], [-0.14, -0.84]], '#dcb49c');
    mir([[0.02, 0.35], [0.16, 0.95], [0.34, 0.9], [0.14, 0.32]], '#56b4bc'); mir([[0.7, 0.35], [1.2, 0.5], [1.3, 0.3], [0.8, 0.25]], '#1f6470'); mir([[0.62, -0.32], [0.84, -0.3], [0.7, -0.4]], '#e2b79c'); orbites(0.42, 0.05, 'rgba(8,40,48,.8)', 'rgba(16,66,76,.25)'); }),
  pieces: (P) => {
    const T = 0x2c7f8b, T2 = 0x1d5c68, T3 = 0x7cc8cc, CR = 0xfbe2c4;
    for (const k of cotes) { // les grandes cornes en croissant
      P.add(boyau([[k * 0.13, 0.33, 0.0], [k * 0.2, 0.5, -0.01], [k * 0.36, 0.72, -0.03], [k * 0.475, 0.92, -0.05], [k * 0.42, 1.14, -0.06], [k * 0.2, 1.42, -0.06]], [0.125, 0.12, 0.14, 0.17, 0.115, 0.004], { plat: 0.55, haut: [0, 0, 1], n: 26, tour: 8 }), T); P.add(boyau([[k * 0.27, 0.66, 0.055], [k * 0.38, 0.92, 0.04], [k * 0.36, 1.1, 0.015], [k * 0.22, 1.36, -0.03]], [0.012, 0.03, 0.026, 0.004], { plat: 0.7, n: 16, tour: 6 }), T3, { contour: false });
      for (const [x, y, s] of [[0.155, 0.46, 0.135], [0.215, 0.56, 0.13]]) P.add(G.anneau, T2, { p: [k * x, y, -0.01], r: [PI / 2, k * 0.55, 0], s: [s, s * 0.62, 0.05], contour: false });
      P.add(meche([k * 0.32, 0.06, 0.0], [k * 0.5, 0.1, -0.02], [k * 0.66, 0.24, -0.08], 0.12), T); P.add(meche([k * 0.32, -0.05, 0.02], [k * 0.44, -0.08, 0.0], [k * 0.56, -0.04, -0.05], 0.085), T2); P.add(meche([k * 0.3, -0.14, 0.03], [k * 0.4, -0.2, 0.02], [k * 0.48, -0.22, -0.03], 0.06), T); }
    P.add(boyau([[0, 0.2, 0.375], [0, 0.35, 0.29], [0, 0.45, 0.1], [0, 0.44, -0.15], [0, 0.25, -0.38]], [0.012, 0.045, 0.05, 0.045, 0.01], { plat: 0.7, haut: [1, 0, 0], n: 18, tour: 7 }), T2, { contour: false }); clou(P, [0, 0.31, 0.345], 0.04); for (const k of cotes) clou(P, [k * 0.3, 0.27, 0.22], 0.022, CR);
  },
});

const sorciere = tete({
  id: 'sorciere', dessin: 'spirale', partOeil: 9, front: 0.0, piecesHaut: 0.09, rond: true, froncer: 0.6, tailles: [1.58, 1.24], piecesTaille: [1.16, 1.04, 1.08], yeux: [0.215, 0.02], oeil: 1.42, pente: 0.0, couleurs: { brun: 0x1f3d2a, paupiere: 0x93c22c }, iris: 0x8021cc, bouche: { a: -0.44, large: 0.42, h: 0.34 }, calme: { pupille: 0.78, ouvert: 1.15, pente: 0.1, sourcil: 0.7, bas: 0.04, g: 1.2, d: 1.2, bouche: 0.72, dents: 0 },
  forme: fondre([[ovale(0, 0.07, -0.03, 0.49, 0.4, 0.42)], ...cotes.map((k) => [ovale(k * 0.21, -0.1, 0.12, 0.16, 0.14, 0.2), 0.12]), [cone([0, 0.02, 0.0], [0, -0.3, 0.15], 0.37, 0.09), 0.1], [cone([0, -0.08, 0.36], [0, -0.13, 0.52], 0.05, 0.022), 0.05]]),
  peinture: () => toile(({ x, P, fond, mir, trace, orbites }) => { fond('#b6de48', '#a5d234', '#7cab22'); mir([[0.95, -0.25], [1.35, 0.05], [1.4, -0.35], [1.0, -0.6]], '#8dbd2a'); trace([[-0.24, -0.72], [0.24, -0.72], [0.1, -0.95], [-0.1, -0.95]], '#8dbd2a'); orbites(0.44, 0.03, 'rgba(60,96,20,.6)', 'rgba(120,160,34,.12)'); for (const k of [-1, 1]) { const [u, v] = P(k * 0.72, -0.3), g = x.createRadialGradient(u, v, 5, u, v, 60); g.addColorStop(0, 'rgba(236,150,70,.5)'); g.addColorStop(1, 'rgba(236,150,70,0)'); x.fillStyle = g; x.beginPath(); x.arc(u, v, 60, 0, 7); x.fill(); } for (const [a, b] of [[0.62, -0.22], [0.7, -0.27], [-0.62, -0.23]]) { x.fillStyle = '#5f8a1c'; x.beginPath(); x.arc(...P(a, b), 5, 0, 7); x.fill(); } mir([[1.25, 0.45], [1.7, -0.45], [PI, -0.55], [PI, 1.5], [0, 1.5], [0, 0.62], [0.35, 0.5], [0.7, 0.62], [1.0, 0.45]], '#1f7a72'); }),
  pieces: (P) => {
    const V = 0xa5d234, H = 0x1f8a80, H2 = 0x14605e, M = 0x6f2ea6, M2 = 0x4a1c78;
    for (const k of cotes) { P.add(meche([k * 0.34, 0.0, -0.03], [k * 0.52, 0.06, -0.06], [k * 0.7, 0.2, -0.12], 0.1), V); P.add(meche([k * 0.39, 0.01, 0.04], [k * 0.51, 0.07, 0.01], [k * 0.63, 0.16, -0.05], 0.045), 0x7fae24, { contour: false }); P.add(G.boule, OR, { p: [k * 0.42, -0.1, 0.02], s: 0.03 });
      for (const [a, b, c, r] of [[[0.33, 0.26, 0.2], [0.42, 0.12, 0.17], [0.4, -0.06, 0.13], 0.06], [[0.36, 0.2, 0.05], [0.47, 0.02, 0.0], [0.45, -0.18, -0.02], 0.085], [[0.33, 0.1, -0.15], [0.44, -0.1, -0.18], [0.41, -0.32, -0.17], 0.1], [[0.2, 0.0, -0.3], [0.28, -0.22, -0.34], [0.24, -0.42, -0.3], 0.11]]) P.add(meche(...[a, b, c].map(([x, y, z]) => [k * x, y, z]), r), r > 0.09 ? H2 : H); P.add(meche([k * 0.1, 0.34, 0.3], [k * 0.22, 0.3, 0.33], [k * 0.33, 0.17, 0.27], 0.06), H); }
    P.add(meche([0, 0.0, -0.34], [0, -0.25, -0.4], [0.03, -0.44, -0.34], 0.12), H); P.add(meche([0.02, 0.35, 0.3], [-0.05, 0.3, 0.365], [-0.13, 0.2, 0.35], 0.05), H2);
    const r = [-0.2, 0, 0.03], o = [0, 0.27, -0.05]; P.add(tour([[0, 0.03], [0.42, 0.04], [0.6, 0.0], [0.8, -0.05], [0.93, -0.08], [0.945, -0.105], [0.92, -0.125], [0.78, -0.1], [0.5, -0.04], [0, -0.03]], { n: 48, sz: 0.94, vague: (a, v, q) => (q > 0.5 ? (q - 0.5) * (0.1 * cos(2 * a + 0.5) + 0.05 * sin(3 * a) + 0.16 * max(0, cos(a))) : 0), coul: (a, v) => (v > 0.55 ? M2 : v > 0.36 && v < 0.45 ? 0xf2a03c : M) }), null, { p: o, r });
    P.add(boyau([[0, 0.24, -0.06], [0, 0.44, -0.1], [0.03, 0.68, -0.17], [0.04, 0.88, -0.24], [-0.08, 1.03, -0.29], [-0.24, 1.0, -0.3], [-0.4, 0.84, -0.3]], [0.42, 0.37, 0.27, 0.17, 0.115, 0.075, 0.004], { n: 30, tour: 20 }), M); for (const [y, z, q] of [[0.62, -0.15, 0.3], [0.8, -0.21, 0.215]]) P.add(boyau([[-q * 0.8, y - 0.02, z + q * 0.62], [0.02, y - 0.06, z + q * 1.02], [q * 0.9, y + 0.02, z + q * 0.5]], [0.004, 0.022, 0.004], { n: 10, tour: 5 }), M2, { contour: false });
    P.add(tour([[0.4, 0], [0.445, 0.005], [0.43, 0.13], [0.385, 0.14]], { n: 36, coul: (a) => (((a * 5.5) | 0) % 6 === 1 ? OR3 : 0xffb52e) }), null, { p: [0, 0.29, -0.06], r: [-0.2, 0, 0] }); P.add(joyau(0.07, 0.03), OR3, { p: [0.17, 0.4, 0.33], r: [-0.3, 0.4, 0.2], flat: true, contour: false });
    for (const [x, y, l, w, a, b] of [[-0.36, 0.38, 0.3, 0.095, 1.25, 0.1], [-0.35, 0.41, 0.24, 0.085, 0.35, -0.1], [-0.33, 0.37, 0.25, 0.08, 1.9, 0.2]]) { P.add(feuille(l, w, 0.02), 0x8fd035, { p: [x, y, 0.26], r: [-0.3, b - 0.4, a] }); P.add(fil([[0, 0.02, 0.028], [0, l * 0.5, 0.033], [0, l * 0.9, 0.026]], 0.006, 4, 6), 0x5a9a22, { p: [x, y, 0.262], r: [-0.3, b - 0.4, a], contour: false }); }
  },
});
export const TETES = { robot, cactus, etoile: etoileTete, scarabee, sorciere };
