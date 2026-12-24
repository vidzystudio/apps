// Les têtes du crabe, du raton, de la chouette, du pingouin, de la citrouille et de l'axolotl.
import * as THREE from './lib/three.module.js';
import { G } from './toon.js';
import { boyau, decoupe, feuille, tour } from './sculpture.js';
import { clou } from './tetes.js';
import { bloc, cone, direction, fil, fondre, grille, meche, ovale, rayon } from './volume.js';
import { tete, toile } from './visage.js';
const { sin, cos, PI, min, max, abs, exp, atan2, hypot } = Math, cotes = [-1, 1], O = [0, 0, 0];
const OR = 0xffbe2e, OR2 = 0xd98a12, OR3 = 0xffe07a, CR = 0xfae4cc;
/** Un tissu tendu sur le crâne, au-dessus de la ligne bas(l) : bandana ou bonnet. */
const coiffe = (f, bas, plus, n = 48, m = 12) => grille(n, m, (u, v) => { const l = -PI + u * 2 * PI, b = bas(l), t = b + (PI / 2 - 0.01 - b) * v, d = direction(l, t), r = rayon(f, O, ...d) + (v < 0.01 ? -0.02 : plus(l, v)); return d.map((x) => x * r); }, { ferme: true });
/** Une capuche : elle part du bord du visage et enveloppe la tête. a tourne autour du visage, 0 en haut. */
const pointCapuche = (f, bord, plus) => (a, v) => { const b = bord(a), q = b + (PI - b) * v, d = [sin(q) * sin(a), sin(q) * cos(a), cos(q)], r = rayon(f, O, ...d) + plus(a, v); return d.map((x) => x * r); };

// ---------- crabe : large et plat, bandana noué, cache-œil
const F_CRABE = fondre([[ovale(0, 0.05, -0.03, 0.56, 0.36, 0.42)], [ovale(0, -0.13, 0.1, 0.42, 0.2, 0.34), 0.12]]);
const os = (P, r) => { const N = 0xfff0d8, u = [sin(r), cos(r)]; P.add(G.tube, N, { p: [0, 0, 0], r: [0, 0, -r], s: [0.034, 0.26, 0.026] }); for (const k of cotes) for (const q of cotes) P.add(G.boule, N, { p: [u[0] * k * 0.135 + q * u[1] * 0.032, u[1] * k * 0.135 - q * u[0] * 0.032, 0], s: [0.044, 0.044, 0.032] }); };
const crabe = tete({
  id: 'crabe', plates: true, dessin: 'blase', borgne: 1, rond: true, front: 0.1, froncer: 0.9, piecesHaut: 0, yeux: [0.21, 0.01], oeil: 1.36, plein: true, pente: 0.1, couleurs: { brun: 0x26202c, paupiere: 0xc83a28 }, bouche: { a: -0.42, large: 0.46, h: 0.24 }, calme: { pupille: 0.95, ouvert: 1, pente: 1.15, bas: 0.04, sourcil: -0.1, g: 0.3, d: 1.2 },
  forme: F_CRABE,
  peinture: () => toile(({ x, P, fond, mir, trace, orbites }) => {
    fond('#f4553a', '#ec4a34', '#c8382a'); mir([[0, -0.235], [0.35, -0.2], [0.75, -0.18], [1.15, -0.26], [1.3, -0.5], [1.5, -1.0], [0, -1.55]], '#fae0b8'); trace([[-0.34, -0.72], [0.34, -0.72], [0.15, -0.92], [-0.15, -0.92]], '#e2b98e'); mir([[0.95, 0.1], [1.35, 0.25], [1.5, 0.0], [1.15, -0.08]], '#d63c2c'); orbites(0.45, 0.03, 'rgba(120,20,20,.55)', 'rgba(150,30,24,.12)');
    for (const [a, b, r] of [[1.0, 0.02, 8], [1.12, -0.03, 6], [-1.0, 0.03, 7], [-1.1, -0.04, 6], [0.9, -0.08, 5]]) { x.fillStyle = '#ff8a68'; x.beginPath(); x.arc(...P(a, b), r, 0, 7); x.fill(); } }),
  pieces: (P) => {
    const N = 0x37343f, N2 = 0x26232d, N3 = 0x55505e, bas = (l) => 0.42 - 0.1 * cos(l) * 0 - 0.12 * max(0, -cos(l)) + 0.03 * sin(l);
    P.add(coiffe(F_CRABE, bas, (l, v) => 0.045 + 0.03 * sin(PI * v) + 0.008 * sin(l * 9) * (1 - v)), N); const B = Array.from({ length: 33 }, (_, i) => { const l = -PI + (i / 32) * 2 * PI, d = direction(l, bas(l) + 0.02), r = rayon(F_CRABE, O, ...d) + 0.045; return d.map((x) => x * r); }); P.add(fil(B.slice(0, 32), 0.036, 7, 96, true), N2);
    for (const [a, b, c] of [[-0.9, 0.62, -0.35], [0.5, 0.75, 1.1], [2.2, 0.6, 1.5]]) P.add(fil([[a, b - 0.08], [(a + c) / 2, b + 0.12], [c, b + 0.1]].map(([l, t]) => { const d = direction(l, t), r = rayon(F_CRABE, O, ...d) + 0.075; return d.map((x) => x * r); }), (t) => 0.013 * sin(PI * t) + 0.002, 5, 12), N2, { contour: false }); P.add(G.petite, N3, { p: [-0.27, 0.37, 0.25], s: [0.075, 0.045, 0.02], r: [-0.7, -0.5, 0.4], contour: false });
    const Q = { add: (g, c, o) => { const e = new THREE.Euler(...(o.r ?? [0, 0, 0])), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.62, 0.02, 0)).multiply(new THREE.Quaternion().setFromEuler(e)), v = new THREE.Vector3(...o.p).applyEuler(new THREE.Euler(-0.62, 0.02, 0)); const r = new THREE.Euler().setFromQuaternion(q); P.add(g, c, { ...o, p: [v.x, v.y + 0.335, v.z + 0.35], r: [r.x, r.y, r.z] }); } }; os(Q, 0.75); os(Q, -0.75);
    P.add(G.boule, N, { p: [0.5, 0.2, -0.16], s: [0.085, 0.09, 0.085] }); for (const [a, l, w, z] of [[-0.62, 0.42, 0.13, -0.2], [-1.75, 0.38, 0.12, -0.16]]) { P.add(feuille(l, w, 0.05), N, { p: [0.52, 0.2, z], r: [0.15, 0.35, a] }); P.add(fil([[0, 0.05, 0.035], [0.01, l * 0.5, 0.045], [0, l * 0.85, 0.03]], 0.012, 5, 8), N2, { p: [0.52, 0.2, z], r: [0.15, 0.35, a], contour: false }); }
    const d = direction(0.47, 0.05), r = rayon(F_CRABE, O, ...d), c = d.map((x) => x * (r + 0.012)); P.add(tour([[0, 0.05], [0.1, 0.045], [0.17, 0.02], [0.185, 0], [0, -0.02]], { n: 26, sz: 0.92 }), 0x1d1a24, { p: c, r: [PI / 2 - 0.02, 0, -0.42, 'XYZ'].slice(0, 3) }); P.add(G.petite, 0x55505e, { p: [c[0] - 0.05, c[1] + 0.07, c[2] + 0.05], s: [0.035, 0.018, 0.012], contour: false });
    for (const l of [[[0.36, 0.16], [0.2, 0.3], [-0.05, 0.42]], [[0.62, 0.1], [0.95, 0.2], [1.4, 0.28]]]) P.add(fil(l.map(([a, t]) => { const e = direction(a, t), q = rayon(F_CRABE, O, ...e) + 0.008; return e.map((x) => x * q); }), 0.017, 6, 14), 0x1d1a24, { contour: false });
  },
});

// ---------- raton : masque sombre, chapeau à feuille, oreilles rondes
const F_RATON = fondre([[ovale(0, 0.07, -0.04, 0.46, 0.37, 0.4)], ...cotes.map((k) => [ovale(k * 0.25, -0.08, 0.08, 0.18, 0.15, 0.22), 0.14]), [cone([0, -0.02, 0.1], [0, -0.26, 0.24], 0.3, 0.13), 0.12], [cone([0, -0.1, 0.24], [0, -0.13, 0.46], 0.15, 0.075), 0.1]]);
const raton = tete({
  id: 'raton', dessin: 'chat', partOeil: 7, iris: 0xc4e830, front: -0.05, froncer: 0.7, yeux: [0.205, 0.045], oeil: 1.36, oeilH: 1.12, pente: 0.05, sourcilCache: true, couleurs: { brun: 0x3a2c38, paupiere: 0x57464f }, bouche: { a: -0.36, large: 0.42, h: 0.24 }, calme: { pupille: 1.0, ouvert: 0.8, pente: 0.42, bas: 0.02, sourcil: -0.15, g: 0.85, d: 1.35 },
  forme: F_RATON,
  peinture: () => toile(({ fond, mir, trace, orbites }) => {
    fond('#c9b8b2', '#bdaaa4', '#a8948f'); mir([[0.05, 0.3], [0.35, 0.42], [0.75, 0.36], [1.15, 0.16], [1.5, -0.05], [1.2, -0.02], [0.8, 0.16], [0.4, 0.24], [0.1, 0.16]], '#f3e4dc');
    mir([[0.09, 0.14], [0.35, 0.26], [0.7, 0.2], [1.0, 0.04], [1.35, -0.2], [1.22, -0.24], [1.18, -0.36], [1.0, -0.3], [0.9, -0.42], [0.7, -0.27], [0.45, -0.22], [0.25, -0.1], [0.12, 0.0]], '#57464f'); trace([[-0.08, 0.5], [0, 0.55], [0.08, 0.5], [0.07, 0.05], [-0.07, 0.05]], '#8a7680');
    mir([[0, -0.05], [0.12, -0.04], [0.24, -0.16], [0.45, -0.28], [0.68, -0.33], [0.86, -0.48], [0.8, -0.8], [0.6, -1.5], [0, -1.5]], '#f6e8e0'); mir([[0.86, -0.46], [1.2, -0.42], [1.05, -0.6]], '#f6e8e0'); orbites(0.43, 0.08, 'rgba(38,26,36,.8)', 'rgba(60,46,56,.1)'); }),
  pieces: (P) => {
    const V = 0x5c9a34, V2 = 0x457a28, V3 = 0x7ab53c, S = 0x57464f, B = 0xc0aea8;
    P.add(G.boule, 0x241a22, { p: [0, -0.085, 0.545], s: [0.062, 0.042, 0.04] }); P.add(G.mini, 0xffffff, { p: [-0.018, -0.066, 0.578], s: [0.018, 0.01, 0.008], contour: false });
    for (const k of cotes) { for (const [a, b, c, r, q] of [[[0.34, 0.0, 0.05], [0.5, -0.02, 0.02], [0.64, 0.02, -0.05], 0.085, S], [[0.32, -0.1, 0.09], [0.48, -0.14, 0.06], [0.61, -0.12, 0.0], 0.08, 0xf0e0d8], [[0.26, -0.18, 0.12], [0.39, -0.25, 0.1], [0.5, -0.27, 0.04], 0.07, 0xf0e0d8], [[0.35, 0.09, -0.04], [0.48, 0.1, -0.09], [0.58, 0.14, -0.16], 0.075, B]]) P.add(meche(...[a, b, c].map(([x, y, z]) => [k * x, y, z]), r), q);
      P.add(tour([[0, 0.05], [0.09, 0.045], [0.155, 0.02], [0.17, -0.02], [0.12, -0.06], [0, -0.07]], { n: 22, sz: 1.28 }), B, { p: [k * 0.37, 0.46, -0.13], r: [PI / 2, k * 0.42, 0, 'XYZ'].slice(0, 3) }); P.add(G.boule, S, { p: [k * 0.375, 0.455, -0.085], s: [0.115, 0.165, 0.03], r: [0, 0, -k * 0.42], contour: false }); P.add(meche([k * 0.33, 0.35, -0.06], [k * 0.36, 0.44, -0.03], [k * 0.4, 0.53, -0.05], 0.045), 0xf0e0d8, { contour: false }); }
    const r = [-0.1, 0, 0.07], o = [0, 0.24, 0.0];
    P.add(tour([[0, 0.05], [0.36, 0.05], [0.5, 0.0], [0.62, -0.055], [0.655, -0.085], [0.64, -0.105], [0.58, -0.085], [0.44, -0.035], [0, -0.02]], { n: 44, sz: 0.95, vague: (a, v, q) => (q > 0.4 ? (q - 0.4) * (0.3 * max(0, cos(a)) ** 2 - 0.1 + 0.05 * sin(3 * a)) : 0), coul: (a, v) => (v > 0.62 ? 0x355f20 : v > 0.42 ? V3 : V) }), null, { p: o, r });
    P.add(tour([[0, 0.36], [0.1, 0.35], [0.22, 0.29], [0.32, 0.18], [0.39, 0.05], [0.41, -0.01], [0, -0.01]], { n: 34, sz: 0.95, vague: (a, v, q) => -0.02 * sin(a * 3 + 1) * (v < 0.5 ? 1 : 0) }), V, { p: [0, 0.27, -0.03], r }); P.add(tour([[0.385, 0], [0.42, 0.005], [0.405, 0.075], [0.37, 0.08]], { n: 34, sz: 0.95 }), V2, { p: [0, 0.28, -0.03], r });
    P.add(fil([[-0.24, 0.42, 0.25], [-0.02, 0.53, 0.24], [0.22, 0.47, 0.22]], (t) => 0.004 + 0.012 * sin(PI * t), 5, 12), V2, { contour: false });
    P.add(feuille(0.62, 0.17, 0.035), 0x86c63a, { p: [-0.05, 0.36, 0.36], r: [-0.42, 0.1, 0.42] }); P.add(fil([[0, 0.03, 0.04], [0.01, 0.3, 0.045], [0, 0.58, 0.035]], 0.013, 5, 10), V2, { p: [-0.05, 0.36, 0.36], r: [-0.42, 0.1, 0.42], contour: false }); for (const k of cotes) for (const y of [0.16, 0.27, 0.38]) P.add(fil([[0, y, 0.042], [k * 0.06, y + 0.06, 0.044], [k * 0.105, y + 0.1, 0.038]], 0.007, 4, 6), V2, { p: [-0.05, 0.36, 0.36], r: [-0.42, 0.1, 0.42], contour: false });
    P.add(G.boule, OR, { p: [-0.045, 0.375, 0.4], s: 0.072 }); P.add(G.mini, 0xfff6cc, { p: [-0.07, 0.405, 0.455], s: [0.02, 0.016, 0.01], contour: false });
  },
});

// ---------- chouette : grands yeux d'or, aigrettes et capuche
const F_CHOUETTE = fondre([[ovale(0, 0.05, -0.02, 0.45, 0.4, 0.38)], [ovale(0, -0.16, 0.12, 0.28, 0.2, 0.24), 0.12]]);
const bordC = (a) => 1.1 + 0.12 * abs(sin(a)) + 0.06 * max(0, -cos(a)), plusC = (a, v) => 0.05 + 0.05 * sin(PI * min(1, v * 1.6)) + 0.07 * abs(sin(a)) * exp(-v * 3) + 0.34 * exp(-(((atan2(sin(a), cos(a))) / 0.55) ** 2)) * exp(-(((v - 0.2) / 0.2) ** 2)) * min(1, v / 0.14) - (v < 0.01 ? 0.0 : 0), CAPUCHE = pointCapuche(F_CHOUETTE, bordC, plusC);
const chouette = tete({
  id: 'chouette', dessin: 'rond', partOeil: 5, iris: 0xffb41e, rond: true, front: -0.2, froncer: 0.75, yeux: [0.2, 0.0], oeil: 1.5, oeilH: 1.1, plein: true, pente: 0.05, couleurs: { brun: 0xf6e8de, paupiere: 0xd8c2b8 }, bouche: { a: -0.4, large: 0.3, h: 0.2 }, calme: { pupille: 1, ouvert: 1.0, pente: 0.62, bas: 0, sourcil: -0.3, g: 0, d: 0 },
  forme: F_CHOUETTE,
  peinture: () => toile(({ fond, mir, trace, orbites }) => { fond('#f8ece2', '#f3e4da', '#e2cfc6'); mir([[0.62, 0.55], [1.0, 0.3], [1.1, -0.1], [0.98, -0.5], [1.6, -0.6], [1.7, 0.6]], '#a07a72'); for (const [a, b] of [[0.86, 0.32], [0.93, 0.12], [0.93, -0.1], [0.88, -0.32]]) mir([[a - 0.1, b], [a + 0.12, b + 0.08], [a + 0.12, b - 0.1]], '#a07a72'); orbites(0.44, 0.05, 'rgba(120,70,60,.55)', 'rgba(190,140,120,.2)'); mir([[0.12, -0.45], [0.3, -0.5], [0.2, -0.56]], '#d8c2b8'); mir([[0.36, -0.55], [0.52, -0.58], [0.42, -0.64]], '#d8c2b8'); }),
  bec: { c: 0xffb52a, c2: 0xe08a18, haut: () => boyau([[0, 0.05, 0.36], [0, 0.0, 0.46], [0, -0.09, 0.49], [0, -0.165, 0.455]], [0.03, 0.07, 0.052, 0.004], { n: 14, tour: 10, haut: [0, 0, 1] }), bas: () => boyau([[0, 0, 0], [0, -0.035, 0.05], [0, -0.075, 0.055]], [0.04, 0.036, 0.004], { n: 8, tour: 8 }), p: [0, -0.07, 0.395] },
  pieces: (P) => {
    const V = 0x463ea6, V2 = 0x322c7c, B = 0xfbeee4, pt = (a, v, e = 0) => CAPUCHE(a, v).map((x, i) => x + (i === 2 ? e : 0));
    P.add(grille(48, 18, (u, v) => CAPUCHE(u * 2 * PI, v), { ferme: true }), V); P.add(grille(48, 3, (u, v) => { const p = CAPUCHE(u * 2 * PI, 0), k = 1 - v * 0.13; return [p[0] * k, p[1] * k, p[2] - v * 0.1]; }, { ferme: true }), V2, { contour: false });
    P.add(fil(Array.from({ length: 36 }, (_, i) => pt((i / 36) * 2 * PI, 0.0)), 0.03, 7, 108, true), OR); P.add(fil(Array.from({ length: 36 }, (_, i) => { const p = pt((i / 36) * 2 * PI, 0.11); return p.map((x) => x * 1.005); }), 0.011, 5, 108, true), OR2, { contour: false });
    P.add(fil([0.1, 0.22, 0.36, 0.5, 0.66, 0.85, 0.99].map((v) => pt(0, v).map((x) => x * 1.01)), 0.018, 6, 24), OR, { contour: false }); for (const k of cotes) P.add(fil([[1.3, 0.18], [1.5, 0.4], [1.9, 0.6]].map(([a, v]) => pt(k * a, v).map((x) => x * 1.005)), (t) => 0.004 + 0.014 * sin(PI * t), 5, 12), V2, { contour: false });
    for (const k of cotes) { for (const [l, c, o, h] of [[[[0.03, 0.115, 0.42], [0.2, 0.25, 0.42], [0.42, 0.33, 0.33], [0.6, 0.55, 0.26]], B, 0.095, 0], [[[0.12, 0.17, 0.41], [0.3, 0.24, 0.39], [0.47, 0.27, 0.3], [0.62, 0.38, 0.24]], 0xe6d2ca, 0.07, 1]]) P.add(boyau(l.map(([x, y, z]) => [k * x, y, z]), [0.02, o, o * 0.95, 0.004], { plat: 0.4, haut: [0, 0, 1], n: 16, tour: 9 }), c); P.add(fil([[0.1, 0.2, 0.465], [0.3, 0.31, 0.44], [0.5, 0.42, 0.34]].map(([x, y, z]) => [k * x, y, z]), (t) => 0.003 + 0.008 * sin(PI * t), 5, 12), 0xcfb6ae, { contour: false }); }
  },
});

// ---------- pingouin : grosse tête ronde, lunettes de ski
const F_PING = fondre([[ovale(0, 0.05, -0.03, 0.5, 0.42, 0.44)], [ovale(0, -0.14, 0.08, 0.4, 0.22, 0.34), 0.14]]);
const verre = (e) => [[-0.17, -0.06], [-0.11, -0.115], [0.06, -0.115], [0.155, -0.055], [0.165, 0.055], [0.1, 0.115], [-0.1, 0.105], [-0.165, 0.05]].map(([x, y]) => [x * e, y * e]);
const pingouin = tete({
  id: 'pingouin', dessin: 'rond', partOeil: 8, iris: 0x2cb6ff, rond: true, front: 0.0, froncer: 0.95, yeux: [0.205, -0.02], oeil: 1.42, oeilH: 1.12, plein: true, pente: 0.05, couleurs: { brun: 0x211c33, paupiere: 0x4a4268 }, bouche: { a: -0.4, large: 0.3, h: 0.2 }, calme: { pupille: 1, ouvert: 0.98, pente: 0.72, bas: 0.06, sourcil: -0.1, g: 0, d: 0 },
  forme: F_PING,
  peinture: () => toile(({ x, P, fond, trace }) => { fond('#4c4470', '#3c3558', '#2c2744'); x.fillStyle = '#f6f2f6'; for (const k of [-1, 1]) { x.beginPath(); x.ellipse(...P(k * 0.46, 0.04), 158, 132, k * 0.35, 0, 7); x.fill(); } trace([[-0.8, -0.1], [0.8, -0.1], [0.92, -0.45], [0.7, -0.85], [0, -1.1], [-0.7, -0.85], [-0.92, -0.45]], '#f6f2f6'); trace([[-0.1, 0.3], [0.1, 0.3], [0.05, -0.02], [-0.05, -0.02]], '#3c3558'); for (const k of [-1, 1]) { const [u, v] = P(k * 0.46, 0.02), r = x.createRadialGradient(u, v, 60, u, v, 125); r.addColorStop(0, 'rgba(120,110,160,.6)'); r.addColorStop(1, 'rgba(160,150,190,0)'); x.fillStyle = r; x.beginPath(); x.arc(u, v, 125, 0, 7); x.fill(); } }),
  bec: { c: 0xffa824, c2: 0xe09a18, haut: () => new THREE.OctahedronGeometry(1).scale(0.125, 0.075, 0.2).translate(0, -0.085, 0.4), bas: () => new THREE.OctahedronGeometry(1).scale(0.1, 0.06, 0.16).translate(0, 0.005, 0), p: [0, -0.125, 0.4] },
  pieces: (P) => {
    const N = 0x6a4438, L = 0xff8f1e, L2 = 0xd96a10, sur = (l, t, e) => { const d = direction(l, t), r = rayon(F_PING, O, ...d) + e; return d.map((x) => x * r); }, H = (l) => 0.62 - 0.12 * (1 - cos(l)) / 2 * 2.2;
    for (const [c, e, h] of [[N, 0.02, 0.1], [0x4a2e28, 0.026, 0.018]]) P.add(grille(56, 5, (u, v) => sur(0.5 + u * (2 * PI - 1.0), H(0.5 + u * (2 * PI - 1.0)) + (v - 0.5) * h * 2, v === 0 || v === 1 ? -0.01 : e), {}), c, { contour: c === N });
    for (const k of cotes) { const p = [k * 0.2, 0.41, 0.3], r = [-0.72, k * 0.3, -k * 0.1]; P.add(decoupe(verre(1.18), 0.09, { biseau: 0.035 }), L, { p, r }); P.add(decoupe(verre(1.24), 0.03, { biseau: 0.02 }), L2, { p: [p[0], p[1] - 0.035, p[2] - 0.03], r }); const n = new THREE.Vector3(0, 0, 0.07).applyEuler(new THREE.Euler(...r)); P.add(decoupe(verre(0.86), 0.02, { biseau: 0.015 }), 0x3cc8ff, { p: [p[0] + n.x, p[1] + n.y, p[2] + n.z], r, contour: false }); const m = new THREE.Vector3(-0.05, 0.015, 0.105).applyEuler(new THREE.Euler(...r)); P.add(bloc(0.045, 0.13, 0.006, 0.01, 0.002), 0xf2fdff, { p: [p[0] + m.x, p[1] + m.y, p[2] + m.z], r: [r[0], r[1], r[2] - 0.5], contour: false }); const w = new THREE.Vector3(-0.01, 0.01, 0.105).applyEuler(new THREE.Euler(...r)); P.add(bloc(0.016, 0.11, 0.006, 0.006, 0.002), 0xf2fdff, { p: [p[0] + w.x, p[1] + w.y, p[2] + w.z], r: [r[0], r[1], r[2] - 0.5], contour: false });
      const q = sur(k * 1.35, H(1.35), 0.04); P.add(bloc(0.1, 0.19, 0.06, 0.02, 0.018), L, { p: q, r: [0, k * 1.35, -k * 0.12] }); clou(P, [q[0] + k * 0.035, q[1] + 0.05, q[2] + 0.02], 0.02); clou(P, [q[0] + k * 0.035, q[1] - 0.05, q[2] + 0.02], 0.02); }
    P.add(bloc(0.12, 0.07, 0.07, 0.02, 0.018), L2, { p: [0, 0.43, 0.345], r: [-0.72, 0, 0] });
    for (const [x, a] of [[-0.04, 0.3], [0.03, -0.1], [0.08, -0.5]]) P.add(meche([x, 0.44, -0.08], [x * 1.4, 0.55, -0.1], [x * 2.2 - 0.02, 0.6, -0.16], 0.045), 0x3c3558);
  },
});

// ---------- citrouille : côtes, visage creusé qui brille
const COTES = 10, F_CIT = (a, b, c) => { const t = atan2(a, c), h = hypot(a, c), k = 1 - 0.085 * (1 - abs(sin((t * COTES) / 2 + PI / 2)) ** 0.7) * min(1, h / 0.15), y = b - 0.03 + 0.11 * exp(-((h / 0.17) ** 2)) * Math.sign(b); return (hypot(a / k / 0.5, y / 0.4, c / k / 0.47) - 1) * 0.4; };
const FEUILLE_C = decoupe([[0, 0], [0.1, 0.04], [0.19, 0.01], [0.17, 0.12], [0.24, 0.2], [0.13, 0.25], [0, 0.44], [-0.13, 0.25], [-0.24, 0.2], [-0.17, 0.12], [-0.19, 0.01], [-0.1, 0.04]], 0.03, { biseau: 0.015 });
const citrouille = tete({
  id: 'citrouille', partOeil: 6, ecran: { l: 0.88, h: 0.52, t: -0.08, points: [[1, 0.98], [0.95, 0.3], [0.8, -0.45], [0.5, -0.9], [0, -1], [-0.5, -0.9], [-0.8, -0.45], [-0.95, 0.3], [-1, 0.98], [0, 0.12]], oeilY: 0.6, bord: 0.02, ecart: 0.23, bouche: true, muet: true, braise: true, fond: '#1c0a10', lueur: '#ffb21e', rage: '#ff5a2a', cadre: 0xb04a0c }, yeux: [0.17, 0.02], oeil: 1, couleurs: { brun: 0x3a1a10, paupiere: 0xd9660f }, bouche: { a: -0.47, large: 0.4, h: 0.2 }, calme: { ouvert: 1, pente: 0.5 },
  forme: F_CIT,
  peinture: () => toile(({ x, P, fond }) => { fond('#ffa03a', '#ff8a1f', '#d9620f'); for (let i = 0; i < COTES; i++) { const l = ((i + 0) / COTES) * 2 * PI - PI, L = l > PI ? l - 2 * PI : l; for (const w of [0, 2 * PI, -2 * PI]) { x.strokeStyle = 'rgba(196,84,12,.9)'; x.lineWidth = 26; x.beginPath(); x.moveTo(...P(L + w, 1.4)); x.lineTo(...P(L + w, -1.4)); x.stroke(); x.strokeStyle = '#a8420a'; x.lineWidth = 9; x.beginPath(); x.moveTo(...P(L + w, 1.4)); x.lineTo(...P(L + w, -1.4)); x.stroke(); } const m = L + PI / COTES; x.strokeStyle = 'rgba(255,190,96,.55)'; x.lineWidth = 16; x.lineCap = 'round'; x.beginPath(); x.moveTo(...P(m - 0.05, 0.85)); x.lineTo(...P(m - 0.07, 0.35)); x.stroke(); } }),
  pieces: (P) => {
    const T = 0x8a4e2a, T2 = 0x64351c;
    P.add(boyau([[0, 0.3, -0.02], [0.02, 0.42, -0.02], [0.05, 0.56, -0.03], [0.0, 0.72, -0.01], [-0.12, 0.8, 0.03], [-0.25, 0.78, 0.07], [-0.31, 0.69, 0.09], [-0.26, 0.63, 0.1]], [0.19, 0.12, 0.09, 0.075, 0.062, 0.05, 0.036, 0.012], { n: 30, tour: 11 }), T); for (const [a, r] of [[0.4, 0.13], [-0.7, 0.13], [2.2, 0.13]]) P.add(fil([[sin(a) * r, 0.37, cos(a) * r - 0.02], [0.02 + sin(a) * 0.1, 0.45, cos(a) * 0.1 - 0.02], [0.04 + sin(a) * 0.082, 0.58, cos(a) * 0.082 - 0.03], [sin(a) * 0.05, 0.72, cos(a) * 0.07]], (t) => 0.014 * (1 - t * 0.6), 5, 12), T2, { contour: false });
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 2 * PI + 0.3; P.add(meche([sin(a) * 0.1, 0.39, cos(a) * 0.1 - 0.02], [sin(a) * 0.2, 0.39, cos(a) * 0.2 - 0.02], [sin(a) * 0.29, 0.35, cos(a) * 0.27 - 0.02], 0.055), T2); }
    for (const [p, r, s] of [[[-0.12, 0.4, 0.12], [-0.7, 0.2, 1.05], 0.95], [[-0.1, 0.43, 0.06], [-0.35, -0.2, 0.55], 0.7]]) { P.add(FEUILLE_C, 0x5ea632, { p, r, s }); P.add(fil([[0, 0.02, 0.025], [0, 0.2, 0.03], [0, 0.4, 0.022]], 0.01, 5, 8), 0x3c7a1e, { p, r, s, contour: false }); }
  },
});

// ---------- axolotl : grand sourire et branchies en plumes
const F_AXO = fondre([[ovale(0, 0.05, -0.03, 0.54, 0.38, 0.42)], [ovale(0, -0.12, 0.12, 0.36, 0.2, 0.31), 0.14]]);
const branchie = (P, k, y, z, a, l, av) => { // une plume : une tige, et des lobes qui raccourcissent
  const b = [k * 0.42 * cos(a * 0.5), y, z], u = [k * cos(a), sin(a)], n = [-k * sin(a), cos(a)], pt = (t, s = 0) => [b[0] + u[0] * l * t + n[0] * (s + 0.05 * sin(PI * t)), b[1] + u[1] * l * t + n[1] * (s + 0.05 * sin(PI * t)), z + av * t];
  P.add(boyau([pt(-0.12), pt(0.2), pt(0.6), pt(1)], [0.07, 0.085, 0.07, 0.02], { plat: 0.55, haut: [0, 0, 1], n: 12, tour: 9 }), 0xf4567e); P.add(boyau([pt(0.0), pt(0.4), pt(0.85)].map(([x, q, w]) => [x, q, w + 0.05]), [0.02, 0.036, 0.008], { plat: 0.5, haut: [0, 0, 1], n: 8, tour: 7 }), 0xffb3c6, { contour: false });
  for (let i = 0; i < 7; i++) for (const s of cotes) { const t = 0.14 + i * 0.13, w = 0.082 * (1 - 0.32 * abs(t - 0.45)), p = pt(t, s * (0.07 * (1 - t * 0.35))); P.add(G.petite, 0xf4567e, { p, s: [w * 1.15, w * 0.62, 0.042], r: [0, 0, k * (a + s * 0.75) + (k < 0 ? 0 : 0)] }); }
};
const axolotl = tete({
  id: 'axolotl', plates: 'langue', sansSourcil: true, plein: true, dessin: 'bleu', partOeil: 10, iris: 0x2f8dff, rond: true, front: 0.5, froncer: 0.45, yeux: [0.29, 0.03], oeil: 1.22, oeilH: 1.25, pente: 0.0, couleurs: { brun: 0xe0507e, paupiere: 0xf79ab6 }, bouche: { a: -0.2, large: 0.32, h: 0.4, droite: true }, calme: { pupille: 1, ouvert: 1, pente: 0, bas: 0, sourcil: 0.5, g: 0.55, d: 0.55, bouche: 0.72, dents: 0 },
  forme: F_AXO,
  peinture: () => toile(({ x, P, fond, trace, mir, orbites }) => { fond('#ffc0d2', '#fda9c2', '#ea86a6'); for (const k of [-1, 1]) { const [u, v] = P(k * 0.98, -0.18), g = x.createRadialGradient(u, v, 5, u, v, 70); g.addColorStop(0, 'rgba(255,90,140,.7)'); g.addColorStop(1, 'rgba(255,90,140,0)'); x.fillStyle = g; x.beginPath(); x.arc(u, v, 70, 0, 7); x.fill(); } mir([[0.25, 0.75], [0.55, 0.66], [0.62, 0.85], [0.35, 0.95]], '#ffd8e4'); orbites(0.58, 0.05, 'rgba(210,70,120,.35)', 'rgba(230,100,140,.08)'); for (const [a, b, r] of [[1.15, 0.3, 8], [1.28, 0.2, 6], [-1.18, 0.28, 8], [-1.3, 0.38, 6], [0.15, 0.72, 6], [-0.05, 0.8, 5]]) { x.fillStyle = '#f07c9e'; x.beginPath(); x.arc(...P(a, b), r, 0, 7); x.fill(); } }),
  pieces: (P) => { for (const k of cotes) { branchie(P, k, 0.26, -0.06, 0.92, 0.62, 0.02); branchie(P, k, 0.08, -0.08, 0.14, 0.6, -0.04); branchie(P, k, -0.1, -0.08, -0.4, 0.56, -0.02); } },
});
export const TETES2 = { crabe, raton, chouette, pingouin, citrouille, axolotl };
