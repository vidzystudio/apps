// L'archipel : des cases hexagonales de terre qui peuvent trembler, tomber et repousser.
import { Brise } from './brise.js';
import { vent } from './tissu.js';
import * as THREE from './lib/three.module.js';
import { TERRAIN as T } from './reglages.js';
import { TEL } from './appareil.js';
import { G, Pieces, forme, hasard, matiereContour, matierePieces, peinte, toon } from './toon.js';

const R3 = Math.sqrt(3), S = T.hex, TAILLE = T.taille, VOISINS = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
const FALAISE = peinte(toon({ vertexColors: true }), 'falaise');
export class Terrain {
  constructor(graine, map) {
    this.map = map; this.alea = hasard(graine); this.hasardDecor = hasard(graine ^ 0x5bd1e995); /* le dessin a son propre hasard : deux ordinateurs qui jouent ensemble ont exactement les mêmes obstacles */ this.groupe = new THREE.Group();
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
  /** Vrai si un arbre, un rocher ou une ruine arrête les tirs entre deux points. */
  masque(a, b) { return this.obstacles.some((o) => !o.mort && !o.bas && distanceSegment(o.x, o.z, a, b) < o.r + 0.2); }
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
  condamner(filtre) { this.vRouges = (this.vRouges ?? 0) + 1; for (const c of this.cases) { const v = c.etat === 'sol' && filtre(c); if (v !== c.condamnee) { c.condamnee = v; this.teinter(c); } } }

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
    this.t += dt; this.nuages.rotation.y = this.t * 0.005; this.balancer();
    for (const q of this.passages) { const ok = (o) => o.c.etat === 'sol'; q.actif = ok(q) && ok(q.vers); q.m.visible = q.actif; if (q.tourne) q.tourne.rotation.z = this.t * 2.6; q.choc = Math.max(0, q.choc - dt * 2.5); const k = q.choc * Math.sin(this.t * 34) * 0.3; q.m.scale.set(1 + k * 0.5, 1 - k, 1 + k * 0.5); }
    for (const c of this.cases) {
      if (c.etat === 'sol' || c.etat === 'verrou') continue; // verrou : une case de l'archipel pas encore ouverte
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

    this.cotes = new THREE.InstancedMesh(this.falaise(this.map.cotes), FALAISE, n);
    this.semerNuages();
    for (const m of [this.dessus, this.cotes, this.nuages]) { m.frustumCulled = false; this.groupe.add(m); }
  }
  /** Le flanc d'une case, du bord de l'herbe jusqu'à la pointe. K : ses cinq couleurs. */
  falaise(K) {
    const coin = (i, r) => [Math.sin((i / 6) * Math.PI * 2) * r, Math.cos((i / 6) * Math.PI * 2) * r];
    const P = new Pieces(), etages = [[-0.14, 1, K[0]], [-0.45, 1.01, K[1]], [-2.2, 0.97, K[2]], [-4.6, 0.86, K[3]], [-7.5, 0.6, K[4]], [-10, 0.12, 0]];
    for (let e = 0; e < etages.length - 1; e++) {
      const p = [], [y1, k1, coul] = etages[e], [y2, k2] = etages[e + 1];
      for (let i = 0; i < 6; i++) { const a = coin(i, S * k1), b = coin(i + 1, S * k1), c = coin(i, S * k2), d = coin(i + 1, S * k2); p.push(a[0], y1, a[1], c[0], y2, c[1], b[0], y1, b[1], b[0], y1, b[1], c[0], y2, c[1], d[0], y2, d[1]); }
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.computeVertexNormals(); P.add(q, coul, { contour: false });
    }
    return P.fin().children[0].geometry;
  }
  semerNuages() {
    const N = 300, boule = new THREE.IcosahedronGeometry(1, TEL ? 1 : 2), tons = this.map.nuages; boule.setAttribute('normal', boule.attributes.position.clone());
    this.nuages = new THREE.InstancedMesh(boule, peinte(toon({ color: 0xffffff }), 'fond'), N);
    for (let i = 0; i < N; i++) {
      const al = this.hasardDecor, a = al() * 6.28, d = Math.sqrt(al()) * 150, s = 7 + al() * 11;
      this.nuages.setMatrixAt(i, this._m.makeScale(s * 1.35, s * 0.72, s).setPosition(Math.cos(a) * d, -25 - al() * 9, Math.sin(a) * d)); this.nuages.setColorAt(i, this._c.set(tons[i % 4]));
    }
  }

  /** Le sol dessiné : de grands aplats, des chemins clairs aux bords déchirés, quelques brins d'herbe. */
  peindre() {
    const P = TEL ? 2048 : 4096, c = document.createElement('canvas'); c.width = c.height = P; const x = c.getContext('2d'), m = (v) => (v / TAILLE + 0.5) * P, u = P / TAILLE, al = this.hasardDecor;
    const forme = (px, pz, r, coul, dents, creux) => { // une flaque aux bords découpés, comme un coup de gouache
      const n = Math.round(r * dents), dep = al() * 6; x.fillStyle = coul; x.beginPath();
      for (let i = 0; i <= n; i++) { const a = (i / n) * 6.2832, d = r * (1 + 0.07 * Math.sin(a * 3 + dep) + 0.04 * Math.sin(a * 7 + dep * 2)) + (i % 2 ? creux : -creux) * (0.3 + al()); x[i ? 'lineTo' : 'moveTo'](m(px + Math.cos(a + (al() - 0.5) * 0.25 / r) * d), m(pz + Math.sin(a) * d)); } x.fill(); };
    x.fillStyle = this.iles[0].amb.sol[0]; x.fillRect(0, 0, c.width, c.height); x.lineCap = x.lineJoin = 'round';
    for (const o of this.iles.slice(1)) forme(o.x, o.z, o.r * 1.32, o.amb.sol[0], 1.5, 0.5);
    for (const o of this.iles) for (let i = 0; i < o.r * 0.45; i++) { const a = al() * 6.28, d = Math.sqrt(al()) * o.r; forme(o.x + Math.cos(a) * d, o.z + Math.sin(a) * d, 1.2 + al() * 2.4, o.amb.sol[1], 4, 0.12); }
    const [terre, clair, bord] = this.map.chemin, routes = this.ponts.map(([a, b]) => { const mx = (a.x + b.x) / 2 - (b.z - a.z) * 0.12, mz = (a.z + b.z) / 2 + (b.x - a.x) * 0.12; return (t) => { const i = 1 - t; return [i * i * a.x + 2 * i * t * mx + t * t * b.x, i * i * a.z + 2 * i * t * mz + t * t * b.z]; }; });
    const graine = this.iles.map((o, i) => (i ? 3.6 : 6.6) * (0.92 + al() * 0.2));
    for (const [coul, plus, dy] of [[bord, 0.14, 0.13], [terre, 0, 0]]) {
      const suite = routes.map((f, k) => { const pts = []; for (let i = 0; i <= 46; i++) { const t = i / 46, [px, pz] = f(t), [qx, qz] = f(Math.min(1, t + 0.01)), [ox, oz] = f(Math.max(0, t - 0.01)), l = Math.hypot(qx - ox, qz - oz) || 1, h = (n) => { const v = Math.sin(n * 91.7 + k * 13.1) * 43758.5; return v - Math.floor(v); }, w = 1.55 + 0.28 * Math.sin(i * 0.7 + k) ; pts.push([px, pz, -(qz - oz) / l, (qx - ox) / l, w + (h(i) - 0.5) * 0.55, w + (h(i + 99) - 0.5) * 0.55]); } return pts; });
      x.fillStyle = coul; for (const pts of suite) { x.beginPath(); pts.forEach(([a, b, nx, nz, g], i) => x[i ? 'lineTo' : 'moveTo'](m(a + nx * (g + plus)), m(b + nz * (g + plus) + dy))); [...pts].reverse().forEach(([a, b, nx, nz, , d]) => x.lineTo(m(a - nx * (d + plus)), m(b - nz * (d + plus) + dy))); x.fill(); }
      this.iles.forEach((o, i) => { const s = al, r = graine[i] + plus; x.beginPath(); for (let k = 0; k <= 90; k++) { const a = (k / 90) * 6.2832, v = Math.sin((k % 90) * 57.3 + i * 7.7) * 43758.5, d = r * (1 + 0.08 * Math.sin(a * 3 + i) + 0.05 * Math.sin(a * 5 + i * 2)) + (v - Math.floor(v) - 0.5) * 0.4; x[k ? 'lineTo' : 'moveTo'](m(o.x + Math.cos(a) * d), m(o.z + Math.sin(a) * d * 0.94 + dy)); } x.fill(); });
    }
    for (const f of routes) for (let i = 0; i < 5; i++) { const [a, b] = f(0.12 + al() * 0.76); x.fillStyle = clair; x.beginPath(); x.ellipse(m(a + (al() - 0.5) * 1.4), m(b + (al() - 0.5) * 1.4), u * (0.4 + al() * 0.7), u * (0.14 + al() * 0.16), al() * 3, 0, 7); x.fill(); }
    for (const o of this.lacs) { // la glace : un bord de neige, deux bleus, des reflets en biais
      forme(o.x, o.z, o.lac * 1.07, '#ffffff', 1.4, 0.16); forme(o.x, o.z, o.lac, '#8fc6ef', 1.4, 0.1); forme(o.x, o.z, o.lac * 0.93, '#b4defa', 1.4, 0.1); x.save(); x.beginPath(); x.arc(m(o.x), m(o.z), o.lac * 0.84 * u, 0, 7); x.clip(); x.fillStyle = '#d6f0ff';
      for (let i = 0; i < o.lac * 0.9; i++) { const px = o.x + (al() - 0.5) * o.lac * 1.7, pz = o.z + (al() - 0.5) * o.lac * 1.7, l = 1 + al() * 3, e = 0.12 + al() * 0.5; x.beginPath(); for (const [a, b] of [[-l, l], [-l + e * 2, l], [l + e * 2, -l], [l, -l]]) x.lineTo(m(px + a), m(pz + b * 0.8)); x.fill(); } x.restore();
    }
    if (this.map.geysers) for (const o of this.iles) for (let i = 0; i < o.r * 0.6; i++) { // les fissures de lave, larges au milieu et pointues aux bouts
      const a = al() * 6.28, d = o.r * (0.4 + al() * 0.55), pts = [[o.x + Math.cos(a) * d, o.z + Math.sin(a) * d]]; let b = al() * 6.28; for (let k = 0; k < 6; k++) { b += (al() - 0.5) * 1.9; const [px, pz] = pts.at(-1); pts.push([px + Math.cos(b) * 0.8, pz + Math.sin(b) * 0.8]); }
      for (const [coul, l] of [['#6a3a52', 0.36], ['#ff6a2a', 0.24], ['#ffd45a', 0.1]]) { x.fillStyle = coul; x.beginPath(); const bord = (g) => pts.map(([px, pz], k) => { const e = l * Math.sin((k / 6) * Math.PI) * g; return [m(px + e * 0.7), m(pz + e)]; }); for (const q of [...bord(1), ...bord(-1).reverse()]) x.lineTo(...q); x.fill(); }
    }
    const touche = TOUCHES[this.map.motif] ?? TOUCHES.pres;
    for (let i = 0; i < 1500; i++) {
      const ca = this.cases[Math.floor(al() * this.cases.length)], px = ca.x + (al() - 0.5) * 4, pz = ca.z + (al() - 0.5) * 4, o = this.iles[ca.ile]; if (ca.pont || Math.hypot(px - o.x, pz - o.z) < (ca.ile ? 5 : 8.4)) continue; if (this.ponts.some(([a, b]) => distanceSegment(px, pz, a, b) < 3.4)) continue;
      touche(x, m(px), m(pz), u * (0.75 + al() * 0.5), o.amb.sol, al);
    }
    x.strokeStyle = '#5a3a6a'; x.lineWidth = 0.09 * u; x.beginPath(); // le trait au bord du vide
    for (const ca of this.cases) ca.voisins.forEach((v, i) => { if (v) return; const [q, r] = VOISINS[i], a = Math.atan2(R3 * (q + r / 2), 1.5 * r); for (const s of [-1, 1]) { const b = a + (s * Math.PI) / 6; x[s < 0 ? 'moveTo' : 'lineTo'](m(ca.x + Math.sin(b) * S * 0.985), m(ca.z + Math.cos(b) * S * 0.985)); } }); x.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = TEL ? 2 : 8; return t;
  }

  /** Cherche un endroit libre pour y poser quelque chose. */
  place(ile, marge) {
    for (let k = 0; k < 40; k++) {
      const o = this.iles[ile], a = this.alea() * 6.28, d = Math.sqrt(this.alea()) * o.r * 0.95, x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d, c = this.caseEn(x, z);
      if (c && !c.pont && this.sur(x, z, marge + 0.4) && !this.passages.some((b) => Math.hypot(b.x - x, b.z - z) < marge + 3.4) && !this.glisse({ x, z }) && !this.obstacles.some((b) => Math.hypot(b.x - x, b.z - z) < b.r + marge + 1.5) && !this.ponts.some(([p, q]) => distanceSegment(x, z, p, q) < marge + 1.6)) return { x, z };
    }
    return null;
  }
  plier(g, k) { g.rotation.order = 'ZXY'; (this.souples ??= []).push({ g, k }); }
  poser(groupe, p, r, bas = false) { const o = { x: p.x, z: p.z, r, bas }; groupe.position.set(p.x, 0, p.z); this.groupe.add(groupe); this.caseEn(p.x, p.z).decors.push({ groupe, o }); this.obstacles.push(o); }

  decorer() {
    const al = this.hasardDecor, M = this.map, id = M.id, D = M.duel; this.relier();
    this.iles.forEach((o, i) => {
      const semer = (n, marge, f) => { for (let k = 0; k < n; k++) { const p = this.place(i, marge); if (p && !(D && Math.hypot(p.x, p.z) < 7)) f(p, k); } }; // le centre d'une arène de Duel reste dégagé
      semer(D ? 5 : i ? 5 : 11, 0.8, (p, k) => { const s = 0.85 + (k % 3) * 0.2, g = forme(`arbre-${id}-${o.amb.arbre[0]}-${k % 3}`, (P) => ARBRES[M.arbre](P, o.amb.arbre, al, s)); g.rotation.y = al() * 6; this.plier(g, 1); this.poser(g, p, 0.55 * s); });
      semer(i ? 1 : 3, 1, (p, k) => { const s = [0.8, 1.15][k % 2], g = forme(`rocher-${id}-${k % 2}`, (P) => rocher(P, s, al, M.rocher)); g.rotation.y = al() * 6; this.poser(g, p, s * 1.02, k % 2 === 0); });
      semer(i ? 2 : 6, 0.9, (p, k) => { const g = forme(`ruine-${id}-${(k + i) % 3}`, (P) => ruine(P, (k + i) % 3, al, M.pierre)); g.rotation.y = [0.3, -0.5, 1.1][(k * 2 + i) % 3]; this.poser(g, p, 0.95); });
      semer(i ? 2 : 4, 0.6, (p, k) => { const g = forme(`buisson-${o.amb.arbre[0]}-${k % 2}`, (P) => feuillage(P, [[0, 0.5, 0, 0.62], [0.55, 0.36, 0.2, 0.44], [-0.5, 0.34, 0.12, 0.42]], o.amb.arbre, al), 0.03); this.plier(g, 1.7); this.poser(g, p, 0.7, true); });
    });
    // Fleurs, buissons et champignons, regroupés par motif pour rester légers
    this.kits = [];
    for (let k = 0; k < 6; k++) {
      const miennes = this.cases.filter((c) => c.i % 6 === k && !c.pont && !c.decors.length && !this.passages.some((q) => q.c === c) && !this.glisse(c) && Math.hypot(c.x - this.iles[c.ile].x, c.z - this.iles[c.ile].z) > (c.ile ? 5 : 9)); if (!miennes.length) continue; if (TEL) { this.semerPres(miennes, `motif-${id}-${k}`, (P) => MOTIFS[M.motif](P, k, al)); continue; }
      const mailles = forme(`motif-${id}-${k}`, (P) => MOTIFS[M.motif](P, k, al)).children.map((m, i) => { const im = new THREE.InstancedMesh(m.geometry, i ? matiereContour(0.045) : matierePieces, miennes.length); im.castShadow = !i && (k === 3 || k === 4); im.frustumCulled = false; this.groupe.add(im); return im; });
      this.kits.push(mailles); miennes.forEach((c, i) => { c.kit = { mailles, i }; });
    }
    for (const c of this.cases) { this.placer(c); this.teinter(c); }
  }
  /** Téléphone : les petits décors sont rangés par carrés de terrain, et seuls les carrés visibles sont dessinés. */
  semerPres(cases, cle, dessin) {
    const modeles = forme(cle, dessin).children, carres = new Map(); for (const c of cases) { const n = `${Math.floor(c.x / 34)},${Math.floor(c.z / 34)}`; if (!carres.has(n)) carres.set(n, []); carres.get(n).push(c); }
    for (const l of carres.values()) {
      const x = l.reduce((s, c) => s + c.x, 0) / l.length, z = l.reduce((s, c) => s + c.z, 0) / l.length, bulle = new THREE.Sphere(new THREE.Vector3(x, 0, z), 3 + Math.max(...l.map((c) => Math.hypot(c.x - x, c.z - z))));
      const mailles = modeles.map((m, i) => { const im = new THREE.InstancedMesh(m.geometry, i ? matiereContour(0.045) : matierePieces, l.length); im.boundingSphere = bulle; this.groupe.add(im); return im; }); this.kits.push(mailles); l.forEach((c, i) => { c.kit = { mailles, i }; });
    }
  }
  /** Pose les trampolines et les portails, toujours par deux. */
  relier() {
    for (const [a, b] of this.liens) {
      const p = this.place(a, 1), q = this.place(b, 1); if (!p || !q) continue;
      const deux = [p, q].map((o) => { const portail = this.map.passage === 'portail', m = forme(portail ? 'portail' : 'gelatine', portail ? portailFormes : gelatine); m.position.set(o.x, 0, o.z); this.groupe.add(m); let tourne = null; if (portail) { tourne = new THREE.Mesh(SPIRALE, new THREE.MeshBasicMaterial({ color: 0x9ff4ff, side: THREE.DoubleSide, fog: false })); tourne.rotation.x = -Math.PI / 2; tourne.position.y = 0.16; m.add(tourne); } return { ...o, m, tourne, c: this.caseEn(o.x, o.z), actif: true, choc: 0, portail }; });
      deux[0].vers = deux[1]; deux[1].vers = deux[0]; this.passages.push(...deux);
    }
  }
  /** Les arbres et les buissons plient sous les rafales, chacun à son tour. */
  balancer() {
    const w = this._w ??= new THREE.Vector3(); for (const { g, k } of this.souples ?? []) { vent(this.t, g.position, w); const f = this.t * 2.3 + g.position.x + g.position.z; g.rotation.z = (-w.x * 0.012 + Math.sin(f) * 0.012) * k; g.rotation.x = (w.z * 0.012 + Math.cos(f * 0.83) * 0.009) * k; const e = Math.sin(f * 1.37) * 0.012 * k; g.scale.set(1 + e, 1 - e, 1 + e); }
  }
  /** Le vent visible, autour de ce que filme la caméra. */
  souffler(dt, camera) { if (!this.brise) this.brise = new Brise(this.groupe, this.map.brise); const c = this._c2 ??= new THREE.Vector3(); this.brise.maj(dt, c.set(camera.x, 0, camera.z - camera.y * 0.55)); }
  liberer() { this.brise?.retirer(); this.groupe.removeFromParent(); this.texture.dispose(); for (const m of [this.dessus, this.cotes, this.nuages]) m.geometry.dispose(); this.dessus.material.dispose(); for (const q of this.passages) q.tourne?.material.dispose(); for (const m of [this.dessus, this.cotes, this.nuages, ...this.kits.flat()]) m.dispose(); }
}

function distanceSegment(x, z, a, b) { const dx = b.x - a.x, dz = b.z - a.z, k = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a.x - dx * k, z - a.z - dz * k); }

// Une spirale plate à trois bras, qui tourne au fond des portails
const SPIRALE = (() => { const p = []; for (let b = 0; b < 3; b++) for (let i = 0; i < 14; i++) { const f = (k, w) => { const a = b * 2.094 + k * 0.22, r = 0.08 + k * 0.072; return [Math.cos(a) * r + Math.cos(a + 1.57) * w, Math.sin(a) * r + Math.sin(a + 1.57) * w, 0]; }, e = 0.02 + i * 0.012, A = f(i, -e), B = f(i, e), C = f(i + 1, -e), D = f(i + 1, e); p.push(...A, ...C, ...B, ...B, ...C, ...D); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g; })();
function portailFormes(P) { P.add(G.tube, 0x2a1a6c, { p: [0, 0.05, 0], s: [1.25, 0.12, 1.25] }).add(G.anneau, 0x5ce0f0, { p: [0, 0.16, 0], s: [1.25, 1.25, 0.75], r: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.2832; P.add(G.caillou, 0xff7af0, { p: [Math.cos(a) * 1.5, 0.4, Math.sin(a) * 1.5], s: [0.17, 0.36, 0.17], flat: true }); } }
function gelatine(P) { P.add(G.tube, 0xffffff, { p: [0, 0.08, 0], s: [1.55, 0.16, 1.55] }).add(G.tube, 0xff3d7d, { p: [0, 0.32, 0], s: [1.25, 0.4, 1.25] }).add(G.boule, 0xff6fa4, { p: [0, 0.5, 0], s: [1.2, 0.26, 1.2] }); for (const [x, z] of [[-0.5, -0.35], [0.35, 0.4], [0.45, -0.45]]) P.add(G.petite, 0xffd0e2, { p: [x, 0.7, z], s: [0.2, 0.06, 0.14], contour: false }); }

/** Une jupe de sapin : un cône creux au bord en dents, qui retombe. dents : combien ; creux : leur profondeur. */
function jupe(dents, creux) {
  const pos = [], n = dents * 6, H = [[0, 0.5], [0.42, 0.12], [0.8, -0.28], [1, -0.5]], pt = (i, [r, y]) => { const a = (i / n) * 6.2832, k = Math.abs(Math.sin((i / n) * Math.PI * dents)); return [Math.cos(a) * r * (1 - creux * r * (1 - k)), y - creux * r * r * k * 0.7, Math.sin(a) * r * (1 - creux * r * (1 - k))]; };
  for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) { const a = pt(i, H[j]), b = pt(i + 1, H[j]), c = pt(i, H[j + 1]), d = pt(i + 1, H[j + 1]); pos.push(...a, ...b, ...c, ...b, ...d, ...c); } pos.push(...pt(i, H[3]), ...pt(i + 1, H[3]), 0, -0.36, 0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const N = new Float32Array(pos.length), v = new THREE.Vector3(); // normales d'un cône lisse : l'ombre fait un seul bord net
  for (let i = 0; i < pos.length; i += 3) { v.set(pos[i], 0.45, pos[i + 2]); if (Math.hypot(pos[i], pos[i + 2]) < 1e-4) v.set(0, pos[i + 1] > 0 ? 1 : -1, 0); v.normalize().toArray(N, i); } g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g;
}
const JUPE = jupe(8, 0.24), MANTEAU = jupe(6, 0.3);
/** Un sapin enneigé, avec des boules de Noël. */
function sapin(P, tons, al, s) {
  P.add(TRONC, 0x8a5a4a, { p: [0, 0.5 * s, 0], s: [0.3 * s, 1.1 * s, 0.3 * s] });
  [[1.5, 1.55, 1.7], [2.5, 1.22, 1.5], [3.4, 0.86, 1.3]].forEach(([y, r, h], i) => {
    P.add(JUPE, tons[2 - i] ?? tons[1], { p: [0, y * s, 0], s: [r * s, h * s, r * s], r: [0, i * 0.7, 0] }).add(MANTEAU, 0xffffff, { p: [0, (y + h * 0.22) * s, 0], s: [r * 0.66 * s, h * 0.62 * s, r * 0.66 * s], r: [0, i * 0.7 + 0.3, 0], contour: false });
    for (let k = 0; k < 5 - i; k++) { const a = al() * 0.6 + (k / (5 - i)) * 6.28; P.add(G.petite, [0xff4a68, 0xffd23a, 0x6acbff][(k + i) % 3], { p: [Math.cos(a) * r * 0.82 * s, (y - h * 0.36) * s, Math.sin(a) * r * 0.82 * s], s: 0.16 * s }); }
  });
  for (const a of [0, 1.047, 2.094]) P.add(ASTRE, 0xffd23a, { p: [0, 4.3 * s, 0], s: 0.48 * s, r: [0, a, 0] }); // trois étoiles croisées : elle se lit sous tous les angles
}
const ASTRE = new THREE.ExtrudeGeometry(new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 6.2832, r = i % 2 ? 0.45 : 1; return new THREE.Vector2(Math.sin(a) * r, Math.cos(a) * r); })), { depth: 0.24, bevelEnabled: false }).translate(0, 0, -0.12);
/** Un arbre au bois noirci, au feuillage de feu. */
function brule(P, tons, al, s) {
  const B = 0x5c3a4c; P.add(TRONC, B, { p: [0, 1.15 * s, 0], s: [0.32 * s, 2.5 * s, 0.32 * s], r: [0, 0, 0.1] });
  for (const [x, z, y] of [[0.8, 0.2, 2.5], [-0.85, 0.3, 2.7]]) P.add(TRONC, B, { p: [x * 0.52 * s, y * 0.82 * s, z * 0.52 * s], s: [0.13 * s, 1.35 * s, 0.13 * s], r: [z * 0.9, 0, -x * 0.95] });
  for (const a of [0.5, 1.9, 3.4, 5]) P.add(G.pointe, B, { p: [Math.cos(a) * 0.36 * s, 0.16 * s, Math.sin(a) * 0.36 * s], s: [0.16 * s, 0.85 * s, 0.16 * s], r: [Math.sin(a) * 1.15, 0, -Math.cos(a) * 1.15] });
  feuillage(P, [[0.05, 3.35, -0.1, 0.92], [1.2, 2.9, 0.3, 0.66], [-1.25, 3.05, 0.35, 0.7], [0, 4.15, -0.2, 0.55]].map((b) => b.map((v) => v * s)), tons, al);
}
/** Une sucette géante tournée vers la caméra. */
function sucette(P, tons, al, s) {
  P.add(G.tube, 0xffffff, { p: [0, 1.2 * s, 0], s: [0.14 * s, 2.5 * s, 0.14 * s] });
  for (const [r, c, z] of [[1.25, tons[0], 0], [0.92, tons[1], 0.06], [0.62, tons[2], 0.12], [0.3, tons[1], 0.18]]) P.add(G.tube, c, { p: [0, 3 * s, 0], s: [r * s, (0.42 + z * 1.4) * s, r * s], r: [Math.PI / 2 - 0.5, 0, 0], contour: r > 1 });
  P.add(G.boule, tons[0], { p: [0.28 * s, 1.5 * s, 0.1], s: [0.3 * s, 0.2 * s, 0.12 * s], r: [0, 0, 0.5] }).add(G.boule, tons[0], { p: [-0.28 * s, 1.5 * s, 0.1], s: [0.3 * s, 0.2 * s, 0.12 * s], r: [0, 0, -0.5] });
}
/** Un bouquet de cristaux. */
function cristal(P, tons, al, s) { [[0, 0, 3.6, 0.55, 0], [0.6, 0.2, 2.4, 0.42, -0.35], [-0.6, 0.1, 2.7, 0.42, 0.3], [0.1, 0.6, 1.7, 0.36, 0.05]].forEach(([x, z, h, r, a], i) => P.add(G.tronc, tons[i % 3], { p: [x * s, h * 0.42 * s, z * s], s: [r * s, h * 0.85 * s, r * s], r: [z * 0.4, al() * 6, a], flat: true }).add(CONE7, tons[(i + 1) % 3], { p: [(x - Math.sin(a) * h * 0.52) * s, (h * 0.42 + Math.cos(a) * h * 0.54) * s, z * (1 + 0.6 * h * 0.4) * s], s: [r * 0.72 * s, 0.6 * s, r * 0.72 * s], r: [z * 0.4, 0, a], flat: true })); }
const CONE7 = new THREE.ConeGeometry(1, 1, 7);
/** Un feuillage dessiné : de grosses masses rondes, claires vers le soleil. boules : [x, y, z, rayon]. */
function feuillage(P, boules, tons, al) {
  const debut = P.pos.length, masse = P.masse ?? MASSE; P.loin = 1.5;
  const S = new THREE.Vector3(-0.55, 0.8, 0.15).normalize(), N = new THREE.Vector3(), mi = new THREE.Vector3(), mi2 = new THREE.Vector3(); let poids = 0; for (const [x, y, z, r] of boules) { mi.add(N.set(x, y, z).multiplyScalar(r)); poids += r; } mi.divideScalar(poids);
  for (const [x, y, z, r] of boules) {
    P.add(masse, tons[1], { p: [x, y, z], s: r });
    for (let i = 0; i < 15; i++) { const h = 1 - ((i + 0.5) / 15) * 1.5, a = i * 2.39996 + x * 3, c = Math.sqrt(Math.max(0, 1 - h * h)); N.set(Math.cos(a) * c, h, Math.sin(a) * c); const px = x + N.x * r * 0.74, py = y + N.y * r * 0.74, pz = z + N.z * r * 0.74, l = N.set(px, py, pz).sub(mi).normalize().dot(S); P.add(masse, tons[l > 0.62 ? 0 : l > -0.25 ? 1 : 2], { p: [px, py, pz], s: r * (0.4 + al() * 0.1) }); }
  }
  for (let i = debut; i < P.pos.length; i += 3) { N.set(P.pos[i], P.pos[i + 1], P.pos[i + 2]).sub(mi).normalize().multiplyScalar(0.75).add(mi2.set(P.nor[i], P.nor[i + 1], P.nor[i + 2]).multiplyScalar(0.25)).normalize(); P.nor[i] = N.x; P.nor[i + 1] = N.y; P.nor[i + 2] = N.z; }
}
const MASSE = TEL ? new THREE.SphereGeometry(1, 8, 6) : new THREE.SphereGeometry(1, 14, 10);
function touffu(P, tons, al, s) {
  P.add(TRONC, 0x9a6650, { p: [0, 1.05 * s, 0], s: [0.3 * s, 2.3 * s, 0.3 * s], r: [0, 0, 0.05] }); for (const k of [-1, 1]) P.add(TRONC, 0x9a6650, { p: [k * 0.42 * s, 1.95 * s, 0.1 * s], s: [0.14 * s, 1.2 * s, 0.14 * s], r: [0.1, 0, -k * 0.7] });
  for (const a of [0.5, 1.7, 2.9, 4.2, 5.4]) P.add(G.pointe, 0x9a6650, { p: [Math.cos(a) * 0.36 * s, 0.16 * s, Math.sin(a) * 0.36 * s], s: [0.17 * s, 0.85 * s, 0.17 * s], r: [Math.sin(a) * 1.15, 0, -Math.cos(a) * 1.15] });
  feuillage(P, [[0, 3.05, 0, 1.18], [1.05, 2.65, 0.3, 0.86], [-1.05, 2.7, 0.25, 0.9], [0.15, 2.5, 0.95, 0.8], [0.15, 3.75, -0.2, 0.8]].map((b) => b.map((v) => v * s)), tons, al);
}
const TRONC = new THREE.CylinderGeometry(0.72, 1, 1, 12);
const ARBRES = { touffu, sapin, brule, sucette, cristal };

/** Un pan de mur ou une arche en ruine, en grosses pierres. */
function ruine(P, v, al, c) {
  const bloc = (x, y, z, l, h, p, r = 0) => P.add(G.cube, c[Math.floor(al() * 3)], { p: [x, y + h / 2, z], s: [l, h, p], r: [(al() - 0.5) * 0.05, r + (al() - 0.5) * 0.12, (al() - 0.5) * 0.07] });
  if (v === 0) { for (const [y, n] of [[0, 3], [0.62, 3], [1.24, 2], [1.86, 1]]) for (let i = 0; i < n; i++) bloc(-0.8 + i * 0.8 + (y ? (y > 0.7 ? 0 : 0.12) : 0), y, 0, 0.78, 0.6, 0.72); bloc(0.7, 0, 0.75, 0.5, 0.4, 0.5, 0.6); }
  else if (v === 1) { for (const s of [-1, 1]) for (let i = 0; i < (s < 0 ? 4 : 5); i++) bloc(s * 0.85, i * 0.6, 0, 0.62 - (i % 2) * 0.07, 0.58, 0.68); bloc(0.62, 3, 0, 1.1, 0.42, 0.78, 0.04); bloc(-0.3, 0, 0.8, 0.7, 0.36, 0.42, 0.9); }
  else { P.add(G.cube, c[0], { p: [0, 0.2, 0], s: [1.45, 0.4, 1.45] }).add(G.cube, c[1], { p: [0, 0.5, 0], s: [1.15, 0.22, 1.15] }); for (let i = 0; i < 4; i++) P.add(G.tube, c[1 + (i % 2)], { p: [i * 0.03, 0.95 + i * 0.7, 0], s: [0.46 - i * 0.015, 0.68, 0.46 - i * 0.015], r: [0, i, 0.02] }); P.add(G.cube, c[3], { p: [0.12, 3.55, 0], s: [1.2, 0.34, 1.2], r: [0, 0.25, 0.07] }); }
}
function rocher(P, s, al, [c1, c2]) {
  P.add(G.caillou, c1, { p: [0, 0.35 * s, 0], s: [s, 0.85 * s, s * 0.9], r: [al(), al() * 6, al()], flat: true })
    .add(G.caillou, c2, { p: [s * 0.95, 0.15 * s, s * 0.4], s: s * 0.45, r: [al() * 6, al() * 6, 0], flat: true });
}
// Les petites touches peintes au sol, propres à chaque map. t : la taille en pixels.
const brins = (l) => (x, px, pz, t, sol) => { x.fillStyle = sol[2]; for (const [dx, h] of l) { x.beginPath(); x.moveTo(px + (dx * 0.45 - 0.055) * t, pz); x.quadraticCurveTo(px + (dx * 0.6 - 0.03) * t, pz - h * 0.6 * t, px + dx * 1.5 * t, pz - h * t); x.quadraticCurveTo(px + (dx * 0.7 + 0.06) * t, pz - h * 0.5 * t, px + (dx * 0.45 + 0.055) * t, pz); x.fill(); } };
const TOUCHES = {
  pres: brins([[-0.26, 0.34], [-0.1, 0.56], [0.08, 0.5], [0.26, 0.32]]),
  neige(x, px, pz, t, sol, al) { x.fillStyle = al() < 0.5 ? sol[2] : '#ffffff'; x.beginPath(); x.ellipse(px, pz, t * 0.42, t * 0.1, 0, Math.PI, 0); x.quadraticCurveTo(px, pz + t * 0.07, px - t * 0.42, pz); x.fill(); },
  braises(x, px, pz, t, sol, al) { x.fillStyle = sol[2]; const n = 5, d = al() * 6; x.beginPath(); for (let i = 0; i < n; i++) { const r = t * (0.12 + al() * 0.14); x.lineTo(px + Math.cos(d + (i / n) * 6.28) * r * 1.4, pz + Math.sin(d + (i / n) * 6.28) * r); } x.fill(); },
  bonbons(x, px, pz, t, sol, al) { x.strokeStyle = ['#ff6a96', '#ffc83a', '#5cc8ff', '#3ed0ac', '#ffffff'][Math.floor(al() * 5)]; x.lineWidth = t * 0.13; const a = al() * 6; x.beginPath(); x.moveTo(px, pz); x.lineTo(px + Math.cos(a) * t * 0.3, pz + Math.sin(a) * t * 0.3); x.stroke(); },
  etoiles(x, px, pz, t, sol, al) { x.fillStyle = al() < 0.35 ? '#ffffff' : sol[2]; const r = t * (0.14 + al() * 0.2); x.beginPath(); x.moveTo(px, pz - r); for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) x.quadraticCurveTo(px, pz, px + a * r, pz + b * r); x.fill(); },
};
// Les petits décors au sol : six motifs par map
const semis = (n, al, f) => { for (let i = 0; i < n; i++) f((al() - 0.5) * 3, (al() - 0.5) * 3, i); };
const MOTIFS = {
  pres(P, k, al) {
    if (k < 2) for (let i = 0; i < 2; i++) { const x = (al() - 0.5) * 3, z = (al() - 0.5) * 3; for (let j = 0; j < 5; j++) { const b = (j / 5) * 6.2832; P.add(G.mini, k ? 0xffffff : 0xffd86b, { p: [x + Math.cos(b) * 0.12, 0.13, z + Math.sin(b) * 0.12], s: [0.095, 0.045, 0.095], contour: false }); } P.add(G.mini, k ? 0xffc53d : 0xff9a4a, { p: [x, 0.16, z], s: 0.07, contour: false }); }
    else if (k === 2) semis(2, al, (x, z) => P.add(G.cube, 0xf3e0cd, { p: [x, 0.12, z], s: [0.42, 0.26, 0.34], r: [0, al() * 3, 0.06] }));
    else semis(2, al, (x, z) => { for (const [dx, a, h] of [[-0.12, 0.45, 0.5], [0, 0.05, 0.72], [0.13, -0.4, 0.55]]) P.add(G.cone, 0x86bd58, { p: [x + dx, h * 0.42, z], s: [0.075, h, 0.05], r: [0, 0, a], contour: false }); });
  },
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

export { ARBRES, FALAISE, MOTIFS, TOUCHES, cristal, rocher, ruine };
