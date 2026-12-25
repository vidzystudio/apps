// Les tissus et les queues : une chaîne de points simulée dans le monde, avec du poids, de l'inertie, l'air de la course et des rafales de vent.
import * as THREE from './lib/three.module.js';

const V = () => new THREE.Vector3(), { sin, cos, min, max } = Math;
const a = V(), b = V(), d = V(), x = V(), y = V(), z = V(), droite = V(), haut = new THREE.Vector3(0, 1, 0), base = new THREE.Matrix4(), monde = new THREE.Quaternion(), avant = new THREE.Quaternion(), taille = V(), centre = V();

/** Le vent du jeu : il souffle toujours du même côté, en rafales qui traversent la carte. */
export function vent(t, p, sortie) {
  const f = t - p.x * 0.09 - p.z * 0.05, force = 2.6 + 1.5 * sin(f * 0.8) + 1.0 * sin(f * 1.9 + 1.3) + 0.45 * sin(f * 4.3);
  return sortie.set(-force, 0.3 + 0.35 * sin(f * 1.4 + 0.6), -0.45 * force + 0.6 * sin(f * 1.1));
}

export class Chaine {
  /** os : les os à la file, posés dans groupe. axe : 'z' ou 'y', la chaîne part vers le négatif. raide : force qui ramène à la pose, de la racine au bout (0 : tissu libre). */
  constructor(os, groupe, pas, { axe = 'z', poids = 8, air = 3.6, flotte = 1, raide = [0, 0], rayon = 0, phase = 0 } = {}) {
    Object.assign(this, { os, groupe, pas, axe, poids, air, flotte, raide, rayon, phase, n: os.length, t: phase }); const l = () => Array.from({ length: os.length + 1 }, V);
    this.p = l(); this.v = l(); this.cible = l(); this.normale = l(); this.pret = false;
  }

  /** La pose voulue par le geste, lue sur les os. */
  viser() {
    const { os, groupe, cible, axe, pas, n } = this; groupe.updateWorldMatrix(true, false); for (const o of os) { o.updateMatrix(); o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); cible[os.indexOf(o)].setFromMatrixPosition(o.matrixWorld); }
    cible[n].set(0, 0, 0)[axe] = -pas; cible[n].applyMatrix4(os[n - 1].matrixWorld); this.l = cible[0].distanceTo(cible[1]);
  }

  maj(dt, corps) {
    this.viser(); const { p, v, cible, n, normale } = this;
    if (!this.pret || p[0].distanceToSquared(cible[0]) > 16) { for (let i = 0; i <= n; i++) { p[i].copy(cible[i]); v[i].set(0, 0, 0); normale[i].copy(haut); } this.pret = true; }
    dt = min(dt, 0.05); if (dt > 0) { const k = Math.ceil(dt * 100), h = dt / k; x.copy(cible[0]).sub(p[0]).divideScalar(k); this.racine = (this.racine ?? V()).copy(x); this.tire = (this.tire ?? V()).copy(x).divideScalar(h); for (let i = 0; i < k; i++) this.pas_(h, k - 1 - i, corps); }
    this.poser();
  }

  pas_(h, reste, corps) {
    const { p, v, cible, n, l, normale, raide } = this, t = this.t += h; p[0].copy(cible[0]).addScaledVector(this.racine, -reste); v[0].copy(this.tire);
    for (let i = 1; i <= n; i++) {
      const u = i / n; vent(t, p[i], a).sub(v[i]); const s = min(14, a.length()); b.copy(a).multiplyScalar(this.air); b.y -= this.poids;
      // le tissu claque : une vague court de la racine au bout, plus vite et plus fort quand l'air file
      const w = this.flotte * s * (0.35 + u) * 1.9; b.addScaledVector(normale[i], w * (sin(t * (5 + s * 1.25) - i * 0.95 + this.phase) + 0.45 * sin(t * (8.3 + s * 1.9) - i * 1.7)));
      d.copy(p[i]).sub(p[i - 1]).cross(normale[i]).normalize(); b.addScaledVector(d, w * 0.55 * sin(t * (3.7 + s * 0.8) - i * 0.7 + this.phase * 2));
      if (raide[0]) { const k = raide[0] + (raide[1] - raide[0]) * u; b.addScaledVector(d.copy(cible[i]).sub(p[i]), k).addScaledVector(d.copy(v[i]).sub(this.tire), -0.55 * Math.sqrt(k)); }
      z.copy(p[i]); p[i].addScaledVector(v[i], h).addScaledVector(b, h * h); v[i].copy(z); // v garde l'ancienne place jusqu'à la fin du pas
    }
    for (let tour = 0; tour < 5; tour++) {
      for (let i = 1; i <= n; i++) { d.copy(p[i]).sub(p[i - 1]); const L = d.length() || 1e-4, e = (L - l) / L; if (i === 1) p[1].addScaledVector(d, -e); else { p[i].addScaledVector(d, -e * 0.5); p[i - 1].addScaledVector(d, i > 1 ? e * 0.5 : 0); } if (i === 2) p[1].addScaledVector(d, 0); }
      for (let i = 2; i <= n; i++) { d.copy(p[i]).sub(p[i - 2]); const L = d.length() || 1e-4, m = l * 1.72; if (L < m) { const e = ((m - L) / L) * 0.5; p[i].addScaledVector(d, e); if (i > 2) p[i - 2].addScaledVector(d, -e); } } // pas de pli cassé
    }
    for (let i = 1; i <= n; i++) {
      if (this.rayon && p[i].y < corps.y + 3.5) { const X = p[i].x - corps.x, Z = p[i].z - corps.z, r = Math.hypot(X, Z), R = this.rayon * min(1, 0.55 + i * 0.12); if (r < R && r > 1e-4) { p[i].x += (X / r) * (R - r); p[i].z += (Z / r) * (R - r); } } // il glisse autour du corps
      if (p[i].y < corps.y + 0.12) p[i].y = corps.y + 0.12;
      z.copy(v[i]); v[i].copy(p[i]).sub(z).divideScalar(h); const s = v[i].length(); if (s > 40) v[i].multiplyScalar(40 / s);
    }
  }

  /** Tourne les os pour qu'ils suivent les points. La largeur du tissu reste à plat, avec une légère vrille. */
  poser() {
    const { os, groupe, p, n, axe, normale } = this; groupe.matrixWorld.decompose(centre, monde, taille); droite.set(1, 0, 0).applyQuaternion(monde); avant.copy(monde); x.copy(droite);
    for (let i = 0; i < n; i++) {
      d.copy(p[i + 1]).sub(p[i]).normalize(); y.crossVectors(haut, d); if (y.dot(droite) < 0) y.negate(); a.copy(droite).multiplyScalar(0.4).add(y); x.lerp(a.normalize(), i ? 0.35 : 1);
      if (this.flotte && !this.raide[0]) x.addScaledVector(haut, 0.16 * sin(this.t * 4.1 - i * 0.55 + this.phase)); x.addScaledVector(d, -x.dot(d)); if (x.lengthSq() < 1e-5) x.copy(droite); x.normalize();
      if (axe === 'z') { z.copy(d).negate(); y.crossVectors(z, x); normale[i + 1].copy(y); base.makeBasis(x, y, z); } else { y.copy(d).negate(); z.crossVectors(x, y); normale[i + 1].copy(z); base.makeBasis(x, y, z); }
      monde.setFromRotationMatrix(base); os[i].quaternion.copy(avant).invert().multiply(monde); avant.copy(monde);
    }
  }
}
