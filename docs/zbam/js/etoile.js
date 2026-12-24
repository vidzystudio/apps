// L'étoile royale : modèle et animation. Elle flotte et regarde vers +Z.
import * as THREE from './lib/three.module.js';
import { SORTS } from './sorts.js';
import { G, forme } from './toon.js';
import { REGARDS } from './regards.js';
import { boyau, decoupe, drape, etoileDodue, etoilePlate, surface } from './sculpture.js';

const BLEU = 0x3450e0, VIOLET = 0x4f2a9c, OR = 0xffc022, CREME = 0xfff1d6;
const CORPS = etoileDodue(1.3, 0.67, 0.52), PETITE = etoilePlate(0.2, 0.08, 0.05), LOSANGE = etoilePlate(0.3, 0.13, 0.1, 4), PI = Math.PI;
const ECLAIR = decoupe([[0, 0], [0.2, 0.05], [0.14, 0.2], [0.34, 0.26], [0.1, 0.62], [0.14, 0.36], [-0.06, 0.32]], 0.03, { biseau: 0.02 });
const COURONNE = surface(40, 6, (u, v) => { const a = Math.round(u * 40) % 40 / 40 * PI * 2, w = v < 0.5 ? v * 2 : 2 - v * 2, pic = Math.abs(1 - ((a / (PI * 2) * 5) % 1) * 2), h = w * (0.24 + 0.34 * pic ** 1.4), r = 0.42 + h * 0.3 - (v < 0.5 ? 0 : 0.05 * Math.min(1, w * 3) * (1 - w * 0.9)); return [Math.sin(a) * r, h, Math.cos(a) * r]; }, (u, v) => (v < 0.5 ? 0xffc022 : 0xb8791a));

export class Etoile {
  constructor() {
    this.racine = new THREE.Group(); this.corps = new THREE.Group(); this.racine.add(this.corps); this.ecrase = 0;
    this.corps.add(forme('etoile-corps', (P) => {
      P.add(CORPS, BLEU, { p: [0, 1.38, 0] });
      REGARDS.etoile(P, [[0, 1.38, 0], [1.3, 1.3, 0.52]]);
      for (const [x, y, z] of [[-0.62, 1.6, 0.3], [0.68, 1.66, 0.26], [0.42, 0.72, 0.34], [-0.4, 0.8, 0.36], [0.5, 1.35, 0.4]]) P.add(PETITE, 0xdfe6ff, { p: [x, y, z], s: 0.32, contour: false });
      P.add(COURONNE, null, { p: [0, 2.3, 0], r: [-0.08, 0, 0.06] }).add(boyau(Array.from({ length: 9 }, (_, i) => [Math.sin(i / 8 * PI * 2) * 0.43, 2.32, Math.cos(i / 8 * PI * 2) * 0.43]), [0.055, 0.055], { haut: [0, 1, 0], n: 24, tour: 6 }), 0xffd84a, { contour: false }).add(G.caillou, 0x2f7dff, { p: [0, 2.5, 0.47], s: [0.11, 0.16, 0.07] });
      for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; P.add(G.boule, 0xffcf33, { p: [Math.sin(a) * 0.61, 2.95, Math.cos(a) * 0.61 - 0.04], s: 0.13 }); }
      P.add(boyau([[0, 1.0, 0.5], [0.5, 1.12, 0.42], [0.82, 1.24, 0], [0.45, 1.3, -0.45], [0, 1.32, -0.55], [-0.45, 1.3, -0.45], [-0.82, 1.24, 0], [-0.5, 1.12, 0.42], [0, 1.0, 0.5]], [0.09, 0.13, 0.13, 0.13, 0.13, 0.13, 0.13, 0.13, 0.09], { haut: [0, 1, 0], n: 32, tour: 8 }), CREME)
        .add(boyau([[0, 0.94, 0.56], [0.42, 1.03, 0.52], [0.78, 1.14, 0.16]], [0.06, 0.06, 0.03], { haut: [0, 1, 0], n: 8, tour: 6 }), OR).add(boyau([[0, 0.94, 0.56], [-0.42, 1.03, 0.52], [-0.78, 1.14, 0.16]], [0.06, 0.06, 0.03], { haut: [0, 1, 0], n: 8, tour: 6 }), OR).add(LOSANGE, OR, { p: [0, 0.98, 0.64] });
    }));
    this.cape = forme('etoile-cape', (P) => {
      P.add(drape({ arc: 2.9, y0: 0, y1: -1.15, r0: 0.62, r1: 1.2, sz: 0.85, ondes: 0.08, nb: 4, bas: (u) => 0.12 * Math.cos(u * PI * 6), ext: VIOLET, int: 0x35196e, bord: OR }), null);
      for (const [x, y, z, k] of [[0.12, -0.55, -0.8, 1.4], [-0.35, -0.8, -0.86, 0.75], [0.5, -0.85, -0.82, 0.7], [-0.4, -0.4, -0.68, 0.6]]) P.add(PETITE, 0xffd84a, { p: [x, y, z - 0.04], r: [0.38, Math.atan2(x, -z) * -1, 0.2], s: k, contour: false });
    });
    this.cape.position.set(0, 1.26, -0.02); this.corps.add(this.cape);
    this.mains = [-1, 1].map(() => { const m = forme('etoile-main', (P) => P.add(G.boule, 0xffd83a, { s: 0.25 }).add(ECLAIR, 0xffee5a, { p: [0.16, 0.12, 0], s: 0.8 }).add(ECLAIR, 0xffee5a, { p: [-0.2, 0.06, 0], r: [0, 0, 1.5], s: 0.65 }).add(ECLAIR, 0xffee5a, { p: [0.1, -0.2, 0], r: [0, 0, -2.4], s: 0.6 })); this.corps.add(m); return m; });
    this.marche = 0;
  }

  animer(dt, e) {
    this.marche += (e.allure - this.marche) * Math.min(1, dt * 9); this.ecrase *= Math.exp(-dt * 9);
    const m = this.marche, c = this.corps, s = e.action && e.action !== 'dash' ? SORTS.etoile[e.action] : null;
    const k = s ? Math.min(1, e.tAction / s.impact) * (1 - Math.max(0, (e.tAction - s.impact) / Math.max(0.05, s.duree - s.impact))) : 0;
    c.position.y = 0.28 + Math.sin(e.t * 3.4) * 0.1 + (e.action === 'ulti' ? k * 1.6 : 0);
    c.rotation.set(-0.14 + e.penche.z * 0.32, e.action === 'ulti' ? e.tAction * 14 : 0, -e.penche.x * 0.26);
    c.scale.set(1 + this.ecrase * 0.3, 1 - this.ecrase * 0.35, 1 + this.ecrase * 0.3); if (e.action === 'dash') c.scale.set(0.5, 1.5, 0.5);
    this.cape.rotation.x = 0.1 + m * 0.45 + Math.sin(e.t * 7) * 0.08;
    this.mains.forEach((g, i) => {
      const cote = i ? 1 : -1, actif = e.action === 'direct' ? (i === e.cote ? k : 0) : k, haut = e.action && e.action !== 'direct' ? 1.5 : 0.2;
      g.position.set(cote * (1.05 - actif * 0.5), 1.15 + actif * haut + Math.sin(e.t * 4 + i * 2) * 0.07, 0.5 + actif * 0.7); g.scale.setScalar(1 + actif * 0.6);
    });
  }
}
