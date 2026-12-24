// Outils de modelage : tubes courbes, tissus, coques et motifs plaqués, pour coller aux illustrations des héros.
import * as THREE from './lib/three.module.js';

const PI2 = Math.PI * 2;
/** Surface lisse à partir de f(u, v) → [x, y, z]. coul(u, v) donne une couleur nette par case. centre : point intérieur, pour orienter les faces. */
export function surface(nu, nv, f, coul, centre) {
  const pts = [], c = new THREE.Vector3(), tmp = new THREE.Color(); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = new THREE.Vector3(...f(i / nu, j / nv)); pts.push(p); c.add(p); }
  c.multiplyScalar(1 / pts.length); if (centre) c.set(...centre);
  const cle = pts.map((p) => `${Math.round(p.x * 2000)},${Math.round(p.y * 2000)},${Math.round(p.z * 2000)}`), nor = new Map(), tri = [], a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3(); let vol = 0;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * (nu + 1) + i; for (const t of [[k, k + 1, k + nu + 2], [k, k + nu + 2, k + nu + 1]]) { if (cle[t[0]] === cle[t[1]] || cle[t[1]] === cle[t[2]] || cle[t[0]] === cle[t[2]]) continue; tri.push([t, i, j]); } }
  const faces = tri.map(([t]) => { a.subVectors(pts[t[1]], pts[t[0]]); b.subVectors(pts[t[2]], pts[t[0]]); n.crossVectors(a, b); vol += n.dot(a.subVectors(pts[t[0]], c)); return n.clone(); });
  const s = vol < 0 ? -1 : 1; tri.forEach(([t], q) => { for (const i of t) { if (!nor.has(cle[i])) nor.set(cle[i], new THREE.Vector3()); nor.get(cle[i]).addScaledVector(faces[q], s); } }); for (const v of nor.values()) v.normalize();
  const P = [], N = [], C = []; for (const [t, i, j] of tri) { if (coul) tmp.set(coul((i + 0.5) / nu, (j + 0.5) / nv)); for (const k of s < 0 ? [t[0], t[2], t[1]] : t) { P.push(pts[k].x, pts[k].y, pts[k].z); const m = nor.get(cle[k]); N.push(m.x, m.y, m.z); if (coul) C.push(tmp.r, tmp.g, tmp.b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); if (coul) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}

/** Tube courbe qui passe par pts, d'épaisseur variable r. plat aplatit dans la direction haut. coul(t) : couleur le long du tube. */
export function boyau(pts, r, { plat = 1, haut = [0, 0, 1], n = 12, tour = 10, coul } = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), R = new THREE.SplineCurve(r.map((v, i) => new THREE.Vector2(i, v))), h = new THREE.Vector3(...haut), an = [];
  for (let j = 0; j <= n; j++) { const t = j / n, p = c.getPoint(t), T = c.getTangent(t), N = new THREE.Vector3().crossVectors(h, T); if (N.lengthSq() < 1e-4) N.set(1, 0, 0); N.normalize(); an.push([p, N, new THREE.Vector3().crossVectors(T, N), Math.max(0, R.getPoint(t).y)]); }
  return surface(tour, n + 2, (u, v) => { const j = Math.round(v * (n + 2)), [p, N, B, q] = an[Math.min(n, Math.max(0, j - 1))], k = j === 0 || j === n + 2 ? 0 : q, a = Math.round(u * tour) % tour / tour * PI2, x = Math.cos(a) * k, y = Math.sin(a) * k * plat; return [p.x + N.x * x + B.x * y, p.y + N.y * x + B.y * y, p.z + N.z * x + B.z * y]; }, coul && ((u, v) => coul(Math.min(1, Math.max(0, (v * (n + 2) - 1) / n)))));
}

/** Volume de révolution : profil [[rayon, hauteur], …]. plis(a, v) déforme le rayon, vague(a, v) la hauteur, sx et sz écrasent. */
export function tour(profil, { n = 24, sx = 1, sz = 1, plis, vague, coul } = {}) {
  const m = profil.length - 1; return surface(n, m, (u, v) => { const j = Math.round(v * m), a = Math.round(u * n) % n / n * PI2, [r, y] = profil[j], q = r * (plis ? plis(a, v) : 1); return [Math.sin(a) * q * sx, y + (vague ? vague(a, v, r) : 0), Math.cos(a) * q * sz]; }, coul && ((u, v) => coul(u * PI2, v)));
}
/** Boule en tranches (citrouille, cactus) : les creux sont plus sombres. */
export const cotele = (nb, creux, clair, sombre, { n = 8, m = 14, bosse = 0 } = {}) => tour(Array.from({ length: m + 1 }, (_, i) => { const t = i / m * Math.PI; return [Math.sin(t), Math.cos(t) - bosse * Math.exp(-((Math.sin(t) / 0.35) ** 2)) * Math.sign(Math.cos(t))]; }), { n: nb * n, plis: (a) => 1 - creux * (1 - Math.abs(Math.sin(a * nb / 2)) ** 0.6), coul: (a) => { const q = ((a / PI2 * nb) % 1 + 1) % 1; return q < 0.99 / n || q > 1 - 0.99 / n ? sombre : clair; } });

/**
 * Tissu épais autour du corps. dos : angle du milieu (π derrière, 0 devant), arc : ouverture, y0 → y1 et r0 → r1 du haut vers le bas.
 * bas(u) allonge le bord du bas, ondes : plis. ext, int, bord : couleurs du dehors, de la doublure et de l'ourlet.
 */
export function drape({ dos = Math.PI, arc = 3.4, y0, y1, r0, r1, sz = 1, bas, ondes = 0, nb = 4, courbe = 1.3, ep = 0.05, ext, int = ext, bord, ourlet = 0.13, n = 28, m = 8 }) {
  const f = (u, v, s) => { const a = dos + (u - 0.5) * arc, e = ep * Math.min(1, 6 * Math.min(u, 1 - u)) * Math.min(1, 5 * Math.min(v, 1 - v)), r = r0 + (r1 - r0) * v ** courbe + ondes * v * Math.cos((u - 0.5) * nb * PI2) + s * e; return [Math.sin(a) * r, y0 + (y1 - y0) * v + (bas ? bas(u) * v : 0), Math.cos(a) * r * sz]; };
  return surface(n, m * 2, (u, v) => (v <= 0.5 ? f(u, v * 2, 1) : f(u, 2 - v * 2, -1)), (u, v) => { const w = v < 0.5 ? v * 2 : 2 - v * 2; return bord && (w > 1 - ourlet || Math.min(u, 1 - u) < 1.1 / n) ? bord : v < 0.5 ? ext : int; });
}

/** Motif plaqué sur une boule (centre c, tailles s) : entre les courbes haut(x) et bas(x), de x0 à x1. Sert aux masques, bouches et ventres. */
export function plaque(c, s, x0, x1, haut, bas, { d = 0.02, n = 14, m = 6, coul } = {}) {
  return surface(n, m, (u, v) => { const x = x0 + (x1 - x0) * u, h = haut(x, u), y = h + (Math.min(h, bas(x, u)) - h) * v, q = 1 - ((x - c[0]) / s[0]) ** 2 - ((y - c[1]) / s[1]) ** 2; return [x, y, c[2] + s[2] * Math.sqrt(Math.max(0, q)) + d]; }, coul, c);
}
export const ovale = (c, s, x, y, rx, ry, d) => plaque(c, s, x - rx, x + rx, (_, u) => y + ry * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)), (_, u) => y - ry * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)), { d });

/** Forme plate et bombée découpée selon des points. rond : contour en courbe plutôt qu'en lignes droites. */
export function decoupe(pts, ep = 0.08, { rond = false, biseau = 0.03 } = {}) {
  const v = pts.map((p) => new THREE.Vector2(...p)), s = new THREE.Shape(rond ? new THREE.CatmullRomCurve3(v.map((p) => new THREE.Vector3(p.x, p.y, 0)), true).getPoints(pts.length * 4).slice(0, -1).map((p) => new THREE.Vector2(p.x, p.y)) : v);
  const g = new THREE.ExtrudeGeometry(s, { depth: ep, bevelEnabled: biseau > 0, bevelSize: biseau, bevelThickness: biseau, bevelSegments: 1 }); g.translate(0, 0, -ep / 2); return g;
}
export const etoilePlate = (R, r = R * 0.5, ep = 0.07, b = 5) => decoupe(Array.from({ length: b * 2 }, (_, i) => { const a = i / (b * 2) * PI2 + Math.PI / 2, d = i % 2 ? r : R; return [Math.cos(a) * d, Math.sin(a) * d]; }), ep, { biseau: Math.min(0.04, r * 0.3) });
/** Feuille ou pan de tissu pointu, de (0, 0) vers +Y. */
export const feuille = (l, w, ep = 0.05) => decoupe([[0, 0], [w * 0.75, l * 0.25], [w, l * 0.5], [w * 0.55, l * 0.8], [0, l], [-w * 0.55, l * 0.8], [-w, l * 0.5], [-w * 0.75, l * 0.25]], ep, { rond: true, biseau: 0.02 });
/** Étoile dodue : cinq branches rondes, bombée devant et derrière. */
export function etoileDodue(R, r, ep) {
  const n = 50, m = 14; return surface(n, m, (u, v) => { const a = Math.round(u * n) % n / n * PI2 + Math.PI / 2, w = v * 2 - 1, q = 1 - Math.abs(w), rho = Math.sin(q * Math.PI / 2), z = Math.sign(w) * ep * Math.cos(q * Math.PI / 2) ** 0.75, b = r + (R - r) * ((1 + Math.cos(5 * (a - Math.PI / 2))) / 2) ** 1.35; return [Math.cos(a) * b * rho, Math.sin(a) * b * rho, z]; });
}
