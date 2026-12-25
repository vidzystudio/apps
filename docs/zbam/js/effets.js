// Effets lumineux, particules et secousses de caméra.
import * as THREE from './lib/three.module.js';

function toile(dessin, t = 256) {
  const c = document.createElement('canvas'); c.width = c.height = t;
  const x = c.getContext('2d'); x.translate(t / 2, t / 2); dessin(x, t / 2);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}
const etoile = (x, n, r1, r2, c) => {
  x.fillStyle = c; x.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = (i / n) * Math.PI, r = i % 2 ? r2 : r1 * (i % 4 ? 0.78 : 1); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  x.fill();
};
const lueur = (x, r, c) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, c + 'cc'); g.addColorStop(1, c + '00'); x.fillStyle = g; x.fillRect(-r, -r, 2 * r, 2 * r); };

// Un ruban d'énergie en croissant : trois aplats l'un sur l'autre, avec des flammèches qui traînent à l'intérieur
const LAMES = [[1.02, 0.42, 0.2, 0], [0.985, 0.25, 0.13, 0.08], [0.955, 0.08, 0.02, 0.2]].map(([dehors, epais, dents, retrait]) => {
  const N = 90, pos = [], idx = []; for (let i = 0; i <= N; i++) { const u = i / N, t = Math.min(1, Math.max(0, (u - retrait * 0.6) / (1 - retrait))), corps = Math.sin(Math.PI * t ** 1.25) ** 0.85 || 0, dent = ((((u + 0.12 * Math.sin(u * 9)) * 3.4) % 1) ** 2.4) * Math.sin(Math.PI * t), a = -Math.PI / 2 - 1.35 + u * 2.7, R = dehors - 0.05 * Math.abs(u - 0.5), I = R - Math.max(0, corps * epais * 0.72 + dent * dents); pos.push(Math.cos(a) * R, Math.sin(a) * R, 0, Math.cos(a) * I, Math.sin(a) * I, 0); if (i < N) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
});
const FEUILLE = { transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false };

export class Effets {
  constructor(scene) {
    this.scene = scene; this.vivants = []; this.secousse = 0;
    this.texChoc = toile((x, r) => { lueur(x, r, '#ffc21a'); etoile(x, 9, r * 0.92, r * 0.4, '#ffd21f'); etoile(x, 9, r * 0.66, r * 0.3, '#ffffff'); });
    this.texTrainee = toile((x, r) => { // la pointe est vers le haut de l'image
      const g = x.createLinearGradient(0, -r, 0, r); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.35, '#ffd21fee'); g.addColorStop(1, '#ff8a2a00');
      x.fillStyle = g; x.beginPath(); x.moveTo(-r * 0.62, -r * 0.55); x.quadraticCurveTo(0, -r * 1.35, r * 0.62, -r * 0.55); x.lineTo(r * 0.12, r); x.lineTo(-r * 0.12, r); x.fill();
    });
    this.texFissure = toile((x, r) => {
      lueur(x, r * 0.8, '#ffb01f');
      for (const [c, l] of [['#ffd21f', 15], ['#3b2436', 7]]) {
        x.strokeStyle = c; x.lineJoin = 'bevel';
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2 + 0.2; x.lineWidth = l; x.beginPath(); x.moveTo(0, 0);
          for (let k = 1; k <= 4; k++) { const b = a + (k % 2 ? 0.16 : -0.13), d = r * (0.6 + 0.35 * ((i * 7) % 5) / 5) * k / 4; x.lineTo(Math.cos(b) * d, Math.sin(b) * d); }
          x.stroke();
        }
      }
    }, 512);
    this.plan = new THREE.PlaneGeometry(1, 1);
    this.anneau = new THREE.RingGeometry(0.86, 1, 64); this.disque = new THREE.RingGeometry(0.55, 0.9, 64);
    // Dans le plan, l'avant du perso (+Z) est vers -Y
    this.arcLarge = new THREE.RingGeometry(0.5, 1, 32, 1, -Math.PI / 2 - 1.1, 2.2); this.arcFin = new THREE.RingGeometry(0.82, 1, 32, 1, -Math.PI / 2 - 0.95, 1.9); this.arcTour = new THREE.RingGeometry(0.72, 1, 40, 1, 0, 5);
    this.plein = new THREE.CircleGeometry(1, 48);
    this.eclair = new THREE.PointLight(0xffc83a, 0, 14, 1.2); scene.add(this.eclair);

    this.max = 420; this.grains = [];
    this.amas = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ fog: false, color: new THREE.Color(1.3, 1.3, 1.3) }), this.max);
    this.amas.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.amas.frustumCulled = false; this.amas.count = 0;
    this.amas.setColorAt(0, new THREE.Color(1, 1, 1)); scene.add(this.amas);
    this._m = new THREE.Matrix4(); this._c = new THREE.Color(); this._q = new THREE.Quaternion(); this._e = new THREE.Vector3(); this._z = new THREE.Vector3(0, 0, 1); this._d = new THREE.Vector3();
  }

  ajouter(mesh, duree, maj) { this.temoin?.('effet', { mesh, duree, maj }); mesh.renderOrder = 5; mesh.traverse((o) => { const m = o.material; if ((m?.isMeshBasicMaterial || m?.isSpriteMaterial) && !m.userData.vif) { m.userData.vif = true; m.color.multiplyScalar(1.3); } }); // plus clair que blanc : ça rayonne
    this.scene.add(mesh); this.vivants.push({ mesh, duree, t: 0, maj }); maj(mesh, 0); return mesh; }

  choc(p, taille = 2.6) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.texChoc, ...FEUILLE, depthTest: false }));
    s.position.set(p.x, p.y, p.z); s.material.rotation = Math.random() * 6;
    this.ajouter(s, 0.2, (m, k) => { m.scale.setScalar(taille * (0.55 + 0.6 * Math.sqrt(k))); m.material.opacity = k < 0.45 ? 1 : 1 - (k - 0.45) / 0.55; });
    this.eclat(p, 26);
  }

  /** Cercle au sol qui prévient d'une attaque : il se remplit jusqu'à l'impact. */
  cible(p, r, duree, couleur, fixe = false) {
    const f = (geo, o) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: couleur, opacity: o, ...FEUILLE })); m.rotation.x = -Math.PI / 2; return m; };
    this.ajouter(f(this.anneau, 0.95), duree, (m) => { m.position.set(p.x, 0.1, p.z); m.scale.setScalar(r); });
    this.ajouter(f(this.plein, 0.3), duree, (m, k) => { m.position.set(p.x, 0.08, p.z); m.scale.setScalar(fixe ? r : Math.max(0.01, r * k)); });
  }
  lueur(p, c) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.texChoc, color: c, ...FEUILLE })); s.position.set(p.x, p.y, p.z);
    this.ajouter(s, 0.1, (m, k) => { m.scale.setScalar(1.5 * (1 - k * 0.4)); m.material.opacity = 1 - k; });
  }
  foudre(a, b) {
    const n = 9, dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
    const pts = Array.from({ length: n + 1 }, (_, i) => { const d = i % n ? (Math.random() - 0.5) * 1.1 : 0; return [a.x + (dx * i) / n - (dz / l) * d, a.z + (dz * i) / n + (dx / l) * d]; });
    for (const [c, e, y] of [[0xffd21f, 0.26, 1.3], [0xffffff, 0.1, 1.36]]) {
      const pos = [];
      for (let i = 0; i < n; i++) { const [x1, z1] = pts[i], [x2, z2] = pts[i + 1], nx = (-(z2 - z1) / l) * n * e, nz = ((x2 - x1) / l) * n * e; pos.push(x1 - nx, y, z1 - nz, x1 + nx, y, z1 + nz, x2 + nx, y, z2 + nz, x1 - nx, y, z1 - nz, x2 + nx, y, z2 + nz, x2 - nx, y, z2 - nz); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, ...FEUILLE })); m.userData.jeter = true; this.ajouter(m, 0.24, (o, k) => { o.material.opacity = 1 - k * k; });
    }
    this.eclat({ x: b.x, y: 1, z: b.z }, 24);
  }
  comete(p, duree, couleur = 0xffe04a, taille = 1.15) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(taille, 1), new THREE.MeshBasicMaterial({ color: couleur, fog: false })); m.userData.jeter = true;
    this.ajouter(m, duree, (o, k) => {
      const h = (1 - k) * 26; o.position.set(p.x + h * 0.45, 1 + h, p.z - h * 0.35); if (k < 0.02) return;
      for (let i = 0; i < 2; i++) this.grain(o.position.x + (Math.random() - 0.5), o.position.y + 0.6, o.position.z + (Math.random() - 0.5), 1, 2, 0, 0.55, 0.35, i ? 0xff8a2a : 0xffffff);
    });
  }
  eclatsCouleur(p, c) { for (let i = 0; i < 22; i++) { const a = Math.random() * 6.28, v = 4 + Math.random() * 9; this.grain(p.x, 1.2, p.z, Math.cos(a) * v, 6 + Math.random() * 8, Math.sin(a) * v, 0.14 + Math.random() * 0.16, 0.7 + Math.random() * 0.3, i % 3 ? c : 0xffffff, 1.2, 26); } }
  vider() { for (const e of this.vivants) this.scene.remove(e.mesh); this.vivants = []; this.grains = []; this.secousse = 0; }

  eclat(p, force) { this.eclair.position.set(p.x, p.y + 1.2, p.z); this.eclair.intensity = force; }

  trainee(p, angle, longueur = 3.4) {
    const m = new THREE.Mesh(this.plan, new THREE.MeshBasicMaterial({ map: this.texTrainee, ...FEUILLE }));
    m.rotation.set(-Math.PI / 2, 0, angle + Math.PI, 'YXZ'); m.position.set(p.x, 1.15, p.z);
    this.ajouter(m, 0.2, (o, k) => { o.scale.set(1.9 * (1 - k * 0.5), longueur, 1); o.material.opacity = 1 - k * k; });
  }

  /** Trace d'une arme qui balaie l'air. angle : où elle regarde. */
  arc(p, angle, r, couleur, tour = false) {
    const c = new THREE.Color(couleur), h = {}; c.getHSL(h); const vif = new THREE.Color().setHSL(h.h, Math.max(h.s, 0.9), Math.min(0.58, Math.max(0.5, h.l))), clair = h.h > 0.02 && h.h < 0.16 ? 0xffe34a : new THREE.Color().setHSL((h.h + 0.02) % 1, 1, 0.8), g = new THREE.Group(), n = LAMES[0].index.count;
    LAMES.forEach((geo, i) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', geo.attributes.position); q.setIndex(geo.index); const m = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ color: [vif, clair, 0xfffcd0][i], ...FEUILLE })); m.position.z = i * 0.02; m.renderOrder = 5 + i; m.frustumCulled = false; g.add(m); });
    g.rotation.set(-Math.PI / 2 + 0.12, 0, angle, 'YXZ'); g.position.set(p.x, 1.25, p.z); if (tour) g.scale.setScalar(r);
    return this.ajouter(g, tour ? 0.3 : 0.26, (x, k) => { const t = Math.min(1, k / 0.45), f = Math.max(0, (k - 0.5) / 0.5), a = Math.floor((n * f * f) / 6) * 6, b = Math.ceil((n * (1 - (1 - t) ** 2)) / 6) * 6; x.scale.setScalar(r * (0.96 + 0.1 * k)); if (tour) x.rotation.z = angle - k * 6; for (const m of x.children) m.geometry.setDrawRange(a, Math.max(0, b - a)); });
  }
  arcAncien(p, angle, r, couleur, tour = false) {
    for (const [geo, c, h, o] of [[tour ? this.arcTour : this.arcLarge, couleur, 1.05, 0.75], [tour ? this.arcTour : this.arcFin, 0xffffff, 1.12, 0.95]]) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c, ...FEUILLE })); m.rotation.set(-Math.PI / 2, 0, angle, 'YXZ'); m.position.set(p.x, h, p.z);
      this.ajouter(m, 0.2, (x, k) => { x.rotation.z = angle + (tour ? -k * 5 : 0.5 - k); x.scale.setScalar(r * (0.85 + 0.2 * k)); x.material.opacity = o * (1 - k * k); });
    }
  }

  onde(p, rayon, fissure = false, couleur = null) {
    const sol = (geo, c, y) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c, ...FEUILLE })); m.rotation.x = -Math.PI / 2; m.position.set(p.x, y, p.z); return m; };
    const vite = (k) => 1 - (1 - k) ** 3;
    this.ajouter(sol(this.disque, couleur ?? 0xffa51f, 0.09), 0.5, (m, k) => { m.scale.setScalar(rayon * vite(k) + 0.01); m.material.opacity = 0.6 * (1 - k); });
    this.ajouter(sol(this.anneau, couleur ?? 0xffe45c, 0.12), 0.42, (m, k) => { m.scale.setScalar(rayon * vite(k) + 0.01); m.material.opacity = 1 - k ** 3; });
    this.ajouter(sol(this.anneau, 0xffffff, 0.15), 0.32, (m, k) => { m.scale.setScalar(rayon * 0.7 * vite(k) + 0.01); m.material.opacity = 1 - k; });
    if (fissure) {
      const f = new THREE.Mesh(this.plan, new THREE.MeshBasicMaterial({ map: this.texFissure, ...FEUILLE }));
      f.rotation.set(-Math.PI / 2, 0, Math.random() * 6); f.position.set(p.x, 0.05, p.z); f.scale.setScalar(rayon * 1.25);
      this.ajouter(f, 2.6, (m, k) => { m.material.opacity = Math.min(1, (1 - k) * 2); }); f.renderOrder = 1;
    }
    this.eclat({ x: p.x, y: 1, z: p.z }, 90);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2, x = Math.cos(a), z = Math.sin(a);
      this.grain(p.x + x * 1.4, 0.2, p.z + z * 1.4, x * 13, 2 + Math.random() * 3, z * 13, 0.32 + Math.random() * 0.25, 0.5, 0xfff3dc, 5, 4);
      if (i % 2) this.grain(p.x + x, 0.3, p.z + z, x * 5, 9 + Math.random() * 6, z * 5, 0.16 + Math.random() * 0.14, 0.75, i % 4 > 2 ? 0x9c6283 : 0x86c943, 0, 30);
    }
  }

  grain(x, y, z, vx, vy, vz, taille, vie, couleur, frein = 3, poids = 0, etire = 0) { this.temoin?.('grain', [x, y, z, vx, vy, vz, taille, vie, couleur, frein, poids, etire]);
    if (this.grains.length < this.max) this.grains.push({ x, y, z, vx, vy, vz, taille, vie, reste: vie, couleur, frein, poids, etire });
  }
  poussiere(p, n = 2, force = 1) {
    for (let i = 0; i < n; i++) this.grain(p.x + (Math.random() - 0.5) * 0.6, 0.18, p.z + (Math.random() - 0.5) * 0.6,
      (Math.random() - 0.5) * 3 * force, 0.8 + Math.random() * force, (Math.random() - 0.5) * 3 * force, 0.14 + Math.random() * 0.16, 0.4 + Math.random() * 0.2, 0xfff1dc);
  }
  etincelles(p, dx, dz, n = 10) {
    for (let i = 0; i < n; i++) {
      const a = Math.atan2(dz, dx) + (Math.random() - 0.5) * 1.9, v = 9 + Math.random() * 13;
      this.grain(p.x, p.y, p.z, Math.cos(a) * v, (Math.random() - 0.2) * 9, Math.sin(a) * v, 0.09 + Math.random() * 0.06, 0.3 + Math.random() * 0.15, i % 3 ? 0xffd21f : 0xffffff, 5, 12, 0.055);
    }
  }
  secouer(v) { this.secousse = Math.min(1, Math.max(this.secousse, v)); }

  maj(dt) {
    this.secousse = Math.max(0, this.secousse - dt * 3.2);
    this.eclair.intensity *= Math.exp(-dt * 14);
    this.vivants = this.vivants.filter((e) => {
      e.t += dt; const k = e.t / e.duree;
      if (k >= 1) { this.scene.remove(e.mesh); e.mesh.traverse((o) => o.material?.dispose()); if (e.mesh.userData.jeter) e.mesh.geometry.dispose(); return false; }
      e.maj(e.mesh, k); return true;
    });
    this.grains = this.grains.filter((g) => (g.reste -= dt) > 0);
    this.grains.forEach((g, i) => {
      const f = Math.exp(-g.frein * dt); g.vx *= f; g.vz *= f; g.vy = (g.vy - g.poids * dt);
      g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt;
      const s = g.taille * Math.min(1, (g.reste / g.vie) * 1.8), v = Math.hypot(g.vx, g.vy, g.vz);
      if (g.etire && v > 0.1) this._q.setFromUnitVectors(this._z, this._d.set(g.vx / v, g.vy / v, g.vz / v)); else this._q.identity();
      this._m.compose(this._d.set(g.x, g.y, g.z), this._q, this._e.set(s, s, s * (1 + v * g.etire * 6)));
      this.amas.setMatrixAt(i, this._m); this.amas.setColorAt(i, this._c.set(g.couleur));
    });
    this.amas.count = this.grains.length; this.amas.instanceMatrix.needsUpdate = true; this.amas.instanceColor.needsUpdate = true;
  }
}
