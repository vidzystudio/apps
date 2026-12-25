// La fin d'un archipel : le héros fête ça sur place, la caméra traverse son monde jusqu'à la maison, et le portail sort de terre.
import * as THREE from './lib/three.module.js';
import { Celebration } from './celebration.js';
import { MONDES } from './archipel-plan.js';
import { sons } from './sons.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), de = (t, a, b) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); }, { sin, cos, min, max } = Math;
const FETE = 3.6, VOL = 6.2, OUVERT = 9; // le geste du héros, le vol au-dessus de l'archipel, le portail grand ouvert

export class Finale {
  /** phase(nom) est appelée à chaque changement de texte : 'titre', 'portail' puis 'bilan'. */
  constructor(j, fx, camera, phase) {
    Object.assign(this, { j, fx, camera, phase, t: 0, etape: 'titre' }); const f = this.f = j.joueur; f.action = f.saut = null; f.modele.metier = null; j.fleche && (j.fleche.visible = false); for (const v of j.volantes) v.g.visible = false; for (const g of j.fantomes.values()) g.g.visible = false;
    for (const n of j.nids) { for (const b of n.l) b.retirer(); n.l = []; n.t = 20; } j.combattants = [f]; // plus un monstre pendant la fête
    this.q = j.portail(); this.q.ouvrir(0); this.oeil = new THREE.PerspectiveCamera(); this.geste = new Celebration(j, fx, camera, { gagne: true }, 0); sons.victoire();
  }
  get fini() { return this.etape === 'bilan'; }
  sauter() { if (this.t < VOL) { this.partir(); this.t = VOL; } }
  /** Le héros est ramené devant le portail, le dos tourné : c'est là qu'il va. */
  partir() {
    if (this.parti) return; this.parti = true; this.geste.fin(); this.p0 = this.camera.position.clone(); this.q0 = this.camera.quaternion.clone(); const { f, q, j } = this, a = this.geste.acteurs[0]; for (const o of Object.values(a.objets)) o.removeFromParent();
    f.racine.rotation.order = 'XYZ'; f.racine.scale.setScalar(f.taille); f.p.set(q.x - 0.4, 0, q.z + 4.4); f.v.x = f.v.z = 0; f.angle = Math.PI; f.vie = f.vieMax; for (const c of this.geste.autres) c.racine.visible = true;
    for (const c of j.terrain.cases) for (const d of c.decors) d.groupe.visible = true; for (const b of j.butins) b.m.visible = true;
    for (const c of j.terrain.cases) for (const d of c.decors) if (d.o.z > q.z - 1 && d.o.z < q.z + 13 && Math.abs(d.o.x - q.x) < 6.5) { d.groupe.visible = false; (this.caches ??= []).push(d.groupe); } for (const x of j.terrain.filons) if (x.z > q.z + 1 && x.z < q.z + 13 && Math.abs(x.x - q.x) < 6) { x.g.visible = false; (this.caches ??= []).push(x.g); }
  }
  maj(dt) {
    this.t += dt; const { t, j, fx, f, q, camera: cam, oeil: o } = this;
    if (t < FETE) return this.geste.maj(dt); this.partir(); j.terrain.maj(dt, () => {}); fx.maj(dt); q.maj(dt); const avant = q.k; q.ouvrir(de(t, VOL - 0.5, VOL + 1.1) * 0.6 + de(t, VOL + 1.5, OUVERT - 0.5) * 0.4);
    if (t > VOL - 0.5 && q.k < 0.6) { fx.secouer(0.22); if (Math.random() < dt * 40) fx.poussiere({ x: q.x + (Math.random() - 0.5) * 4, y: 0, z: q.z }, 2, 2); if (!this.gronde) { this.gronde = true; sons.eboule(1); sons.lourd(1); } }
    if (avant < 0.62 && q.k >= 0.62) { this.allume = true; sons.pret('ulti'); sons.magie(1); fx.onde({ x: q.x, y: 0, z: q.z + 0.6 }, 7, false, 0x9ff4ff); fx.secouer(0.7); const c = { x: q.x, y: 3.4, z: q.z }; fx.choc(c, 6); MONDES.forEach((m) => fx.eclatsCouleur(c, m.map.c)); }
    if (this.allume && Math.random() < dt * 22) { const a = Math.random() * 6.28, m = MONDES[Math.floor(Math.random() * 5)]; fx.grain(q.x + cos(a) * 3.4, 3.2 + sin(a) * 3, q.z + 0.3, -cos(a) * 3, -sin(a) * 3, 0.2, 0.2, 0.9, new THREE.Color(m.map.c).getHex(), 1.6, 0); }
    f.racine.rotation.set(0, f.angle, 0); f.modele.animer(dt, { t, allure: 0, action: null, tAction: 0, cote: 0, humeur: 'joie', penche: { x: 0, z: 0 } }); if (this.fini) f.angle += (Math.PI * 0.8 - f.angle) * min(1, dt * 2);
    // la caméra s'élève, traverse l'archipel, puis se pose face au portail et avance tout doucement
    const large = max(1, 1.5 / cam.aspect), r = (25 - 2 * de(t, OUVERT, OUVERT + 7)) * large, but = V(q.x + 0.6, r * 0.78, q.z + r), k = de(t, FETE, VOL), haut = sin(k * Math.PI) * 14; o.position.copy(but); o.lookAt(q.x, 2.4, q.z);
    const s = fx.secousse ** 2 * 0.3; cam.position.lerpVectors(this.p0, but, k); cam.position.y += haut; cam.position.x += sin(t * 47) * s; cam.position.y += sin(t * 61) * s; const plonge = this.plonge ??= new THREE.PerspectiveCamera(); plonge.position.copy(cam.position); plonge.lookAt(cam.position.x, 0, cam.position.z - 13); cam.quaternion.slerpQuaternions(this.q0, plonge.quaternion, de(k, 0, 0.4)).slerp(o.quaternion, de(k, 0.5, 1));
    const w = innerWidth, h = innerHeight; cam.setViewOffset(w, h, -w * 0.05 * de(t, OUVERT - 0.6, OUVERT + 0.5), 0, w, h); cam.updateMatrixWorld();
    if (this.etape === 'titre' && t > VOL - 0.4) this.passer('portail'); if (this.etape === 'portail' && t > OUVERT) this.passer('bilan');
  }
  passer(e) { this.etape = e; this.phase(e); }
  /** Rend la main au joueur, devant le portail ouvert. */
  fin() { this.camera.clearViewOffset(); this.q.ouvrir(1); for (const g of this.caches ?? []) g.visible = true; const f = this.f; if (this.parti) { f.p.set(this.q.x, 0, this.q.z + 4.6); f.racine.rotation.order = 'XYZ'; f.angle = 0; f.invul = 1; } else this.geste.fin(); for (const v of this.j.volantes) v.g.visible = true; for (const g of this.j.fantomes.values()) g.g.visible = true; }
}
