// Petits outils de sculpture : des formes fondues entre elles, puis une peau tendue dessus.
import * as THREE from './lib/three.module.js';
const { sin, cos, PI, min, max, abs, hypot, sqrt } = Math;

export const ovale = (x, y, z, rx, ry, rz) => (a, b, c) => { const p = (a - x) / rx, q = (b - y) / ry, r = (c - z) / rz, k = hypot(p, q, r); return (k * (k - 1)) / (hypot(p / rx, q / ry, r / rz) || 1e-6); };
/** Une boîte aux coins ronds : n = 2 donne une boule, 5 presque un cube. */
export const boite = (x, y, z, rx, ry, rz, n = 4) => (a, b, c) => ((abs((a - x) / rx) ** n + abs((b - y) / ry) ** n + abs((c - z) / rz) ** n) ** (1 / n) - 1) * min(rx, ry, rz);
export const cone = (A, B, ra, rb) => (x, y, z) => { const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], t = min(1, max(0, ((x - A[0]) * d[0] + (y - A[1]) * d[1] + (z - A[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2))); return hypot(x - A[0] - d[0] * t, y - A[1] - d[1] * t, z - A[2] - d[2] * t) - ra - (rb - ra) * t; };
const mou = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
/** liste : [forme, fondu, creux]. Un creux enlève de la matière. */
export const fondre = (liste) => (x, y, z) => liste.reduce((d, [f, k, creux]) => (d === null ? f(x, y, z) : creux ? -mou(-d, f(x, y, z), k) : mou(d, f(x, y, z), k)), null);
/** Distance du centre jusqu'à la peau dans une direction. */
export function rayon(f, C, dx, dy, dz) { let t = 0; for (let i = 0; i < 48; i++) { const d = f(C[0] + dx * t, C[1] + dy * t, C[2] + dz * t); if (d > -0.0008) break; t += max(-d * 0.9, 0.0015); } return t; }

/** Une surface tendue sur une grille n × m : f(u, v) rend un point. ferme : les bords gauche et droit se rejoignent. */
export function grille(n, m, f, { ferme = false, envers = false } = {}) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) { const u = j / n, v = i / m; pos.push(...f(u, v)); uv.push(u, v); if (i < m && j < n) { const p = i * (n + 1) + j, q = p + n + 1; idx.push(...(envers ? [p, q, p + 1, q, q + 1, p + 1] : [p, p + 1, q, q, p + 1, q + 1])); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return normales(g, ferme ? n : 0);
}
export function normales(g, n = 0) {
  g.computeVertexNormals(); const N = g.attributes.normal;
  if (n) for (let i = 0; i < N.count; i += n + 1) { const a = i, b = i + n, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
  return g;
}
/** Un panneau en relief posé sur une forme : bords arrondis qui rentrent dans la matière. ou(u, v) rend [origine, direction]. */
export const panneau = (f, ou, n, m, haut, o = {}) => grille(n, m, (u, v) => {
  const [C, d] = ou(u, v), l = hypot(...d), e = [d[0] / l, d[1] / l, d[2] / l], b = min(o.ferme ? 1 : min(u, 1 - u) * n, min(v, 1 - v) * m), r = rayon(f, C, ...e) + (b < 0.5 ? -0.02 : b < 1.5 ? haut * 0.8 : haut); return [C[0] + e[0] * r, C[1] + e[1] * r, C[2] + e[2] * r];
}, o);
/** Un fil le long de points, d'épaisseur variable. */
export function fil(points, r, cotes = 7, pas = 24, boucle = false) {
  const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), boucle), F = c.computeFrenetFrames(pas, boucle), p = new THREE.Vector3(), R = typeof r === 'function' ? r : () => r;
  return grille(cotes, pas, (u, v) => { const i = Math.round(v * pas), a = u * PI * 2, k = R(v); c.getPointAt(min(1, v), p); return [0, 1, 2].map((q) => p.getComponent(q) + (F.normals[i].getComponent(q) * cos(a) + F.binormals[i].getComponent(q) * sin(a)) * k); }, { ferme: true });
}
export const direction = (lacet, tangage) => [sin(lacet) * cos(tangage), sin(tangage), cos(lacet) * cos(tangage)];
/** Une mèche de poil : large à la base, pointue et courbée. */
export const meche = (A, B, C, large, plat = 0.45) => { const g = fil([A, B, C], (t) => max(0.002, large * (1 - t ** 1.35) * (1 + 0.15 * sin(PI * t))), 8, 9); return g; };
export function bloc(x, y, z, r = 0.03, bis = 0.02) { const a = x / 2 - bis, b = y / 2 - bis, s = new THREE.Shape(); r = min(r, a, b); s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); const g = new THREE.ExtrudeGeometry(s, { depth: z - bis * 2, bevelThickness: bis, bevelSize: bis, bevelSegments: 1, curveSegments: 3 }); g.translate(0, 0, -z / 2 + bis); return g; }
export function etoile(R, ep) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? R * 0.47 : R, a = (i * PI) / 5; s[i ? 'lineTo' : 'moveTo'](sin(a) * r, cos(a) * r); } s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: ep, bevelThickness: ep * 0.5, bevelSize: ep * 0.5, bevelSegments: 1 }); return g; }
