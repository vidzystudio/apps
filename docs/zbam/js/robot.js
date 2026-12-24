// Le robot boxeur : modèle et animation. Il regarde vers +Z quand sa rotation vaut 0.
import * as THREE from './lib/three.module.js';
import { SORTS } from './sorts.js';
import { G, forme } from './toon.js';
import { REGARDS } from './regards.js';
import { boyau, tour } from './sculpture.js';

const ACIER = 0xdcd8de, FONCE = 0x4b4a5c, MOYEN = 0x7b798c, OR = 0xffc21a, OR2 = 0xffd84a;
const lisse = (t) => t * t * (3 - 2 * t);
const borne = (v) => Math.min(1, Math.max(0, v));

export const gantRobot = (c) => forme('robot-gant' + c, (P) => P
  .add(G.tete, OR, { p: [0, 0, 0.04], s: [0.66, 0.62, 0.66] })
  .add(boyau([[-c * 0.4, -0.16, -0.36], [-c * 0.56, 0.0, 0.02], [-c * 0.44, 0.12, 0.42]], [0.2, 0.27, 0.16], { n: 10, tour: 14 }), OR2)
  .add(G.boule, OR2, { p: [0, 0, -0.5], s: [0.4, 0.4, 0.26] }));

export class Robot {
  constructor() {
    this.racine = new THREE.Group();
    this.corps = new THREE.Group(); this.racine.add(this.corps);
    this.corps.add(forme('robot-tete', (P) => {
      P.add(G.tete, ACIER, { p: [0, 1.55, 0], s: [0.98, 0.94, 0.96] })
        .add(G.tube, FONCE, { p: [0, 0.66, 0], s: [0.55, 0.3, 0.55] })
        .add(G.boule, MOYEN, { p: [0, 0.5, 0], s: [0.5, 0.36, 0.48] })
        .add(tour([[0, 0.1], [0.2, 0.09], [0.28, 0], [0.26, -0.08], [0, -0.08]], { n: 18 }), FONCE, { p: [0.12, 2.48, -0.05], r: [0, 0, -0.14] })
        .add(G.tube, FONCE, { p: [0.22, 2.76, -0.05], s: [0.095, 0.55, 0.095], r: [0, 0, -0.38] })
        .add(G.boule, OR, { p: [0.37, 3.1, -0.05], s: 0.28 });
      for (const c of [-1, 1]) {
        P.add(tour([[0, 0.34], [0.26, 0.3], [0.44, 0.17], [0.52, 0], [0.5, -0.12], [0, -0.12]], { n: 22 }), MOYEN, { p: [c * 0.92, 1.5, 0], r: [0, 0, -c * Math.PI / 2] })
          .add(G.boule, FONCE, { p: [c * 1.17, 1.5, 0], s: [0.12, 0.24, 0.24], contour: false });
      }
      REGARDS.robot(P, [[0, 1.55, 0], [0.98, 0.94, 0.96]]);
    }));
    this.pieds = [-1, 1].map((c) => {
      const p = forme('robot-pied', (P) => P.add(G.boule, FONCE, { p: [0, 0.02, 0.04], s: [0.27, 0.24, 0.35] }));
      p.position.set(c * 0.3, 0.17, 0); this.racine.add(p); return p;
    });
    this.gants = [-1, 1].map((c) => { const g = gantRobot(c); this.corps.add(g); return g; });
    this.bras = [-1, 1].map(() => {
      const b = forme('robot-bras', (P) => P.add(G.tube, OR, { p: [0, 0, 0.5], s: [0.15, 1, 0.15], r: [Math.PI / 2, 0, 0] }), 0.04);
      this.corps.add(b); return b;
    });
    this.pas = 0; this.ecrase = 0; this.marche = 0; this._v = new THREE.Vector3();
  }

  /** e : { t, allure (0 à 1), action, tAction, cote, penche: {x, z} } */
  animer(dt, e) {
    this.marche += (e.allure - this.marche) * Math.min(1, dt * 12);
    this.pas += dt * 15 * this.marche;
    this.ecrase *= Math.exp(-dt * 9);
    const m = this.marche, dash = e.action === 'dash' ? 1 : 0, c = this.corps;
    c.position.set(0, Math.abs(Math.sin(this.pas)) * 0.16 * m + Math.sin(e.t * 3) * 0.035 * (1 - m), 0);
    c.rotation.set(e.penche.z * 0.2 + dash * 0.5, 0, -e.penche.x * 0.17 + Math.sin(this.pas) * 0.05 * m);
    c.scale.set(1 + this.ecrase * 0.3, 1 - this.ecrase * 0.38, 1 + this.ecrase * 0.3 + dash * 0.25);
    this.pieds.forEach((p, i) => { const ph = this.pas + i * Math.PI; p.position.z = Math.sin(ph) * 0.42 * m; p.position.y = 0.17 + Math.max(0, Math.cos(ph)) * 0.26 * m; });

    this.gants.forEach((g, i) => {
      const cote = i ? 1 : -1; let taille = 1;
      let x = cote * 1.22, y = 1.0 + Math.sin(this.pas + i * 3 + e.t * 3) * 0.06, z = 0.62 + Math.sin(this.pas + i * Math.PI) * 0.2 * m;
      if (e.action === 'direct' || e.action === 'e') {
        const k = e.tAction / SORTS.robot[e.action].duree;
        const sortie = i === e.cote ? (k < 0.22 ? k / 0.22 : k < 0.45 ? 1 : 1 - lisse(borne((k - 0.45) / 0.55))) : 0;
        x += (cote * 0.2 - x) * sortie; y += (1.15 - y) * sortie; z += (3.0 - z) * sortie; taille += 0.42 * sortie;
        if (i !== e.cote) z -= 0.45 * Math.sin(Math.min(1, k) * Math.PI);
      } else if (e.action === 'a' || e.action === 'ulti') {
        const d = SORTS.robot[e.action], monte = lisse(borne(e.tAction / (d.impact * 0.7))), frappe = borne((e.tAction - d.impact * 0.7) / (d.impact * 0.3));
        const fin = lisse(borne((e.tAction - d.impact - 0.06) / (d.duree - d.impact - 0.06))), k = monte * (1 - fin), h = monte * (1 - frappe);
        x += (cote * 0.62 - x) * k; y += (3.1 * h + 0.35 * frappe - y) * k; z += (1.05 - z) * k; taille += 0.5 * k;
        if (!i) c.position.y += Math.sin(borne(e.tAction / d.impact) * Math.PI) * (e.action === 'ulti' ? 5 : 1.5);
      } else if (dash) { x = cote * 0.95; z = 1.05; y = 1.25; }
      g.position.set(x, y, z); g.scale.setScalar(taille); g.rotation.set(0, i === e.cote && e.action ? 0 : cote * -0.12, 0);
      const b = this.bras[i]; b.position.set(cote * 1.08, 1.45, 0); const v = this._v.copy(g.position).sub(b.position);
      b.scale.z = Math.max(0.05, v.length() - 0.5 * taille); b.rotation.set(-Math.atan2(v.y, Math.hypot(v.x, v.z)), Math.atan2(v.x, v.z), 0, 'YXZ');
    });
  }
}
