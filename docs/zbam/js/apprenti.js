// Les apprentis de Mon archipel : de petits bonshommes casqués qui suivent le héros et piochent avec lui.
import * as THREE from './lib/three.module.js';
import { forme, G } from './toon.js';
import { outil } from './outils.js';

const { sin, cos, min, max, hypot, atan2, PI } = Math, PEAU = 0x35c7b4, CLAIR = 0x9ff2dc, CASQUE = 0xffc21f, NOIR = 0x2a1836;
const HANCHE = 0.34, EPAULE = 0.78, tourner = (a, b, k) => a + atan2(sin(b - a), cos(b - a)) * k;

function corps(P) {
  P.add(G.boule, PEAU, { p: [0, 0.78, 0], s: [0.5, 0.52, 0.44] }).add(G.boule, CLAIR, { p: [0, 0.62, 0.16], s: [0.34, 0.32, 0.32], contour: false });
  for (const x of [-0.17, 0.17]) P.add(G.petite, 0xffffff, { p: [x, 0.95, 0.36], s: [0.125, 0.16, 0.09], contour: false }).add(G.petite, NOIR, { p: [x * 0.92, 0.94, 0.43], s: [0.06, 0.09, 0.05], contour: false });
  P.add(G.cube, NOIR, { p: [0, 0.74, 0.45], s: [0.15, 0.04, 0.04], contour: false });
  P.add(G.calotte, CASQUE, { p: [0, 1.1, -0.02], s: [0.47, 0.4, 0.45] }).add(G.tube, CASQUE, { p: [0, 1.11, 0.05], s: [0.53, 0.07, 0.55] }).add(G.cube, 0xffffff, { p: [0, 1.36, -0.02], s: [0.13, 0.26, 0.76] }).add(G.petite, 0xfff6c8, { p: [0, 1.25, 0.42], s: [0.12, 0.12, 0.08] });
}
const jambe = (P) => P.add(G.tube, PEAU, { p: [0, -0.14, 0], s: [0.11, 0.3, 0.11] }).add(G.cube, 0x6b3f2a, { p: [0, -0.28, 0.07], s: [0.24, 0.13, 0.36] });
const bras = (P) => P.add(G.tube, PEAU, { p: [0, 0, 0.5], r: [PI / 2, 0, 0], s: [0.085, 1, 0.085] }); // long d'une unité, étiré jusqu'au manche
const main = (P) => P.add(G.petite, 0xffffff, { p: [0, 0, 0], s: 0.15 });

export class Apprenti {
  constructor(scene, x, z, rang) {
    this.g = new THREE.Group(); this.g.scale.setScalar(1.15); this.p = this.g.position.set(x, 0, z); this.t = 0.6 * rang; this.pas = rang; this.coup = 0; this.allure = 0; this.angle = 0; this.rang = rang;
    this.dos = new THREE.Group(); this.dos.add(forme('apprenti-corps', corps, 0.03)); this.g.add(this.dos);
    this.jambes = [-0.2, 0.2].map((x) => { const j = new THREE.Group(); j.position.set(x, HANCHE, 0); j.add(forme('apprenti-jambe', jambe, 0.025)); this.g.add(j); return j; });
    this.outil = outil({ genre: 'pioche', c: 2 }); this.outil.scale.setScalar(0.72); this.mains = [-0.2, 0.3].map((z) => { const m = forme('apprenti-main', main, 0.025); m.position.z = z; m.scale.setScalar(1.25); this.outil.add(m); return m; }); this.dos.add(this.outil);
    this.bras = [0.44, -0.44].map((x) => { const b = forme('apprenti-bras', bras, 0.025); b.position.set(x, EPAULE, 0.06); this.dos.add(b); return b; }); scene.add(this.g);
  }
  /** Marche vers le but, sinon trottine derrière le héros. sol(x, z) : y a-t-il de la terre ? Rend vrai quand la pioche touche. */
  maj(dt, but, f, sol) {
    const p = this.p; this.t += dt; this.pas += dt * 18; const a = f.angle + PI + (this.rang ? -0.7 : 0.7); let x, z; const pres = 1.95;
    if (but) { if (but !== this.vu) { const b = atan2(but.x - f.p.x, but.z - f.p.z), o = [0, 0.7, -0.7, 1.3, -1.3].map((e) => b + e * (this.rang ? -1 : 1)); this.cote = o.find((e) => sol(but.x + sin(e) * pres, but.z + cos(e) * pres)) ?? b; } x = but.x + sin(this.cote) * pres; z = but.z + cos(this.cote) * pres; } this.vu = but; if (!but) { x = f.p.x + sin(a) * 2; z = f.p.z + cos(a) * 2; }
    const dx = x - p.x, dz = z - p.z, d = hypot(dx, dz), v = d < (but ? (this.coup > 0 ? 0.6 : 0.2) : 0.5) ? 0 : min(d * 5, 9 + max(0, d - 5) * 2), k = min(1, (v * dt) / (d || 1)); p.x += dx * k; p.z += dz * k; const ex = p.x - f.p.x, ez = p.z - f.p.z, e = hypot(ex, ez) || 1; if (e < 1.5) { p.x += (ex / e) * (1.5 - e) * min(1, dt * 10); p.z += (ez / e) * (1.5 - e) * min(1, dt * 10); } // il s'écarte du héros
    this.allure += (min(1, v / 4) - this.allure) * min(1, dt * 12); const vise = v > 0.5 ? atan2(dx, dz) : but ? atan2(but.x - p.x, but.z - p.z) : f.angle; this.angle = tourner(this.angle, vise, min(1, dt * 12));
    p.y += ((sol(p.x, p.z) ? 0 : 1.1) - p.y) * min(1, dt * 9); // au-dessus du vide, il saute d'une île à l'autre
    const avant = this.coup; let touche = false; if (this.coup > 0) { this.coup = max(0, this.coup - dt * 2.2); touche = avant > 0.45 && this.coup <= 0.45; } else if (but && v === 0 && this.t > 0) { this.coup = 1; this.t = -1; }
    this.poser(); return touche;
  }
  poser() {
    const q = 1 - this.coup, leve = this.coup > 0 ? (q < 0.4 ? q / 0.4 : max(0, 1 - (q - 0.4) / 0.15)) : 0, bas = this.coup > 0 && q > 0.4 ? min(1, (q - 0.4) / 0.15) * (1 - max(0, (q - 0.65) / 0.35)) : 0, pas = sin(this.pas) * this.allure;
    this.g.rotation.set(0, this.angle, 0); this.jambes[0].rotation.x = pas * 0.9; this.jambes[1].rotation.x = -pas * 0.9; this.dos.position.y = Math.abs(pas) * 0.07; this.dos.rotation.set(0.35 * bas - 0.22 * leve + 0.12 * this.allure, 0, pas * 0.07);
    const o = this.outil; o.position.set(0.05, 0.62 + 0.42 * leve - 0.05 * bas, 0.62 - 0.02 * leve + 0.14 * bas); o.rotation.set(-1.15 - 0.95 * leve + 1.2 * bas, 0.35 * (1 - max(leve, bas)), 0);
    o.updateMatrix(); this.bras.forEach((b, i) => { const m = this.v ??= new THREE.Vector3(); m.copy(this.mains[i].position).applyMatrix4(o.matrix); b.scale.z = m.distanceTo(b.position); b.quaternion.setFromUnitVectors(DEVANT, m.sub(b.position).normalize()); }); // chaque bras va de l'épaule à la main, sur le manche
  }
  retirer() { this.g.removeFromParent(); }
}
const DEVANT = new THREE.Vector3(0, 0, 1);
