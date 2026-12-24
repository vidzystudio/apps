// Les pièces de tenue en volume : baskets montantes, sacoches, poches, boucles.
import * as THREE from './lib/three.module.js';
import { G } from './toon.js';
import { bloc, cone, direction, etoile, fil, fondre, grille, ovale, panneau, rayon } from './volume.js';
const { sin, cos, PI, min, max, abs, sqrt, exp } = Math;
const RG = 0xe92b36, RF = 0xb21a30, CR = 0xfff0dc, CO = 0xdcbfa8, NO = 0x4a3644, NF = 0x33232f, OR = 0xffc22e, AR = 0xe8e6f0;

// ---------- basket : cheville en (0, 0, 0), sol en y = -SOL
export const SOL = 0.47;
const TIGE = fondre([[cone([0, 0.05, -0.05], [0, -0.2, -0.04], 0.155, 0.165)], [ovale(0, -0.29, -0.07, 0.175, 0.17, 0.19), 0.1], [ovale(0, -0.33, 0.24, 0.185, 0.13, 0.26), 0.16], [cone([0, -0.1, 0.02], [0, -0.26, 0.24], 0.12, 0.13), 0.12]]);
const CT = [0, -0.27, 0.06], dos = (y) => [0, y, -0.045];
const semelle = (bas, haut, plus, galbe) => { const demi = (z) => { const t = (z + 0.3) / 0.86; return (0.155 + 0.05 * sin(PI * min(1, t * 0.95)) + 0.018 * t) * sqrt(max(0, 1 - abs(t * 2 - 1) ** 3.4)); }; // contour vu de dessus
  return grille(30, 7, (u, v) => { const a = u * PI * 2, z = 0.13 - 0.43 * cos(a), x = Math.sign(sin(a)) * demi(z), cap = v < 0.02 || v > 0.98, V = min(1, max(0, (v - 1 / 7) / (5 / 7))), e = cap ? 0 : 1 + plus + galbe * sin(PI * V), lev = 0.05 * max(0, (z - 0.32) / 0.24) ** 2; return cap ? [0, (v < 0.5 ? bas : haut) + lev * 0.5, 0.13] : [x * e, bas + (haut - bas) * V + lev, 0.13 + (z - 0.13) * e]; }, { ferme: true, envers: true }); };
export function basket(k, o = {}) {
  const { t: RG_, f: RF_, c: CR_, co: CO_, n: NO_, nf: NF_, or: OR_, lacet, sous, sangle, etoiles, chaussette, flanc, plus } = { t: RG, f: RF, c: CR, co: CO, n: NO, nf: NF, or: OR, lacet: 0xfffdf6, sous: 0x6b5866, sangle: true, etoiles: true, chaussette: CR, flanc: null, ...o }; // k : +1 pour le pied gauche du héros, le côté extérieur est en +k
  return (P) => {
    P.add(grille(28, 20, (u, v) => { const d = direction((u - 0.5) * 2 * PI, (v - 0.5) * PI * 0.998), r = rayon(TIGE, CT, ...d); return d.map((x, i) => CT[i] + x * r); }, { ferme: true }), RG_);
    const sur = (l0, l1, t0, t1, n, m, h, c, o) => P.add(panneau(TIGE, (u, v) => [CT, direction(l0 + (l1 - l0) * u, t0 + (t1 - t0) * v)], n, m, h, o), c, { contour: false }), tour = (l0, l1, y0, y1, n, m, h, c, o) => P.add(panneau(TIGE, (u, v) => [dos((typeof y0 === 'function' ? y0(u) : y0) + ((typeof y1 === 'function' ? y1(u) : y1) - (typeof y0 === 'function' ? y0(u) : y0)) * v), direction(l0 + (l1 - l0) * u, 0)], n, m, h, o), c, { contour: false });
    // bout en caoutchouc, contrefort, empiècements
    sur(-1.0, 1.0, -0.6, 0.08, 18, 8, 0.024, CR_); for (const x of [-0.07, 0, 0.07]) P.add(G.mini, CO_, { p: [x, -0.21 - abs(x) * 0.12, 0.37], s: [0.011, 0.007, 0.011], contour: false });
    tour(PI - 0.85, PI + 0.85, -0.38, -0.13, 14, 6, 0.02, RF_); for (const c of [-1, 1]) for (const [d, e] of [[0, 0.02], [0.24, 0.016]]) P.add(fil([[2.05, -0.3], [1.75, -0.02], [1.4, 0.12], [1.02, 0.38]].map(([l, t]) => { const D = direction(c * (l - d * 0.8), t - d * 0.25), r = rayon(TIGE, CT, ...D); return D.map((x, i) => CT[i] + x * r); }), (t) => e * (0.35 + 1.1 * t), 6, 16), d ? RF_ : CR_, { contour: false });
    // semelle épaisse à trois étages
    P.add(semelle(-SOL + 0.05, -SOL + 0.175, 0.06, 0.045), CR_); P.add(semelle(-SOL + 0.1, -SOL + 0.118, 0.115, 0.006), CO_, { contour: false }); P.add(semelle(-SOL, -SOL + 0.065, 0.085, 0.012), sous, { contour: false }); for (let i = 0; i < 7; i++) for (const c of [-1, 1]) P.add(G.cube, NF_, { p: [c * 0.17, -SOL + 0.02, -0.14 + i * 0.085], s: [0.05, 0.05, 0.045], contour: false });
    plus?.(P, { sur, tour, pose: null, k });
    // languette à étoile, col crème, chaussette
    P.add(bloc(0.22, 0.36, 0.07, 0.05, 0.025), RG_, { p: [0, 0.05, 0.155], r: [-0.2, 0, 0] }); P.add(bloc(0.17, 0.3, 0.03, 0.04, 0.012), RF_, { p: [0, 0.05, 0.182], r: [-0.2, 0, 0], contour: false }); if (etoiles) P.add(etoile(0.072, 0.02), CR_, { p: [0, 0.1, 0.195], r: [-0.2, 0, 0], contour: false });
    P.add(new THREE.TorusGeometry(0.15, 0.042, 7, 20), NO_, { p: [0, 0.045, -0.05], r: [PI / 2 - 0.12, 0, 0], s: [1, 1.03, 1.1] }); for (const c of [-1, 1]) P.add(bloc(0.05, 0.2, 0.2, 0.02, 0.018), flanc ?? CR_, { p: [c * 0.158, 0.035, 0.02], r: [0, 0, -c * 0.12] });
    P.add(G.tube, chaussette, { p: [0, 0.14, -0.04], s: [0.118, 0.2, 0.118] }); for (const y of [0.15, 0.185, 0.22]) P.add(new THREE.TorusGeometry(0.118, 0.014, 4, 16), y === 0.185 ? CO_ : chaussette, { p: [0, y, -0.04], r: [PI / 2, 0, 0], contour: false });
    P.add(fil([[0, 0.06, -0.21], [0, 0.13, -0.25], [0, 0.08, -0.275], [0, -0.03, -0.24]], 0.015, 6, 14), OR_, { contour: false });
    // laçage en barres sur fond sombre, œillets
    const pose = (x, z, h = 0.02) => { let y = -0.24; for (let i = 0; i < 60 && TIGE(x, y, z) < 0; i++) y += 0.006; return [x, y + h, z]; };
    P.add(grille(6, 10, (u, v) => { const b = u === 0 || u === 1 || v === 0 || v === 1; return pose((u - 0.5) * 0.17, 0.1 + v * 0.26, b ? -0.02 : 0.014); }, { envers: true }), NF_, { contour: false });
    for (let i = 0; i < 4; i++) { const z = 0.14 + i * 0.062, l = 0.108 - i * 0.004; P.add(fil([pose(-l, z + 0.012, 0.0), pose(-l * 0.5, z, 0.026), pose(0, z, 0.032), pose(l * 0.5, z, 0.026), pose(l, z + 0.012, 0.0)], 0.0175, 7, 12), lacet, { contour: false }); for (const c of [-1, 1]) P.add(G.mini, OR_, { p: pose(c * (l + 0.012), z + 0.012, 0.004), s: 0.019, contour: false }); }
    // sangle à boucle
    if (sangle) { tour(-PI, PI, (u) => -0.12 - 0.035 * cos((u - 0.5) * 2 * PI) , (u) => -0.045 - 0.035 * cos((u - 0.5) * 2 * PI), 34, 4, 0.03, NO_, { ferme: true }); P.add(boucle(0.1, 0.1, 0.014), OR_, { p: [k * 0.2, -0.082, -0.03], r: [0, k * PI / 2, 0] }); }
    if (etoiles) P.add(etoile(0.058, 0.014), CR_, { p: [k * 0.178, 0.0, -0.05], r: [0, k * PI / 2, 0], contour: false }); if (etoiles) P.add(etoile(0.075, 0.016), CR_, { p: [0, -0.24, -0.262], r: [0, PI, 0], contour: false });
  };
}

/** Une botte : tige lisse, bout renforcé, grosse semelle ; habiller ajoute le reste. */
export function botte(k, { cuir, bout, semelle: sm, sous, dessous = bout, habiller }) {
  return (P) => {
    P.add(grille(28, 20, (u, v) => { const d = direction((u - 0.5) * 2 * PI, (v - 0.5) * PI * 0.998), r = rayon(TIGE, CT, ...d); return d.map((x, i) => CT[i] + x * r); }, { ferme: true }), cuir);
    const sur = (l0, l1, t0, t1, n, m, h, c, o) => P.add(panneau(TIGE, (u, v) => [CT, direction(l0 + (l1 - l0) * u, t0 + (t1 - t0) * v)], n, m, h, o), c, { contour: false }), tour = (l0, l1, y0, y1, n, m, h, c, o) => P.add(panneau(TIGE, (u, v) => { const a = l0 + (l1 - l0) * u; return [dos(y0(a) + (y1(a) - y0(a)) * v), direction(a, 0)]; }, n, m, h, o), c, { contour: false });
    if (bout) sur(-1.05, 1.05, -0.6, 0.12, 18, 8, 0.026, bout);
    P.add(semelle(-SOL + 0.05, -SOL + 0.175, 0.07, 0.045), sm); P.add(semelle(-SOL, -SOL + 0.065, 0.1, 0.012), sous, { contour: false }); for (let i = 0; i < 7; i++) for (const c of [-1, 1]) P.add(G.cube, dessous, { p: [c * 0.175, -SOL + 0.025, -0.14 + i * 0.085], s: [0.05, 0.05, 0.045], contour: false });
    const pose = (x, z, h = 0.02) => { let y = -0.24; for (let i = 0; i < 60 && TIGE(x, y, z) < 0; i++) y += 0.006; return [x, y + h, z]; }; habiller(P, { sur, tour, pose, k });
  };
}
export function boucle(l, h, r) { const f = (a, b) => [[-a, -b + 0.02], [-a + 0.02, -b], [a - 0.02, -b], [a, -b + 0.02], [a, b - 0.02], [a - 0.02, b], [-a + 0.02, b], [-a, b - 0.02]].map((p) => new THREE.Vector2(...p)), s = new THREE.Shape(f(l / 2 + r * 0.6, h / 2 + r * 0.6)); s.holes.push(new THREE.Path(f(l / 2 - r * 0.6, h / 2 - r * 0.6))); const g = new THREE.ExtrudeGeometry(s, { depth: r, bevelThickness: r * 0.4, bevelSize: r * 0.35, bevelSegments: 2 }); g.translate(0, 0, -r / 2); return g; }
/** Une sacoche bombée avec rabat, surpiqûres, attache et passant. */
export function sacoche(l, h, p, c, rabat, extra) {
  return (P) => {
    P.add(bloc(l, h, p, 0.05, 0.035), c); P.add(bloc(l * 0.8, h * 0.36, p * 0.4, 0.03, 0.025), rabat, { p: [0, -h * 0.2, p * 0.42] }); P.add(bloc(l * 1.08, h * 0.44, p * 1.12, 0.05, 0.035), rabat, { p: [0, h * 0.33, 0.012] });
    P.add(bloc(l * 0.2, h * 0.4, 0.035, 0.015, 0.01), 0x5a2f2c, { p: [0, h * 0.12, p * 0.6] }); P.add(boucle(l * 0.27, h * 0.17, 0.013), OR, { p: [0, h * 0.06, p * 0.64] }); P.add(G.mini, OR, { p: [0, -h * 0.04, p * 0.64], s: 0.02, contour: false });
    for (const x of [-1, 1]) for (let i = 0; i < 5; i++) P.add(G.cube, CR, { p: [x * l * 0.46, h * (0.2 + i * 0.06), p * 0.575], s: [0.008, h * 0.035, 0.01], contour: false }); for (let i = 0; i < 6; i++) P.add(G.cube, CR, { p: [l * (-0.4 + i * 0.16), h * 0.155, p * 0.575], s: [l * 0.09, 0.008, 0.01], contour: false });
    extra?.(P);
  };
}
// ---------- ceintures, sangles, foulard et petits accessoires de la veste
export const anneau = (rx, rz, y, h, ep, pente = 0, n = 28) => grille(n, 6, (u, v) => { const a = u * PI * 2, b = v * PI * 2, c = cos(b), s = sin(b), q = 1 + (ep * Math.sign(c) * abs(c) ** 0.35) / rx, sx = Math.sign(sin(a)) * abs(sin(a)) ** 0.85, sz = Math.sign(cos(a)) * abs(cos(a)) ** 0.85; return [sx * rx * q, y + pente * sin(a) + (h / 2) * Math.sign(s) * abs(s) ** 0.35, sz * rz * q]; }, { ferme: true });
/** Une boucle carrée en métal, avec ardillon et bout de sangle. */
export const fermoir = (P, x, y, z, l, h, c = AR, r = 0, fond = RG) => { P.add(bloc(l * 0.95, h * 0.62, 0.02, 0.01, 0.008), fond, { p: [x, y, z - 0.012], r: [0, 0, r], contour: false }); P.add(boucle(l * 1.12, h * 1.12, 0.016), 0x3a2430, { p: [x, y, z - 0.008], r: [0, 0, r], contour: false }); P.add(boucle(l, h, 0.017), c, { p: [x, y, z], r: [0, 0, r], contour: false }); P.add(G.mini, OR, { p: [x, y, z + 0.004], s: 0.012, contour: false }); };
export function ceinture(P) { // repère du bassin
  P.add(anneau(0.262, 0.238, 0.238, 0.098, 0.018), RG); P.add(anneau(0.264, 0.24, 0.282, 0.012, 0.022), RF, { contour: false }); P.add(anneau(0.264, 0.24, 0.194, 0.012, 0.022), RF, { contour: false });
  P.add(anneau(0.268, 0.245, 0.128, 0.085, 0.018, -0.012), CR); P.add(anneau(0.27, 0.247, 0.128, 0.01, 0.021, -0.012), CO, { contour: false }); P.add(anneau(0.285, 0.262, 0.045, 0.085, 0.02, -0.05), RG);
  fermoir(P, 0.0, 0.238, 0.262, 0.16, 0.125); fermoir(P, 0.05, 0.122, 0.272, 0.15, 0.105, AR, -0.09);
  for (const [x, z, a] of [[-0.14, 0.235, -0.45], [0.17, 0.225, 0.55]]) { P.add(bloc(0.055, 0.29, 0.03, 0.012, 0.01), x < 0 ? 0x6b3a2a : 0xd99a1e, { p: [x, 0.17, z + 0.012], r: [0, a, 0] }); for (const y of [0.08, 0.17, 0.26]) P.add(G.mini, OR, { p: [x + sin(a) * 0.03, y, z + 0.034], s: 0.014, contour: false }); }
  for (let i = 0; i < 7; i++) { const a = PI * (0.62 + i * 0.127); P.add(bloc(0.05, 0.25, 0.03, 0.01, 0.01), 0x5a2f2c, { p: [sin(a) * 0.285, 0.18, cos(a) * 0.262], r: [0, a, 0], contour: false }); P.add(G.mini, OR, { p: [sin(a) * 0.308, 0.238, cos(a) * 0.282], s: 0.013, contour: false }); }
  // mousqueton et pan de tissu rouge
  P.add(boucle(0.05, 0.085, 0.01), OR, { p: [-0.2, -0.01, 0.215], r: [0, -0.7, 0.2], contour: false }); P.add(G.boule, RF, { p: [0.19, 0.075, 0.24], s: [0.06, 0.05, 0.045] });
  for (const [x, l, r, c, e] of [[0.2, 0.52, 0.12, RG, 0.0], [0.255, 0.36, 0.26, RF, -0.025]]) P.add(grille(6, 14, (u, v) => { const w = 0.05 + v * 0.045, s = u - 0.5, b = 0.012 * sin(v * 7 + s * 3); return [x + s * 2 * w + v * l * r, 0.07 - v * l - (v > 0.93 ? (0.5 - abs(s)) * -0.1 : 0), 0.258 + e + b - v * 0.02 + 0.03 * cos(s * 7) * v]; }, { envers: true }), c, { contour: false });
}
export function sangleCuisse(P) { P.add(anneau(0.19, 0.195, 0, 0.085, 0.018, 0.02, 22), RG); P.add(anneau(0.192, 0.197, 0.033, 0.01, 0.021, 0.02, 22), RF, { contour: false }); fermoir(P, 0.0, 0.0, 0.215, 0.11, 0.115); }
/** Le foulard : deux tours de tissu à gros plis, et la pointe qui tombe devant. */
export function foulard(P) {
  const tour = (rx, rz, y, h, ep, creux, ph) => grille(40, 9, (u, v) => { const a = u * PI * 2, b = v * PI * 2, d = exp(-((a > PI ? a - 2 * PI : a) ** 2) / 0.55), pli = 0.022 * sin(a * 5 + ph + sin(b) * 1.3) + 0.013 * sin(a * 9 - ph * 2 + b), q = ep * (1 + 0.25 * sin(a * 3 + ph)) * cos(b) + pli, k = 0.05 * sin(b); return [sin(a) * (rx + q + k), y - creux * d + h * sin(b) * (1 + 0.2 * d) + 0.03 * sin(a * 2 + ph), cos(a) * (rz + q + k + 0.05 * d)]; }, { ferme: true });
  P.add(tour(0.235, 0.235, 0.48, 0.09, 0.05, 0.08, 0.6), RG); P.add(tour(0.3, 0.275, 0.365, 0.095, 0.06, 0.13, 2.4), 0xe22a37);
  P.add(grille(16, 16, (u, v) => { const s = u * 2 - 1, w = 0.33 * (1 - v) ** 0.9 + 0.003, b = u === 0 || u === 1 ? -0.03 : 0; return [s * w, 0.36 - 0.37 * v - 0.03 * (1 - s * s) * (1 - v), 0.385 - 0.17 * s * s * (1 - v) - 0.075 * v + 0.022 * cos(s * 4.5 + v * 5) * (1 - v * 0.4) + 0.014 * sin(v * 13 + abs(s) * 4) + b]; }, { envers: true }), RG);
}
/** Les petites pièces métalliques de la veste, posées aux points relevés sur le dessin. */
export const veste = (a) => (P) => {
  for (const k of ['G', 'D']) { const [x, y, z] = [a['boucle' + k][0], a['boucle' + k][1] - 0.02, a['boucle' + k][2]], s = k === 'G' ? -1 : 1; P.add(bloc(0.085, 0.4, 0.034, 0.012, 0.01), 0x5a3a3a, { p: [x, y + 0.02, z - 0.012], r: [-0.05, s * 0.3, s * 0.03], contour: false }); fermoir(P, x, y, z + 0.018, 0.105, 0.115, AR, s * 0.03, 0x5a3a3a); for (const h of [0.095, 0.14]) P.add(G.mini, OR, { p: [x, y + h, z + 0.008], s: 0.011, contour: false });
    const [u, v, w] = a['zip' + k]; P.add(boucle(0.036, 0.075, 0.014), AR, { p: [u, v - 0.035, w + 0.012] }); P.add(bloc(0.02, 0.05, 0.02, 0.006, 0.005), AR, { p: [u, v + 0.02, w + 0.012], contour: false });
    for (let i = 0; i < 6; i++) P.add(G.cube, CO, { p: [u + s * 0.012, v + 0.05 + i * 0.042, w + 0.004 + i * 0.002], s: [0.007, 0.024, 0.01], contour: false }); }
  const [x, y, z] = a.brocheG; for (let i = 0; i < 5; i++) { const t = -1.3 + i * 0.65; P.add(G.pointe, 0xd81f33, { p: [x + sin(t) * 0.028, y + cos(t) * 0.028, z + 0.012], r: [0, 0, -t], s: [0.017, 0.055, 0.012], contour: false }); } P.add(G.mini, OR, { p: [x, y, z + 0.02], s: 0.011, contour: false });
  const [m, n, o] = a.brocheD; P.add(G.pointe, OR, { p: [m, n, o + 0.014], r: [0, 0, 2.6], s: [0.024, 0.075, 0.014], contour: false }); P.add(G.mini, 0xe07a24, { p: [m + 0.012, n + 0.034, o + 0.016], s: [0.022, 0.026, 0.012], contour: false });
  for (const k of ['pin1', 'pin2']) { const p = a[k]; P.add(etoile(0.024, 0.01), OR, { p: [p[0], p[1], p[2] + 0.01], contour: false }); }
};
/** Patte d'épaule sombre et badge rouge, sur le côté du bras. */
export const epaulette = (k) => (P) => { P.add(bloc(0.17, 0.2, 0.05, 0.03, 0.02), NO, { p: [k * 0.15, -0.02, 0], r: [0, k * PI / 2, 0] }); P.add(bloc(0.12, 0.15, 0.05, 0.02, 0.015), RF, { p: [k * 0.168, -0.02, 0], r: [0, k * PI / 2, 0], contour: false }); P.add(etoile(0.042, 0.014), CR, { p: [k * 0.195, -0.02, 0], r: [0, k * PI / 2, 0], contour: false }); };
