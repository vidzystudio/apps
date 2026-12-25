// La tête du renard : crâne, museau et joues sculptés, yeux en volume avec paupières, sourcils, bouche et émotions.
import * as THREE from './lib/three.module.js';
import { AMBIANCE, G, tenueEnCours } from './toon.js';
import { teindre } from './teinture.js';
import { bloc, cone, direction, fil, fondre, grille, meche, normales, ovale, rayon } from './volume.js';

const { sin, cos, PI, min, max, abs, sqrt, exp } = Math, borne = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, k) => a + (b - a) * k, doux = (a, b, x) => { const t = borne((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const POIL = '#f8863a', FONCE = '#d9601d', CREME = '#fff0dc', BRUN = '#5a2f2e';

// ---------- la forme
const deux = (f) => [f(-1), f(1)];
const CRANE = fondre([[ovale(0, 0.075, -0.06, 0.445, 0.385, 0.42)], ...deux((k) => [ovale(k * 0.25, -0.05, 0.09, 0.175, 0.14, 0.21), 0.14]), [cone([0, -0.03, 0.08], [0, -0.335, 0.3], 0.34, 0.1), 0.16], ...deux((k) => [ovale(k * 0.18, 0.2, 0.29, 0.17, 0.07, 0.07), 0.16]),
  ...deux((k) => [ovale(k * 0.225, 0.035, 0.52, 0.165, 0.15, 0.15), 0.06, true]), [cone([0, -0.1, 0.24], [0, -0.13, 0.565], 0.17, 0.075), 0.1], ...deux((k) => [ovale(k * 0.065, -0.185, 0.46, 0.08, 0.065, 0.11), 0.06]), [ovale(0, -0.27, 0.36, 0.1, 0.09, 0.1), 0.12]]);
const O = [0, 0, 0], peauDe = (f) => (l, t, plus = 0) => { const d = direction(l, t), r = rayon(f, O, ...d) + plus; return [d[0] * r, d[1] * r, d[2] * r]; }, peau = peauDe(CRANE);
const lacet = (u) => { const s = u * 2 - 1; return PI * (0.52 * s + 0.48 * s * s * s); }, tang = (v) => (v - 0.5) * PI * 0.998;
const chuteDe = (haut, bas) => (l, t) => doux(haut, bas, t) * doux(1.25, 0.5, abs(l)); // la mâchoire qui s'ouvre
const joue = (l, t) => exp(-(((abs(l) - 0.85) / 0.3) ** 2) - ((t + 0.18) / 0.2) ** 2); // la joue qui remonte
const tetes = new Map(), formesTete = new Map(); // les formes servent à tous les skins, les couleurs changent
function joindre(l) { let n = 0; const pos = [], nor = [], idx = []; for (const g of l) { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (const i of g.index.array) idx.push(i + n); n += g.attributes.position.count; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g; }
/** Un bandeau noué autour du front. */
export const bandeauFront = (c) => (P) => { P.add(grille(64, 6, (u, v) => { const d = peau(-PI + u * PI * 2, 0.46 + v * 0.24 - 0.06 * cos((u - 0.5) * 2 * PI), 0.012 + 0.014 * sin(PI * v)); return d; }, { ferme: true }), c); P.add(G.boule, c, { p: [0, 0.12, -0.49], s: [0.075, 0.06, 0.05] }); for (const [x, l] of [[-0.12, 0.55], [0.1, 0.42]]) P.add(grille(4, 8, (u, v) => [x * v * 1.6 + (u - 0.5) * (0.08 + v * 0.1), 0.1 - v * l, -0.5 - 0.22 * sin(v * 2.4)], { envers: false }), c).add(grille(4, 8, (u, v) => [x * v * 1.6 + (u - 0.5) * (0.08 + v * 0.1), 0.1 - v * l, -0.505 - 0.22 * sin(v * 2.4)], { envers: true }), c, { contour: false }); };
function crane({ peau, chute }) {
  const n = 60, m = 42, f = (dm, dj) => (u, v) => { const l = lacet(u), t = tang(v), p = peau(l, t); return [p[0] * (1 + 0.06 * dj * joue(l, t)), p[1] - 0.09 * dm * chute(l, t) + 0.05 * dj * joue(l, t), p[2] - 0.02 * dm * chute(l, t) + 0.03 * dj * joue(l, t)]; };
  const g = grille(n, m, f(0, 0), { ferme: true }), a = grille(n, m, f(1, 0), { ferme: true }), b = grille(n, m, f(0, 1), { ferme: true }), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, lacet(uv.getX(i)) / (2 * PI) + 0.5);
  g.morphAttributes.position = [a.attributes.position, b.attributes.position]; g.morphAttributes.normal = [a.attributes.normal, b.attributes.normal]; return g;
}
function pelage() { // la peinture est faite en angles : gauche-droite et haut-bas autour de la tête
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d'), P = (l, t) => [(l / (2 * PI) + 0.5) * 2048, (0.5 - t / PI) * 1024], trace = (pts, col) => { x.fillStyle = col; x.beginPath(); pts.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...P(...p))); x.closePath(); x.fill(); }, mir = (pts, col) => { trace(pts, col); trace(pts.map(([l, t]) => [-l, t]), col); };
  const f = x.createLinearGradient(0, 0, 0, 1024); f.addColorStop(0.15, '#ff9a4c'); f.addColorStop(0.45, POIL); f.addColorStop(0.75, '#ef7428'); x.fillStyle = f; x.fillRect(0, 0, 2048, 1024);
  // masque crème en dents de scie
  mir([[0, -0.235], [0.1, -0.2], [0.22, -0.15], [0.34, -0.155], [0.5, -0.21], [0.62, -0.15], [0.72, -0.2], [0.84, -0.12], [0.94, -0.2], [1.08, -0.1], [1.14, -0.24], [1.36, -0.16], [1.32, -0.34], [1.62, -0.3], [1.5, -0.5], [1.8, -0.52], [1.7, -0.8], [2.2, -1.55], [0, -1.55]], CREME);
  mir([[1.02, -0.36], [1.3, -0.32], [1.12, -0.42]], '#e2b79c'); mir([[0.95, -0.5], [1.22, -0.5], [1.05, -0.57]], '#e2b79c'); mir([[1.1, 0.0], [1.42, 0.05], [1.18, 0.08]], FONCE); mir([[1.15, 0.16], [1.5, 0.24], [1.22, 0.25]], FONCE);
  // arête du museau plus claire, front rayé
  trace([[-0.09, 0.02], [0, 0.42], [0.09, 0.02], [0.13, -0.11], [-0.13, -0.11]], '#ffab66'); for (const [l, h] of []) trace([[l * 0.5, 0.86 - abs(l) * 0.3], [l * 1.2 - 0.05, h + 0.12], [l * 1.2 + 0.05, h + 0.12]], FONCE);
  mir([[0.3, 0.43], [0.5, 0.5], [0.66, 0.46], [0.5, 0.42]], '#ffd2a0');
  // contour sombre des orbites
  for (const k of [-1, 1]) { const [a, b] = P(k * 0.45, 0.075), r = x.createRadialGradient(a, b, 40, a, b, 135); r.addColorStop(0, 'rgba(196,84,30,.55)'); r.addColorStop(0.7, 'rgba(230,110,44,.25)'); r.addColorStop(1, 'rgba(220,100,40,0)'); x.fillStyle = r; x.beginPath(); x.arc(a, b, 135, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

// ---------- oreille creuse
function oreille(k) {
  const H = 0.92, w = (t) => 0.225 * (1 - t) ** 0.92 * (1 + 0.95 * t) + 0.002, g = grille(32, 18, (u, v) => { const a = u * PI * 2, c = cos(a), s = sin(a), W = w(v); return [c * W + k * v * v * 0.05, v * H, (s > 0 ? W * (0.55 * c * c - 0.32) : W * (0.55 * c * c - 0.32 - 0.62 * -s)) - v * v * 0.1]; }, { ferme: true, envers: true });
  return g;
}
function robeOreille() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = POIL; x.fillRect(0, 0, 512, 256); // u de 0 à 0,5 : dedans ; le reste : dos
  x.fillStyle = BRUN; x.beginPath(); x.moveTo(0, 0); for (let i = 0; i <= 16; i++) x.lineTo(i * 32, 256 * (0.4 + (i % 2 ? 0.1 : -0.05))); x.lineTo(512, 0); x.fill();
  const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#a5525a'); g.addColorStop(0.5, '#e59c92'); g.addColorStop(1, '#c4606a'); x.fillStyle = g; x.beginPath(); x.moveTo(58, 256); x.lineTo(62, 40); x.lineTo(194, 40); x.lineTo(198, 256); x.fill(); const o = x.createLinearGradient(70, 0, 186, 0); o.addColorStop(0, 'rgba(110,40,55,0)'); o.addColorStop(0.5, 'rgba(110,40,55,.6)'); o.addColorStop(1, 'rgba(110,40,55,0)'); x.fillStyle = o; x.fillRect(70, 40, 116, 216);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

// ---------- yeux
const A = 0.14, B = 0.132, C = 0.042; // demi-axes du globe
// chaque héros a son dessin d'œil : normal, blase (gros blanc, pupille noire), etoile, spirale
const DESSINS = {
  blase: `vec3 c = mix(li(.86, .82, .80), li(1., .99, .95), smoothstep(.1, -.02, p.y)); c = mix(c, li(.08, .07, .10), rond(d, .066 * pupille)); c = mix(c, vec3(1.), rond(length(q - vec2(-.022, .024)), .017));`,
  etoile: `float an = atan(p.x - regard.x * .5, p.y - regard.y * .5), dd = length(p - regard * .5), bord = length(p / vec2(.14, .132)); vec3 c = mix(li(.05, .06, .24), li(.16, .16, .50), smoothstep(.02, -.13, p.y)); c = mix(c, mix(irBas, vec3(1.), .25), smoothstep(.80, .83, bord));
      float R = mix(.050, .108, pow(abs(cos(an * 2.5)), 2.2)) * mix(.75, 1., pupille); c = mix(c, irBas * .35, rond(dd / R, 1.1)); c = mix(c, mix(irBas, mix(irBas, vec3(1.), .4), smoothstep(-.03, .08, p.y)), rond(dd / R, .93)); c = mix(c, vec3(1.), rond(length(p - vec2(-.055, .062)), .014));`,
  chat: `vec3 c = mix(irBas * .55, irBas, smoothstep(.09, -.03, p.y)); c = mix(c, mix(irBas, vec3(1., 1., .7), .45), smoothstep(-.02, -.1, p.y)); c = mix(c, irHaut * .5, smoothstep(.86, .99, length(p / vec2(.14, .132)))); c = mix(c, li(.10, .07, .10), rond(length(q * vec2(1.12, .9)), .058 * pupille)); c = mix(c, vec3(1.), rond(length((q - vec2(-.024, .032)) * vec2(1., .85)), .019)); c = mix(c, vec3(1.), rond(length(q - vec2(.026, -.03)), .008));`,
  rond: `float bord = length(p / vec2(.14, .132)); vec3 c = mix(irBas * .62, irBas, smoothstep(.1, -.04, p.y)); c = mix(c, mix(irBas, vec3(1., 1., .6), .4), smoothstep(-.03, -.12, p.y)); c = mix(c, li(.13, .08, .12), rond(d, .078 * pupille)); c = mix(c, li(.13, .08, .12), smoothstep(.87, .91, bord)); c = mix(c, vec3(1.), rond(length(q - vec2(-.028, .036)), .021)); c = mix(c, vec3(1.), rond(length(q - vec2(.032, -.03)), .009));`,
  bleu: `float bord = length(p / vec2(.14, .132)); vec3 c = mix(irHaut * .55, irBas, smoothstep(.07, -.05, p.y)); c = mix(c, mix(irBas, vec3(.55, 1., 1.), .65), smoothstep(-.03, -.11, p.y)); c = mix(c, li(.05, .06, .22), rond(length(q * vec2(1.08, .95)), .056 * pupille)); c = mix(c, li(.07, .08, .30), smoothstep(.89, .93, bord)); c = mix(c, vec3(1.), rond(length((p - vec2(-.038, .046)) * vec2(1., .88)), .034)); c = mix(c, vec3(1.), rond(length(p - vec2(.042, -.04)), .016)); c = mix(c, vec3(1.), rond(length(p - vec2(.05, .03)), .009));`,
  spirale: `vec3 c = li(1., .96, .82); float bord = length(p / vec2(.14, .132)), an = atan(q.x, q.y) / 6.2832, s = fract(d / .047 - an - temps * .35); float w = fwidth(d) / .047 + .03; c = mix(c, irBas, smoothstep(.5 - w, .5, s) * smoothstep(1., 1. - w, s) * step(.012, d) + rond(d, .016)); c = mix(c, li(.90, .84, .70), smoothstep(.86, 1., bord) * .7); c = mix(c, vec3(1.), rond(length(p - vec2(-.055, .062)), .018));`,
};
function matiereOeil(iris, dessin) {
  const [haut, bas] = iris ? [new THREE.Color(iris).multiplyScalar(0.42), new THREE.Color(iris)] : [new THREE.Color().setRGB(0.62 ** 2.2, 0.22 ** 2.2, 0.05 ** 2.2), new THREE.Color().setRGB(1, 0.8 ** 2.2, 0.16 ** 2.2)];
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff }); m.regard = { value: new THREE.Vector2() }; m.pupille = { value: 1 }; m.temps = { value: 0 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { regard: m.regard, pupille: m.pupille, temps: m.temps, irHaut: { value: haut }, irBas: { value: bas }, uSol: AMBIANCE.uSol }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position.xy;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vO; uniform vec2 regard; uniform float pupille, temps; uniform vec3 irHaut, irBas; vec3 li(float r, float g, float b) { return pow(vec3(r, g, b), vec3(2.2)); } float rond(float d, float r) { float w = fwidth(d) * .8 + .004; return 1. - smoothstep(r - w, r + w, d); }`).replace('#include <color_fragment>', `
      vec2 p = vO; vec2 q = p - regard; float d = length(q * vec2(1., .94)); ${DESSINS[dessin] ?? `vec3 c = mix(li(.80, .74, .80), li(1., .985, .95), smoothstep(.11, .01, p.y));
      float r = .097; vec3 ir = mix(irHaut, irBas, smoothstep(.06, -.085, q.y)); float an = atan(q.x, q.y); ir = mix(ir, mix(irBas, vec3(1.), .3), .35 * smoothstep(.5, 1., sin(an * 13.) * .5 + .5) * smoothstep(.03, .07, d) * smoothstep(.1, .07, d) * smoothstep(.05, -.05, q.y));
      c = mix(c, li(.22, .07, .06), rond(d, r)); c = mix(c, ir, rond(d, r - .014)); c = mix(c, li(.09, .03, .06), rond(length(q * vec2(1.32, .86)), .05 * pupille));
      c = mix(c, vec3(1.), rond(length((q - vec2(-.036, .046)) * vec2(1., .85)), .027)); c = mix(c, li(1., .96, .8), rond(length(q - vec2(.04, -.045)), .012));`}
      diffuseColor.rgb = c;`);
  };
  m.customProgramCacheKey = () => 'oeil' + (dessin ?? ''); return m;
}
const SOMBRE = new THREE.MeshBasicMaterial({ color: 0x24101a, side: THREE.DoubleSide });
const U = 14, R = 5; // finesse des paupières
class Oeil {
  constructor(cote, matiere, peinture, y) {
    this.k = cote; this.g = new THREE.Group(); this.g.position.set(cote * y.p[0], y.p[1], y.p[2]); this.g.rotation.set(y.r[0], cote * y.r[1], cote * y.r[2]); this.g.scale.setScalar(y.tailles?.[cote > 0 ? 1 : 0] ?? y.e ?? 1); this.g.scale.y *= y.eh ?? 1; this.plein = y.plein; this.leger = y.leger; this.fin = y.fin; this.rond = y.rond; this.froncer = y.froncer ?? 1; this.front = y.front ?? 9;
    const b = this.globe = new THREE.Mesh(globe, matiere); b.userData.peau = true; this.g.add(b);
    this.haut = this.nappe(peinture); this.bas = this.nappe(peinture); this.cil = this.trait(); this.sourcil = this.trait(); this.sourcil.material = peinture.brun; this.cilBas = this.trait();
  }
  nappe(p) { const g = grille(U, R, (u, v) => [u, v, 0]), m = new THREE.Mesh(g, p.paupiere); m.userData.peau = true; m.frustumCulled = false; this.g.add(m); return m; }
  trait() { const g = grille(6, U + 4, (u, v) => [u, v, 0]), m = new THREE.Mesh(g, SOMBRE); m.userData.peau = true; m.frustumCulled = false; this.g.add(m); return m; }
  z(x, y, e) { return C * e * sqrt(max(0, 1 - (x / (A * e)) ** 2 - (y / (B * e)) ** 2)); }
  tube(m, pts, r) { // un trait souple qui suit la paupière
    const p = m.geometry.attributes.position, N = m.geometry.attributes.normal, n = pts.length - 1; pts.forEach((a, i) => { const b = pts[max(0, i - 1)], c = pts[min(n, i + 1)], l = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, nx = -(c[1] - b[1]) / l, ny = (c[0] - b[0]) / l, k = r(i / n); for (let j = 0; j <= 6; j++) { const t = (j / 6) * PI * 2; p.setXYZ(i * 7 + j, a[0] + nx * cos(t) * k, a[1] + ny * cos(t) * k, a[2] + sin(t) * k * 0.6); N.setXYZ(i * 7 + j, nx * cos(t), ny * cos(t), sin(t)); } }); p.needsUpdate = N.needsUpdate = true;
  }
  poser(e, clin) {
    if (this.fin) e = { ...e, pente: e.pente * this.froncer, sourcil: min(e.sourcil, this.front) }; const k = this.k, ouv = e.ouvert * (1 - clin), E = 1.07, a = A * E * 0.985, b = B * E;
    const lim = (u) => b * sqrt(max(0, 1 - (u * (this.plein ? 1 : 0.985)) ** 2)), nez = (u) => -u * k, m = (u) => B * (-0.22 + e.arc * 0.62 * (1 - u * u) + 0.12 * -nez(u)); // u de -1 à 1, nez(u) vaut 1 côté museau
    // hors renard, les deux paupières se rejoignent au coin de l'œil : une amande fermée
    const coin = (u) => (this.fin && !this.rond ? doux(0.42, 0.93, -nez(u)) : 0), yc = B * (0.27 + e.pente * 0.08) * min(1, ouv * 1.4) + m(0) * (1 - min(1, ouv * 1.4));
    const H0 = (u) => borne(mix(m(u), this.plein ? min(lim(u), B * (1.12 - e.pente * (0.34 + 0.46 * nez(u)))) : B * (0.86 - 0.38 * u * u - e.pente * (0.3 + 0.42 * nez(u)) + 0.1 * -nez(u)), this.plein ? min(1, ouv * 1.05) : ouv), -lim(u), lim(u)), L0 = (u) => borne(mix(m(u), this.plein ? max(-lim(u), B * (-1.12 + e.bas * 0.95)) : B * (-0.7 + 0.32 * u * u + e.bas * 0.75 * (1 - 0.3 * u * u) + 0.12 * -nez(u)), min(1, ouv)), -lim(u), H0(u)), H = (u) => borne(mix(H0(u), yc, ouv > 0.05 ? coin(u) : 0), -lim(u), lim(u)), L = (u) => min(H(u), borne(mix(L0(u), yc, ouv > 0.05 ? coin(u) : 0), -lim(u), lim(u)));
    const nappe = (mesh, bord, sens) => { const p = mesh.geometry.attributes.position, N = mesh.geometry.attributes.normal; for (let i = 0; i <= R; i++) for (let j = 0; j <= U; j++) { const u = (j / U) * 2 - 1, x = u * a, y = mix(sens * lim(u), bord(u), sens > 0 ? 1 - i / R : i / R), z = this.z(x, y, E), n = i * (U + 1) + j; p.setXYZ(n, x, y, z); const nx = x / a ** 2, ny = y / b ** 2, nz = z / (C * E) ** 2 + 0.5, l = Math.hypot(nx, ny, nz); N.setXYZ(n, nx / l, ny / l, nz / l); } p.needsUpdate = N.needsUpdate = true; };
    this.globe.visible = !this.fin || ouv > 0.04; nappe(this.haut, H, 1); nappe(this.bas, L, -1);
    const ext = (u) => (k > 0 ? u : -u), pts = (f, aile) => Array.from({ length: U + 5 }, (_, i) => { const s = (i / (U + 4)) * 2 - 1, u = (this.plein ? sin((s * PI) / 2) : s) * k; return [u * a, f(u), this.z(u * a, f(u), E * 1.03) + 0.004]; }); // du nez vers la tempe
    const c = pts(H); const q = c[U + 4], v = c[U + 1]; if (!this.rond) for (const [i, d] of [[U + 2, 0.35], [U + 3, 0.7], [U + 4, 1]]) c[i] = [mix(c[i][0], v[0] + k * 0.06 * d, d), mix(c[i][1], v[1] + (0.03 - e.pente * -0.02) * d, d), mix(c[i][2], v[2] - 0.028 * d, d)];
    this.tube(this.cil, c, (t) => 0.007 + (this.leger ? 0.007 : 0.019) * sin(PI * min(1, t * 0.72 + 0.08)) * (1 - 0.8 * doux(0.78, 1, t))); this.tube(this.cilBas, pts(L), (t) => (0.0045 + 0.004 * t) * (this.fin && !this.rond ? max(0.02, 1 - doux(0.72, 0.95, t)) : 1));
    this.cilBas.visible = !this.plein || e.bas > 0.2 && ouv > 0.05;
    // sourcil : une vraie mèche épaisse au-dessus de l'œil
    const y0 = B * 1.27 + e.sourcil * 0.06; this.tube(this.sourcil, Array.from({ length: U + 5 }, (_, i) => { const t = i / (U + 4), x = k * mix(this.fin ? -0.09 : -0.125, 0.175, t), y = y0 - e.pente * mix(0.13, -0.075, t) + 0.028 * sin(PI * t) * (1 - 0.5 * abs(e.pente)) - 0.02 * t; return [x, y, 0.07 - 0.35 * max(0, t - 0.3) ** 1.6 - 0.05 * e.sourcil * 0.4]; }), (t) => 0.003 + 0.021 * sin(PI * borne(t * 0.8 + 0.2) ** 0.62) * (1 - 0.35 * t));
  }
}
const globe = new THREE.SphereGeometry(1, 28, 18); globe.scale(A, B, C);

// ---------- bouche
function dedans(plates) { // plates : une rangée de dents au lieu des crocs
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#4a1024'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#ee6a78'; x.beginPath(); x.ellipse(128, 118, 74, 44, 0, 0, 7); x.fill(); x.fillStyle = '#d64d62'; x.fillRect(125, 84, 6, 44);
  x.fillStyle = '#fffaf0'; x.fillRect(44, 0, 168, 16); if (plates === 'langue') { x.fillStyle = '#4a1024'; x.fillRect(40, 0, 176, 18); } else if (plates) { x.beginPath(); x.moveTo(20, 0); x.lineTo(236, 0); x.quadraticCurveTo(128, 78, 20, 0); x.fill(); } else for (const [a, l, h] of [[80, 24, 50], [152, 24, 50]]) { x.beginPath(); x.moveTo(a, 12); x.lineTo(a + l, 12); x.lineTo(a + l / 2, h); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function serrees(blanc) { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 256, 64); if (blanc) { x.fillStyle = '#ead9d2'; x.fillRect(0, 52, 256, 12); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; } x.strokeStyle = '#7a3a48'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, 32); for (let i = 1; i <= 16; i++) x.lineTo(i * 16, i % 2 ? 24 : 40); x.stroke(); for (let i = 1; i < 8; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32, 64); x.lineWidth = 3; x.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

/** ouvert, pente (sourcils froncés), bas (paupière du bas qui monte), arc (œil fermé en ^), sourcil, g et d (coins de la bouche), bouche (ouverture), dents, pupille */
export const HUMEURS = {
  calme: { ouvert: 0.88, pente: 0.62, bas: 0.12, arc: 0, sourcil: -0.1, g: 0.95, d: 1.15, bouche: 0, dents: 0, pupille: 1, oreilles: 0 },
  sourire: { ouvert: 0.94, pente: 0.04, bas: 0.36, arc: 0.2, sourcil: 0.5, g: 1.1, d: 1.1, bouche: 0.5, dents: 0, pupille: 1.15, oreilles: 0.1 },
  joie: { ouvert: 0, pente: -0.1, bas: 0.5, arc: 1, sourcil: 0.9, g: 1.3, d: 1.3, bouche: 1, dents: 0, pupille: 1, oreilles: 0.2 },
  colere: { ouvert: 0.86, pente: 0.98, bas: 0.34, arc: 0, sourcil: -0.35, g: -0.1, d: -0.1, bouche: 0.42, dents: 1, pupille: 0.7, oreilles: 1 },
  fonce: { ouvert: 0.7, pente: 0.75, bas: 0.36, arc: 0, sourcil: -0.2, g: 0.5, d: 1.2, bouche: 0, dents: 0, pupille: 0.85, oreilles: 1.2 },
  aie: { ouvert: 0, pente: 0.55, bas: 0.3, arc: 0.12, sourcil: -0.2, g: -0.9, d: -0.9, bouche: 0.55, dents: 1, pupille: 1, oreilles: 1.3 },
  surprise: { ouvert: 1.12, pente: -0.28, bas: 0, arc: 0, sourcil: 1.3, g: -0.2, d: -0.2, bouche: 0.75, dents: 0, pupille: 0.62, oreilles: -0.2 },
  triste: { ouvert: 0.72, pente: -0.6, bas: 0.1, arc: 0, sourcil: 0.6, g: -0.8, d: -0.8, bouche: 0, dents: 0, pupille: 1.25, oreilles: 1.1 },
};

/** Une tête : forme (la sculpture), peindre (la peau), yeux, bouche, et ses petites pièces. */
const RENARD = { id: 'renard', peau, chute: chuteDe(-0.24, -0.42), peinture: pelage, yeux: { p: [0.2, 0.02, 0.338], r: [-0.1, 0.36, 0.17] }, bouche: { a: -0.335, large: 0.56, h: 0.27 }, couleurs: { brun: 0xa8431c, paupiere: 0xf07c30 }, partOeil: 5, renard: true };
/** Prépare une fiche de tête à partir d'une forme simple : creuse les orbites et pose les yeux dedans, bien à plat. */
export function tete(o) {
  const [x, y] = o.yeux, e = o.oeil ?? 1; if (o.ecran) return { ...o, peau: peauDe(o.forme), chute: chuteDe(o.bouche.a + 0.09, o.bouche.a - 0.09) }; let z = 0.9; while (o.forme(x, y, z) > 0 && z > 0) z -= 0.002; const h = 0.01, nx = o.forme(x + h, y, z) - o.forme(x - h, y, z), ny = o.forme(x, y + h, z) - o.forme(x, y - h, z), nz = o.forme(x, y, z + h) - o.forme(x, y, z - h);
  const f = fondre([[o.forme], ...(o.borgne ? [-1] : [-1, 1]).map((k) => [ovale(k * (x + 0.028), y + 0.01, z + 0.115 * e, 0.215 * e, 0.185 * e * (o.oeilH ?? 1), 0.152 * e), 0.03, true])]), b = o.bouche;
  return { ...o, peau: peauDe(f), chute: o.bec ? () => 0 : chuteDe(b.a + 0.09, b.a - 0.09), yeux: { p: [x, y, z - (o.rond ? 0.044 : 0.056) * e], r: [-Math.atan2(ny, nz) * 0.6, Math.atan2(nx, nz) * 0.45, o.pente ?? 0.17], e, eh: o.oeilH, plein: o.plein, leger: o.sansSourcil, fin: true, tailles: o.tailles, rond: o.rond, froncer: o.froncer, front: o.front } };
}
/** Un écran encastré dans le visage : cadre en relief et regard lumineux dessiné selon l'humeur. Le robot y a aussi sa bouche. */
class Ecran {
  constructor(T, g, mettre, cadre) {
    const E = this.E = T.ecran, coin = E.points ? (a) => { const L = E.points, dx = cos(a), dy = sin(a); for (let i = 0; i < L.length; i++) { const [x1, y1] = L[i], [x2, y2] = L[(i + 1) % L.length], ex = x2 - x1, ey = y2 - y1, D = dx * ey - dy * ex; if (abs(D) < 1e-6) continue; const t = (x1 * ey - y1 * ex) / D, s = (x1 * dy - y1 * dx) / D; if (t > 0 && s >= -1e-6 && s <= 1 + 1e-6) return [dx * t, dy * t]; } return [dx, dy]; } : (a) => { const x = cos(a), y = sin(a), k = 1 / (abs(x) ** E.coin + abs(y) ** E.coin) ** (1 / E.coin); return [x * k, y * k]; }, pt = (x, y, h) => T.peau(E.l * x, E.t + E.h * (y - (E.creux ?? 0) * (1 - abs(x)) ** 2 * (y > 0 ? 1 : -0.4)), h);
    const dalle = grille(56, 8, (u, v) => { const [x, y] = coin(u * PI * 2); return pt(x * v, y * v, 0.012); }), uv = dalle.attributes.uv; for (let i = 0; i < uv.count; i++) { const v = uv.getY(i), [x, y] = coin(uv.getX(i) * PI * 2); uv.setXY(i, x * v * 0.5 + 0.5, y * v * 0.5 + 0.5); }
    this.c = document.createElement('canvas'); this.c.width = 512; this.c.height = E.bouche ? 320 : 176; this.x = this.c.getContext('2d'); this.map = new THREE.CanvasTexture(this.c); this.map.colorSpace = THREE.SRGBColorSpace; this.map.anisotropy = 4;
    const m = new THREE.Mesh(dalle, new THREE.MeshBasicMaterial({ map: this.map, side: THREE.DoubleSide })); m.userData.peau = true; g.add(m);
    mettre(fil(Array.from({ length: 40 }, (_, i) => { const [x, y] = coin((i / 40) * PI * 2); return pt(x * 1.03, y * 1.05, 0.006); }), E.bord ?? 0.03, 7, 100, true), cadre);
  }
  dessiner(nom, clin, vers) {
    const cle = nom + (clin > 0.45) + ((vers * 90) | 0); if (cle === this.cle) return; this.cle = cle; const { x, c, E } = this, W = c.width, H = c.height, by = E.bouche ? H * 0.4 : H * 0.5, R = E.bouche ? [64, 88] : [72, 80], dx = E.ecart * W, col = nom === 'colere' && E.rage ? E.rage : E.lueur;
    x.shadowBlur = 0; x.fillStyle = E.fond; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(255,255,255,.035)'; for (let y = 0; y < H; y += 8) x.fillRect(0, y, W, 3); x.fillStyle = x.strokeStyle = col; x.lineCap = x.lineJoin = 'round'; x.shadowColor = col; x.shadowBlur = 22;
    const trait = (l, w = 20) => { x.lineWidth = w; x.beginPath(); l.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...p)); x.stroke(); }, arc = (a, b, l, h, w = 20) => { x.lineWidth = w; x.beginPath(); x.moveTo(a - l, b); x.quadraticCurveTo(a, b + h * 2, a + l, b); x.stroke(); };
    const [rx, ry] = R, P = { calme: [1, 0.3, 0.05], sourire: [1, 0.0, 0.2], colere: [1, 0.75, 0.1], fonce: [0.62, 0.45, 0.15], triste: [0.85, -0.6, 0], surprise: [1.15, -0.2, 0] }[nom] ?? [1, 0.3, 0];
    if (!E.braise) for (const k of [-1, 1]) { const X = W / 2 + k * dx + vers * 420, Y = by;
      if (clin > 0.45) trait([[X - rx, Y], [X + rx, Y]], 16); else if (nom === 'joie') arc(X, Y + ry * 0.45, rx * 1.05, -ry * 0.62, 26); else if (nom === 'aie') trait([[X + k * rx * 0.8, Y - ry * 0.55], [X - k * rx * 0.7, Y], [X + k * rx * 0.8, Y + ry * 0.55]], 24);
      else { const [o, p, b] = P; x.save(); x.beginPath(); const t = Y - ry * (E.bouche ? 0.86 : 0.5) * o, s = p * ry * 0.8; x.moveTo(X - k * rx * 1.6, t + s); x.lineTo(X + k * rx * 1.6, t - s); x.lineTo(X + k * rx * 1.6, Y + ry * (1.4 - b * 3)); x.lineTo(X - k * rx * 1.6, Y + ry * (1.4 - b * 3)); x.closePath(); x.clip(); x.beginPath(); x.ellipse(X, Y, rx * (nom === 'surprise' ? 1.1 : 1), ry * o, 0, 0, 7); x.fill(); x.restore(); x.shadowBlur = 0; if (nom !== 'fonce') { x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.ellipse(X - rx * 0.3, Y + (E.bouche ? -ry * 0.25 : ry * 0.1), rx * 0.17, ry * 0.17, 0, 0, 7); x.fill(); x.fillStyle = col; } x.shadowBlur = 22; } }
    if (E.braise) this.braise(nom, clin, vers, col);
    if (E.bouche && !(E.muet && ['calme', 'fonce', 'triste'].includes(nom))) { const m = H * 0.8, X = W / 2; if (nom === 'joie' || nom === 'sourire') { x.beginPath(); x.moveTo(X - 62, m - 18); x.lineTo(X + 62, m - 18); x.quadraticCurveTo(X + 48, m + 44, X, m + 44); x.quadraticCurveTo(X - 48, m + 44, X - 62, m - 18); x.fill(); } else if (nom === 'colere' || nom === 'aie') trait([-3, -2, -1, 0, 1, 2, 3].map((i) => [X + i * 22, m + (i % 2 ? -11 : 11)]), 12); else if (nom === 'surprise') { x.lineWidth = 12; x.beginPath(); x.ellipse(X, m + 4, 20, 25, 0, 0, 7); x.stroke(); } else if (nom === 'triste') arc(X, m + 14, 46, -14, 12); else if (nom === 'fonce') trait([[X - 40, m], [X + 40, m]], 12); else { x.lineWidth = 13; x.beginPath(); x.moveTo(X - 52, m - 2); x.quadraticCurveTo(X + 12, m + 34, X + 62, m - 20); x.stroke(); } }
    this.map.needsUpdate = true;
  }
}
/** Des yeux de braise : une flamme taillée au couteau, plus claire au cœur. */
Ecran.prototype.braise = function (nom, clin, vers, col) {
  const { x, c, E } = this, W = c.width, H = c.height, Y = H * (E.oeilY ?? 0.52), o = { colere: 0.85, fonce: 0.6, triste: 0.8, surprise: 1.15, sourire: 0.95 }[nom] ?? 1;
  for (const k of [-1, 1]) {
    const X = W / 2 + k * E.ecart * W + vers * 300, S = (l) => { x.beginPath(); l.forEach((p, i) => (p.length > 2 ? x.quadraticCurveTo(X + k * p[0], Y + p[1], X + k * p[2], Y + p[3]) : x[i ? 'lineTo' : 'moveTo'](X + k * p[0], Y + p[1]))); x.closePath(); x.fill(); };
    x.fillStyle = x.strokeStyle = col; x.shadowBlur = 26;
    if (clin > 0.45 || nom === 'joie' || nom === 'aie') { const h = nom === 'joie' ? -34 : nom === 'aie' ? 14 : 4; x.lineWidth = 18; x.beginPath(); x.moveTo(X - 46, Y + 8); x.quadraticCurveTo(X, Y + 8 + h * 2, X + 46, Y + 8); x.stroke(); continue; }
    const t = nom === 'triste' ? -1 : 1, f = (e) => [[-46 * e, (t > 0 ? 6 : -40) * e * o], [-10 * e, -46 * e * o, 26 * e * t, -74 * e * o], [66 * e, -20 * e, 54 * e, 22 * e], [30 * e, 58 * e, -8 * e, 52 * e], [-50 * e, 46 * e, -46 * e, 6 * e * o]];
    S(f(1)); x.shadowBlur = 0; x.fillStyle = nom === 'colere' ? '#ffb14a' : '#fff06a'; S(f(0.58));
  }
  x.fillStyle = x.strokeStyle = col; x.shadowBlur = 22;
};
/** Une toile peinte en angles autour de la tête : gauche-droite et haut-bas. */
export function toile(f) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d'), P = (l, t) => [(l / (2 * PI) + 0.5) * 2048, (0.5 - t / PI) * 1024], trace = (pts, col, trait) => { x.beginPath(); pts.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...P(...p))); x.closePath(); if (col) { x.fillStyle = col; x.fill(); } if (trait) { x.strokeStyle = trait; x.lineWidth = 9; x.lineJoin = 'round'; x.stroke(); } }, mir = (pts, ...a) => { trace(pts, ...a); trace(pts.map(([l, t]) => [-l, t]), ...a); };
  const fond = (...k) => { const g = x.createLinearGradient(0, 0, 0, 1024); k.forEach((q, i) => g.addColorStop(0.15 + (0.65 * i) / (k.length - 1), q)); x.fillStyle = g; x.fillRect(0, 0, 2048, 1024); }, orbites = (l, t, a, b) => { for (const k of [-1, 1]) { const [u, v] = P(k * l, t), r = x.createRadialGradient(u, v, 40, u, v, 130); r.addColorStop(0, a); r.addColorStop(0.72, b); r.addColorStop(1, b.replace(/[\d.]+\)$/, '0)')); x.fillStyle = r; x.beginPath(); x.arc(u, v, 130, 0, 7); x.fill(); } };
  f({ x, P, trace, mir, fond, orbites }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

export class Visage {
  constructor(peindre, trait, T = RENARD) {
    this.T = T; this.pommette = T.ecran ? 0 : T.rond ? 0.15 : 1; // de grands yeux ne laissent pas la joue remonter dessus
    const peau_ = tenueEnCours()?.pixel ? tenueEnCours() : null, cle = T.id + '@' + (peau_?.cle ?? ''), px = peau_?.pixel, teint = (o) => { if (px && o.color != null) { const q = px(...[((o.color >> 16) & 255) / 255, ((o.color >> 8) & 255) / 255, (o.color & 255) / 255], 'poil'); if (q) o.color = new THREE.Color().setRGB(...q, THREE.SRGBColorSpace); } if (o.map) o.map = teindre(o.map, px, 'poil'); return peindre(o); };
    if (!formesTete.has(T.id)) formesTete.set(T.id, { crane: crane(T), oreilles: T.renard ? [oreille(-1), oreille(1)] : [] }); const formes = formesTete.get(T.id), K = T.couleurs;
    if (!tetes.has(cle)) tetes.set(cle, (() => { const P = { crane: formes.crane, poil: teint({ map: T.peinture() }), oreilles: formes.oreilles, robe: T.renard && teint({ map: robeOreille() }), creme: teint({ color: 0xfff0dc }), orange: teint({ color: 0xf8863a }), sombre: teint({ color: 0xdb6420 }), brun: teint({ color: K.brun }), paupiere: teint({ color: K.paupiere, side: THREE.DoubleSide }), nez: peindre({ color: 0x2c1a24 }), or: peindre({ color: 0xffc22e }), dedans: new THREE.MeshBasicMaterial({ map: dedans(T.plates), side: THREE.DoubleSide }), serrees: new THREE.MeshBasicMaterial({ map: serrees(T.sourireBlanc), side: THREE.DoubleSide }) };
      if (!T.renard) { P.touffes = {}; P.poilsOreille = []; return P; }
      const touffes = { creme: [], orange: [], sombre: [] }, M = (c, ...a) => touffes[c].push(meche(...a));
      for (const k of [-1, 1]) { M('orange', [k * 0.32, 0.0, 0.08], [k * 0.5, -0.02, 0.05], [k * 0.66, 0.02, -0.02], 0.085); M('orange', [k * 0.34, 0.08, -0.02], [k * 0.48, 0.08, -0.08], [k * 0.58, 0.12, -0.16], 0.07); M('creme', [k * 0.3, -0.08, 0.12], [k * 0.46, -0.12, 0.09], [k * 0.62, -0.1, 0.03], 0.08); M('creme', [k * 0.24, -0.15, 0.14], [k * 0.38, -0.22, 0.12], [k * 0.5, -0.24, 0.06], 0.07); M('creme', [k * 0.16, -0.22, 0.18], [k * 0.26, -0.31, 0.17], [k * 0.34, -0.36, 0.12], 0.055); }
      M('orange', [0.01, 0.4, 0.06], [0.03, 0.5, 0.1], [-0.02, 0.55, 0.17], 0.06); M('sombre', [-0.05, 0.4, 0.02], [-0.07, 0.48, 0.02], [-0.12, 0.52, 0.05], 0.05); M('orange', [0.07, 0.4, 0.02], [0.1, 0.47, 0.0], [0.13, 0.51, 0.02], 0.05);
      for (const c in touffes) touffes[c] = [joindre(touffes[c])]; P.touffes = touffes; P.poilsOreille = [-1, 1].map((k) => [[-0.13, 0.03, -0.09, 0.24, -0.05, 0.42, 0.05], [-0.08, 0.02, -0.04, 0.2, 0.0, 0.36, 0.06], [-0.02, 0.0, 0.02, 0.15, 0.05, 0.29, 0.06], [0.04, 0.0, 0.07, 0.1, 0.1, 0.2, 0.05]].map(([a, b, c, d, e, f, r]) => meche([k * a, b, -0.02], [k * c, d, 0.05], [k * e, f, 0.075], r))).map((l) => [joindre(l)]); return P; })());
    const P = this.P = tetes.get(cle), g = this.g = new THREE.Group(), mettre = (geo, mat, ou = g, contour = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.userData.peau = true; ou.add(m); if (contour) { const c = new THREE.Mesh(geo, trait); c.userData.peau = true; ou.add(c); m.trait = c; } return m; };
    this.crane = mettre(P.crane, P.poil); for (const c in P.touffes) for (const t of P.touffes[c]) mettre(t, P[c]);
    this.oreilles = !T.renard ? [] : [-1, 1].map((k, i) => { const o = new THREE.Group(); o.position.set(k * 0.265, 0.235, -0.05); mettre(P.oreilles[i], P.robe, o); for (const p of P.poilsOreille[i]) mettre(p, P.creme, o, false); g.add(o); return o; });
    if (T.renard) { const nez = mettre(NEZ, P.nez, g, false); nez.position.set(0, -0.1, 0.625); const re = new THREE.Mesh(G.petite, new THREE.MeshBasicMaterial({ color: 0xffffff })); re.userData.peau = true; re.scale.set(0.022, 0.012, 0.01); re.position.set(-0.022, 0.032, 0.036); nez.add(re); }
    if (T.ecran) { this.ecran = new Ecran(peau_ ? { ...T, ecran: { ...T.ecran, lueur: '#' + peau_.c[T.partOeil].toString(16).padStart(6, '0') } } : T, g, mettre, teint({ color: T.ecran.cadre })); this.yeux = []; } this.mat = matiereOeil(peau_ && T.partOeil != null ? peau_.c[T.partOeil] : T.iris, T.dessin); if (!T.ecran) this.yeux = [-1, 1].map((k) => { const o = new Oeil(k, this.mat, P, T.yeux); g.add(o.g); return o; });
    if (T.borgne) this.yeux[T.borgne].g.visible = false; if (T.sansSourcil || T.sourcilCache) for (const y of this.yeux) y.sourcil.visible = false; if (T.bec) { const K_ = T.bec; mettre(formes.bec ??= K_.haut(), teint({ color: K_.c })); const b = this.becBas = new THREE.Group(); b.position.set(...K_.p); mettre(formes.becBas ??= K_.bas(), teint({ color: K_.c2 }), b); g.add(b); }
    this.levre = new THREE.Mesh(grille(6, 26, (u, v) => [u, v, 0]), SOMBRE); this.levreBas = new THREE.Mesh(grille(6, 26, (u, v) => [u, v, 0]), SOMBRE); this.trou = new THREE.Mesh(grille(26, 4, (u, v) => [u, v, 0]), P.dedans); for (const m of [this.levre, this.levreBas, this.trou]) { m.userData.peau = true; m.frustumCulled = false; if (!T.ecran?.bouche && !T.bec) g.add(m); }
    if (T.renard) { const ph = mettre(fil([peau(0, -0.2, 0.004), peau(0, -0.26, 0.004), peau(0, -0.335, 0.004)], 0.008, 5, 6), SOMBRE, g, false); ph.castShadow = false; }
    this.e = { ...HUMEURS.calme, ...T.calme }; this.humeur = null; this.attente = 1 + Math.random() * 2; this.clin = 0; this.vise = new THREE.Vector2(); this.saccade = 0; this.cle = ''; this.poser(0);
  }

  /** dt : temps écoulé ; nom : l'humeur voulue ; vers : direction du regard, de -1 à 1. */
  animer(dt, nom, vers = 0, t = 0) {
    const h = this.humeur ?? nom, but = h === 'calme' && this.T.calme ? { ...HUMEURS.calme, ...this.T.calme } : HUMEURS[h] ?? HUMEURS.calme, k = 1 - exp(-dt * (nom === 'aie' || nom === 'colere' ? 30 : 13)); for (const c in but) this.e[c] += (but[c] - this.e[c]) * k;
    this.attente -= dt; if (this.attente < 0) { this.clin = 0.17; this.attente = Math.random() < 0.2 ? 0.28 : 1.8 + Math.random() * 2.8; } this.clin = max(0, this.clin - dt);
    this.saccade -= dt; if (this.saccade < 0) { this.saccade = 0.6 + Math.random() * 1.7; const calme = nom === 'calme' || nom === 'sourire'; this.vise.set(calme && Math.random() < 0.55 ? (Math.random() - 0.5) * 0.07 : 0, calme ? (Math.random() - 0.5) * 0.025 : 0); }
    const r = this.mat.regard.value; r.x += (borne(this.vise.x + vers * 0.045, -0.05, 0.05) - r.x) * min(1, dt * 26); r.y += (this.vise.y - 0.004 - r.y) * min(1, dt * 26); this.mat.pupille.value = this.e.pupille; this.mat.temps.value = t; this.ecran?.dessiner(h, this.clin > 0 ? sin(PI * min(1, this.clin / 0.17)) : 0, r.x * 0.6);
    this.poser(sin(PI * min(1, this.clin / 0.17)) ** 0.7, t);
  }
  poser(clin, t = 0) {
    const { peau, chute, bouche: Q } = this.T, e = this.e, [a, b] = this.oreilles; if (a) for (const [o, k] of [[a, -1], [b, 1]]) o.rotation.set(-0.08 - e.oreilles * 0.42 + (this.attente < 0.12 && k > 0 ? 0.12 : 0), k * (0.3 - e.oreilles * -0.35), -k * (0.27 + e.oreilles * 0.24));
    const cle = [clin, ...Object.values(e)].map((x) => (x * 60) | 0).join(); if (cle === this.cle) return; this.cle = cle;
    for (const y of this.yeux) y.poser(e, clin); if (this.becBas) this.becBas.rotation.x = e.bouche * 0.75;
    for (const m of [this.crane, this.crane.trait]) { m.morphTargetInfluences[0] = e.bouche * (1 - 0.5 * e.dents); m.morphTargetInfluences[1] = borne((e.g + e.d) / 2, 0, 1.3) * this.pommette; }
    // la bouche suit la peau du museau
    const N = 26, haut = [], bas = [], large = Q.large + 0.06 * borne((e.g + e.d) / 2), ou = e.bouche * (1 - 0.5 * e.dents), ps = borne((e.g + e.d) / 2, 0, 1.3) * this.pommette;
    const pt = (l, a, plus) => { const p = peau(l, a, plus), c = chute(l, a) * ou, j = joue(l, a) * ps; return [p[0] * (1 + 0.06 * j), p[1] - 0.09 * c + 0.05 * j, p[2] - 0.02 * c + 0.03 * j]; };
    for (let i = 0; i <= N; i++) { const u = (i / N) * 2 - 1, coin = u < 0 ? e.g : e.d, l = u * large, a = Q.a - (Q.droite ? 0 : 0.05) * sin(PI * abs(u)) * (1 - e.dents) + coin * 0.115 * abs(u) ** 1.7; haut.push([l, a]); bas.push([l, a - e.bouche * Q.h * (1 - abs(u) ** 2.4)]); }
    const H = haut.map(([l, a]) => pt(l, a, 0.004)), L = bas.map(([l, a]) => pt(l, a, 0.004)); ruban(this.levre, H, (s) => 0.0125 * (0.75 + 0.5 * abs(s * 2 - 1) ** 3)); this.levreBas.visible = this.trou.visible = e.bouche > 0.04; if (!this.levreBas.visible) return;
    ruban(this.levreBas, L, () => 0.0085); this.trou.material = e.dents > 0.5 ? this.P.serrees : this.P.dedans; const p = this.trou.geometry.attributes.position; for (let i = 0; i <= 4; i++) for (let j = 0; j <= N; j++) { const v = i / 4, q = pt(haut[j][0], mix(bas[j][1], haut[j][1], v), 0.003); p.setXYZ(i * (N + 1) + j, ...q); } p.needsUpdate = true;
  }
}
function ruban(m, pts, r) { const p = m.geometry.attributes.position, n = pts.length - 1, x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3(); pts.forEach((c, i) => { const a = pts[max(0, i - 1)], b = pts[min(n, i + 1)]; x.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); z.set(...c).normalize(); y.crossVectors(z, x).normalize(); z.crossVectors(x, y); const k = r(i / n); for (let j = 0; j <= 6; j++) { const t = (j / 6) * PI * 2, s = cos(t) * k, h = sin(t) * k * 0.7; p.setXYZ(i * 7 + j, c[0] + y.x * s + z.x * h, c[1] + y.y * s + z.y * h, c[2] + y.z * s + z.z * h); } }); p.needsUpdate = true; }
const NEZ = (() => { const f = fondre([[ovale(0, 0.012, 0, 0.066, 0.036, 0.04)], [ovale(0, -0.02, 0.004, 0.032, 0.034, 0.03), 0.03]]); return grille(20, 14, (u, v) => { const d = direction((u - 0.5) * 2 * PI, tang(v)), r = rayon(f, O, ...d); return d.map((x) => x * r); }, { ferme: true }); })();
