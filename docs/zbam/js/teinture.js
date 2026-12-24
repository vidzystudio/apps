// Les skins des héros humanoïdes : chaque famille de couleurs (poil, tissu, or, lame) prend la teinte du skin, en gardant ses ombres et ses plis.
import * as THREE from './lib/three.module.js';

const lire = (hex) => [(hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
/** c : poil, bout des oreilles, ventre, tissu, tissu foncé, yeux, garde, lame. habit : la veste, si elle change. */
export function teinture(c, habit = 0) {
  const [poil, bout, ventre, tissu, , , or, lame] = c.map(lire), veste = habit ? lire(habit) : null;
  return (r, g, b, genre = '') => { // couleurs de l'écran, de 0 à 1 ; rend null quand rien ne change
    const v = Math.max(r, g, b), e = v - Math.min(r, g, b), s = v ? e / v : 0, h = !e ? 0 : v === r ? (((g - b) / e) * 60 + 360) % 360 : v === g ? 120 + ((b - r) / e) * 60 : 240 + ((r - g) / e) * 60;
    const vers = (t, v0, s0) => { const k = Math.min(1.12, v / v0), blanc = Math.min(0.6, Math.max(0, 1 - s / s0)); return t.map((x) => Math.min(1, (x + (1 - x) * blanc) * k)); };
    if ((h >= 335 || h <= 11) && s > 0.6) return vers(tissu, 0.92, 0.82);
    if (h > 11 && h <= 33 && s > 0.36 && v > 0.62) return vers(poil, 0.97, 0.72);
    if (h > 33 && h <= 55 && s > 0.55 && v > 0.55) return vers(or, 1, 0.82);
    if (genre === 'poil') { if (v < 0.5 && s > 0.3) return vers(bout, 0.36, 0.45); if (s < 0.36 && v > 0.75) return vers(ventre, 1, 0.14); }
    if (genre === 'peau' && veste && h > 10 && h < 60 && s < 0.36 && v > 0.42) return vers(veste, 0.94, 0.12);
    if (h > 215 && h < 262 && s < 0.3 && v > 0.5) return vers(lame, 0.9, 0.11);
    return null;
  };
}
// Les autres héros : [teinte de, à, saturation de, à, valeur de, à, partie du skin, valeur et saturation d'origine]. La première famille qui convient l'emporte.
const FAMILLES = {
  robot: [[28, 60, 0.52, 1, 0.5, 1, 3, 1, 0.86], [8, 50, 0.145, 0.5, 0.55, 1, 'habit', 0.98, 0.14], [0, 360, 0, 0.16, 0.66, 1, 0, 0.93, 0.04], [0, 360, 0, 0.32, 0.46, 0.66, 1, 0.56, 0.08], [220, 345, 0, 0.45, 0, 0.46, 2, 0.36, 0.2]],
  cactus: [[62, 145, 0.35, 1, 0.55, 1, 0, 0.8, 0.8], [62, 145, 0.35, 1, 0, 0.55, 1, 0.6, 0.75], [345, 361, 0.6, 1, 0.3, 1, 2, 0.92, 0.8], [0, 9, 0.6, 1, 0.3, 1, 2, 0.92, 0.8], [325, 345, 0.3, 0.8, 0.6, 1, 6, 1, 0.6], [34, 56, 0.55, 1, 0.75, 1, 7, 1, 0.82], [9, 34, 0.45, 1, 0.42, 0.85, 4, 0.58, 0.72], [340, 361, 0.3, 0.75, 0.2, 0.5, 5, 0.42, 0.6], [0, 34, 0.3, 0.85, 0.2, 0.45, 5, 0.42, 0.62], [38, 75, 0.15, 0.6, 0.2, 0.62, 'pantalon', 0.45, 0.35]],
  etoile: [[232, 252, 0.45, 1, 0.35, 1, 0, 0.84, 0.76], [252, 285, 0.4, 1, 0.52, 1, 1, 0.72, 0.68], [230, 285, 0.4, 1, 0, 0.52, 2, 0.45, 0.72], [28, 60, 0.5, 1, 0.5, 1, 3, 1, 0.82]],
  scarabee: [[165, 205, 0.3, 1, 0.42, 1, 0, 0.6, 0.68], [165, 205, 0.3, 1, 0, 0.42, 0, 0.6, 0.68], [28, 60, 0.55, 1, 0.55, 1, 3, 1, 0.84], [15, 48, 0.08, 0.42, 0.68, 1, 'habit', 0.98, 0.22], [235, 330, 0, 0.3, 0.42, 1, 6, 0.72, 0.13]],
  sorciere: [[58, 105, 0.4, 1, 0.3, 1, 0, 0.83, 0.75], [262, 305, 0.35, 1, 0.45, 1, 1, 0.66, 0.68], [262, 305, 0.35, 1, 0, 0.45, 2, 0.44, 0.75], [25, 58, 0.58, 1, 0.55, 1, 4, 1, 0.8], [160, 195, 0.4, 1, 0.2, 1, 'cheveux', 0.54, 0.77], [12, 50, 0.06, 0.4, 0.68, 1, 'habit', 0.98, 0.13]],
};
export function teintureDe(id, s) {
  const F = FAMILLES[id]?.map(([a, b, c, d, e, f, p, v0, s0]) => [a, b, c, d, e, f, typeof p === 'number' ? s.c[p] : s[p], v0, s0]).filter((f) => f[6]).map((f) => { f[6] = lire(f[6]); return f; }); if (!F) return teinture(s.c, s.habit);
  return (r, g, b) => {
    const v = Math.max(r, g, b), e = v - Math.min(r, g, b), t = v ? e / v : 0, h = !e ? 0 : v === r ? (((g - b) / e) * 60 + 360) % 360 : v === g ? 120 + ((b - r) / e) * 60 : 240 + ((r - g) / e) * 60;
    for (const [a, b_, c, d, m, n, but, v0, s0] of F) if (h >= a && h <= b_ && t >= c && t <= d && v >= m && v <= n) { const k = Math.min(1.12, v / v0), blanc = s0 < 0.1 ? 0 : Math.min(0.6, Math.max(0, 1 - t / s0)); return but.map((x) => Math.min(1, (x + (1 - x) * blanc) * k)); }
    return null;
  };
}
/** Une copie de la texture, recolorée. */
export function teindre(map, f, genre) {
  if (!f) return map;
  const im = map.image; let px, l = im.width, h = im.height;
  if (im.data) px = new Uint8ClampedArray(im.data); else { const c = document.createElement('canvas'); c.width = l; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); px = x.getImageData(0, 0, l, h).data; }
  // table de 128 nuances par canal : état 0 = pas encore vue, 1 = recolorée, 2 = gardée
  const etat = new Uint8Array(2097152), vers = new Uint8Array(6291456);
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i], v = px[i + 1], b = px[i + 2], k = ((r >> 1) << 14) | ((v >> 1) << 7) | (b >> 1);
    if (!etat[k]) { const q = f(((r & 254) + 0.5) / 255, ((v & 254) + 0.5) / 255, ((b & 254) + 0.5) / 255, genre); etat[k] = q ? 1 : 2; if (q) for (let c = 0; c < 3; c++) vers[k * 3 + c] = Math.min(255, q[c] * 255); }
    if (etat[k] === 1) { px[i] = vers[k * 3]; px[i + 1] = vers[k * 3 + 1]; px[i + 2] = vers[k * 3 + 2]; }
  }
  const t = new THREE.DataTexture(new Uint8Array(px.buffer), l, h); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = map.wrapS; t.wrapT = map.wrapT; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = map.anisotropy;
  if (!im.data && map.flipY) { const u = new Uint32Array(px.buffer), o = new Uint32Array(u.length); for (let y = 0; y < h; y++) o.set(u.subarray(y * l, (y + 1) * l), (h - 1 - y) * l); t.image.data = new Uint8Array(o.buffer); }
  t.needsUpdate = true; return t;
}
