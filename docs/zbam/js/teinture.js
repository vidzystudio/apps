// Les skins des héros humanoïdes : chaque famille de couleurs (poil, tissu, or, lame) prend la teinte du skin, en gardant ses ombres et ses plis.
import * as THREE from './lib/three.module.js';

const lire = (hex) => [(hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
/** c : poil, bout des oreilles, ventre, tissu, tissu foncé, yeux, garde, lame. habit : la veste, si elle change. */
export function teinture(c, habit = 0) {
  const [poil, bout, ventre, tissu, , , or, lame] = c.map(lire), veste = habit ? lire(habit) : null;
  return (r, g, b, genre = '') => { // couleurs de l'écran, de 0 à 1 ; rend null quand rien ne change
    const v = Math.max(r, g, b), e = v - Math.min(r, g, b), s = v ? e / v : 0, h = !e ? 0 : v === r ? (((g - b) / e) * 60 + 360) % 360 : v === g ? 120 + ((b - r) / e) * 60 : 240 + ((r - g) / e) * 60;
    const vers = (t, v0, s0) => { const k = Math.min(1.12, v / v0), blanc = Math.min(0.6, Math.max(0, 1 - s / s0)); return t.map((x) => Math.min(1, (x + (1 - x) * blanc) * k)); };
    if (genre === 'dessin') { if (v < 0.3) return null; if (v < 0.52 && s > 0.36 && h > 8 && h < 40) return vers(bout, 0.45, 0.48); if (s < 0.36 && h > 5 && h < 60) return vers(ventre, 0.96, 0.14); } // les illustrations des menus : le noir reste noir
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
  cactus: [[62, 145, 0.35, 1, 0.55, 1, 0, 0.8, 0.8], [62, 145, 0.35, 1, 0, 0.55, 1, 0.6, 0.75], [345, 361, 0.6, 1, 0.3, 1, 2, 0.92, 0.8], [0, 9, 0.6, 1, 0.3, 1, 2, 0.92, 0.8], [325, 345, 0.3, 0.8, 0.6, 1, 6, 1, 0.6], [34, 56, 0.55, 1, 0.75, 1, 7, 1, 0.82], [9, 34, 0.45, 1, 0.42, 0.85, 4, 0.58, 0.72], [325, 361, 0.3, 1, 0.12, 0.5, 5, 0.42, 0.6], [0, 34, 0.3, 0.85, 0.2, 0.45, 5, 0.42, 0.62], [38, 75, 0.15, 0.6, 0.2, 0.62, 'pantalon', 0.45, 0.35]],
  etoile: [[232, 252, 0.45, 1, 0.35, 1, 0, 0.84, 0.76], [252, 285, 0.4, 1, 0.52, 1, 1, 0.72, 0.68], [230, 285, 0.4, 1, 0, 0.52, 2, 0.45, 0.72], [28, 60, 0.5, 1, 0.5, 1, 3, 1, 0.82]],
  scarabee: [[165, 205, 0.3, 1, 0.42, 1, 0, 0.6, 0.68], [165, 205, 0.3, 1, 0, 0.42, 0, 0.6, 0.68], [28, 60, 0.55, 1, 0.55, 1, 3, 1, 0.84], [15, 48, 0.08, 0.42, 0.68, 1, 'habit', 0.98, 0.22], [235, 330, 0, 0.3, 0.42, 1, 6, 0.72, 0.13]],
  sorciere: [[58, 105, 0.4, 1, 0.3, 1, 0, 0.83, 0.75], [262, 305, 0.35, 1, 0.45, 1, 1, 0.66, 0.68], [262, 305, 0.35, 1, 0, 0.45, 2, 0.44, 0.75], [25, 58, 0.58, 1, 0.55, 1, 4, 1, 0.8], [160, 195, 0.4, 1, 0.2, 1, 'cheveux', 0.54, 0.77], [12, 50, 0.06, 0.4, 0.68, 1, 'habit', 0.98, 0.13]],
};
// Les six derniers héros : chaque couleur du modèle rejoint la plus proche de cette palette, puis prend la teinte que le skin (s.pal) donne à cette partie. Sans partie, elle ne bouge pas.
const CUIR = [[0x74443a, 'cuir'], [0x5e342e, 'cuir'], [0x8a4c34, 'cuir'], [0x8a5a3a, 'cuir']], DORE = [[0xffbe2e, 'or'], [0xd98a12, 'or'], [0xffe07a, 'or']], FIXE = [[0xffffff], [0x0e0a12]];
const PALETTES = {
  crabe: [[0xf4553a, 'peau'], [0xe2382f, 'peau'], [0xb3242a, 'peau'], [0xe02c3a, 'peau'], [0x453b4e, 'habit'], [0x2c2533, 'habit'], [0x37343f, 'habit'], [0xfae4cc, 'chemise'], [0xe4c4aa, 'chemise'], [0x4c3a44, 'cuir'], [0x1d1a24], ...CUIR, ...DORE, ...FIXE],
  raton: [[0xc9b8b2, 'poil'], [0xa8948f, 'poil'], [0x8a7680, 'poil'], [0x57464f, 'masque'], [0x3a2c38, 'masque'], [0x5c9a34, 'habit'], [0x457a28, 'habit'], [0x2f5a1c, 'habit'], [0x86c63a, 'feuille'], [0xf6e8e0, 'creme'], [0xfae4cc, 'creme'], [0x6e6a40, 'manche'], [0xc4e830, 'feuille'], [0xb8e04a, 'feuille'], ...CUIR, ...DORE, ...FIXE],
  chouette: [[0x463ea6, 'habit'], [0x2c2670, 'habit'], [0x5c54c0, 'habit'], [0xfbeee4, 'plumes'], [0xe4d6ee, 'plumes'], [0xc9b2da, 'plumes'], [0x4a405c, 'bas'], [0x38304a, 'bas'], [0x2f9dff, 'gemme'], [0xb8ecff, 'gemme'], ...CUIR, ...DORE, ...FIXE],
  pingouin: [[0x3a3450, 'plumes'], [0x4a4260, 'plumes'], [0x2460d8, 'habit'], [0x173f9c, 'habit'], [0xfae6d0, 'fourrure'], [0xe4c4aa, 'fourrure'], [0x2e386c, 'bas'], [0xff8a1f, 'lunettes'], [0xe07010, 'lunettes'], [0x3cc8ff, 'glace'], [0xd9dbea], [0x9a9ab8], [0xf6f0fa], ...CUIR, ...DORE, ...FIXE],
  citrouille: [[0xff8a1f, 'ecorce'], [0xe07418, 'ecorce'], [0xb85410, 'ecorce'], [0xffb050, 'ecorce'], [0xffa030, 'ecorce'], [0x8a36a8, 'cape'], [0x5a2478, 'cape'], [0x7c2480, 'doublure'], [0x5e5268, 'corps'], [0x6a2c8c, 'cape'], [0x42185c, 'cape'], [0x9c48bc, 'cape'], [0x9c2c94, 'doublure'], [0xc452b8, 'doublure'], [0x4a3e54, 'corps'], [0x3c3246, 'corps'], [0x5aa82c, 'feuille'], [0xb8f02e, 'feu'], [0xf4ffb0, 'feu'], ...CUIR, ...DORE, ...FIXE],
  axolotl: [[0xfda9c2, 'peau'], [0xffcfe0, 'peau'], [0xf4567e, 'branchies'], [0xd93a66, 'branchies'], [0x4a40a8, 'habit'], [0x322a78, 'habit'], [0x5e54c4, 'habit'], [0xfbe6d0, 'creme'], [0x2fc0f4, 'eau'], [0xc8f6ff, 'eau'], [0xded2ee, 'creme'], ...CUIR, ...DORE, ...FIXE],
};
const lab = (r, g, b) => { const l = (x) => (x > 0.04045 ? ((x + 0.055) / 1.055) ** 2.4 : x / 12.92), f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116); r = l(r); g = l(g); b = l(b); const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
const eclat = (r, g, b) => r * 0.3 + g * 0.59 + b * 0.11;
function parPalette(id, s) {
  const P = PALETTES[id].map(([hex, part]) => { const o = lire(hex), but = part && s.pal[part]; return { l: lab(...o), e: Math.max(0.05, eclat(...o)), but: but == null ? null : lire(but) }; });
  return (r, g, b) => {
    const [L, A, B] = lab(r, g, b); let m = null, d = 1e9; for (const q of P) { const e = ((L - q.l[0]) * 0.45) ** 2 + (A - q.l[1]) ** 2 + (B - q.l[2]) ** 2; if (e < d) { d = e; m = q; } }
    if (!m.but) return null; const k = Math.min(1.2, Math.max(0.3, eclat(r, g, b) / m.e)); return m.but.map((x) => Math.min(1, x * k));
  };
}
export function teintureDe(id, s) {
  if (PALETTES[id]) return parPalette(id, s);
  const F = FAMILLES[id]?.map(([a, b, c, d, e, f, p, v0, s0]) => [a, b, c, d, e, f, typeof p === 'number' ? s.c[p] : s[p], v0, s0]).filter((f) => f[6]).map((f) => { f[6] = lire(f[6]); return f; }); if (!F) return teinture(s.c, s.habit);
  return (r, g, b) => {
    const v = Math.max(r, g, b), e = v - Math.min(r, g, b), t = v ? e / v : 0, h = !e ? 0 : v === r ? (((g - b) / e) * 60 + 360) % 360 : v === g ? 120 + ((b - r) / e) * 60 : 240 + ((r - g) / e) * 60;
    for (const [a, b_, c, d, m, n, but, v0, s0] of F) if (h >= a && h <= b_ && t >= c && t <= d && v >= m && v <= n) { const k = Math.min(1.12, v / v0), blanc = s0 < 0.1 ? 0 : Math.min(0.6, Math.max(0, 1 - t / s0)); return but.map((x) => Math.min(1, (x + (1 - x) * blanc) * k)); }
    return null;
  };
}
// Les zones de la peau (images/<id>-zones.png, gris 30, 60, 90...) : [couleur d'origine, partie du skin qui la remplace].
const ZONES = {
  robot: [[0x524a5e, 2], [0xcec6c8, 0], [0xfae0be, 'habit'], [0xffc00e, 3], [0xfaeee2, 'habit']],
  cactus: [[0x84be1c, 0], [0x8e4a28, 4], [0x706a4a, 'pantalon'], [0xfae0c4, 'chemise'], [0xffc81e, 7], [0x623022, 5]],
  etoile: [[0x3e32c8, 0], [0x3a3454, 'pantalon'], [0x542eb0, 1], [0xf6e8ee, 'chemise'], [0xffc414, 3]],
  scarabee: [[0x2c7a84, 0], [0x523a3c, 'cuir'], [0xfae2cc, 'habit'], [0xfac428, 3]],
  sorciere: [[0xa0cc2c, 0], [0x682a9e, 1], [0x3e303e, 2], [0xfae2cc, 'habit']],
  renard: [[0xfb802e, 0], [0xf8e8d4, 'habit'], [0x5c4850, 'pantalon'], [0xe82430, 3], [0xfac428, 6]],
  crabe: [[0x3e3646, 'habit'], [0xec5438, 'peau'], [0xfae4cc, 'chemise'], [0xfae4ce, 'chemise'], [0x5c3e38, 'cuir']],
  raton: [[0x4e802c, 'habit'], [0xfae6d4, 'creme'], [0x585834, 'manche'], [0xdec0ac, 'creme'], [0x5c543c, 'manche']],
  chouette: [[0x3e368e, 'habit'], [0xfaeae2, 'plumes'], [0x4a405c, 'bas'], [0x383048, 'bas'], [0xffbe2e, 'or']],
  pingouin: [[0x225cce, 'habit'], [0xfae4cc, 'fourrure'], [0x2e386c, 'bas'], [0x3c3654, 'plumes']],
  citrouille: [[0x4a3e54, 'corps'], [0x342a3c, 'corps'], [0xffbe2e, 'or']],
  axolotl: [[0x4a40a0, 'habit'], [0xfaa4be, 'peau'], [0xfae8d2, 'creme'], [0xded2ee, 'creme'], [0x382e80, 'habit']],
};
/** Recolore la peau zone par zone : une zone, une couleur, avec la même ombre douce. */
export function teindrePeau(map, zones, id, s) {
  const Z = ZONES[id].map(([, p]) => { const but = typeof p === 'number' ? s.c[p] : s.pal ? s.pal[p] : s[p]; return but == null ? null : [16, 8, 0].map((d) => (but >> d) & 255); });
  const lit = (im) => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); return x.getImageData(0, 0, im.width, im.height).data; };
  const V = ZONES[id].map(([v]) => [16, 8, 0].map((d) => (v >> d) & 255)), px = lit(map.image), z = lit(zones), l = map.image.width, h = map.image.height, o = new Uint8Array(px.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) {
    const i = (y * l + x) * 4, q = ((h - 1 - y) * l + x) * 4, k = Math.round(z[i] / 30) - 1, m = Z[k]; o[q + 3] = 255;
    if (!m) { o[q] = px[i]; o[q + 1] = px[i + 1]; o[q + 2] = px[i + 2]; continue; }
    const v = V[k], e = (px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11) / (v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11);
    for (let c = 0; c < 3; c++) o[q + c] = Math.min(255, m[c] * e);
  }
  const t = new THREE.DataTexture(o, l, h); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = map.anisotropy; t.needsUpdate = true; return t;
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
