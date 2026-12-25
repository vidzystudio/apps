// Les traînées de la boutique : un ruban dessiné au sol derrière le héros, avec un motif propre à chacune, et quelques formes qui s'en détachent.
import * as THREE from './lib/three.module.js';
import { TRAINEES } from './tirelire.js';

const POINTS = 48, FORMES = 26, ECART = 0.18, DUREE = 0.95, LARGE = 1.05; // points du ruban, formes volantes, distance entre deux points, durée de vie d'un point, demi-largeur
const GENRE = Object.fromEntries(TRAINEES.map((o, i) => [o.id, i]));

const SOMMET = `attribute vec4 trace; varying vec4 v; void main() { v = trace; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
// Ruban : v = (côté de -1 à 1, âge de 0 à 1, distance parcourue, 0). Forme : v = (x, y de -1 à 1, âge, 1 + hasard).
const COULEUR = `
varying vec4 v; uniform vec3 c[6]; uniform float t; uniform int genre;
float hasard(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float net(float d) { return smoothstep(-fwidth(d), fwidth(d), d); }
float dent(float x) { return abs(fract(x) * 2. - 1.); }
float astre(vec2 p, float r) { p = abs(p); return r - pow(pow(p.x, .5) + pow(p.y, .5), 2.); }
vec4 sur(vec4 a, vec3 k, float m) { return vec4(mix(a.rgb, k, m), max(a.a, m)); }
vec4 ruban(float x, float age, float s) {
  float cote = abs(x), w = pow(1. - age, .6) * smoothstep(0., .05, age), r; vec4 o = vec4(0.);
  if (genre == 0) { // des langues de feu qui lèchent vers l'arrière
    float f = fract(s * .55 + cote * .42 - t * .9 + (x > 0. ? .5 : 0.)); r = w * (.5 + .5 * f * f);
    o = sur(o, c[0], net(r - cote)); o = sur(o, c[1], net(r * .74 - cote)); o = sur(o, c[2], net(r * .46 - cote)); return sur(o, vec3(1., .98, .85), net(r * .2 - cote));
  }
  if (genre == 1) { // un chemin de glace, à facettes
    float z = dent(s * .5 + (x > 0. ? .25 : 0.)); r = w * (.62 + .38 * z);
    o = sur(o, c[2] * .75, net(r - cote)); o = sur(o, c[1], net(r - .1 - cote)); o = sur(o, vec3(1.), net(r - .1 - cote) * net(.5 - fract(s * .5 + cote * .9)) * .75); return sur(o, c[2], net(.045 * w - cote));
  }
  if (genre == 2) { // une vague d'eau savonneuse
    float h = sin(s * 1.5 - t * 7.) * .22; r = w * .74; float q = abs(x + h * (1. - w * .4)); vec3 iris = mix(c[0], c[2], .5 + .5 * sin(s * .9 + x * 2.5 + t * 2.));
    o = sur(o, vec3(1.), net(r - q)); o = sur(o, iris, net(r - .13 - q)); o.a *= .9; return sur(o, vec3(1.), net(.07 * w - abs(x + h - .34 * w)) * net(fract(s * .6) - .35));
  }
  if (genre == 3) { // une coulée visqueuse, avec des bulles dedans
    r = w * (.58 + .24 * sin(s * 2.1 + (x > 0. ? 1.7 : 0.)) + .16 * sin(s * 4.7 + x * 1.3)); vec2 g = vec2(s * 1.5, x * 1.6 + .5), n = floor(g), q = fract(g) - .5; float b = .33 * hasard(n) - length(q);
    o = sur(o, c[1] * .45, net(r - cote)); o = sur(o, c[1], net(r - .1 - cote)); o = sur(o, c[0], net(r - .2 - cote)); return sur(o, c[2], net(b) * net(r - .24 - cote));
  }
  if (genre == 4) { // un morceau de nuit : nuées, liserés et étoiles
    r = w * .84; float n = sin(s * 1.1 + x * 2.6 + sin(s * .7 - t) * 1.6); vec2 g = vec2(s * 1.3, x * 1.9), k = floor(g), q = fract(g) - .5; float e = astre(q, .2 + .24 * hasard(k) * (.6 + .4 * sin(t * 6. + hasard(k + 3.) * 6.)));
    o = sur(o, c[2], net(r - cote)); o = sur(o, c[1], net(r - .09 - cote)); o = sur(o, vec3(.045, .012, .16), net(r - .18 - cote)); o = sur(o, c[0] * .55, net(r - .18 - cote) * net(n - .1)); o = sur(o, c[0], net(r - .18 - cote) * net(n - .72)); return sur(o, vec3(1.), net(e) * net(r - .2 - cote) * net(hasard(k + 9.) - .35));
  }
  // six bandes bien nettes qui ondulent
  r = w * .92; float q = x / max(.001, r) + sin(s * 1.2 - t * 6.) * .16 * age; int i = int(clamp(floor((q + .86) / 1.72 * 6.), 0., 5.)); vec3 k = c[0]; for (int j = 0; j < 6; j++) if (j == i) k = c[j];
  o = sur(o, vec3(1.), net(1. - abs(q))); return sur(o, k, net(.86 - abs(q)));
}
vec4 forme(vec2 p, float age, float h) {
  float d = length(p), a = atan(p.y, p.x); vec4 o = vec4(0.);
  if (genre == 0) { vec2 q = p; q.x += sin(q.y * 3. + t * 9.) * .12; float f = .62 - length(vec2(q.x * (1.1 + 2.4 * max(0., q.y + .1)), q.y * .72 + .18)); o = sur(o, c[0], net(f)); return sur(o, c[2], net(f - .24)); }
  if (genre == 1) { float b = abs(mod(a + .5236, 1.0472) - .5236), l = d * cos(b), z = d * sin(b), f = max(min(.95 - l, .1 - z), min(.13 - abs(z - (l - .5) * .9), min(l - .5, .82 - l))); o = sur(o, c[2] * .7, net(f + .09)); return sur(o, vec3(1.), net(f)); }
  if (genre == 2 || genre == 3) { float k = age > .8 ? 1. + (age - .8) * 2. : 1., r = .74 * k, e = age > .8 ? net(sin(a * 7.) + .2) : 1.; vec3 bord = genre == 2 ? mix(c[0], c[2], .5 + .5 * sin(a + h * 6.)) : c[1] * .6, fond = genre == 2 ? vec3(1.) : c[0];
    o = sur(o, bord, net(r + .16 - d) * net(d - r + .06) * e); if (age < .8) { o = sur(o, fond, net(r - .06 - d) * (genre == 2 ? .28 : 1.)); o = sur(o, vec3(1.), net(.17 - length(p - vec2(-.27, .3)))); } return o; }
  float f = astre(p, .95); vec3 k = genre == 4 ? c[1] : c[int(h * 5.99)]; o = sur(o, k, net(f + .12)); return sur(o, vec3(1.), net(f - .18));
}
void main() { vec4 o = v.w > .5 ? forme(v.xy, v.z, fract(v.w)) : ruban(v.x, v.y, v.z); if (o.a < .02) discard; gl_FragColor = vec4(o.rgb * (v.w > .5 ? 1. : 1.06), o.a); #include <colorspace_fragment>\n }`.replace('#include', '\n#include');

const alea = (v) => (Math.random() - 0.5) * v;
export class Trainee {
  constructor(scene, { id, c }) {
    const n = POINTS * 2 + FORMES * 4, idx = []; for (let i = 0; i < POINTS - 1; i++) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } for (let i = 0; i < FORMES; i++) { const k = POINTS * 2 + i * 4; idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
    this.geo = new THREE.BufferGeometry(); this.pos = new Float32Array(n * 3); this.tra = new Float32Array(n * 4); this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); this.geo.setAttribute('trace', new THREE.BufferAttribute(this.tra, 4).setUsage(THREE.DynamicDrawUsage)); this.geo.setIndex(idx);
    this.mat = new THREE.ShaderMaterial({ uniforms: { c: { value: Array.from({ length: 6 }, (_, i) => new THREE.Color(c[i % c.length])) }, t: { value: 0 }, genre: { value: GENRE[id] } }, vertexShader: SOMMET, fragmentShader: COULEUR, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.maille = new THREE.Mesh(this.geo, this.mat); this.maille.frustumCulled = false; this.maille.renderOrder = 2; this.maille.visible = false; this.scene = scene; scene.add(this.maille); this.points = []; this.formes = []; this.s = this.reste = 0;
  }
  vider() { this.points = []; this.formes = []; this.maille.visible = false; }
  /** p : les pieds du héros. pose : il touche le sol et on le voit. */
  maj(dt, p, pose = true) {
    this.mat.uniforms.t.value += dt; for (const q of this.points) q.age += dt; while (this.points.length && this.points.at(-1).age > DUREE) this.points.pop();
    const [a] = this.points, d = a ? Math.hypot(p.x - a.x, p.z - a.z) : 0; if (d > 5) this.points = []; // un portail : on ne tire pas un trait à travers la map
    if (pose) { if (!this.points.length) this.points.unshift({ x: p.x, z: p.z, s: this.s, age: 0 }); else if (d > ECART) { this.s += d; this.points.unshift({ x: p.x, z: p.z, s: this.s, age: 0 }); if (this.points.length > POINTS - 1) this.points.pop(); if ((this.reste += d) > 0.62) { this.reste = 0; this.semer(p); } } }
    this.formes = this.formes.filter((f) => (f.age += dt / f.vie) < 1); for (const f of this.formes) { f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.a += f.va * dt; f.vx *= 1 - dt * 2; f.vz *= 1 - dt * 2; }
    this.dessiner(p, pose);
  }
  semer(p) { if (this.formes.length >= FORMES) return; const g = this.mat.uniforms.genre.value, monte = [2.4, 0.5, 1.5, 1.1, 0.7, 0.8][g]; this.formes.push({ x: p.x + alea(1.5), y: 0.35, z: p.z + alea(1.5), vx: alea(1.6), vy: monte * (0.7 + Math.random() * 0.6), vz: alea(1.6), a: g === 0 || g === 2 || g === 3 ? alea(0.4) : alea(6), va: g === 1 ? alea(3) : 0, age: 0, vie: 0.65 + Math.random() * 0.5, taille: (0.3 + Math.random() * 0.24) * (g > 3 ? 1.25 : 1), h: Math.random() * 0.99 }); }
  dessiner(p, pose) {
    const { pos, tra } = this, l = pose && this.points.length ? [{ x: p.x, z: p.z, s: this.s + Math.hypot(p.x - this.points[0].x, p.z - this.points[0].z), age: 0 }, ...this.points] : this.points, n = l.length; this.maille.visible = n > 2 || this.formes.length > 0; if (!this.maille.visible) return;
    for (let i = 0; i < POINTS; i++) {
      const q = l[Math.min(i, n - 1)] ?? p, a = l[Math.max(0, Math.min(i, n - 1) - 1)] ?? q, b = l[Math.min(i + 1, n - 1)] ?? q; let dx = a.x - b.x, dz = a.z - b.z; const m = Math.hypot(dx, dz) || 1, age = n > 2 ? Math.max(q.age / DUREE, i >= n - 1 ? 1 : i / (n - 1) * 0.75) : 1; dx /= m; dz /= m;
      for (const c of [0, 1]) { const k = i * 2 + c, w = c ? LARGE : -LARGE; pos.set([q.x - dz * w, 0.09, q.z + dx * w], k * 3); tra.set([c ? 1 : -1, age, q.s ?? 0, 0], k * 4); }
    }
    for (let i = 0; i < FORMES; i++) {
      const f = this.formes[i], o = POINTS * 2 + i * 4; if (!f) { pos.fill(0, o * 3, o * 3 + 12); continue; } const t = f.taille * Math.min(1, f.age * 7) * (f.age > 0.7 && f.h !== undefined ? 1 - (f.age - 0.7) * (this.mat.uniforms.genre.value % 4 > 1 ? 0 : 2.6) : 1), ca = Math.cos(f.a) * t, sa = Math.sin(f.a) * t;
      for (let k = 0; k < 4; k++) { const x = k & 1 ? 1 : -1, y = k & 2 ? 1 : -1, X = x * ca - y * sa, Y = x * sa + y * ca; pos.set([f.x + X, f.y + Y * 0.57 + 0.3, f.z - Y * 0.82], (o + k) * 3); tra.set([x, y, f.age, 1 + f.h], (o + k) * 4); } // face à la caméra, qui regarde toujours d'en haut
    }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.trace.needsUpdate = true;
  }
  retirer() { this.maille.removeFromParent(); this.geo.dispose(); this.mat.dispose(); }
}

/** L'étal de la boutique : chaque traînée tourne dans sa case, avec le même dessin qu'en jeu. toiles : des canvas avec data-trainee. */
let atelier = null;
export function exposer(toiles) {
  if (!toiles.length) return; const l = 660, h = 290;
  if (!atelier) { const rendu = new THREE.WebGLRenderer({ alpha: true, antialias: true }); rendu.setPixelRatio(1); rendu.setSize(l, h, false); rendu.setClearColor(0, 0); const camera = new THREE.PerspectiveCamera(25, l / h, 1, 60); atelier = { rendu, camera, l: TRAINEES.map((o) => { const scene = new THREE.Scene(); return { id: o.id, scene, t: Math.random() * 6, trainee: new Trainee(scene, o) }; }) }; }
  const cases = [...toiles].map((c) => { c.width = l; c.height = h; return { c, x: c.getContext('2d'), o: atelier.l.find((o) => o.id === c.dataset.trainee) }; }), calme = matchMedia('(prefers-reduced-motion:reduce)').matches; let avant = 0;
  const lieu = (t) => ({ x: t * 7.6, z: Math.sin(t * 2.1) * 1.15 }), pas = (dt) => {
    for (const { x, o } of cases) { o.t += dt; const p = lieu(o.t); o.trainee.maj(dt, p); atelier.camera.position.set(p.x - 3, 9.6, 6.6); atelier.camera.lookAt(p.x - 3, 0, -0.35); atelier.rendu.render(o.scene, atelier.camera); x.clearRect(0, 0, l, h); x.drawImage(atelier.rendu.domElement, 0, 0); const v = new THREE.Vector3(p.x, 0.9, p.z).project(atelier.camera), e = x.canvas.nextElementSibling; if (e) e.style.translate = `${((v.x + 1) / 2) * 100 - 50}cqw ${((1 - v.y) / 2) * 100 - 50}cqh`; }
  }, tour = (n) => { if (!cases[0].c.isConnected) return; const dt = Math.min(0.05, (n - (avant || n)) / 1000); avant = n; if (dt) pas(dt); if (!calme) requestAnimationFrame(tour); };
  for (let i = 0; i < 40; i++) pas(1 / 40); requestAnimationFrame(tour);
}
