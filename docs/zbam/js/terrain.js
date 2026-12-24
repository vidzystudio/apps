// L'archipel : des cases hexagonales de terre qui peuvent trembler, tomber et repousser.
import * as THREE from './lib/three.module.js';
import { TERRAIN as T } from './reglages.js';
import { G, Pieces, forme, hasard, matiereContour, matierePieces, peinte, toon } from './toon.js';

const R3 = Math.sqrt(3), S = T.hex, TAILLE = T.taille, VOISINS = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
const FALAISE = peinte(toon({ vertexColors: true }), 'falaise');
export class Terrain {
  constructor(graine, map) {
    this.map = map; this.alea = hasard(graine); this.groupe = new THREE.Group();
    this.cases = []; this.table = new Map(); this.obstacles = []; this.passages = []; this.t = 0;
    const plan = map.plan(this.alea, map.ambiances); this.iles = plan.iles; this.ponts = plan.ponts; this.liens = plan.passages ?? [];
    this.lacs = map.glace ? this.iles.filter((o) => o.lac) : [];
    this.semer(); this.dessiner(); this.decorer();
  }

  semer() {
    const n = Math.ceil(TAILLE / 2 / S);
    for (let r = -n; r <= n; r++) for (let q = -n * 2; q <= n * 2; q++) {
      const x = S * R3 * (q + r / 2), z = S * 1.5 * r; let ile = -1, pont = false;
      if (Math.hypot(x, z) > TAILLE / 2 - 2) continue;
      this.iles.forEach((o, i) => { const a = Math.atan2(z - o.z, x - o.x); if (Math.hypot(x - o.x, z - o.z) < o.r * (1 + 0.1 * Math.sin(3 * a + i) + 0.05 * Math.sin(5 * a + i * 2))) ile = i; });
      if (ile < 0) for (const [a, b] of this.ponts) if (distanceSegment(x, z, a, b) < T.pont) { ile = this.iles.indexOf(b); pont = true; break; }
      if (ile < 0) continue;
      const c = { q, r, x, z, ile, pont, etat: 'sol', y: 0, vy: 0, t: 0, condamnee: false, retour: 0, i: this.cases.length, h: 0.6 + this.alea() * 0.75, decors: [] };
      this.cases.push(c); this.table.set(q * 1000 + r, c);
    }
    for (const c of this.cases) c.voisins = VOISINS.map(([q, r]) => this.table.get((c.q + q) * 1000 + c.r + r) ?? null);
  }

  // ---------- Questions sur le sol ----------
  caseEn(x, z) {
    const r = z / (1.5 * S), q = x / (R3 * S) - r / 2, rs = Math.round(-q - r); let rq = Math.round(q), rr = Math.round(r);
    const dq = Math.abs(rq - q), dr = Math.abs(rr - r), ds = Math.abs(rs + q + r);
    if (dq > dr && dq > ds) rq = -rr - rs; else if (dr > ds) rr = -rq - rs;
    return this.table.get(rq * 1000 + rr) ?? null;
  }
  solide(x, z) { const c = this.caseEn(x, z); return !!c && (c.etat === 'sol' || c.etat === 'alerte'); }
  sur(x, z, m) { return this.solide(x, z) && (!m || (this.solide(x + m, z) && this.solide(x - m, z) && this.solide(x, z + m) && this.solide(x, z - m))); }

  /** Vrai sur la glace, où l'on patine. */
  glisse(p) { return this.lacs.some((o) => Math.hypot(p.x - o.x, p.z - o.z) < o.lac * 0.96); }
  /** Le trampoline ou le portail sous ce point, s'il marche encore. */
  passage(p) { return this.passages.find((q) => q.actif && Math.hypot(p.x - q.x, p.z - q.z) < 1.25) ?? null; }

  /** Vrai si on peut aller tout droit d'un point à l'autre sans passer au-dessus du vide. */
  libre(a, b) {
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1, n = Math.ceil(d / 1.1), nx = (-dz / d) * 0.6, nz = (dx / d) * 0.6;
    for (let i = 1; i <= n; i++) { const k = i / n, x = a.x + dx * k, z = a.z + dz * k; if (!this.solide(x + nx, z + nz) || !this.solide(x - nx, z - nz)) return false; }
    return true;
  }
  /** Prochain point à rejoindre pour aller vers b (recherche A*). */
  chemin(a, b) {
    const d = this.caseEn(a.x, a.z), f = this.caseEn(b.x, b.z); if (!d || !f || d === f) return b;
    const cout = new Map([[d, 0]]), venu = new Map(), file = [[0, d]], vus = new Set();
    while (file.length) {
      let m = 0; for (let i = 1; i < file.length; i++) if (file[i][0] < file[m][0]) m = i;
      const c = file.splice(m, 1)[0][1]; if (vus.has(c)) continue; vus.add(c);
      if (c === f) { let x = c, premier = c; while (x !== d) { if (this.libre(a, x)) return x; premier = x; x = venu.get(x); } return premier; }
      for (const v of c.voisins) if (v?.etat === 'sol') {
        const g = cout.get(c) + 1 + (v.voisins.includes(null) ? 0.35 : 0);
        if (g < (cout.get(v) ?? 1e9)) { cout.set(v, g); venu.set(v, c); file.push([g + Math.hypot(v.x - f.x, v.z - f.z) / (S * R3), v]); }
      }
    }
    return b;
  }

  /** Repousse un cercle hors des obstacles et renvoie le dernier contact. */
  sortirDesObstacles(p, rayon) {
    let contact = null;
    for (const o of this.obstacles) {
      if (o.mort) continue; const dx = p.x - o.x, dz = p.z - o.z, m = o.r + rayon; if (dx > m || dx < -m || dz > m || dz < -m) continue;
      const d = Math.hypot(dx, dz) || 0.001; if (d < m) { p.x = o.x + (dx / d) * m; p.z = o.z + (dz / d) * m; contact = { x: dx / d, z: dz / d }; }
    }
    return contact;
  }

  // ---------- Effondrement ----------
  /** Fait trembler une case puis la laisse tomber. Si retour > 0, elle repousse après ce temps. */
  effondrer(c, delai, retour = 0) { if (c.etat !== 'sol') { if (!retour) c.retour = 0; return; } c.etat = 'alerte'; c.t = delai; c.retour = retour; }
  condamner(filtre) { for (const c of this.cases) { const v = c.etat === 'sol' && filtre(c); if (v !== c.condamnee) { c.condamnee = v; this.teinter(c); } } }

  placer(c) {
    const M = this._m, k = c.etat === 'alerte' ? 0.05 : 0, x = c.x + Math.sin(this.t * 60 + c.i) * k, z = c.z + Math.cos(this.t * 53 + c.i) * k, y = c.etat === 'vide' ? -300 : c.y;
    this.dessus.setMatrixAt(c.i, M.makeTranslation(x, y, z)); this.cotes.setMatrixAt(c.i, M.makeScale(1, c.h, 1).setPosition(x, y, z));
    if (c.kit) for (const m of c.kit.mailles) m.setMatrixAt(c.kit.i, M.makeRotationY(c.i).setPosition(x, y, z));
    for (const d of c.decors) { d.groupe.position.y = y; d.groupe.visible = c.etat !== 'vide'; }
    this.sale = true;
  }
  teinter(c) {
    const C = this._c;
    if (c.etat === 'alerte') { const k = 0.5 + 0.5 * Math.sin(this.t * 16); C.setRGB(1.25, 0.42 + k * 0.4, 0.36 + k * 0.25); } else if (c.condamnee) C.setRGB(1.08, 0.74, 0.7); else C.setRGB(1, 1, 1);
    this.dessus.setColorAt(c.i, C); this.teinte = true;
  }
  maj(dt, quandTombe) {
    this.t += dt; this.nuages.rotation.y = this.t * 0.005;
    for (const q of this.passages) { const ok = (o) => o.c.etat === 'sol'; q.actif = ok(q) && ok(q.vers); q.m.visible = q.actif; if (q.tourne) q.tourne.rotation.z = this.t * 2.6; q.choc = Math.max(0, q.choc - dt * 2.5); const k = q.choc * Math.sin(this.t * 34) * 0.3; q.m.scale.set(1 + k * 0.5, 1 - k, 1 + k * 0.5); }
    for (const c of this.cases) {
      if (c.etat === 'sol') continue;
      if (c.etat === 'alerte') {
        c.t -= dt; if (c.t <= 0) { c.etat = 'chute'; c.vy = 1; quandTombe(c); if (!c.retour) for (const d of c.decors) d.o.mort = true; }
        this.teinter(c); this.placer(c);
      } else if (c.etat === 'chute') { c.vy -= 30 * dt; c.y += c.vy * dt; if (c.y < -40) { c.etat = 'vide'; c.t = c.retour; } this.placer(c); }
      else if (c.etat === 'vide') { if (c.retour > 0 && (c.t -= dt) <= 0) { c.etat = 'remonte'; c.y = -14; } }
      else { c.y += (0.06 - c.y) * Math.min(1, dt * 7); if (c.y > -0.05) { c.y = 0; c.etat = 'sol'; } this.teinter(c); this.placer(c); }
    }
    this.envoyer();
  }
  /** Envoie à la carte graphique les cases qui ont changé. */
  envoyer() {
    if (this.sale) { this.sale = false; for (const m of [this.dessus, this.cotes, ...this.kits.flat()]) m.instanceMatrix.needsUpdate = true; }
    if (this.teinte) { this.teinte = false; this.dessus.instanceColor.needsUpdate = true; }
  }

  // ---------- Construction ----------
  dessiner() {
    const n = this.cases.length, pos = [], nor = []; this._m = new THREE.Matrix4(); this._c = new THREE.Color();
    const coin = (i, r) => [Math.sin((i / 6) * Math.PI * 2) * r, Math.cos((i / 6) * Math.PI * 2) * r];
    for (let i = 0; i < 6; i++) { const a = coin(i, S * 1.012), b = coin(i + 1, S * 1.012); pos.push(0, 0, 0, a[0], 0, a[1], b[0], 0, b[1]); nor.push(0, 1, 0, 0, 1, 0, 0, 1, 0); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    g.setAttribute('centre', new THREE.InstancedBufferAttribute(new Float32Array(this.cases.flatMap((c) => [c.x, c.z])), 2));
    this.texture = this.peindre();
    const mat = toon({ map: this.texture }); // la texture suit la case, même quand elle tombe
    peinte(mat, 'sol', (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 centre;')
        .replace('#include <uv_vertex>', `#include <uv_vertex>\nvec2 sol = (centre + position.xz) / ${TAILLE.toFixed(1)};\nvMapUv = vec2(sol.x + 0.5, 0.5 - sol.y);`);
    });
    this.dessus = new THREE.InstancedMesh(g, mat, n); this.dessus.receiveShadow = true;

    const P = new Pieces(), K = this.map.cotes, etages = [[-0.14, 1, K[0]], [-0.45, 1.01, K[1]], [-2.2, 0.97, K[2]], [-4.6, 0.86, K[3]], [-7.5, 0.6, K[4]], [-10, 0.12, 0]];
    for (let e = 0; e < etages.length - 1; e++) {
      const p = [], [y1, k1, coul] = etages[e], [y2, k2] = etages[e + 1];
      for (let i = 0; i < 6; i++) { const a = coin(i, S * k1), b = coin(i + 1, S * k1), c = coin(i, S * k2), d = coin(i + 1, S * k2); p.push(a[0], y1, a[1], c[0], y2, c[1], b[0], y1, b[1], b[0], y1, b[1], c[0], y2, c[1], d[0], y2, d[1]); }
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.computeVertexNormals(); P.add(q, coul, { contour: false });
    }
    this.cotes = new THREE.InstancedMesh(P.fin().children[0].geometry, FALAISE, n);

    const N = 300, boule = new THREE.IcosahedronGeometry(1, 2), tons = this.map.nuages; boule.setAttribute('normal', boule.attributes.position.clone());
    this.nuages = new THREE.InstancedMesh(boule, peinte(toon({ color: 0xffffff }), 'fond'), N);
    for (let i = 0; i < N; i++) {
      const a = this.alea() * 6.28, d = Math.sqrt(this.alea()) * 150, s = 7 + this.alea() * 11;
      this.nuages.setMatrixAt(i, this._m.makeScale(s * 1.35, s * 0.72, s).setPosition(Math.cos(a) * d, -25 - this.alea() * 9, Math.sin(a) * d)); this.nuages.setColorAt(i, this._c.set(tons[i % 4]));
    }
    for (const m of [this.dessus, this.cotes, this.nuages]) { m.frustumCulled = false; this.groupe.add(m); }
  }

  peindre() {
    const P = 4096, c = document.createElement('canvas'); c.width = c.height = P;
    const x = c.getContext('2d'), m = (v) => (v / TAILLE + 0.5) * P, u = P / TAILLE, al = this.alea;
    const tache = (px, pz, r, coul, ov = 1) => { x.fillStyle = coul; x.beginPath(); for (let i = 0; i <= 26; i++) { const a = (i / 26) * 6.2832, d = r * (1 + 0.13 * Math.sin(a * 3 + px) + 0.08 * Math.sin(a * 5 + pz)); x.lineTo(m(px + Math.cos(a) * d), m(pz + Math.sin(a) * d * ov)); } x.fill(); };
    x.fillStyle = this.iles[0].amb.sol[0]; x.fillRect(0, 0, P, P);
    for (const o of this.iles.slice(1)) tache(o.x, o.z, o.r * 1.35, o.amb.sol[0]);
    for (const o of this.iles) for (let i = 0; i < o.r * 3; i++) { const a = al() * 6.28, d = Math.sqrt(al()) * o.r; tache(o.x + Math.cos(a) * d, o.z + Math.sin(a) * d, 0.7 + al() * 2.2, o.amb.sol[1 + (i % 2)], 0.7); }
    // Chemins et clairières de terre
    x.lineCap = x.lineJoin = 'round';
    // Des taches de lumière et d'ombre, posées au pinceau
    for (let i = 0; i < 1500; i++) { const ca = this.cases[Math.floor(al() * this.cases.length)], b = al() * 0.7 - 0.9, l = 0.8 + al() * 2.6, px = ca.x + (al() - 0.5) * 4, pz = ca.z + (al() - 0.5) * 4; x.strokeStyle = i % 2 ? '#2a1a5016' : '#fff6d814'; x.lineWidth = (0.3 + al() * 0.9) * u; x.beginPath(); x.moveTo(m(px), m(pz)); x.quadraticCurveTo(m(px + Math.cos(b) * l), m(pz + Math.sin(b) * l + 0.3), m(px + Math.cos(b) * l * 2), m(pz + Math.sin(b) * l * 2)); x.stroke(); }
    this.paver(x, m, u, tache);
    for (const o of this.lacs) {
      for (const [coul, k] of [['#ffffff', 1.05], ['#7cc4f0', 1], ['#9ad8fa', 0.9]]) tache(o.x, o.z, o.lac * k, coul);
      x.strokeStyle = '#ffffffb0'; x.lineCap = 'round'; for (let i = 0; i < o.lac * 2.4; i++) { const a = al() * 6.28, d = Math.sqrt(al()) * o.lac * 0.75, px = o.x + Math.cos(a) * d, pz = o.z + Math.sin(a) * d, l = 0.5 + al() * 1.6; x.lineWidth = (0.1 + al() * 0.16) * u; x.beginPath(); x.moveTo(m(px), m(pz)); x.lineTo(m(px + l), m(pz - l * 0.8)); x.stroke(); }
    }
    // Les fissures de lave
    if (this.map.geysers) for (const o of this.iles) for (let i = 0; i < o.r * 0.7; i++) {
      const a = al() * 6.28, d = o.r * (0.35 + al() * 0.6), pts = [[o.x + Math.cos(a) * d, o.z + Math.sin(a) * d]]; let b = al() * 6.28; for (let k = 0; k < 4; k++) { b += (al() - 0.5) * 1.8; const q = pts.at(-1); pts.push([q[0] + Math.cos(b) * 0.9, q[1] + Math.sin(b) * 0.9]); }
      for (const [coul, l] of [['#ff5a1f', 0.34], ['#ffd23a', 0.13]]) { x.strokeStyle = coul; x.lineWidth = l * u; x.beginPath(); pts.forEach((q, k) => x[k ? 'lineTo' : 'moveTo'](m(q[0]), m(q[1]))); x.stroke(); }
    }
    // Place pavée au centre
    for (let i = 0; i < 3600; i++) { // brins d'herbe
      const ca = this.cases[Math.floor(al() * this.cases.length)], px = ca.x + (al() - 0.5) * 4, pz = ca.z + (al() - 0.5) * 4, o = this.iles[ca.ile]; if (ca.pont || Math.hypot(px - o.x, pz - o.z) < (ca.ile ? 4.6 : 8) || this.glisse({ x: px, z: pz })) continue;
      x.strokeStyle = o.amb.sol[1 + (i % 2)]; x.lineWidth = 0.1 * u; x.beginPath(); for (const k of [-1, 0, 1]) { x.moveTo(m(px + k * 0.12), m(pz)); x.lineTo(m(px + k * 0.27), m(pz - 0.34 + Math.abs(k) * 0.1)); } x.stroke();
    }
    // Liseré clair au bord du vide
    for (const [coul, l] of [['#1e103c24', 5.2], ['#1e103c2c', 3.2], ['#1e103c38', 1.7], ['#fff2d47a', 0.34]]) {
      x.strokeStyle = coul; x.lineWidth = l * u; x.beginPath();
      for (const ca of this.cases) ca.voisins.forEach((v, i) => { if (v) return; const [q, r] = VOISINS[i], a = Math.atan2(R3 * (q + r / 2), 1.5 * r); for (const s of [-1, 1]) { const b = a + (s * Math.PI) / 6; x[s < 0 ? 'moveTo' : 'lineTo'](m(ca.x + Math.sin(b) * S), m(ca.z + Math.cos(b) * S)); } });
      x.stroke();
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }

  /** Les chemins en dalles irrégulières, usées et mangées par l'herbe. */
  paver(x, m, u, tache) {
    const al = this.alea, [c0, c1, c2] = this.map.chemin.map((c) => new THREE.Color(c).lerp(new THREE.Color(0x8a8ca8), 0.6)), hex = (c) => '#' + c.getHexString();
    const joint = hex(c2.clone().multiplyScalar(0.42)), tons = [c0, c1, c2, c0.clone().lerp(c1, 0.5)].map((c) => c.clone().multiplyScalar(0.86));
    const dalle = (px, pz, l, h, a) => {
      if (al() < 0.05) return; const pts = [[-1, -1], [0.1, -1.04], [1, -1], [1.03, 0.2], [1, 1], [-0.2, 1.03], [-1, 1], [-1.02, -0.1]].map(([i, k]) => { const X = i * l * (0.9 + al() * 0.09), Z = k * h * (0.88 + al() * 0.1); return [m(px + X * Math.cos(a) - Z * Math.sin(a)), m(pz + X * Math.sin(a) + Z * Math.cos(a))]; });
      const trace = (dx) => { x.beginPath(); pts.forEach(([i, k], n) => x[n ? 'lineTo' : 'moveTo'](i + dx, k + dx)); x.closePath(); }, c = tons[Math.floor(al() * 4)].clone().multiplyScalar(0.88 + al() * 0.24);
      x.fillStyle = x.strokeStyle = hex(c.clone().multiplyScalar(1.32)); x.lineWidth = 0.1 * u; trace(-0.045 * u); x.fill(); x.stroke(); x.fillStyle = x.strokeStyle = hex(c); trace(0.03 * u); x.fill(); x.stroke();
      if (al() < 0.16) { x.strokeStyle = joint; x.lineWidth = 0.07 * u; const [p, q] = [pts[Math.floor(al() * 4)], pts[4 + Math.floor(al() * 4)]]; x.beginPath(); x.moveTo(...p); x.lineTo((p[0] + q[0]) / 2 + (al() - 0.5) * u * 0.6, (p[1] + q[1]) / 2 + (al() - 0.5) * u * 0.6); x.lineTo(...q); x.stroke(); }
    };
    const routes = this.ponts.map(([a, b]) => { const mx = (a.x + b.x) / 2 - (b.z - a.z) * 0.05, mz = (a.z + b.z) / 2 + (b.x - a.x) * 0.05; return (t) => { const i = 1 - t; return { x: i * i * a.x + 2 * i * t * mx + t * t * b.x, z: i * i * a.z + 2 * i * t * mz + t * t * b.z, a: Math.atan2(2 * i * (mz - a.z) + 2 * t * (b.z - mz), 2 * i * (mx - a.x) + 2 * t * (b.x - mx)), l: Math.hypot(b.x - a.x, b.z - a.z) }; }; });
    for (const [coul, l, k] of [['#1e103c30', 4.7, 1.14], [joint, 3.8, 1]]) { x.strokeStyle = coul; x.lineWidth = l * u; for (const f of routes) { x.beginPath(); for (let i = 0; i <= 24; i++) { const p = f(i / 24); x[i ? 'lineTo' : 'moveTo'](m(p.x), m(p.z)); } x.stroke(); } this.iles.forEach((o, i) => tache(o.x, o.z, (i ? 4.1 : 7.3) * k, coul, 0.9)); }
    for (const f of routes) { const n = Math.round(f(0).l / 1.12); for (let i = 0; i < n; i++) { const p = f((i + 0.5) / n), d = i % 2 ? [[-1.18, 0.6], [0, 0.55], [1.18, 0.6]] : [[-0.88, 0.86], [0.88, 0.86]]; for (const [e, w] of d) dalle(p.x - Math.sin(p.a) * e, p.z + Math.cos(p.a) * e, 0.54, w, p.a); } }
    this.iles.forEach((o, i) => {
      const R = i ? 3.9 : 7; tache(o.x, o.z, R * 1.02, joint, 0.95);
      for (let r = 0; r < R - 0.4; r += 1.12) { const n = r ? Math.max(5, Math.round((r * 6.283) / 1.5)) : 1; for (let k = 0; k < n; k++) { const a = ((k + (r % 2 ? 0.5 : 0)) / n) * 6.283; dalle(o.x + Math.cos(a) * r, o.z + Math.sin(a) * r * 0.95, 0.54, r ? (r * 3.1416) / n * 0.96 : 0.6, a); } }
      for (let k = 0; k < R * 5; k++) { const a = al() * 6.28, d = R * (0.86 + al() * 0.24); tache(o.x + Math.cos(a) * d, o.z + Math.sin(a) * d * 0.95, 0.25 + al() * 0.5, o.amb.sol[k % 3], 0.8); }
    });
    for (const c of this.cases) if (al() < 0.6) { const o = this.iles[c.ile]; if (this.ponts.some(([a, b]) => { const d = distanceSegment(c.x, c.z, a, b); return d > 1.4 && d < 2.6; })) tache(c.x + al() - 0.5, c.z + al() - 0.5, 0.3 + al() * 0.6, o.amb.sol[Math.floor(al() * 3)], 0.8); }
  }
  /** L'ombre douce au pied de chaque décor. */
  assombrir() {
    const c = this.texture.image, P = c.width, x = c.getContext('2d'), m = (v) => (v / TAILLE + 0.5) * P;
    for (const o of this.obstacles) { const r = ((o.r + 1.15) / TAILLE) * P, g = x.createRadialGradient(m(o.x), m(o.z), r * 0.25, m(o.x), m(o.z), r); g.addColorStop(0, '#1a0e3ca0'); g.addColorStop(1, '#1a0e3c00'); x.fillStyle = g; x.fillRect(m(o.x) - r, m(o.z) - r, r * 2, r * 2); }
    this.texture.needsUpdate = true;
  }

  /** Cherche un endroit libre pour y poser quelque chose. */
  place(ile, marge) {
    for (let k = 0; k < 40; k++) {
      const o = this.iles[ile], a = this.alea() * 6.28, d = Math.sqrt(this.alea()) * o.r * 0.95, x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d, c = this.caseEn(x, z);
      if (c && !c.pont && this.sur(x, z, marge + 0.4) && !this.passages.some((b) => Math.hypot(b.x - x, b.z - z) < marge + 3.4) && !this.glisse({ x, z }) && !this.obstacles.some((b) => Math.hypot(b.x - x, b.z - z) < b.r + marge + 1.5) && !this.ponts.some(([p, q]) => distanceSegment(x, z, p, q) < marge + 1.6)) return { x, z };
    }
    return null;
  }
  poser(groupe, p, r, bas = false) { const o = { x: p.x, z: p.z, r, bas }; groupe.position.set(p.x, 0, p.z); this.groupe.add(groupe); this.caseEn(p.x, p.z).decors.push({ groupe, o }); this.obstacles.push(o); }

  decorer() {
    const al = this.alea, M = this.map, id = M.id; this.relier();
    this.iles.forEach((o, i) => {
      const semer = (n, marge, f) => { for (let k = 0; k < n; k++) { const p = this.place(i, marge); if (p) f(p, k); } };
      semer(i ? 5 : 11, 0.8, (p, k) => { const s = 0.85 + (k % 3) * 0.2, g = forme(`arbre-${id}-${o.amb.arbre[0]}-${k % 3}`, (P) => ARBRES[M.arbre](P, o.amb.arbre, al, s)); g.rotation.y = al() * 6; this.poser(g, p, 0.55 * s); });
      semer(i ? 3 : 6, 1, (p, k) => { const s = [0.8, 1.15][k % 2], g = forme(`rocher-${id}-${k % 2}`, (P) => rocher(P, s, al, M.rocher)); g.rotation.y = al() * 6; this.poser(g, p, s * 1.02, k % 2 === 0); });
      semer(i ? 2 : 6, 0.9, (p, k) => { const g = forme(`ruine-${id}-${(k + i) % 3}`, (P) => ruine(P, (k + i) % 3, al, M.pierre)); g.rotation.y = [0.3, -0.5, 1.1][(k * 2 + i) % 3]; this.poser(g, p, 0.95); });
      semer(i ? 2 : 4, 0.6, (p, k) => { const g = forme(`lanterne-${id}`, (P) => lanterne(P)); const h = new THREE.Mesh(PLAN, HALO); h.rotation.x = -Math.PI / 2; h.position.y = 0.07; h.scale.setScalar(10); h.renderOrder = 1; g.add(h); this.poser(g, p, 0.32); });
    }); this.assombrir();
    // Fleurs, buissons et champignons, regroupés par motif pour rester légers
    this.kits = [];
    for (let k = 0; k < 6; k++) {
      const miennes = this.cases.filter((c) => c.i % 6 === k && !c.pont && !this.glisse(c) && Math.hypot(c.x - this.iles[c.ile].x, c.z - this.iles[c.ile].z) > (c.ile ? 5 : 9)); if (!miennes.length) continue;
      const mailles = forme(`motif-${id}-${k}`, (P) => MOTIFS[M.motif](P, k, al)).children.map((m, i) => { const im = new THREE.InstancedMesh(m.geometry, i ? matiereContour(0.045) : matierePieces, miennes.length); im.castShadow = !i && (k === 3 || (k === 4 && M.motif !== 'fleurs')); im.frustumCulled = false; this.groupe.add(im); return im; });
      this.kits.push(mailles); miennes.forEach((c, i) => { c.kit = { mailles, i }; });
    }
    for (const c of this.cases) { this.placer(c); this.teinter(c); }
  }
  /** Pose les trampolines et les portails, toujours par deux. */
  relier() {
    for (const [a, b] of this.liens) {
      const p = this.place(a, 1), q = this.place(b, 1); if (!p || !q) continue;
      const deux = [p, q].map((o) => { const portail = this.map.passage === 'portail', m = forme(portail ? 'portail' : 'gelatine', portail ? portailFormes : gelatine); m.position.set(o.x, 0, o.z); this.groupe.add(m); let tourne = null; if (portail) { tourne = new THREE.Mesh(SPIRALE, new THREE.MeshBasicMaterial({ color: 0x9ff4ff, side: THREE.DoubleSide, fog: false })); tourne.rotation.x = -Math.PI / 2; tourne.position.y = 0.16; m.add(tourne); } return { ...o, m, tourne, c: this.caseEn(o.x, o.z), actif: true, choc: 0, portail }; });
      deux[0].vers = deux[1]; deux[1].vers = deux[0]; this.passages.push(...deux);
    }
  }
  liberer() { this.groupe.removeFromParent(); this.texture.dispose(); for (const m of [this.dessus, this.cotes, this.nuages]) m.geometry.dispose(); this.dessus.material.dispose(); for (const q of this.passages) q.tourne?.material.dispose(); for (const m of [this.dessus, this.cotes, this.nuages, ...this.kits.flat()]) m.dispose(); }
}

function distanceSegment(x, z, a, b) { const dx = b.x - a.x, dz = b.z - a.z, k = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a.x - dx * k, z - a.z - dz * k); }

// Une spirale plate à trois bras, qui tourne au fond des portails
const SPIRALE = (() => { const p = []; for (let b = 0; b < 3; b++) for (let i = 0; i < 14; i++) { const f = (k, w) => { const a = b * 2.094 + k * 0.22, r = 0.08 + k * 0.072; return [Math.cos(a) * r + Math.cos(a + 1.57) * w, Math.sin(a) * r + Math.sin(a + 1.57) * w, 0]; }, e = 0.02 + i * 0.012, A = f(i, -e), B = f(i, e), C = f(i + 1, -e), D = f(i + 1, e); p.push(...A, ...C, ...B, ...B, ...C, ...D); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g; })();
function portailFormes(P) { P.add(G.tube, 0x2a1a6c, { p: [0, 0.05, 0], s: [1.25, 0.12, 1.25] }).add(G.anneau, 0x5ce0f0, { p: [0, 0.16, 0], s: [1.25, 1.25, 0.75], r: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.2832; P.add(G.caillou, 0xff7af0, { p: [Math.cos(a) * 1.5, 0.4, Math.sin(a) * 1.5], s: [0.17, 0.36, 0.17], flat: true }); } }
function gelatine(P) { P.add(G.tube, 0xffffff, { p: [0, 0.08, 0], s: [1.55, 0.16, 1.55] }).add(G.tube, 0xff3d7d, { p: [0, 0.32, 0], s: [1.25, 0.4, 1.25] }).add(G.boule, 0xff6fa4, { p: [0, 0.5, 0], s: [1.2, 0.26, 1.2] }); for (const [x, z] of [[-0.5, -0.35], [0.35, 0.4], [0.45, -0.45]]) P.add(G.petite, 0xffd0e2, { p: [x, 0.7, z], s: [0.2, 0.06, 0.14], contour: false }); }

/** Un sapin enneigé, avec des boules de Noël. */
function sapin(P, tons, al, s) {
  P.add(G.tronc, 0x7a4e3a, { p: [0, 0.5 * s, 0], s: [0.32 * s, 1.1 * s, 0.32 * s], flat: true });
  [[1.45, 1.5, 1.5], [2.35, 1.2, 1.35], [3.2, 0.85, 1.2]].forEach(([y, r, h], i) => { P.add(CONE8, tons[i % 3], { p: [0, y * s, 0], s: [r * s, h * s, r * s], r: [0, i, 0], flat: true }).add(CONE8, 0xf6faff, { p: [0, (y + h * 0.27) * s, 0], s: [r * 0.55 * s, h * 0.5 * s, r * 0.55 * s], r: [0, i, 0], flat: true, contour: false }); for (let k = 0; k < 5 - i; k++) { const a = al() * 0.6 + (k / (5 - i)) * 6.28; P.add(G.petite, [0xff3d5e, 0xffd21f, 0x5cc8ff][(k + i) % 3], { p: [Math.cos(a) * r * 0.86 * s, (y - h * 0.36) * s, Math.sin(a) * r * 0.86 * s], s: 0.15 * s, contour: false }); } });
  P.add(G.caillou, 0xffd21f, { p: [0, 3.95 * s, 0], s: 0.26 * s, flat: true });
}
/** Un arbre calciné, avec quelques feuilles de braise. */
function brule(P, tons, al, s) {
  P.add(G.tronc, 0x3a2c34, { p: [0, 1.2 * s, 0], s: [0.36 * s, 2.6 * s, 0.36 * s], r: [0, 0, 0.12], flat: true });
  for (const [x, z, y, i] of [[0.75, 0.2, 2.6, 0], [-0.8, 0.3, 2.9, 1], [0.1, -0.7, 3.2, 2]]) P.add(G.tronc, 0x3a2c34, { p: [x * 0.55 * s, y * 0.82 * s, z * 0.55 * s], s: [0.15 * s, 1.3 * s, 0.15 * s], r: [z * 0.9, 0, -x * 0.9], flat: true }).add(G.galet, tons[i], { p: [x * 1.15 * s, (y + 0.25) * s, z * 1.15 * s], s: (0.62 + al() * 0.2) * s, r: [al() * 6, al() * 6, 0], flat: true });
}
/** Une sucette géante tournée vers la caméra. */
function sucette(P, tons, al, s) {
  P.add(G.tube, 0xffffff, { p: [0, 1.2 * s, 0], s: [0.14 * s, 2.5 * s, 0.14 * s] });
  for (const [r, c, z] of [[1.25, tons[0], 0], [0.92, tons[1], 0.06], [0.62, tons[2], 0.12], [0.3, tons[1], 0.18]]) P.add(G.tube, c, { p: [0, 3 * s, 0], s: [r * s, (0.42 + z * 1.4) * s, r * s], r: [Math.PI / 2 - 0.5, 0, 0], contour: r > 1 });
  P.add(G.boule, tons[0], { p: [0.28 * s, 1.5 * s, 0.1], s: [0.3 * s, 0.2 * s, 0.12 * s], r: [0, 0, 0.5] }).add(G.boule, tons[0], { p: [-0.28 * s, 1.5 * s, 0.1], s: [0.3 * s, 0.2 * s, 0.12 * s], r: [0, 0, -0.5] });
}
/** Un bouquet de cristaux. */
function cristal(P, tons, al, s) { [[0, 0, 3.6, 0.55, 0], [0.6, 0.2, 2.4, 0.42, -0.35], [-0.6, 0.1, 2.7, 0.42, 0.3], [0.1, 0.6, 1.7, 0.36, 0.05]].forEach(([x, z, h, r, a], i) => P.add(G.tronc, tons[i % 3], { p: [x * s, h * 0.42 * s, z * s], s: [r * s, h * 0.85 * s, r * s], r: [z * 0.4, al() * 6, a], flat: true }).add(CONE7, tons[(i + 1) % 3], { p: [(x - Math.sin(a) * h * 0.52) * s, (h * 0.42 + Math.cos(a) * h * 0.54) * s, z * (1 + 0.6 * h * 0.4) * s], s: [r * 0.72 * s, 0.6 * s, r * 0.72 * s], r: [z * 0.4, 0, a], flat: true })); }
const CONE8 = new THREE.ConeGeometry(1, 1, 8), CONE7 = new THREE.ConeGeometry(1, 1, 7);
const ARBRES = { feuille: arbre, sapin, brule, sucette, cristal };

// Le rond de lumière au pied des lanternes
export const HALO = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, map: (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#777777'); g.addColorStop(1, '#000000'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })() });
const PLAN = new THREE.PlaneGeometry(1, 1);

/** Une boule de feuilles : un cœur sombre, puis des feuilles plus claires vers le soleil. */
function touffe(P, x, y, z, r, tons, al, n) {
  const pos = [], nor = [], col = [], N = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Color(), tt = tons.map((t) => new THREE.Color(t)), S = new THREE.Vector3(-0.45, 0.8, 0.3).normalize();
  P.add(G.galet, tt[2].clone().multiplyScalar(0.62), { p: [x, y, z], s: r * 0.9, r: [al() * 6, al() * 6, 0] });
  for (let i = 0; i < n; i++) {
    const h = 1 - (i + 0.5) / n * 1.55, a = i * 2.39996 + al() * 0.4, c = Math.sqrt(Math.max(0, 1 - h * h)); N.set(Math.cos(a) * c, h, Math.sin(a) * c); A.set(al() - 0.5, -0.9 - al() * 0.5, al() - 0.5).addScaledVector(N, -A.dot(N)).normalize(); B.crossVectors(N, A).normalize();
    const L = r * (0.34 + al() * 0.16), W = L * 0.52, o = N.clone().multiplyScalar(r * (0.9 + al() * 0.1)), f = (l, w, e) => [x + o.x + A.x * l + B.x * w + N.x * e, y + o.y + A.y * l + B.y * w + N.y * e, z + o.z + A.z * l + B.z * w + N.z * e];
    const p = [f(-L * 0.7, 0, 0), f(0, W, 0.02 * r), f(L, 0, r * 0.1), f(0, -W, 0.02 * r)], lum = N.dot(S); C.copy(tt[lum > 0.55 ? 1 : lum > 0 ? 0 : 2]).multiplyScalar(0.62 + 0.38 * Math.max(0, lum) + al() * 0.42);
    for (const [q, k] of [[0, 1], [1, 1], [2, 1], [0, 0.86], [2, 0.86], [3, 0.86]]) { pos.push(...p[q]); nor.push(N.x, N.y, N.z); col.push(C.r * k, C.g * k, C.b * k); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); P.add(g, null, { contour: false });
}
function arbre(P, tons, al, s) {
  P.add(G.tronc, 0x7a4a3a, { p: [0, 1.1 * s, 0], s: [0.34 * s, 2.4 * s, 0.34 * s], r: [0, 0, 0.09], flat: true }).add(G.tronc, 0x7a4a3a, { p: [0.45 * s, 1.9 * s, 0.2 * s], s: [0.16 * s, 1.3 * s, 0.16 * s], r: [0.2, 0, -0.7], flat: true });
  for (const a of [0.4, 2.3, 4.4]) P.add(G.cone, 0x6a3f34, { p: [Math.cos(a) * 0.42 * s, 0.14 * s, Math.sin(a) * 0.42 * s], s: [0.2 * s, 0.8 * s, 0.2 * s], r: [Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25], flat: true });
  [[0, 3.1, 0, 1.3, 95], [0.95, 2.6, 0.4, 0.9, 60], [-1, 2.65, 0.25, 0.95, 60], [0.1, 2.4, 0.95, 0.8, 50], [0.25, 3.85, -0.25, 0.8, 50]].forEach(([x, y, z, r, n]) => touffe(P, x * s, y * s, z * s, r * s, tons, al, n));
}
/** Un réverbère : la lampe éclaire toute seule. */
function lanterne(P) {
  const F = 0x3a3358; P.add(G.tronc, 0x6c6488, { p: [0, 0.16, 0], s: [0.42, 0.34, 0.42], flat: true }).add(G.tube, F, { p: [0, 1.35, 0], s: [0.09, 2.5, 0.09] }).add(G.tube, F, { p: [0.28, 2.58, 0], s: [0.07, 0.75, 0.07], r: [0, 0, 1.35] });
  P.add(G.cone, F, { p: [0.58, 2.62, 0], s: [0.27, 0.24, 0.27], flat: true }).add(G.cube, new THREE.Color(3.4, 1.75, 0.55), { p: [0.58, 2.28, 0], s: [0.5, 0.46, 0.5], contour: false }).add(G.cube, F, { p: [0.58, 2.02, 0], s: [0.56, 0.08, 0.56] });
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.add(G.cube, F, { p: [0.58 + x * 0.25, 2.28, z * 0.25], s: [0.06, 0.5, 0.06], contour: false });
}
/** Un pan de mur ou une arche en ruine, en grosses pierres. */
function ruine(P, v, al, c) {
  const bloc = (x, y, z, l, h, p, r = 0) => P.add(G.cube, c[Math.floor(al() * 3)], { p: [x, y + h / 2, z], s: [l, h, p], r: [(al() - 0.5) * 0.05, r + (al() - 0.5) * 0.12, (al() - 0.5) * 0.07] });
  if (v === 0) { for (const [y, n] of [[0, 3], [0.62, 3], [1.24, 2], [1.86, 1]]) for (let i = 0; i < n; i++) bloc(-0.8 + i * 0.8 + (y ? (y > 0.7 ? 0 : 0.12) : 0), y, 0, 0.78, 0.6, 0.72); bloc(0.7, 0, 0.75, 0.5, 0.4, 0.5, 0.6); }
  else if (v === 1) { for (const s of [-1, 1]) for (let i = 0; i < (s < 0 ? 4 : 5); i++) bloc(s * 0.85, i * 0.6, 0, 0.62 - (i % 2) * 0.07, 0.58, 0.68); bloc(0.62, 3, 0, 1.1, 0.42, 0.78, 0.04); bloc(-0.3, 0, 0.8, 0.7, 0.36, 0.42, 0.9); }
  else { P.add(G.cube, c[0], { p: [0, 0.2, 0], s: [1.45, 0.4, 1.45] }).add(G.cube, c[1], { p: [0, 0.5, 0], s: [1.15, 0.22, 1.15] }); for (let i = 0; i < 4; i++) P.add(G.tube, c[1 + (i % 2)], { p: [i * 0.03, 0.95 + i * 0.7, 0], s: [0.46 - i * 0.015, 0.68, 0.46 - i * 0.015], r: [0, i, 0.02] }); P.add(G.cube, c[3], { p: [0.12, 3.55, 0], s: [1.2, 0.34, 1.2], r: [0, 0.25, 0.07] }); }
  for (let i = 0; i < 3; i++) P.add(G.galet, 0x5d9a4a, { p: [(al() - 0.5) * 1.7, 0.1, 0.42 + al() * 0.2], s: [0.34, 0.16, 0.24], flat: true, contour: false });
}
function rocher(P, s, al, [c1, c2]) {
  P.add(G.caillou, c1, { p: [0, 0.35 * s, 0], s: [s, 0.85 * s, s * 0.9], r: [al(), al() * 6, al()], flat: true })
    .add(G.caillou, c2, { p: [s * 0.95, 0.15 * s, s * 0.4], s: s * 0.45, r: [al() * 6, al() * 6, 0], flat: true });
}
// Les petits décors au sol : six motifs par map
const semis = (n, al, f) => { for (let i = 0; i < n; i++) f((al() - 0.5) * 3, (al() - 0.5) * 3, i); };
const MOTIFS = {
  fleurs: motif,
  neige(P, k, al) {
    if (k < 3) semis(3, al, (x, z) => P.add(G.galet, 0xffffff, { p: [x, 0.05, z], s: [0.42, 0.18, 0.36], flat: true, contour: false }));
    else if (k === 3) P.add(G.boule, 0xf8fcff, { p: [0, 0.42, 0], s: 0.5 }).add(G.boule, 0xf8fcff, { p: [0, 1.08, 0], s: 0.36 }).add(G.cone, 0xff8a1f, { p: [0, 1.1, 0.42], s: [0.08, 0.35, 0.08], r: [1.57, 0, 0], contour: false }).add(G.mini, 0x14141f, { p: [0.13, 1.2, 0.31], s: 0.05, contour: false }).add(G.mini, 0x14141f, { p: [-0.13, 1.2, 0.31], s: 0.05, contour: false }).add(G.tube, 0xe92f3f, { p: [0, 0.8, 0], s: [0.33, 0.13, 0.33] });
    else if (k === 4) P.add(G.cube, 0xe92f3f, { p: [0, 0.32, 0], s: [0.75, 0.64, 0.75], r: [0, 0.4, 0] }).add(G.cube, 0xffd21f, { p: [0, 0.33, 0], s: [0.18, 0.67, 0.78], r: [0, 0.4, 0], contour: false }).add(G.cube, 0x2fae5a, { p: [0.9, 0.22, 0.35], s: [0.5, 0.44, 0.5], r: [0, 0.9, 0] }).add(G.cube, 0xffffff, { p: [0.9, 0.23, 0.35], s: [0.13, 0.46, 0.53], r: [0, 0.9, 0], contour: false });
    else for (const [x, z, h] of [[0, 0, 1], [0.35, 0.2, 0.65], [-0.3, 0.25, 0.75]]) P.add(CONE7, 0xa8e4ff, { p: [x, h * 0.45, z], s: [0.2, h, 0.2], flat: true });
  },
  braises(P, k, al) {
    if (k < 2) semis(3, al, (x, z) => P.add(G.galet, 0xff7a1f, { p: [x, 0.05, z], s: [0.2, 0.09, 0.2], flat: true, contour: false }));
    else if (k < 4) for (const [x, z, h] of [[0, 0, 1.1], [0.4, 0.15, 0.7], [-0.35, 0.2, 0.8]]) P.add(CONE7, k === 2 ? 0xff9a2a : 0x4a3a46, { p: [x, h * 0.42, z], s: [0.24, h, 0.24], r: [z, 0, -x * 0.7], flat: true });
    else if (k === 4) P.add(G.tronc, 0x4a3a46, { p: [0, 0.3, 0], s: [0.7, 0.6, 0.7], flat: true }).add(G.tube, 0xffb52a, { p: [0, 0.6, 0], s: [0.42, 0.06, 0.42], contour: false });
    else semis(3, al, (x, z) => P.add(G.caillou, 0x3e3040, { p: [x, 0.1, z], s: 0.16 + al() * 0.14, flat: true }));
  },
  bonbons(P, k, al) {
    const T = [0xff4d7d, 0xffd21f, 0x5cc8ff, 0x2ee6a0, 0xb98cff];
    if (k < 3) semis(4, al, (x, z, i) => P.add(G.tube, T[(i + k) % 5], { p: [x, 0.08, z], s: [0.08, 0.38, 0.08], r: [1.57, 0, al() * 6], contour: false }));
    else if (k === 3) for (const [x, z, i] of [[0, 0, 0], [0.62, 0.3, 1], [-0.45, 0.4, 2]]) P.add(G.boule, T[i], { p: [x, 0.3, z], s: [0.36, 0.4, 0.36] });
    else if (k === 4) P.add(G.anneau, 0xe0a060, { p: [0, 0.3, 0], s: [0.55, 0.55, 0.95], r: [1.35, 0, 0] }).add(G.anneau, 0xff7fc0, { p: [0, 0.4, 0.02], s: [0.55, 0.55, 0.8], r: [1.35, 0, 0], contour: false });
    else for (let i = 0; i < 5; i++) P.add(G.tube, i % 2 ? 0xffffff : 0xff3d5e, { p: [0, 0.14 + i * 0.26, 0], s: [0.13, 0.26, 0.13], contour: true }).add(G.tube, i % 2 ? 0xff3d5e : 0xffffff, { p: [Math.sin(i * 0.7) * 0.26 + 0.02, 1.38 + Math.sin(i * 0.8) * 0.14, 0], s: [0.12, 0.2, 0.12], r: [0, 0, 1.2 - i * 0.6] });
  },
  etoiles(P, k, al) {
    if (k < 3) semis(3, al, (x, z) => P.add(G.caillou, [0x9ff4ff, 0xffb8f8, 0xfff0a8][k], { p: [x, 0.12, z], s: [0.1, 0.16, 0.1], flat: true, contour: false }));
    else if (k === 3) for (const [x, z, h] of [[0, 0, 1.2], [0.4, 0.2, 0.7], [-0.35, 0.15, 0.85]]) P.add(CONE7, 0x5cf0ff, { p: [x, h * 0.42, z], s: [0.2, h, 0.2], r: [z, 0, -x * 0.6], flat: true });
    else if (k === 4) P.add(G.boule, 0xff9a5a, { p: [0, 0.55, 0], s: 0.42 }).add(G.anneau, 0xffe27a, { p: [0, 0.55, 0], s: [0.68, 0.68, 0.18], r: [1.2, 0.3, 0] });
    else semis(3, al, (x, z) => P.add(G.caillou, 0x9a8ae8, { p: [x, 0.09, z], s: 0.14 + al() * 0.12, flat: true }));
  },
};
function motif(P, k, al) {
  const fleur = (x, z, c) => { for (let i = 0; i < 5; i++) { const b = (i / 5) * 6.2832; P.add(G.mini, c, { p: [x + Math.cos(b) * 0.13, 0.16, z + Math.sin(b) * 0.13], s: [0.1, 0.05, 0.1], contour: false }); } P.add(G.mini, 0xffb52e, { p: [x, 0.19, z], s: 0.075, contour: false }); };
  if (k < 3) for (let i = 0; i < 3; i++) fleur((al() - 0.5) * 3, (al() - 0.5) * 3, [0xffffff, 0xffe06a, 0xff9ccc][k]);
  else if (k === 3) for (const [x, z, r] of [[0.3, 0, 0.5], [0.8, 0.15, 0.36], [-0.15, 0.2, 0.34]]) P.add(G.galet, r > 0.4 ? 0x5fae3f : 0x74c24a, { p: [x, r * 0.6, z], s: r, flat: true });
  else if (k === 4) for (const [x, z, s] of [[0, 0.5, 1], [0.45, 0.8, 0.7]]) P.add(G.tronc, 0xfff1dc, { p: [x, 0.16 * s, z], s: [0.09 * s, 0.32 * s, 0.09 * s] }).add(G.mini, 0xff5d6c, { p: [x, 0.36 * s, z], s: [0.27 * s, 0.17 * s, 0.27 * s] });
  else for (let i = 0; i < 3; i++) P.add(G.caillou, 0xc2bccb, { p: [(al() - 0.5) * 2.5, 0.08, (al() - 0.5) * 2.5], s: 0.12 + al() * 0.1, flat: true });
}
