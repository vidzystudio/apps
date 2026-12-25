// Mode Mon archipel : les petits monstres des repaires. Un bloc, deux jambes, deux poings et des yeux qui brillent.
import * as THREE from './lib/three.module.js';
import { neutre } from './cartes.js';
import { GRAVITE, RAYON } from './reglages.js';
import { G, forme } from './toon.js';
import { MONDES } from './archipel-plan.js';

const BLANC = new THREE.MeshBasicMaterial({ color: 0xffffff }), JAMBE = 0.55;
function corps(P, k, b) {
  const plat = k !== 3 && k !== 5 && k !== 6; P.add(k === 0 || k === 9 ? G.tronc : k === 5 || k === 8 ? G.boule : k === 6 ? G.tube : G.caillou, b.corps, { p: [0, 0.98, 0], s: k ? [0.68, 0.66, 0.58] : [0.66, 1.05, 0.6], r: [0, 0.4, 0], flat: plat });
  for (const x of [-0.23, 0.23]) P.add(G.petite, new THREE.Color(...b.yeux), { p: [x, 1.05, 0.55], s: [0.1, 0.15, 0.07], r: [0, 0, x * 1.4], contour: false }); P.add(G.cube, 0x2a1836, { p: [0, 0.74, 0.56], s: [0.34, 0.09, 0.06], contour: false });
  if (k === 0) { P.add(G.tube, b.clair, { p: [0, 1.53, 0], s: [0.46, 0.06, 0.42], contour: false }).add(G.pointe, b.tete, { p: [0.12, 1.85, 0], s: [0.2, 0.6, 0.09], r: [0, 0, -0.45] }).add(G.pointe, b.tete, { p: [-0.14, 1.8, 0], s: [0.17, 0.5, 0.08], r: [0, 0, 0.55] }); }
  else if (k === 1) for (const [x, h, a] of [[0, 0.85, 0], [0.34, 0.6, -0.4], [-0.34, 0.6, 0.4]]) P.add(G.cone, b.tete, { p: [x, 1.52 + h * 0.3, -0.05], s: [0.19, h, 0.19], r: [0, 0, a], flat: true });
  else if (k === 2) for (const [x, h, a] of [[0, 0.9, 0], [0.3, 0.65, -0.5], [-0.3, 0.65, 0.5]]) P.add(G.pointe, new THREE.Color(b.tete).multiplyScalar(1.9), { p: [x, 1.55 + h * 0.25, -0.05], s: [0.2, h, 0.2], r: [0, 0, a] });
  else if (k === 3) P.add(G.boule, b.clair, { p: [0, 1.5, 0], s: [0.5, 0.22, 0.46] }).add(G.petite, 0xff3d5e, { p: [0, 1.8, 0], s: 0.2 });
  else if (k === 5) for (let i = 0; i < 6; i++) { const a = i * 1.047; P.add(G.boule, b.tete, { p: [Math.cos(a) * 0.36, 1.68, Math.sin(a) * 0.36], s: [0.42, 0.08, 0.17], r: [0, -a, -0.35] }); }
  else if (k === 6) { P.add(G.calotte, b.tete, { p: [0, 1.3, 0], s: [1.02, 0.75, 1.02] }).add(G.tube, b.clair, { p: [0, 1.3, 0], s: [0.98, 0.08, 0.98] }); for (const [x, y, z] of [[0.35, 1.92, 0.35], [-0.45, 1.8, 0.45], [0, 2.03, -0.1], [0.72, 1.65, 0.25]]) P.add(G.petite, 0xffffff, { p: [x, y, z], s: [0.16, 0.08, 0.16], contour: false }); }
  else if (k === 7) { for (const [x, y, a] of [[0.66, 1.25, -1.2], [-0.66, 1.25, 1.2], [0.5, 1.5, -0.7], [-0.5, 1.5, 0.7], [0.7, 0.85, -1.6], [-0.7, 0.85, 1.6]]) P.add(G.cone, 0xfff6e0, { p: [x, y, 0], s: [0.08, 0.32, 0.08], r: [0, 0, a] }); for (let i = 0; i < 5; i++) { const a = i * 1.257; P.add(G.petite, b.tete, { p: [Math.cos(a) * 0.22, 1.68, Math.sin(a) * 0.22], s: [0.2, 0.12, 0.2] }); } P.add(G.petite, 0xffd84a, { p: [0, 1.76, 0], s: 0.13, contour: false }); }
  else if (k === 8) { for (const y of [0.42, 1.56]) P.add(G.tube, b.tete, { p: [0, y, 0], s: [0.42, 0.16, 0.42] }); for (const y of [0.72, 1.32]) P.add(G.tube, b.clair, { p: [0, y, 0], s: [0.64, 0.05, 0.56], contour: false }); P.add(G.cone, 0x7cc454, { p: [0, 1.88, 0], s: [0.72, 0.4, 0.72], flat: true }); }
  else if (k === 9) { P.add(G.tube, b.tete, { p: [0, 1.62, 0], s: [0.5, 0.24, 0.5] }); for (let i = 0; i < 8; i++) { const a = i * 0.785; P.add(G.cube, b.tete, { p: [Math.cos(a) * 0.55, 1.62, Math.sin(a) * 0.55], s: [0.24, 0.22, 0.2], r: [0, -a, 0] }); } P.add(G.tube, 0x4a4058, { p: [0, 1.76, 0], s: [0.2, 0.06, 0.2], contour: false }).add(G.tube, 0xff5a4a, { p: [0, 1.95, 0], s: [0.07, 0.4, 0.07] }).add(G.petite, 0xff5a4a, { p: [0, 2.2, 0], s: 0.14 }); }
  else { for (const s of [-1, 1]) P.add(G.cone, b.tete, { p: [s * 0.42, 1.62, 0], s: [0.17, 0.75, 0.17], r: [0, 0, -s * 0.5], flat: true }); P.add(G.anneau, 0xffe27a, { p: [0, 0.95, 0], s: [0.86, 0.86, 0.22], r: [1.35, 0.25, 0] }); }
}
const alea = (a, b) => a + Math.random() * (b - a);

export class Bete {
  /** Parle la même langue qu'un combattant : tout ce qui le tape marche aussi sur elle. */
  constructor(j, k, p, i) {
    const b = MONDES[k].bete, e = MONDES[k].f; // e : son espèce, k : l'étape de l'archipel
    Object.assign(this, { espece: b, k, nid: p, nom: b.nom, hero: { id: 'bete', c: '#' + new THREE.Color(b.clair).getHexString(), proche: true, distance: 1.6 }, estJoueur: false, equipe: 9, boss: 0, skin: null, bete: true, cartes: [], m: neutre(), kos: 0, degats: 0, objets: {}, vivant: true, mode: 'sol', echelle: 0.92 + (i % 3) * 0.1, vieMax: b.vie, vie: b.vie });
    Object.assign(this, { v: { x: 0, z: 0 }, vy: 0, angle: Math.random() * 6, dir: { x: 0, z: 1 }, invul: 0, bouclier: 0, etourdi: 0, ralenti: 0, tRalenti: 0, crapaud: 0, invisible: 0, feu: 0, dpsFeu: 0, parFeu: null, calme: 0, flash: 0, t: Math.random() * 9, pause: alea(0.5, 2), but: null, coup: 0, repos: 1, recharge: { dash: 0, ulti: 0 }, action: null, saut: null });
    this.taille = 0.01; this.racine = new THREE.Group(); this.modele = { ecrase: 0, haut: 2.5 }; this.dos = new THREE.Group(); this.dos.add(forme('bete-corps-' + e, (P) => corps(P, e, b), 0.035)); this.racine.add(this.dos);
    this.jambes = [-0.27, 0.27].map((x) => { const g = new THREE.Group(); g.position.set(x, JAMBE, 0); g.add(forme('bete-jambe-' + e, (P) => P.add(G.tube, b.corps, { p: [0, -0.24, 0], s: [0.15, 0.5, 0.15] }).add(G.cube, b.clair, { p: [0, -0.46, 0.08], s: [0.32, 0.18, 0.44] }), 0.03)); this.racine.add(g); return g; });
    this.bras = [-0.78, 0.78].map((x) => { const g = new THREE.Group(); g.position.set(x, 1.05, 0); g.add(forme('bete-bras-' + e, (P) => P.add(e === 3 ? G.petite : G.caillou, b.clair, { p: [0, -0.22, 0.06], s: [0.23, 0.26, 0.25], flat: e !== 3 }), 0.03)); this.dos.add(g); return g; });
    const c = p.cases[1 + ((i * 2) % 6)]; this.p = this.racine.position.set(c.x, 0, c.z); this.ancre = { x: p.x, z: p.z }; j.scene.add(this.racine); this.mailles = []; this.racine.traverse((o) => { if (o.isMesh && o.castShadow) this.mailles.push([o, o.material]); });
  }
  majVie() {} soigner(n) { this.vie = Math.min(this.vieMax, this.vie + n); } puissance() { return 1; }
  blanchir(oui) { for (const [o, m] of this.mailles) o.material = oui ? BLANC : m; }
  retirer() { this.vivant = false; this.racine.removeFromParent(); }
  maj(j, dt) {
    const p = this.p, v = this.v, f = j.joueur, T = j.terrain; this.t += dt; this.calme += dt; if (this.flash > 0 && (this.flash -= dt) <= 0) this.blanchir(false);
    this.taille += (this.echelle * (this.crapaud > 0 ? 0.55 : 1) - this.taille) * Math.min(1, dt * 7); this.racine.scale.setScalar(this.taille);
    for (const k of ['etourdi', 'crapaud', 'invul', 'repos']) this[k] = Math.max(0, this[k] - dt); if ((this.tRalenti -= dt) <= 0) this.ralenti = 0;
    if (this.feu > 0) { this.feu -= dt; if (Math.random() < dt * 14) j.fx.grain(p.x, 1, p.z, 0, 3, 0, 0.18, 0.45, 0xff8a2a); j.infliger(this, this.dpsFeu * dt, { par: this.parFeu, continu: true }); if (!this.vivant) return; }
    if (this.mode === 'chute') { this.vy -= GRAVITE * dt; p.x += v.x * dt; p.z += v.z * dt; p.y += this.vy * dt; this.racine.rotation.x += dt * 7; if (p.y < -13) { this.vie = 0; j.ko(this, f.vivant ? f : null, true); } return; }
    const dx = f.p.x - p.x, dz = f.p.z - p.z, d = Math.hypot(dx, dz) || 1, loin = Math.hypot(p.x - this.ancre.x, p.z - this.ancre.z), chasse = f.vivant && f.mode === 'sol' && !(f.invisible > 0) && (d < 7.5 || (this.agresseur && this.calme < 4)) && loin < 15; let ux = 0, uz = 0, vit = this.espece.vitesse * (1 - this.ralenti);
    if (this.etourdi > 0) this.coup = 0;
    else if (this.coup > 0) { // l'attaque : elle prévient, puis saute sur place et tape
      const a = this.coup; this.coup -= dt; if (a > 0.12 && this.coup <= 0.12) { const o = this.cercle; if (this.crapaud <= 0 && f.vivant && Math.hypot(f.p.x - o.x, f.p.z - o.z) < 1.55 + RAYON * 0.6) j.infliger(f, this.espece.degats, { par: this, dx: dx / d, dz: dz / d, recul: 8 }); if (j.pres(o)) j.fx.poussiere(o, 9, 2); j.bruit(o, 'pose'); }
    } else if (chasse) { this.angle = Math.atan2(dx, dz); if (d > 1.9) { ux = dx / d; uz = dz / d; } else if (this.repos <= 0) { this.coup = 0.72; this.repos = alea(1.5, 2.2); this.cercle = { x: p.x + (dx / d) * 1.3, z: p.z + (dz / d) * 1.3 }; j.danger(this, this.cercle, 1.55, 0.6); } }
    else { vit *= 0.45; if (loin > 15) this.but = this.ancre; if (this.but) { const bx = this.but.x - p.x, bz = this.but.z - p.z, l = Math.hypot(bx, bz); if (l < 0.5) { this.but = null; this.pause = alea(1, 3.5); } else { ux = bx / l; uz = bz / l; this.angle = Math.atan2(ux, uz); } } else if ((this.pause -= dt) <= 0) { const a = Math.random() * 6.28, r = Math.random() * 4; this.but = { x: this.ancre.x + Math.sin(a) * r, z: this.ancre.z + Math.cos(a) * r }; } if (this.calme > 6) this.soigner(this.vieMax * 0.12 * dt); }
    const r = Math.min(1, dt * (Math.hypot(v.x, v.z) > vit + 2 ? 5 : 11)); v.x += (ux * vit - v.x) * r; v.z += (uz * vit - v.z) * r; const ax = p.x, az = p.z; p.x += v.x * dt; p.z += v.z * dt; T.sortirDesObstacles(p, 0.6);
    if (!T.solide(p.x, p.z)) { if (Math.hypot(v.x, v.z) > 9) { this.mode = 'chute'; this.vy = 4; j.bruit(p, 'chute'); return; } p.x = ax; p.z = az; this.but = null; } // un bon coup l'envoie dans le vide
    const allure = Math.min(1, Math.hypot(v.x, v.z) / 4), pas = Math.sin(this.t * 13) * 0.75 * allure, e = this.modele, k = this.coup > 0.12 ? 1 - (this.coup - 0.12) / 0.6 : 0, tape = this.coup > 0 && this.coup <= 0.12; e.ecrase = Math.max(0, e.ecrase - dt * 4);
    this.racine.rotation.set(0, this.angle, this.etourdi > 0 ? Math.sin(this.t * 30) * 0.15 : 0); this.jambes[0].rotation.x = pas; this.jambes[1].rotation.x = -pas; this.bras.forEach((b, i) => { b.rotation.x = k ? -2.6 * k : tape ? 0.7 : (i ? pas : -pas) * 0.8; b.position.y = 1.05 + k * 0.45; });
    this.dos.position.y = Math.abs(pas) * 0.09 + Math.sin(this.t * 2.6) * 0.025; this.dos.rotation.set(tape ? 0.5 : -0.25 * k, 0, pas * 0.1); this.dos.scale.set(1 + e.ecrase * 0.22, 1 - e.ecrase * 0.25, 1 + e.ecrase * 0.22);
  }
}
