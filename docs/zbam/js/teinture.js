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
/** Une copie de la texture, recolorée. */
export function teindre(map, f, genre) {
  if (!f) return map;
  const im = map.image; let px, l = im.width, h = im.height;
  if (im.data) px = new Uint8ClampedArray(im.data); else { const c = document.createElement('canvas'); c.width = l; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); px = x.getImageData(0, 0, l, h).data; }
  const vu = new Map(); // les mêmes couleurs reviennent souvent
  for (let i = 0; i < px.length; i += 4) { const k = (px[i] << 16) | (px[i + 1] << 8) | px[i + 2]; let n = vu.get(k); if (n === undefined) { const q = f(px[i] / 255, px[i + 1] / 255, px[i + 2] / 255, genre); n = q ? q.map((x) => x * 255) : null; vu.set(k, n); } if (n) { px[i] = n[0]; px[i + 1] = n[1]; px[i + 2] = n[2]; } }
  const t = new THREE.DataTexture(new Uint8Array(px.buffer), l, h); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = map.wrapS; t.wrapT = map.wrapT; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = map.anisotropy;
  if (!im.data && map.flipY) { const u = new Uint32Array(px.buffer), o = new Uint32Array(u.length); for (let y = 0; y < h; y++) o.set(u.subarray(y * l, (y + 1) * l), (h - 1 - y) * l); t.image.data = new Uint8Array(o.buffer); }
  t.needsUpdate = true; return t;
}
