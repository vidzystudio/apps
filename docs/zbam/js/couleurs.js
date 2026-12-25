// Les skins des illustrations : chaque dessin a quelques aplats, et chaque skin donne une nouvelle couleur à chacun (0 : on garde).
// a : les aplats du dessin, [couleur claire, ombres...]. s : pour chaque skin, une couleur par aplat, dans le même ordre.
const NOIR = [0x2d2427, 0x110d0f];
const DESSINS = {
  robot: { a: [[0xfed603, 0xb68c01], [0xd0cad0, 0x9a939c], [0x5a505c], NOIR, [0xfcedd5, 0xd8c4a4]], s: [[0xff4a2f, 0x6a7090, 0x343a50, 0, 0xe4dfe6], [0x2fae5a, 0xfff0e2, 0xa82838, 0xc41f35, 0xf4f8ff], [0xfff3b8, 0xffd84a, 0xa8661a, 0x7a4a10, 0xffe9a0]] },
  cactus: { a: [NOIR, [0xfc70aa, 0xb84078], [0x92bc25, 0x5c7c14], [0xfcecd2, 0xd4bc98], [0xf0c020]], s: [[0x2a2d5a, 0xffd21f, 0x6a72dc, 0xdfe6ff, 0], [0x3f7fc8, 0xffffff, 0x8fdcf2, 0xeef6ff, 0xdfe6ff], [0x4a141e, 0xffb52a, 0xe0303f, 0xf6e6c8, 0]] },
  etoile: { a: [[0x1920fc, 0x1014a8], [0xfdd604, 0xc09a00], [...NOIR, 0x201c40], [0xfdeacd]], s: [[0xff7fc0, 0xfff0a8, 0x4fb8ab, 0], [0xff7a3a, 0xffe0c0, 0x146a90, 0], [0x46338c, 0xc07bff, 0x1c1236, 0xe0a8ff]] },
  scarabee: { a: [[0x02ccbb, 0x03706d], [0x302e2e, 0x121111], [0xfdeed8, 0xd0b898], [0xfeea00]], s: [[0xe0303a, 0, 0, 0], [0x3f5ce0, 0x2a3160, 0xffd21f, 0], [0x6a36a8, 0x241838, 0x8a7aa0, 0x7dff5a]] },
  crabe: { a: [[0xfa2120, 0x910b0e], NOIR, [0xfcebd6, 0xd8b898], [0xfece02, 0xc09400], [0x4a0a0e]], s: [[0x4fb4f4, 0x27406c, 0xd4ecff, 0xeaf8ff, 0x1a2c58], [0xff6fae, 0x5a2888, 0xffe6f2, 0, 0x6a1840], [0x5c4650, 0xb03a18, 0xffb52a, 0xff8a1f, 0xff6a1f]] },
  raton: { a: [NOIR, [0x96b00f, 0x4a5c0e], [0xc9ad93, 0x9a8068], [0x685851], [0xf7e1c5], [0xffc81e]], s: [[0x4a1e18, 0x2f6fa8, 0xe0703a, 0x6a2a20, 0xfff0e0, 0], [0, 0xd92a3a, 0, 0, 0xf8f8ff, 0], [0x2c2446, 0x6a2fc0, 0x9a94c8, 0x5a4a90, 0xece6ff, 0]] },
  chouette: { a: [NOIR, [0x672b8b, 0x271338], [0xfdedd1], [0xd9a060, 0xa87440], [0xf0c030]], s: [[0x5f7cb4, 0xdce8f8, 0xffffff, 0xb8cce8, 0x5ca8ff], [0x8c2c5a, 0xff7fae, 0xfff4f6, 0xffc0d4, 0], [0x14182c, 0x2f3866, 0x9aa8d8, 0x56628c, 0x2ef0d8]] },
  pingouin: { a: [[0xa0d3e8, 0x5688a3], [0x272726, 0x121213], [0xfe9303, 0xd06601], [0xfceeb9], [0xf6f5f5]], s: [[0xf4f0fa, 0xe87aa6, 0x8a45d0, 0xffd0e0, 0xfff0f5], [0xe02f3f, 0x2f4a78, 0x2fae5a, 0xffffff, 0], [0x7a2fc0, 0x241f3a, 0xffc93a, 0xffe27a, 0xfff6e0]] },
  sorciere: { a: [NOIR, [0xa9db12, 0x6c8c08], [0x7931b0, 0x3a1658, 0x24102e], [0xe9f98a], [0xffcf10], [0xfceccc]], s: [[0x26304a, 0x3f9ff0, 0xffe04a, 0xbfe8ff, 0, 0], [0xff8fce, 0xb8f0a0, 0xffffff, 0xf4ffe8, 0, 0], [0x1a3322, 0x5a8a4a, 0x9dff4a, 0xc8e8a0, 0, 0]] },
  citrouille: { a: [[0xfd7902, 0xc44c01], NOIR, [0xf7e9cf, 0xccb48c], [0xe7f401], [0x9cb80a, 0x66800a], [0x6a4020, 0x4a2a14]], s: [[0x4cae3a, 0xc02c42, 0xffe6e6, 0xff7a8c, 0xffb0b8, 0], [0xf2f8ff, 0xd92a3a, 0, 0x3f9fff, 0x3fa84a, 0], [0x4a4080, 0x0f4a5a, 0xc8fff6, 0x2ef0d8, 0x2ef0d8, 0x2c2a4c]] },
  axolotl: { a: [[0x282526, 0x111012], [0x1d2755, 0x0c1029], [0xfec7cc, 0xe78699], [0xfde9c6, 0xe0c090], [0xfd217d, 0xb01450], [0x20d0f0]], s: [[0, 0x2f9a6a, 0xffe07a, 0xffffff, 0xff9a3a, 0xffd02a], [0x3a1c1c, 0x9c2838, 0x5cc46a, 0xffe6b0, 0xe04a3a, 0xff6a1f], [0x14123a, 0x2c2580, 0x8a74f0, 0xd0c8ff, 0xff5fd0, 0xe0f0ff]] },
};
const rvb = (h) => [(h >> 16) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255], eclat = (r, g, b) => r * 0.3 + g * 0.59 + b * 0.11;
const lin = (x) => (x > 0.04045 ? ((x + 0.055) / 1.055) ** 2.4 : x / 12.92), cub = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
const lab = (r, g, b) => { r = lin(r); g = lin(g); b = lin(b); const x = cub((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505), y = cub(0.2126 * r + 0.7152 * g + 0.0722 * b), z = cub((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };

/** Recolore sur place les pixels d'un dessin pour le skin n (1 à 3). Rend false si ce héros n'a pas de table. */
export function recolorer(px, l, h, id, n) {
  const D = DESSINS[id]; if (!D) return false;
  const P = D.a.flatMap((t, i) => t.map((x) => ({ i, l: lab(...rvb(x)), e: eclat(...rvb(t[0])), but: D.s[n - 1][i] ? rvb(D.s[n - 1][i]) : null, noir: eclat(...rvb(t[0])) < 0.2 })));
  const vus = new Map(), zone = new Uint8Array(l * h); // une même nuance n'est classée qu'une fois
  for (let i = 0; i < zone.length; i++) {
    const q = i * 4; if (!px[q + 3]) continue; const c = ((px[q] >> 2) << 12) | ((px[q + 1] >> 2) << 6) | (px[q + 2] >> 2); let k = vus.get(c);
    if (k === undefined) { const [L, A, B] = lab(px[q] / 255, px[q + 1] / 255, px[q + 2] / 255); let d = 1e9; P.forEach((m, j) => { const e = ((L - m.l[0]) * 0.6) ** 2 + (A - m.l[1]) ** 2 + (B - m.l[2]) ** 2; if (e < d) { d = e; k = j + 1; } }); vus.set(c, k); }
    zone[i] = k;
  }
  // un trait d'encre est noir comme le tissu noir, mais fin : seules les surfaces assez larges prennent la couleur du skin
  const noir = (i) => zone[i] && P[zone[i] - 1].noir, plein = new Uint8Array(l * h), large = new Uint8Array(l * h), R = 2;
  for (let y = R; y < h - R; y++) for (let x = R; x < l - R; x++) { const i = y * l + x; if (noir(i) && noir(i - R) && noir(i + R) && noir(i - R * l) && noir(i + R * l) && noir(i - l - 1) && noir(i - l + 1) && noir(i + l - 1) && noir(i + l + 1)) plein[i] = 1; }
  for (let y = R; y < h - R; y++) for (let x = R; x < l - R; x++) { const i = y * l + x; if (plein[i]) for (const d of [0, -1, 1, -l, l]) large[i + d] = 1; }
  for (let i = 0; i < zone.length; i++) {
    if (!zone[i]) continue; const m = P[zone[i] - 1], q = i * 4, e = eclat(px[q], px[q + 1], px[q + 2]); if (!m.but) continue;
    if (m.noir && !large[i]) { px[q] = px[q + 1] = px[q + 2] = e * 0.8; continue; }
    const k = Math.min(1.12, e / 255 / m.e); for (let c = 0; c < 3; c++) px[q + c] = Math.min(255, m.but[c] * k * 255);
  }
  return true;
}
