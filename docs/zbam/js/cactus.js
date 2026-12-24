// Le cactus cow-boy : modèle et animation. Il regarde vers +Z.
import * as THREE from './lib/three.module.js';
import { SORTS } from './sorts.js';
import { G, forme } from './toon.js';
import { REGARDS } from './regards.js';
import { boyau, cotele, drape, etoilePlate, feuille, tour } from './sculpture.js';

const VERT = 0x74c22e, VERT2 = 0x4c9a2a, CUIR = 0xa4532a, CUIR2 = 0x6e3520, ROUGE = 0xe92f3f, OR = 0xffc022, CREME = 0xf6e6c8;

const INSIGNE = etoilePlate(0.3, 0.16, 0.08), CORPS = cotele(12, 0.1, 0x74c22e, 0x4c9a2a, { n: 6, m: 16 }), PAN = feuille(1, 0.24, 0.06), PI = Math.PI;
const ETUI = etoilePlate(0.12, 0.06, 0.03), CANON = tour([[0, 0], [0.17, 0], [0.17, 0.3], [0.24, 0.36], [0.25, 0.56], [0.17, 0.58], [0.13, 0.4], [0, 0.38]], { n: 18, coul: (a, v) => (v > 0.7 ? 0x5a1018 : 0xe92f3f) });
const c0 = [0, 1.25, 0], s0 = [0.88, 1.04, 0.82];

export class Cactus {
  constructor() {
    this.racine = new THREE.Group(); this.corps = new THREE.Group(); this.racine.add(this.corps); this.ecrase = 0;
    this.corps.add(forme('cactus-corps', (P) => {
      P.add(CORPS, null, { p: c0, s: s0 });
      for (const [x, y, z] of [[0.82, 1.62, 0.3], [-0.8, 1.66, 0.32], [0.8, 0.9, 0.36], [-0.82, 0.95, 0.3], [-0.74, 1.3, 0.46], [0, 1.5, -0.84], [0.5, 1.1, -0.7], [-0.5, 0.95, -0.68], [0.88, 1.3, -0.25], [-0.88, 1.3, -0.25]])
        P.add(G.pointe, CREME, { p: [x * 1.05, y, z * 1.05], s: [0.085, 0.24, 0.085], r: [Math.atan2(z, 0.12) * Math.min(1, Math.abs(z)), 0, -x * 1.6] });
      REGARDS.cactus(P, [c0, s0]);
      P.add(boyau([[-0.1, 1.27, 0.86], [0.04, 1.24, 0.86], [0.17, 1.31, 0.83]], [0.018, 0.026, 0.014], { n: 6, tour: 5 }), 0x14141f, { contour: false })
        .add(G.anneau, ROUGE, { p: [0, 1.08, 0], s: [0.76, 0.7, 0.42], r: [PI / 2, 0, 0] }).add(drape({ dos: 0, arc: 2.6, y0: 1.18, y1: 0.98, r0: 0.86, r1: 0.95, sz: 0.94, bas: (u) => -0.42 * (1 - Math.abs(2 * u - 1)), ext: ROUGE, n: 16, m: 5 }), null)
        .add(G.boule, ROUGE, { p: [0.84, 1.08, -0.34], s: 0.16 }).add(PAN, ROUGE, { p: [0.86, 1.08, -0.38], s: [1.1, 0.85, 1], r: [-0.3, 0, -1.2] }).add(PAN, 0xc41f35, { p: [0.86, 1.04, -0.38], s: [1, 0.75, 1], r: [-0.3, 0, -2] })
        .add(G.tube, CUIR, { p: [0, 0.56, 0], s: [0.74, 0.19, 0.7] }).add(G.cube, OR, { p: [0.12, 0.56, 0.7], s: [0.36, 0.3, 0.09] }).add(G.cube, CUIR, { p: [0.12, 0.56, 0.73], s: [0.2, 0.15, 0.08], contour: false });
      for (let i = 0; i < 3; i++) { const a = -0.45 - i * 0.3; P.add(G.tube, CUIR2, { p: [Math.sin(a) * 0.76, 0.54, Math.cos(a) * 0.72], s: [0.085, 0.2, 0.085] }).add(G.tube, OR, { p: [Math.sin(a) * 0.76, 0.68, Math.cos(a) * 0.72], s: [0.09, 0.1, 0.09] }); }
      // Chapeau à bords relevés, étoile et fleur
      const r = [-0.1, 0, 0.05];
      P.add(tour([[0, 0.05], [0.7, 0.05], [1.0, 0.04], [1.36, 0.08], [1.38, 0], [1.0, -0.06], [0, -0.06]], { n: 32, sz: 0.86, vague: (a, v, q) => (q > 0.7 ? (q - 0.7) * (1.0 * Math.sin(a) ** 4 - 0.22) : 0) }), CUIR, { p: [0, 1.98, 0.02], r })
        .add(tour([[0, 0.6], [0.2, 0.66], [0.4, 0.62], [0.55, 0.4], [0.66, 0.08], [0.66, 0], [0, 0]], { n: 24, sz: 0.88, vague: (a, v, q) => (v < 0.5 ? -0.2 * Math.exp(-((Math.sin(a) * q / 0.16) ** 2)) - 0.1 * Math.max(0, Math.cos(a)) * q : 0) }), CUIR, { p: [0, 2.02, 0], r }).add(G.tube, CUIR2, { p: [0, 2.13, 0], s: [0.69, 0.17, 0.61], r })
        .add(INSIGNE, OR, { p: [0.03, 2.3, 0.62], r: [-0.28, 0, 0] }).add(cotele(8, 0.12, VERT, 0x4c9a2a, { n: 6, m: 10 }), null, { p: [-0.86, 2.3, -0.28], s: [0.38, 0.44, 0.38], r: [0, 0, 0.2] });
      for (let k = 0; k < 6; k++) { const b = (k / 6) * 6.2832; P.add(G.petite, 0xff5f7d, { p: [-0.93 + Math.cos(b) * 0.2, 2.76 + Math.sin(b) * 0.1, -0.16 + Math.sin(b) * -0.18], s: [0.15, 0.09, 0.15], r: [0.45, 0, 0.1] }); }
      P.add(G.petite, OR, { p: [-0.93, 2.8, -0.12], s: 0.11, contour: false });
    }));
    this.pieds = [-1, 1].map((c) => { const p = forme('cactus-pied', (P) => P.add(G.boule, 0x5fae2a, { p: [0, 0.01, 0.06], s: [0.28, 0.21, 0.38] })); p.position.set(c * 0.34, 0.2, 0); this.racine.add(p); return p; });
    this.mains = [0, 1].map((i) => {
      const m = forme('cactus-main' + i, (P) => P.add(G.boule, VERT, { s: 0.26 })
        .add(G.cube, CREME, { p: [0, 0.2, 0.26], s: [0.26, 0.3, 0.5] }).add(ETUI, OR, { p: [0.15, 0.21, 0.28], r: [0, PI / 2, 0], contour: false }).add(ETUI, OR, { p: [-0.15, 0.21, 0.28], r: [0, PI / 2, 0], contour: false })
        .add(CANON, null, { p: [0, 0.24, 0.46], r: [PI / 2, 0, 0] }).add(G.cube, ROUGE, { p: [0, 0.5, 0.78], s: [0.09, 0.14, 0.18] })
        .add(G.cube, CUIR, { p: [0, 0, 0.1], s: [0.15, 0.3, 0.17] }).add(G.tube, VERT, { p: [i ? -0.16 : 0.16, 0, -0.18], s: [0.14, 0.44, 0.14], r: [PI / 2, 0, i ? 0.7 : -0.7] }));
      this.corps.add(m); return m;
    });
    this.pas = 0; this.marche = 0;
  }

  animer(dt, e) {
    this.marche += (e.allure - this.marche) * Math.min(1, dt * 12); this.pas += dt * 14 * this.marche; this.ecrase *= Math.exp(-dt * 9);
    const m = this.marche, c = this.corps, dash = e.action === 'dash';
    c.position.y = Math.abs(Math.sin(this.pas)) * 0.18 * m + Math.sin(e.t * 3) * 0.03 * (1 - m) + (dash ? 0.3 : 0);
    c.rotation.set(e.penche.z * 0.16, 0, -e.penche.x * 0.15 + Math.sin(this.pas) * 0.08 * m);
    if (dash) c.rotation.x = (e.tAction / SORTS.cactus.dash.duree) * Math.PI * 2;
    c.scale.set(1 + this.ecrase * 0.3, 1 - this.ecrase * 0.35, 1 + this.ecrase * 0.3);
    this.pieds.forEach((p, i) => { const ph = this.pas + i * Math.PI; p.position.z = Math.sin(ph) * 0.4 * m; p.position.y = 0.2 + Math.max(0, Math.cos(ph)) * 0.26 * m; });
    this.mains.forEach((g, i) => {
      const cote = i ? 1 : -1; let recul = 0, haut = 0;
      if (e.action && !dash) {
        const s = SORTS.cactus[e.action]; recul = Math.max(0, 1 - Math.abs(e.tAction - s.impact - i * 0.07) / 0.1);
        if (e.action === 'ulti') { haut = 0.25; recul = Math.abs(Math.sin(e.tAction * 18 + i)); }
        if (e.action === 'e') haut = Math.sin(Math.min(1, e.tAction / s.duree) * Math.PI) * 0.8;
      }
      g.position.set(cote * (0.98 - recul * 0.08), 1.05 + haut + Math.sin(e.t * 3 + i) * 0.04, 0.55 - recul * 0.35 + Math.sin(this.pas + i * Math.PI) * 0.15 * m); g.rotation.x = -recul * 0.7;
    });
  }
}
