// La bannière vivante : chaque héros est un seul dessin, posé sur une grille que l'on tord doucement (queue, foulard, cape, lanterne, gant).
const L = 1672, H = 941, NX = 64, NY = 36;
// Un levier : [x, y, rayon, dx, dy, vitesse, décalage, onde]. x et y sont en pixels du dessin ; l'onde fait courir le mouvement le long du tissu.
const HEROS = [
  { image: 'b-citrouille', p: 0.55, arrive: [0.32, 0.5], d: [0, 7, 1.15, 0.6], leviers: [
    [715, 440, 150, 10, 12, 2.3, 0, 0.012], [1180, 330, 190, 6, 15, 2.1, 1, 0.012], [1060, 440, 120, 5, 9, 2.1, 0.4, 0.012], [806, 250, 72, 11, 2, 1.7, 2, 0], [958, 40, 60, 3, 1, 1.3, 1, 0]] },
  { image: 'b-robot', p: 0.8, arrive: [0.45, 0.35], d: [3, 6, 1.6, 2], coup: [1485, 205, 135, -30, 18], leviers: [
    [1372, 30, 34, 9, 0, 7, 0, 0], [1410, 120, 120, 3, 4, 1.6, 0.5, 0], [1075, 590, 110, 5, 7, 1.6, 2, 0], [1210, 170, 90, 2, 4, 1.6, 1, 0]] },
  { image: 'b-renard', p: 1.25, arrive: [0.55, 0.75], d: [4, 5, 1.4, 0], bas: 7, leviers: [
    [725, 510, 150, 7, 17, 2, 0, 0.008], [1600, 640, 165, 5, 22, 3.1, 0, 0.014], [1390, 555, 110, 0, 9, 3.1, 0, 0.014], [1005, 860, 75, 13, 3, 2.6, 1, 0], [680, 790, 230, -9, 9, 1.4, 0.6, 0],
    [1035, 300, 55, 4, 1, 1.4, 2, 0], [1160, 300, 55, -3, 1, 1.4, 2.6, 0], [1600, 490, 190, 3, -9, 1.4, 1.2, 0]] },
];
const SOMMET = `#version 300 es
in vec2 a; uniform vec2 dep, taille; uniform float t, zoom; uniform vec4 lieu[8], effet[8]; uniform float phase[8]; out vec2 uv;
void main() {
  uv = a; vec2 p = a * vec2(${L}., ${H}.), q = p;
  for (int i = 0; i < 8; i++) { if (lieu[i].z < 1.) continue; vec2 e = p - lieu[i].xy; float f = exp(-dot(e, e) / (lieu[i].z * lieu[i].z)); q += effet[i].xy * f * sin(t * effet[i].z + phase[i] - (p.x + p.y * .4) * lieu[i].w); }
  q = (q - vec2(1100., 600.)) * zoom + vec2(1100., 600.) + dep; gl_Position = vec4(q.x / ${L / 2}. - 1., 1. - q.y / ${H / 2}., 0., 1.);
}`.replace(`${H / 2}.,`, `${(H / 2).toFixed(1)},`);
const COULEUR = `#version 300 es
precision mediump float; in vec2 uv; uniform sampler2D dessin; out vec4 c; void main() { c = texture(dessin, uv); }`;
const calme = matchMedia('(prefers-reduced-motion:reduce)');

/** Remplace les images fixes des héros par leur version animée. Sans WebGL, les images fixes restent. */
export function animer() {
  const boite = document.getElementById('banniere'), toile = document.createElement('canvas'), gl = toile.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!gl || calme.matches) return null;
  const prog = gl.createProgram();
  for (const [genre, code] of [[gl.VERTEX_SHADER, SOMMET], [gl.FRAGMENT_SHADER, COULEUR]]) { const s = gl.createShader(genre); gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(prog, s); }
  gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); return null; }
  gl.useProgram(prog); const U = Object.fromEntries(['dep', 't', 'zoom', 'lieu', 'effet', 'phase'].map((n) => [n, gl.getUniformLocation(prog, n)]));
  const pts = [], tri = []; for (let y = 0; y <= NY; y++) for (let x = 0; x <= NX; x++) { pts.push(x / NX, y / NY); if (x < NX && y < NY) { const i = y * (NX + 1) + x; tri.push(i, i + 1, i + NX + 1, i + 1, i + NX + 2, i + NX + 1); } }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(tri), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const heros = HEROS.map((h) => {
    const image = document.getElementById(h.image), texture = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texture); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const l = [...h.leviers]; if (h.coup) l.push([...h.coup, 0, 0, 0]); while (l.length < 8) l.push([0, 0, 0, 0, 0, 0, 0, 0]);
    return { ...h, texture, coupa: h.leviers.length, lieu: new Float32Array(l.flatMap((v) => [v[0], v[1], v[2], v[7]])), effet: new Float32Array(l.flatMap((v) => [v[3], v[4], v[5], 0])), phase: new Float32Array(l.map((v) => v[6])) };
  });
  toile.id = 'b-vivants'; document.getElementById('b-heros').append(toile); boite.classList.add('vivante');
  const sortie = (x) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2, frappe = (x) => (x < 0 || x > 1 ? 0 : x < 0.18 ? -0.35 * Math.sin((x / 0.18) * Math.PI * 0.5) : x < 0.3 ? -0.35 + 1.35 * ((x - 0.18) / 0.12) : (1 - (x - 0.3) / 0.7) ** 2);
  const dessiner = (t) => {
    const l = Math.min(L * 2, Math.round(toile.clientWidth * Math.min(2, devicePixelRatio))), h = Math.round((l * H) / L); if (toile.width !== l) { toile.width = l; toile.height = h; }
    gl.viewport(0, 0, l, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); const mx = +boite.style.getPropertyValue('--mx') || 0, my = +boite.style.getPropertyValue('--my') || 0;
    for (const o of heros) {
      const x = Math.max(0, Math.min(1, (t - o.arrive[0]) / o.arrive[1])), e = 1 - sortie(x), [dx, dy, v, ph] = o.d;
      if (o.coup) { const f = frappe(((t - 1.6) % 2.8) / 0.9); o.phase[o.coupa] = Math.PI / 2; o.effet[o.coupa * 4] = o.coup[3] * f; o.effet[o.coupa * 4 + 1] = o.coup[4] * f; }
      gl.bindTexture(gl.TEXTURE_2D, o.texture); gl.uniform2f(U.dep, 1500 * e + dx * Math.sin(t * v * 0.7 + ph) - mx * o.p * 26, -760 * e + (o.bas ?? 0) + dy * Math.sin(t * v + ph) - my * o.p * 20); gl.uniform1f(U.t, t); gl.uniform1f(U.zoom, 1.012 + 0.6 * Math.max(0, e));
      gl.uniform4fv(U.lieu, o.lieu); gl.uniform4fv(U.effet, o.effet); gl.uniform1fv(U.phase, o.phase); if (x > 0) gl.drawElements(gl.TRIANGLES, tri.length, gl.UNSIGNED_SHORT, 0);
    }
  };
  let t0 = null; const boucle = (n) => { requestAnimationFrame(boucle); if (!toile.clientWidth) return; t0 ??= n; dessiner((n - t0) / 1000); }; // cachée pendant les parties, elle ne coûte rien
  if (location.hash !== '#fige') requestAnimationFrame(boucle);
  return dessiner;
}
