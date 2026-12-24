// Les yeux de chaque héros : c'est eux qui donnent le caractère. Motifs plaqués sur la tête (centre c, tailles s).
import { G } from './toon.js';
import { boyau, surface } from './sculpture.js';

const W = 0xffffff, N = 0x14141f, PI = Math.PI, cos = Math.cos, sin = Math.sin, COTES = [-1, 1];
/** Motif posé sur la tête. f(a) : contour en polaire autour de (x, y). coupe(dx) : paupière qui rabote le haut. r : rotation. */
const motif = (P, [c, s], x, y, f, coul, d = 0.02, { coupe, bas, r = 0, n = 28 } = {}) => P.add(surface(n, 3, (u, v) => {
  const a = Math.round(u * n) % n / n * PI * 2; let [p, q] = f(a); if (coupe) q = Math.min(q, coupe(p)); if (bas) q = Math.max(q, bas(p)); const X = x + (p * cos(r) - q * sin(r)) * v, Y = y + (p * sin(r) + q * cos(r)) * v;
  return [X, Y, c[2] + s[2] * Math.sqrt(Math.max(0, 1 - ((X - c[0]) / s[0]) ** 2 - ((Y - c[1]) / s[1]) ** 2)) + d + 0.018];
}, null, c), coul, { contour: false });
const O = (rx, ry = rx) => (a) => [cos(a) * rx, sin(a) * ry];
const etoile = (R, r, b = 4) => (a) => { const q = r + (R - r) * Math.abs(cos(a * b / 2)) ** 3; return [sin(a) * q, cos(a) * q]; };
const rect = (rx, ry) => (a) => { const x = cos(a), y = sin(a), k = 1 / (Math.abs(x) ** 6 + Math.abs(y) ** 6) ** (1 / 6); return [x * k * rx, y * k * ry]; };
const flamme = (rx, ry) => (a) => { const h = sin(a); return [cos(a) * rx * (h > 0 ? (1 - h) ** 0.35 : 1), h * (h > 0 ? ry * 1.5 : ry * 0.75)]; };
const trait = (P, [c, s], pts, e, coul = N, d = 0.03) => P.add(boyau(pts.map(([x, y]) => [x, y, c[2] + s[2] * Math.sqrt(Math.max(0, 1 - ((x - c[0]) / s[0]) ** 2 - ((y - c[1]) / s[1]) ** 2)) + d + 0.012]), [e * 0.6, e, e * 0.6], { n: 10, tour: 6, plat: 0.6 }), coul, { contour: false });
/** Œil complet : cerne, blanc, iris, pupille et reflet. */
function oeil(P, T, k, x, y, rx, ry, { blanc = W, iris, ri = 0.62, pupille = O(1), rp = 0.4, vers = [0, 0], coupe, bas, reflet = 1, cerne = 0.035, r = 0, forme = O } = {}) {
  const X = k * x, m = (o) => o && ((p) => o(p * k) * ry), dx = vers[0] * rx, dy = vers[1] * ry, haut = m(coupe), sol = m(bas), o = (px, py) => ({ r: r * k, coupe: haut && ((p) => haut(p + px) - py), bas: sol && ((p) => sol(p + px) - py) });
  motif(P, T, X, y, forme(rx + cerne, ry + cerne), N, 0.012, { r: r * k, coupe: haut && ((p) => haut(p) + cerne), bas: sol && ((p) => sol(p) - cerne) }); motif(P, T, X, y, forme(rx, ry), blanc, 0.022, o(0, 0));
  if (iris !== undefined) motif(P, T, X + dx, y + dy, O(Math.min(rx, ry) * ri, Math.min(rx, ry) * ri), iris, 0.03, o(dx, dy)); const q = Math.min(rx, ry) * rp;
  if (rp) motif(P, T, X + dx, y + dy, (a) => { const [p, h] = pupille(a); return [p * q, h * q]; }, N, 0.038, o(dx, dy));
  if (reflet) motif(P, T, X + dx - q * 0.45, y + dy + q * 0.5, O(q * 0.38 * reflet), W, 0.048, o(dx - q * 0.45, dy + q * 0.5));
}
const deux = (f) => { for (const k of COTES) f(k); };

export const REGARDS = {
  robot: (P, T) => { motif(P, T, 0, 1.5, rect(0.74, 0.3), 0x3a3948, 0.015, { n: 40 }); motif(P, T, 0, 1.5, rect(0.68, 0.24), 0x14141f, 0.025, { n: 40 }); deux((k) => motif(P, T, k * 0.3, 1.5, O(0.12, 0.18), 0x4be8ff, 0.04)); },
  cactus: (P, T) => { deux((k) => { oeil(P, T, k, 0.3, 1.54, 0.21, 0.21, { rp: 0.5, vers: [0.3, -0.25], coupe: () => 0.1 }); trait(P, T, [[k * 0.52, 1.59], [k * 0.3, 1.57], [k * 0.08, 1.59]], 0.04, 0x3f7f1f, 0.05); }); },
  etoile: (P, T) => { deux((k) => { motif(P, T, k * 0.24, 1.55, O(0.2, 0.23), 0xfff27a, 0.012); motif(P, T, k * 0.24, 1.55, O(0.175, 0.205), 0x141a4e, 0.024); motif(P, T, k * 0.24, 1.55, etoile(0.165, 0.065, 5), 0xffd21f, 0.036, { n: 40 }); }); },
  renard: (P, T) => deux((k) => { oeil(P, T, k, 0.4, 1.6, 0.19, 0.24, { iris: 0x3c9a4a, ri: 0.85, rp: 0.55, vers: [-0.1, 0], coupe: (p) => 0.55 + p * 1.5 }); trait(P, T, [[k * 0.18, 1.78], [k * 0.4, 1.9], [k * 0.6, 1.94]], 0.055, 0x6b3a2a, 0.04); }),
  scarabee: (P, T) => { motif(P, T, 0, 1.47, rect(0.56, 0.15), 0x1b2433, 0.02, { n: 40 }); deux((k) => motif(P, T, k * 0.28, 1.47, O(0.14, 0.095), 0xffd83a, 0.036, { coupe: (p) => 0.035 + p * k * 0.4 })); },
  crabe: (P, T) => { oeil(P, T, -1, 0.38, 1.12, 0.21, 0.2, { rp: 0.5, vers: [-0.15, -0.05], coupe: (p) => 0.35 + p * 2 }); trait(P, T, [[-0.12, 1.16], [-0.36, 1.29], [-0.62, 1.4]], 0.06); trait(P, T, [[0.05, 1.32], [0.38, 1.27], [0.85, 1.3]], 0.045, 0x26242e, 0.05); motif(P, T, 0.38, 1.12, (a) => [cos(a) * 0.25, sin(a) * (sin(a) > 0 ? 0.16 : 0.25)], 0x26242e, 0.09); },
  raton: (P, T) => deux((k) => { oeil(P, T, k, 0.42, 1.56, 0.22, 0.2, { blanc: 0xd8f04a, rp: 0.5, vers: [-0.25 * k, -0.15], coupe: () => 0.15 }); }),
  chouette: (P, T) => deux((k) => oeil(P, T, k, 0.33, 1.56, 0.29, 0.29, { blanc: 0xffb52a, rp: 0.55, cerne: 0.05, reflet: 1 })),
  pingouin: (P, T) => deux((k) => { oeil(P, T, k, 0.31, 1.77, 0.19, 0.2, { iris: 0x2fb4ff, ri: 0.92, rp: 0.5, coupe: (p) => 0.4 + p * 1.6 }); trait(P, T, [[k * 0.12, 1.84], [k * 0.32, 1.95], [k * 0.52, 2.0]], 0.045, 0x26243c, 0.05); }),
  sorciere: (P, T) => { const sp = (k, r) => trait2(P, T, k * 0.38, 1.62, r, k); for (const [k, r] of [[-1, 0.27], [1, 0.22]]) { motif(P, T, k * 0.38, 1.62, O(r + 0.035), N, 0.012); motif(P, T, k * 0.38, 1.62, O(r), 0xfff6d8, 0.022); sp(k, r); } },
  citrouille: (P, T) => deux((k) => { motif(P, T, k * 0.36, 1.74, flamme(0.19, 0.17), 0xff7a1a, 0.055, { r: -k * 0.35 }); motif(P, T, k * 0.36, 1.72, flamme(0.12, 0.11), 0xfff04a, 0.068, { r: -k * 0.35 }); }),
  axolotl: (P, T) => deux((k) => { motif(P, T, k * 0.47, 1.62, O(0.23, 0.27), 0x1c2a6e, 0.014); motif(P, T, k * 0.47, 1.62, O(0.2, 0.24), 0x2f7dff, 0.024); motif(P, T, k * 0.47, 1.53, O(0.15, 0.13), 0x6ff0ff, 0.034); motif(P, T, k * 0.47, 1.65, O(0.1, 0.12), 0x14205e, 0.044); motif(P, T, k * 0.47 - 0.06, 1.73, O(0.07, 0.08), W, 0.056); motif(P, T, k * 0.47 + 0.08, 1.54, O(0.035), W, 0.056); }),
};
function trait2(P, [c, s], x, y, r, k) { // spirale hypnotique
  const pts = Array.from({ length: 22 }, (_, i) => { const a = i / 21 * PI * 4.4, q = 0.015 + i / 21 * r * 0.84, X = x + cos(a) * q * k, Y = y + sin(a) * q; return [X, Y, c[2] + s[2] * Math.sqrt(Math.max(0, 1 - ((X - c[0]) / s[0]) ** 2 - ((Y - c[1]) / s[1]) ** 2)) + 0.05]; });
  P.add(boyau(pts, [0.02, 0.028, 0.028, 0.02], { n: 60, tour: 5, plat: 0.6 }), 0x8a2ad0, { contour: false });
}
