// Mode Mon archipel : le sol qui s'agrandit parcelle par parcelle, et tout ce qui est posé dessus.
import * as THREE from './lib/three.module.js';
import { TEL } from './appareil.js';
import { TERRAIN } from './reglages.js';
import { ARBRES, FALAISE, MOTIFS, TOUCHES, Terrain, cristal, rocher, ruine } from './terrain.js';
import { G, forme, matiereContour, matierePieces } from './toon.js';
import { FILONS, MORCEAUX } from './archipel-mondes.js';
import { MONDES, RESSOURCES, SEMIS, parcelles, vieFilon } from './archipel-plan.js';

const S = TERRAIN.hex, R3 = Math.sqrt(3), TAILLE = TERRAIN.taille, COTES = [[0, 0], [1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
const TRESOR = (n) => { const c = new THREE.Color(n); return c.multiplyScalar(1.9); }; // plus clair que blanc : ça rayonne

/** Un rocher où brillent des morceaux de braise. */
function braisier(P, al, s) {
  rocher(P, s, al, [0x6a4a62, 0x8c6276]);
  for (const [x, y, z, h, a] of [[0, 0.95, 0.1, 0.95, 0.1], [0.55, 0.7, 0.3, 0.75, -0.6], [-0.55, 0.65, 0.25, 0.7, 0.65], [0.05, 0.6, 0.75, 0.55, 0]]) P.add(G.cone, 0xff6a2a, { p: [x * s, y * s, z * s], s: [0.26 * s, h * s, 0.26 * s], r: [z * 0.7, 0, a], flat: true }).add(G.cone, TRESOR(0xffb03a), { p: [x * s, (y + h * 0.24) * s, (z + 0.03) * s], s: [0.15 * s, h * 0.62 * s, 0.15 * s], r: [z * 0.7, 0, a], contour: false });
}
function fragments(P, al, s) { cristal(P, [0xa97bff, 0xd4c0ff, 0x7a5ce8], al, s * 0.72); for (const [x, y, z] of [[0.9, 0.5, 0.7], [-0.8, 0.4, 0.8]]) P.add(G.galet, TRESOR(0xfff0a8), { p: [x * s, y * s, z * s], s: 0.2 * s, flat: true }); }
function atelier(P) {
  P.add(G.cube, 0xd9c4c0, { p: [0, 0.18, 0], s: [2.5, 0.36, 2.1] }).add(G.cube, 0xf3e0cd, { p: [0, 1.05, -0.35], s: [2, 1.5, 1.2] }).add(G.cube, 0x3b2436, { p: [0, 0.85, 0.27], s: [0.95, 0.95, 0.08], contour: false }).add(G.cube, TRESOR(0xffa03a), { p: [0, 0.62, 0.31], s: [0.7, 0.42, 0.06], contour: false });
  for (const k of [-1, 1]) P.add(G.cube, 0xe2513f, { p: [k * 0.62, 2.12, -0.3], s: [1.55, 0.2, 1.75], r: [0, 0, -k * 0.62] }); P.add(G.cube, 0xb592a8, { p: [0.62, 2.45, -0.6], s: [0.45, 1.3, 0.45] }).add(G.cube, 0x8c6276, { p: [0.62, 3.1, -0.6], s: [0.6, 0.18, 0.6] });
  P.add(G.cube, 0x8a5a4a, { p: [-0.85, 0.6, 0.72], s: [0.4, 0.5, 0.4] }).add(G.cube, 0x5a5670, { p: [-0.85, 0.96, 0.72], s: [0.85, 0.26, 0.42] }).add(G.cone, 0x5a5670, { p: [-1.4, 0.98, 0.72], s: [0.17, 0.45, 0.17], r: [0, 0, 1.57] });
}
function cabane(P, m) {
  const { c, d } = RESSOURCES[m.r]; P.add(G.cube, 0xd0935a, { p: [0, 0.85, -0.2], s: [1.9, 1.7, 1.5] }); for (const y of [0.35, 0.85, 1.35]) P.add(G.cube, 0x9c6238, { p: [0, y, -0.2], s: [1.94, 0.07, 1.54], contour: false }); P.add(G.cube, 0x5b3a2a, { p: [0.3, 0.62, 0.57], s: [0.6, 1.05, 0.08] });
  for (const k of [-1, 1]) P.add(G.cube, c, { p: [k * 0.6, 2.05, -0.2], s: [1.5, 0.2, 2], r: [0, 0, -k * 0.65] }).add(G.cube, d, { p: [k * 0.6, 2.15, 0.45], s: [1.4, 0.12, 0.3], r: [0, 0, -k * 0.65], contour: false });
  P.add(G.cube, 0x9c6238, { p: [-1.1, 0.4, 0.85], s: [0.95, 0.8, 0.8] }).add(G.cube, 0x6d4530, { p: [-1.1, 0.78, 0.85], s: [1.05, 0.13, 0.9] });
}
const dalle = (P, c) => P.add(HEX, 0xffffff, { p: [0, 0.07, 0], s: [1.32, 0.14, 1.32] }).add(HEX, c, { p: [0, 0.15, 0], s: [1.08, 0.1, 1.08], contour: false });
const HEX = new THREE.CylinderGeometry(1, 1, 1, 6);
const LEGERE = TEL ? new THREE.SphereGeometry(1, 7, 5) : new THREE.SphereGeometry(1, 9, 6); // l'archipel a des dizaines d'arbres : leur feuillage est plus simple que dans un combat

/** Le modèle de ce qui se récolte dans un monde. */
function modele(r, m, al, k) {
  const { map } = m, amb = map.ambiances[r === 'bois' ? (m.id === 'iles' ? 0 : k % 4) : 0], s = 0.8 + (k % 3) * 0.12, cle = `arch-${m.id}-${r}-${k % 3}-${m.id === 'iles' ? 0 : k % 4}`;
  if (r === 'bois') { const arbre = { sucrerie: 'touffu', nebuleuse: 'touffu' }[m.id] ?? map.arbre, tons = { sucrerie: [0xffb6dc, 0xff8fc4, 0xe066a4], nebuleuse: [0x9ff4ff, 0x5cc8f0, 0x4a8ae0] }[m.id] ?? amb.arbre; return [forme(cle, (P) => { P.masse = LEGERE; ARBRES[arbre](P, tons, al, s * 0.92); }), 0.52 * s]; }
  if (r === 'pierre') return [forme(cle, (P) => rocher(P, s * 1.12, al, map.rocher)), 0.98 * s];
  if (r === 'givre') return [forme(cle, (P) => cristal(P, [0x7fd4ff, 0xc8f0ff, 0x4fb4f0], al, s * 0.78)), 0.85 * s];
  if (r === 'braise') return [forme(cle, (P) => braisier(P, al, s)), 0.95 * s];
  if (r === 'sucre') return [forme(cle, (P) => ARBRES.sucette(P, map.ambiances[k % 4].arbre, al, s * 0.85)), 0.5 * s];
  if (FILONS[r]) return [forme(cle, (P) => FILONS[r](P, al, s)), 0.92 * s];
  return [forme(cle, (P) => fragments(P, al, s)), 0.85 * s];
}

export class Monde extends Terrain {
  semer() {
    this.parcelles = parcelles(); this.parId = new Map(this.parcelles.map((p) => [p.id, p])); this.filons = []; this.dalles = []; this.cabanes = []; this.montent = [];
    this.iles = MONDES.map((m) => { const l = this.parcelles.filter((p) => p.monde === m.i), x = l.reduce((s, p) => s + p.x, 0) / l.length, z = l.reduce((s, p) => s + p.z, 0) / l.length; return { x, z, r: 30, amb: m.map.ambiances[0] }; }); this.ponts = []; this.lacs = [];
    for (const p of this.parcelles) {
      p.cases = COTES.map(([a, b]) => { const q = p.q + a, r = p.r + b, c = { q, r, x: S * R3 * (q + r / 2), z: S * 1.5 * r, ile: p.monde, pont: false, etat: 'verrou', y: 0, vy: 0, t: 0, condamnee: false, retour: 0, i: this.cases.length, h: 0.6 + this.alea() * 0.75, decors: [], parcelle: p }; this.cases.push(c); this.table.set(q * 1000 + r, c); return c; });
      p.filons = []; p.ouverte = false; p.reste = { ...p.cout };
    }
    for (const c of this.cases) c.voisins = COTES.slice(1).map(([q, r]) => this.table.get((c.q + q) * 1000 + c.r + r) ?? null);
  }
  dessiner() {
    super.dessiner(); this.cotes.removeFromParent(); this.cotes.geometry.dispose(); // chaque monde a ses falaises
    this.flancs = MONDES.map((m) => { const l = this.cases.filter((c) => c.ile === m.i), im = new THREE.InstancedMesh(this.falaise(m.map.cotes), FALAISE, l.length); l.forEach((c, i) => { c.flanc = i; }); im.frustumCulled = false; this.groupe.add(im); return im; }); this.cotes = this.flancs[0];
  }
  placer(c) {
    if (!this.flancs) return; const M = this._m, k = c.etat === 'alerte' ? 0.05 : 0, x = c.x + Math.sin(this.t * 60 + c.i) * k, z = c.z + Math.cos(this.t * 53 + c.i) * k, cache = c.etat === 'vide' || c.etat === 'verrou', y = cache ? -300 : c.y;
    this.dessus.setMatrixAt(c.i, M.makeTranslation(x, y, z)); this.flancs[c.ile].setMatrixAt(c.flanc, M.makeScale(1, c.h, 1).setPosition(x, y, z)); if (c.kit) for (const m of c.kit.mailles) m.setMatrixAt(c.kit.i, M.makeRotationY(c.i).setPosition(x, y, z));
    for (const d of c.decors) { d.groupe.position.y = y; d.groupe.visible = !cache; } this.sale = true;
  }
  envoyer() {
    if (this.sale) { this.sale = false; for (const m of [this.dessus, ...this.flancs, ...this.kits.flat()]) m.instanceMatrix.needsUpdate = true; }
    if (this.teinte) { this.teinte = false; this.dessus.instanceColor.needsUpdate = true; }
  }
  liberer() { for (const f of this.flancs.slice(1)) { f.geometry.dispose(); f.dispose(); } super.liberer(); }

  /** Le sol : l'herbe, la neige ou la cendre de chaque monde, une clairière sur les lieux importants, un trait entre les parcelles. */
  peindre() {
    const P = TEL ? 2048 : 4096, c = document.createElement('canvas'); c.width = c.height = P; const x = c.getContext('2d'), m = (v) => (v / TAILLE + 0.5) * P, u = P / TAILLE, al = this.alea; x.lineCap = x.lineJoin = 'round';
    const hexa = (ca, r) => { x.beginPath(); for (let i = 0; i < 6; i++) x.lineTo(m(ca.x + Math.sin((i / 3) * Math.PI) * r), m(ca.z + Math.cos((i / 3) * Math.PI) * r)); x.closePath(); };
    const flaque = (px, pz, r, coul, dents = 4, creux = 0.12) => { const n = Math.round(r * dents), d0 = al() * 6; x.fillStyle = coul; x.beginPath(); for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, d = r * (1 + 0.07 * Math.sin(a * 3 + d0) + 0.04 * Math.sin(a * 7 + d0 * 2)) + (i % 2 ? creux : -creux) * (0.3 + al()); x.lineTo(m(px + Math.cos(a) * d), m(pz + Math.sin(a) * d)); } x.fill(); };
    for (const p of this.parcelles) {
      const { map } = MONDES[p.monde], sol = map.ambiances[0].sol; x.save(); x.beginPath(); for (const ca of p.cases) { for (let i = 0; i < 6; i++) x[i ? 'lineTo' : 'moveTo'](m(ca.x + Math.sin((i / 3) * Math.PI) * S * 1.03), m(ca.z + Math.cos((i / 3) * Math.PI) * S * 1.03)); x.closePath(); } x.fillStyle = sol[0]; x.fill(); x.clip();
      for (let i = 0; i < 4; i++) { const a = al() * 6.28, d = Math.sqrt(al()) * 5; flaque(p.x + Math.cos(a) * d, p.z + Math.sin(a) * d, 1.1 + al() * 1.8, sol[1]); }
      if (['depart', 'forge', 'cabane', 'porte', 'arene', 'coffre'].includes(p.genre)) { const [terre, clair, bord] = map.chemin, r = { arene: 4.9, depart: 3.3, coffre: 2.9 }[p.genre] ?? 3.9; flaque(p.x, p.z + 0.12, r + 0.15, bord, 5, 0.16); flaque(p.x, p.z, r, terre, 5, 0.16); for (let i = 0; i < 4; i++) { x.fillStyle = clair; x.beginPath(); x.ellipse(m(p.x + (al() - 0.5) * r), m(p.z + (al() - 0.5) * r), u * (0.4 + al() * 0.6), u * 0.18, al() * 3, 0, 7); x.fill(); } }
      const touche = TOUCHES[map.motif]; for (let i = 0; i < 12; i++) { const a = al() * 6.28, d = 4.2 + al() * 1.4; touche(x, m(p.x + Math.cos(a) * d), m(p.z + Math.sin(a) * d), u * (0.75 + al() * 0.5), sol, al); } x.restore();
    }
    const bords = (test) => { x.beginPath(); for (const ca of this.cases) ca.voisins.forEach((v, i) => { if (!test(ca, v)) return; const [q, r] = COTES[i + 1], a = Math.atan2(R3 * (q + r / 2), 1.5 * r); for (const s of [-1, 1]) { const b = a + (s * Math.PI) / 6; x[s < 0 ? 'moveTo' : 'lineTo'](m(ca.x + Math.sin(b) * S * 0.985), m(ca.z + Math.cos(b) * S * 0.985)); } }); x.stroke(); };
    x.strokeStyle = '#5a3a6a'; x.globalAlpha = 0.28; x.lineWidth = 0.07 * u; bords((a, b) => b && b.parcelle !== a.parcelle); x.globalAlpha = 1; x.lineWidth = 0.09 * u; bords((a, b) => !b);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = TEL ? 2 : 8; return t;
  }

  decorer() {
    const al = this.alea; this.kits = [];
    for (const p of this.parcelles) {
      const m = MONDES[p.monde], semis = SEMIS[p.genre]; p.cases.forEach((c, k) => {
        const s = semis[k] ?? ' ', q = k ? { x: c.x + (al() - 0.5) * 0.9, z: c.z + (al() - 0.5) * 0.9 } : { x: c.x, z: c.z }; // au milieu, bien au milieu
        if ('apr'.includes(s)) return this.planter(p, c, q, { a: 'bois', p: 'pierre', r: m.r }[s], al, c.i);
        if (s === 'q') { const g = forme(`ruine-${m.map.id}-${k % 3}`, (P) => ruine(P, k % 3, al, m.map.pierre)); g.rotation.y = al() * 6; const d = 1.18; this.caler(g, c, { x: p.x + (c.x - p.x) * d, z: p.z + (c.z - p.z) * d }, 0.95); }
        else if (s === 'F') this.caler(forme('arch-forge', atelier), c, { x: c.x, z: c.z - 0.3 }, 1.25);
        else if (s === 'C' && p.genre === 'cabane') { const g = forme('arch-cabane-' + m.id, (P) => cabane(P, m)); this.caler(g, c, { x: c.x, z: c.z - 0.2 }, 1.2); this.cabanes.push({ p, m, x: c.x, z: c.z, n: 0, g }); }
        else if (s > '0' && s < '5') this.dalles.push({ p, c, i: +s - 1, x: c.x, z: c.z });
      });
    }
    for (const m of MONDES) for (let k = 0; k < 6; k++) {
      const l = this.cases.filter((c) => c.ile === m.i && c.i % 6 === k && !c.decors.length && ['bois', 'pierre', 'filon', 'monstres', 'depart'].includes(c.parcelle.genre)); if (!l.length) continue; if (TEL) { this.semerPres(l, `motif-${m.map.id}-${k}`, (P) => MOTIFS[m.map.motif](P, k, al)); continue; }
      const mailles = forme(`motif-${m.map.id}-${k}`, (P) => MOTIFS[m.map.motif](P, k, al)).children.map((x, i) => { const im = new THREE.InstancedMesh(x.geometry, i ? matiereContour(0.045) : matierePieces, l.length), o = this.iles[m.i]; im.boundingSphere = new THREE.Sphere(new THREE.Vector3(o.x, 0, o.z), 34); this.groupe.add(im); return im; });
      this.kits.push(mailles); l.forEach((c, i) => { c.kit = { mailles, i }; });
    }
    for (const c of this.cases) { this.placer(c); this.teinter(c); }
  }
  caler(g, c, q, r) { const o = { x: q.x, z: q.z, r, bas: false, mort: true }; g.position.set(q.x, 0, q.z); this.groupe.add(g); c.decors.push({ groupe: g, o }); this.obstacles.push(o); return o; }
  poserDalle(d, couleur) { const g = forme('arch-dalle-' + couleur, (P) => dalle(P, couleur)); g.rotation.y = Math.PI / 6; g.position.set(d.x, 0, d.z); d.g = g; d.c.decors.push({ groupe: g, o: {} }); this.groupe.add(g); this.placer(d.c); }
  /** Un arbre, un rocher ou un filon : le groupe plie au vent, le dedans tremble, tombe et repousse. */
  planter(p, c, q, r, al, k) {
    const [dedans, rayon] = modele(r, MONDES[p.monde], al, k), g = new THREE.Group(); dedans.rotation.y = al() * 6; g.add(dedans); const o = this.caler(g, c, q, rayon), vie = vieFilon(r, p.monde); if (r === 'bois' || r === 'sucre') this.plier(g, 1);
    const f = { p, c, r, x: q.x, z: q.z, o, g, dedans, vie, vieMax: vie, choc: 0, coupe: false, t: 0, chute: 0, pousse: 1, angle: 0 }; p.filons.push(f); this.filons.push(f);
  }

  // ---------- Ouvrir ----------
  /** Toutes les parcelles qu'on peut payer : une voisine est ouverte. */
  frontiere() { return this.parcelles.filter((p) => !p.ouverte && p.voisines.some((v) => v.ouverte)); }
  /** Fait sortir une parcelle des nuages. vite : sans animation, au chargement. */
  ouvrir(p, vite = false) {
    p.ouverte = true; p.reste = {};
    for (const f of p.filons) if (!vite) { f.pousse = 0; f.dedans.scale.setScalar(0.001); }
    p.cases.forEach((c, i) => { if (vite) { c.etat = 'sol'; c.y = 0; this.placer(c); } else this.montent.push({ c, t: i * 0.055, dernier: i === 6 }); }); if (vite) this.animer(p);
  }
  animer(p) { for (const c of p.cases) for (const d of c.decors) d.o.mort = false; for (const f of p.filons) f.o.mort = f.coupe; }
  maj(dt, quandTombe) {
    super.maj(dt, quandTombe);
    this.montent = this.montent.filter((m) => { if (m.etat) { if (m.c.etat !== 'sol') return true; this.posee?.(m.c); if (m.dernier) { this.animer(m.c.parcelle); this.prete?.(m.c.parcelle); } return false; } if ((m.t -= dt) <= 0) { m.etat = 1; m.c.etat = 'remonte'; m.c.y = -14; } return true; });
    for (const f of this.filons) {
      if (!f.p.ouverte) continue;
      if (f.coupe) { f.t -= dt; if (f.chute < 1) { f.chute = Math.min(1, f.chute + dt * 2.6); const k = f.chute, arbre = f.r === 'bois' || f.r === 'sucre'; f.dedans.rotation.order = 'YXZ'; if (arbre) { f.dedans.rotation.x = k * k * 1.5; f.dedans.scale.setScalar(k > 0.7 ? Math.max(0.001, (1 - k) / 0.3) : 1); } else f.dedans.scale.set(1 + k * 0.3, Math.max(0.001, 1 - k), 1 + k * 0.3); if (k === 1) f.dedans.visible = false; }
        if (f.t <= 0 && !this.gene?.(f)) { f.coupe = false; f.o.mort = false; f.vie = f.vieMax; f.pousse = 0; f.chute = 0; f.dedans.visible = true; f.dedans.rotation.x = 0; f.dedans.scale.setScalar(0.001); } continue; }
      if (f.pousse < 1) { f.pousse = Math.min(1, f.pousse + dt * 2.2); const k = f.pousse, e = 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; f.dedans.scale.setScalar(Math.max(0.001, e)); }
      else if (f.choc > 0) { f.choc = Math.max(0, f.choc - dt * 5); const s = Math.sin(this.t * 48) * 0.11 * f.choc; f.dedans.rotation.z = s; f.dedans.scale.set(1 + f.choc * 0.1, 1 - f.choc * 0.1, 1 + f.choc * 0.1); }
    }
  }
}

// ---------- Les ressources qui volent ----------
const FORMES = {
  ...MORCEAUX,
  bois: (P) => P.add(G.tube, 0xb0703c, { s: [0.2, 0.62, 0.2], r: [0, 0, 1.57] }).add(G.tube, 0xf2c792, { s: [0.15, 0.65, 0.15], r: [0, 0, 1.57], contour: false }),
  pierre: (P) => P.add(G.caillou, 0xcabdd0, { s: [0.3, 0.25, 0.28], flat: true }), givre: (P) => P.add(G.cone, 0x8fdcff, { p: [0, 0.17, 0], s: [0.19, 0.42, 0.19], flat: true }).add(G.cone, 0xdff6ff, { p: [0, -0.1, 0], s: [0.19, 0.22, 0.19], r: [Math.PI, 0, 0], flat: true }),
  braise: (P) => P.add(G.caillou, TRESOR(0xff8a2a), { s: [0.25, 0.28, 0.25], flat: true }), sucre: (P) => { P.add(G.petite, 0xff6fa4, { s: 0.22 }); for (const k of [-1, 1]) P.add(G.cone, 0xffffff, { p: [k * 0.3, 0, 0], s: [0.15, 0.22, 0.15], r: [0, 0, k * 1.57] }); },
  etoile: (P) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.2832; P.add(G.cone, TRESOR(0xffe27a), { p: [Math.sin(a) * 0.18, Math.cos(a) * 0.18, 0], s: [0.13, 0.28, 0.1], r: [0, 0, -a] }); } P.add(G.petite, TRESOR(0xffe27a), { s: [0.17, 0.17, 0.12], contour: false }); },
};
const MAX = 90;
export class Volants {
  constructor(scene) {
    this.l = []; this.res = ['bois', 'pierre', ...MONDES.slice(1).map((m) => m.r)]; this.g = new THREE.Group(); scene.add(this.g); this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.p = new THREE.Vector3(); this.s = new THREE.Vector3();
    this.amas = Object.fromEntries(this.res.map((r) => [r, forme('arch-vol-' + r, FORMES[r], 0.04).children.map((x) => { const im = new THREE.InstancedMesh(x.geometry, x.material, MAX); im.frustumCulled = false; im.count = 0; this.g.add(im); return im; })]));
  }
  /** Jaillit du sol, puis file vers le joueur. n : combien ça vaut. */
  jaillir(r, x, z, n = 1, h = 0.8) { const a = Math.random() * 6.28, v = 1.5 + Math.random() * 3; this.l.push({ r, n, x, y: h, z, vx: Math.cos(a) * v, vy: 6 + Math.random() * 4, vz: Math.sin(a) * v, t: 0, tour: Math.random() * 6 }); }
  /** Part de quelqu'un et arrive à un endroit précis. */
  payer(r, de, vers) { if (this.l.length > 200) return; this.l.push({ r, n: 0, de: { x: de.x, z: de.z }, vers: { x: vers.x + (Math.random() - 0.5) * 2, z: vers.z + (Math.random() - 0.5) * 2 }, x: de.x, y: 1.4, z: de.z, t: 0, tour: Math.random() * 6 }); }
  maj(dt, joueur, solide, prendre, arrive) {
    this.l = this.l.filter((o) => {
      o.t += dt; if (o.vers) { const k = Math.min(1, o.t / 0.38); o.x = o.de.x + (o.vers.x - o.de.x) * k; o.z = o.de.z + (o.vers.z - o.de.z) * k; o.y = 1.4 + Math.sin(k * Math.PI) * 2.6 - k * 1.2; if (k < 1) return true; arrive(o); return false; }
      const dx = joueur.p.x - o.x, dz = joueur.p.z - o.z, d = Math.hypot(dx, dz) || 0.01;
      if (o.t > 0.42 && joueur.vivant && (d < 11 || o.pris)) { o.pris = true; o.v = Math.min(34, (o.v ?? 4) + dt * 60); const k = Math.min(1, (o.v * dt) / d); o.x += dx * k; o.z += dz * k; o.y += (1.1 - o.y) * Math.min(1, dt * 9); if (d < 0.9) { prendre(o); return false; } return true; }
      o.vy -= 26 * dt; o.x += o.vx * dt; o.z += o.vz * dt; o.y += o.vy * dt; if (o.y < 0.3 && solide(o.x, o.z)) { o.y = 0.3; o.vy = o.vy < -4 ? -o.vy * 0.35 : 0; o.vx *= 0.6; o.vz *= 0.6; } return o.t < 90 && o.y > -20;
    });
    const n = Object.fromEntries(this.res.map((r) => [r, 0]));
    for (const o of this.l) { const i = n[o.r]; if (i >= MAX) continue; n[o.r]++; this.q.setFromEuler(this.e.set(0.3, o.t * 5 + o.tour, 0.2)); const s = Math.min(1, o.t * 8) * (1 + Math.min(0.5, (o.n - 1) * 0.06)); this.m.compose(this.p.set(o.x, o.y, o.z), this.q, this.s.set(s, s, s)); for (const im of this.amas[o.r]) im.setMatrixAt(i, this.m); }
    for (const r of this.res) for (const im of this.amas[r]) { im.count = n[r]; im.instanceMatrix.needsUpdate = true; }
  }
  liberer() { this.g.removeFromParent(); for (const r of this.res) for (const im of this.amas[r]) im.dispose(); }
}

// ---------- Le portail vers les autres archipels ----------
/** Une arche de pierre avec un tourbillon au milieu. */
export class Passage {
  constructor(scene, x, z) {
    this.x = x; this.z = z; this.t = 0; this.g = new THREE.Group(); this.g.position.set(x, 0, z); this.g.scale.setScalar(1.75); this.k = 1; scene.add(this.g); this.g.add(forme('arch-passage', (P) => {
      P.add(HEX, 0xffffff, { p: [0, 0.09, 0], s: [1.75, 0.18, 1.75] }).add(HEX, 0x5a48b0, { p: [0, 0.2, 0], s: [1.45, 0.1, 1.45], contour: false });
      for (let i = 0; i < 11; i++) { const a = -0.62 + (i / 10) * 4.38, c = i % 2 ? 0xf3e0cd : 0xd9c4c0; P.add(G.cube, c, { p: [Math.cos(a) * 1.5, 1.75 + Math.sin(a) * 1.5, -0.35], s: [0.62, 0.56, 0.62], r: [0, 0, a] }); } P.add(G.caillou, TRESOR(0x9ff4ff), { p: [0, 3.65, -0.35], s: [0.3, 0.42, 0.3], flat: true });
    })); this.disques = [[1.32, 0x3a2c9c, 0], [1, 0x6a5cf0, 0.03], [0.62, 0x7fe8ff, 0.06], [0.28, 0xffffff, 0.09]].map(([r, c, z]) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 7), new THREE.MeshBasicMaterial({ color: c, fog: false })); m.position.set(0, 1.75, -0.35 + z); this.g.add(m); return m; });
  }
  maj(dt) { this.t += dt; this.disques.forEach((m, i) => { m.rotation.z = this.t * (0.5 + i * 0.6) * (i % 2 ? -1 : 1); m.scale.setScalar(Math.max(0.001, (this.feu ?? 1) * (1 + Math.sin(this.t * 3 + i) * 0.06))); }); }
  /** De 0 (sous terre) à 1 (grand ouvert). L'arche monte d'abord, puis le tourbillon s'allume. */
  ouvrir(k) { this.k = k; const m = Math.min(1, k / 0.6), f = Math.max(0, (k - 0.6) / 0.4); this.g.position.y = -7.5 * (1 - m); this.g.visible = k > 0; this.feu = f && 1 + 2.4 * (f - 1) ** 3 + 1.4 * (f - 1) ** 2; }
  retirer() { this.g.removeFromParent(); for (const m of this.disques) { m.geometry.dispose(); m.material.dispose(); } }
}

// ---------- Les parcelles fantômes, au bord du monde ----------
const CONTOUR = (() => { // le tour d'une fleur de sept cases
  const pts = []; for (const [a, b] of COTES.slice(1)) for (let i = 0; i < 6; i++) { const cx = S * R3 * (a + b / 2), cz = 1.5 * S * b, x = cx + Math.sin((i / 3) * Math.PI) * S, z = cz + Math.cos((i / 3) * Math.PI) * S; if (Math.hypot(x, z) > S * 1.9 && !pts.some((p) => Math.hypot(p[0] - x, p[1] - z) < 0.1)) pts.push([x, z]); } return pts.sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0]));
})();
const plat = (f) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(f, 3)); return g; };
const FOND = plat(CONTOUR.flatMap((p, i) => { const q = CONTOUR[(i + 1) % CONTOUR.length]; return [0, 0, 0, q[0] * 0.95, 0, q[1] * 0.95, p[0] * 0.95, 0, p[1] * 0.95]; }));
const TOUR = plat(CONTOUR.flatMap((p, i) => { const q = CONTOUR[(i + 1) % CONTOUR.length], a = 0.95, b = 0.895; return [p[0] * a, 0, p[1] * a, p[0] * b, 0, p[1] * b, q[0] * a, 0, q[1] * a, q[0] * a, 0, q[1] * a, p[0] * b, 0, p[1] * b, q[0] * b, 0, q[1] * b]; }));
const voile = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, fog: false });
export class Fantome {
  constructor(scene, p) {
    this.p = p; this.g = new THREE.Group(); this.g.position.set(p.x, -0.12, p.z); this.fond = new THREE.Mesh(FOND, voile(0xffffff, 0.3)); this.tour = new THREE.Mesh(TOUR, voile(0xffffff, 0.95)); this.plein = new THREE.Mesh(FOND, voile(0xffd21f, 0.65)); this.plein.position.y = 0.02; this.tour.position.y = 0.04; this.plein.scale.setScalar(0.001);
    this.g.add(this.fond, this.plein, this.tour); this.g.scale.setScalar(0.001); this.k = 0; scene.add(this.g);
  }
  maj(dt, t, part, etat) { this.k = Math.min(1, this.k + dt * 3); const v = etat === 'pret' ? 0.5 + 0.5 * Math.sin(t * 5) : 0; this.g.scale.setScalar(this.k * (1 + v * 0.012)); this.plein.scale.setScalar(Math.max(0.001, Math.sqrt(part))); this.tour.material.color.set(etat === 'pret' ? 0xffd21f : etat === 'ferme' ? 0xff4d6d : 0xffffff); this.fond.material.opacity = etat === 'pret' ? 0.32 + v * 0.18 : 0.24; }
  retirer() { this.g.removeFromParent(); for (const m of this.g.children) m.material.dispose(); }
}
