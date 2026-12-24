// Les tissus qui volent : capes, pans de manteau et tabliers, posés sur une petite chaîne d'os.
import * as THREE from './lib/three.module.js';
import { grille } from './volume.js';
const { sin, cos, PI, min, max } = Math;

/** forme(u, v) rend un point au repos, u d'un bord à l'autre et v du haut vers le bas. peindre(x, L, H, face) peint le dehors puis la doublure. */
export function nappe({ forme, haut, long, z = 0, os = 4, n = 24, m = 14, ep = 0.022, peindre, raide = 0.12 }) {
  const g0 = grille(n, m, forme), a = g0.attributes.position, b = g0.attributes.normal, sens = (() => { const i = (m >> 1) * (n + 1) + (n >> 1); return b.getZ(i) * a.getZ(i) + b.getX(i) * a.getX(i) < 0 ? -1 : 1; })();
  const pos = [], nor = [], uv = [], si = [], sw = [], idx = [], R = n + 1;
  for (const f of [1, -1]) for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) {
    const k = i * R + j, bord = min(1, min(j, n - j, m - i) / 1.0 + 0.25), e = (f * sens * ep * bord) / 2, y = a.getY(k); pos.push(a.getX(k) + b.getX(k) * e, y + b.getY(k) * e, a.getZ(k) + b.getZ(k) * e); nor.push(b.getX(k) * f * sens, b.getY(k) * f * sens, b.getZ(k) * f * sens); uv.push((f > 0 ? 0 : 0.5) + 0.002 + (j / n) * 0.496, 1 - i / m);
    const t = max(0, (haut - y) / long - raide) / (1 - raide), q = min(os - 1.001, max(0, t * os)), c = Math.floor(q); si.push(c, c + 1, 0, 0); sw.push(1 - (q - c), q - c, 0, 0);
  }
  const D = (m + 1) * R, tri = (x, y, w, f) => (f * sens > 0 ? idx.push(x, y, w) : idx.push(x, w, y)); // les deux faces, puis l'ourlet
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) for (const f of [1, -1]) { const p = i * R + j + (f > 0 ? 0 : D); tri(p, p + 1, p + R, f); tri(p + R, p + 1, p + R + 1, f); }
  const coudre = (l) => { for (let i = 0; i + 1 < l.length; i++) { const p = l[i], q = l[i + 1]; tri(p, q, p + D, -1); tri(q, q + D, p + D, -1); } }; coudre(Array.from({ length: m + 1 }, (_, i) => i * R).reverse()); coudre(Array.from({ length: m + 1 }, (_, i) => i * R + n)); coudre(Array.from({ length: n + 1 }, (_, j) => m * R + j).reverse()); coudre(Array.from({ length: n + 1 }, (_, j) => j));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx);
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'); for (const f of [0, 1]) { x.save(); x.beginPath(); x.rect(f * 512, 0, 512, 512); x.clip(); x.translate(f * 512, 0); peindre(x, 512, 512, f); x.restore(); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return { g, map, haut, long, os, z };
}
export function etoilePeinte(x, a, b, r, c, k = 0.45, n = 5, rot = 0, large = 1) { x.fillStyle = c; x.beginPath(); for (let i = 0; i < n * 2; i++) { const q = (i * PI) / n + rot, d = i % 2 ? r * k : r; x.lineTo(a + sin(q) * d * large, b - cos(q) * d); } x.fill(); }
/** Des plis verticaux peints, comme sur les dessins. */
export function plis(x, L, H, sombre, clair, liste) { for (const [u, l, d] of liste) { x.fillStyle = l > 0 ? sombre : clair; x.beginPath(); x.moveTo(u * L, H * (d ?? 0.1)); x.quadraticCurveTo((u + Math.abs(l) * 0.4) * L, H * 0.6, (u + Math.abs(l)) * L, H); x.lineTo((u - Math.abs(l)) * L, H); x.quadraticCurveTo((u - Math.abs(l) * 0.2) * L, H * 0.6, u * L, H * (d ?? 0.1)); x.fill(); } }
