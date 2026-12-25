// Le vent qu'on voit : de fins traits blancs qui filent en vague ou en boucle, et des feuilles qui volent.
import * as THREE from './lib/three.module.js';
import { vent } from './tissu.js';

const N = 34, TRAITS = 7, FEUILLES = 16, { sin, cos, PI, min, max } = Math, w = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), P = new THREE.Vector3();
const hasard = (a, b) => a + Math.random() * (b - a);

export class Brise {
  constructor(scene, teintes = [0x8fd14a, 0xd6ec5a, 0xffffff]) {
    this.g = new THREE.Group(); scene.add(this.g); this.t = 0;
    const idx = []; for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    this.traits = Array.from({ length: TRAITS }, (_, i) => {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); g.setIndex(idx);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.frustumCulled = false; m.renderOrder = 4; m.visible = false; this.g.add(m); return { m, reste: -i * 0.55, vie: 0 };
    });
    const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.2, 0.09, 0.02, 0, -0.09, 0.02, 0, 0, 0, -0.2], 3)); f.setIndex([0, 1, 2, 2, 1, 3]);
    this.feuilles = new THREE.InstancedMesh(f, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false }), FEUILLES); this.feuilles.frustumCulled = false; this.g.add(this.feuilles);
    this.l = Array.from({ length: FEUILLES }, (_, i) => { this.feuilles.setColorAt(i, new THREE.Color(teintes[i % teintes.length])); return { p: new THREE.Vector3(1e3, 0, 0), a: hasard(0, 6), s: hasard(0.8, 1.35), h: hasard(0.4, 3.4) }; });
  }

  /** Le trait suit une vague ; un sur trois fait une boucle, comme dans les dessins animés. u : 0 au début, 1 à la fin. */
  chemin(o, u, sortie) {
    const x = u * o.long; let dx = x, dy = sin(u * 5 + o.phase) * 0.32; if (o.boucle) { const k = min(1, max(0, (u - 0.5) / 0.24)), a = k * 2 * PI; dx += sin(a) * 0.75 - k * 1.1; dy += (1 - cos(a)) * 0.72; }
    return sortie.set(o.x - dx * o.c, o.y + dy, o.z - dx * o.s + sin(u * 3.4 + o.phase) * 0.35);
  }

  maj(dt, cible) {
    const t = this.t += dt;
    for (const o of this.traits) {
      if (o.reste <= 0) { o.reste -= dt; o.m.visible = false; if (o.reste > -(o.pause ?? 0.1) && o.vie) continue; vent(t, cible, w); const a = Math.atan2(-w.z, -w.x); Object.assign(o, { x: cible.x + hasard(-7, 13), y: hasard(0.8, 3.6), z: cible.z + hasard(-9, 7), c: cos(a), s: sin(a), long: hasard(6, 10), phase: hasard(0, 6), boucle: Math.random() < 0.34, vie: hasard(0.9, 1.35), pause: hasard(0.15, 1.1) }); o.reste = o.vie; }
      o.reste -= dt; const k = 1 - max(0, o.reste) / o.vie, tete = min(1, k * 1.45), queue = max(0, k * 1.45 - 0.45), A = o.m.geometry.attributes.position; o.m.visible = true; o.m.material.opacity = 0.8 * min(1, k * 8) * min(1, (1 - k) * 5);
      for (let i = 0; i < N; i++) { const q = i / (N - 1), e = 0.052 * sin(PI * q) ** 0.8; this.chemin(o, queue + (tete - queue) * q, P); A.setXYZ(i * 2, P.x, P.y + e, P.z + e * 0.5); A.setXYZ(i * 2 + 1, P.x, P.y - e, P.z - e * 0.5); } A.needsUpdate = true;
    }
    this.l.forEach((o, i) => {
      if (o.p.x - cible.x < -17 || Math.abs(o.p.z - cible.z) > 15 || o.p.x - cible.x > 20) { const debut = o.p.x === 1e3; o.p.set(cible.x + (debut ? hasard(-15, 16) : hasard(14, 19)), o.h, cible.z + hasard(-12, 10)); }
      vent(t, o.p, w); o.p.x += w.x * 1.25 * dt; o.p.z += w.z * 1.25 * dt; o.p.y = o.h + sin(t * 1.3 + o.a) * 0.5 + sin(t * 3.1 + o.a * 2) * 0.16; o.a += dt * 0.2;
      E.set(sin(t * 3.4 + o.a * 5) * 1.1, t * 1.6 + o.a * 3, cos(t * 2.7 + o.a * 4) * 1.2); this.feuilles.setMatrixAt(i, M.compose(o.p, Q.setFromEuler(E), S.setScalar(o.s)));
    });
    this.feuilles.instanceMatrix.needsUpdate = true;
  }

  retirer() { this.g.removeFromParent(); this.g.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); }
}
