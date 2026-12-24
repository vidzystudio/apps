// La kill cam : on enregistre les dernières secondes du combat, puis on les rejoue filmées derrière celui qui met le K.-O.
import * as THREE from './lib/three.module.js';
import { sons } from './sons.js';

const PAS = 1 / 30, MEMOIRE = 4.5, AVANT = 2.8, RALENTI = 0.55; // secondes gardées, secondes rejouées avant le K.-O., durée du ralenti juste avant
const melange = (a, b, k) => a + (b - a) * k, tourne = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const pose = (m) => ({ m, x: m.position.x, y: m.position.y, z: m.position.z, rx: m.rotation.x, ry: m.rotation.y, rz: m.rotation.z, s: m.scale.x });

export class Film {
  constructor(j, fx) {
    Object.assign(this, { j, fx, images: [], faits: [], dernier: -1 }); // images : la position de tout le monde. faits : effets, sons et butins, avec leur date
    fx.temoin = (genre, o) => this.noter(genre, o); sons.temoin = (...o) => this.noter('son', o); j.temoin = (genre, b) => this.noter(genre, b);
  }
  noter(genre, o) { this.faits.push({ t: this.j.t, genre, o }); }
  /** À appeler après chaque image de combat. */
  prendre() {
    const { j } = this; if (j.t - this.dernier < PAS) return; this.dernier = j.t;
    this.images.push({
      t: j.t, heros: j.combattants.filter((f) => f.vivant).map((f) => ({ f, ...pose(f.racine), etat: f.modele.etat, blanc: f.flash > 0 })), objets: [...j.tirs, ...j.objetsVol, ...j.pieges].map((o) => pose(o.m)),
      sol: j.terrain.cases.filter((c) => c.etat !== 'sol').map((c) => ({ c, y: c.y, etat: c.etat })),
    });
    const vieux = j.t - MEMOIRE; while (this.images[0].t < vieux) this.images.shift(); if (this.faits.length > 60 && this.faits[0].t < vieux - 1) this.faits = this.faits.filter((x) => x.t >= vieux);
  }
  /** Arrête d'enregistrer. */
  couper() { this.fx.temoin = sons.temoin = this.j.temoin = null; }
}

export class KillCam {
  /** ko : { par, c, t } décrit le K.-O. à revoir. */
  constructor(film, camera, ko) {
    film.couper(); const { j, fx } = film; Object.assign(this, { j, fx, film, camera, ko, reel: 0, apres: 0, fini: false, presents: new Set(), i: 0, angle: null, t: Math.max(film.images[0].t, ko.t - AVANT) });
    this.avant = j.combattants.map((f) => [f, pose(f.racine), f.racine.visible, f.vivant]); this.sols = new Map(); // tout remettre en place à la fin
    for (const im of film.images) for (const { c } of im.sol) if (!this.sols.has(c)) this.sols.set(c, { etat: c.etat, y: c.y, condamnee: c.condamnee });
    fx.vider(); for (const l of ['tirs', 'objetsVol', 'pieges']) for (const o of j[l]) o.m.removeFromParent();
    // Les objets reviennent là où ils étaient au début du film
    this.faits = film.faits.filter((x) => x.t >= this.t); for (const x of [...this.faits].reverse()) if (x.genre === 'pose') x.o.m.visible = false; else if (x.genre === 'retire') { j.scene.add(x.o.m); x.o.m.visible = true; }
    for (const x of film.faits) if (x.t < this.t && x.genre === 'effet' && x.t + x.o.duree > this.t) this.effet(x.o, this.t - x.t); // les zones au sol déjà en place
    for (const f of j.combattants) { f.blanc = false; f.blanchir(false); } this.cible = new THREE.Vector3(); this.bouge = new THREE.Vector3(); this.montrer(); this.filmer(1);
  }
  effet(o, t = 0) { const ordre = o.mesh.renderOrder; this.fx.ajouter(o.mesh, o.duree, o.maj).renderOrder = ordre; this.fx.vivants.at(-1).t = t; }
  jouer(x) {
    if (x.genre === 'effet') this.effet(x.o); else if (x.genre === 'grain') this.fx.grain(...x.o); else if (x.genre === 'son') sons[x.o[0]]((x.o[1] ?? 1) * 0.8, x.o[2]); else if (x.genre === 'pose') x.o.m.visible = true; else x.o.m.removeFromParent();
  }
  maj(dt) {
    this.reel += dt; const reste = this.ko.t - this.t, v = reste > RALENTI ? 1 : 0.32; this.dt = dt * v; this.t += this.dt; if (reste <= 0) this.apres += dt;
    while (this.faits.length && this.faits[0].t <= this.t) this.jouer(this.faits.shift()); this.fx.maj(this.dt); this.montrer(); this.filmer(1 - Math.exp(-dt * 5)); if (this.apres > 1.5) this.fini = true;
  }
  /** Place tout le monde comme à l'instant voulu, entre deux images enregistrées. */
  montrer() {
    const l = this.film.images; while (this.i < l.length - 2 && l[this.i + 1].t <= this.t) this.i++; const a = l[this.i], b = l[this.i + 1] ?? a, k = b === a ? 0 : Math.max(0, Math.min(1, (this.t - a.t) / (b.t - a.t))), vus = new Set(), { scene, terrain } = this.j;
    const placer = (m, x, y) => { const loin = Math.hypot(y.x - x.x, y.z - x.z) > 5, q = loin ? (k < 0.5 ? 0 : 1) : k; m.position.set(melange(x.x, y.x, q), melange(x.y, y.y, q), melange(x.z, y.z, q)); m.rotation.set(tourne(x.rx, y.rx, k), tourne(x.ry, y.ry, k), tourne(x.rz, y.rz, k)); m.scale.setScalar(x.s); vus.add(m); if (m.parent !== scene) scene.add(m); m.visible = true; };
    const mort = this.t > this.ko.t; for (const x of a.heros) { if (mort && x.f === this.ko.c) continue; placer(x.m, x, b.heros.find((y) => y.f === x.f) ?? x); if (x.f.blanc !== x.blanc) { x.f.blanc = x.blanc; x.f.blanchir(x.blanc); } if (x.etat) x.f.modele.animer(this.dt ?? 0.016, { ...x.etat, t: this.t, tAction: x.etat.tAction + (x.etat.action ? this.t - a.t : 0) }); }
    for (const x of a.objets) placer(x.m, x, b.objets.find((y) => y.m === x.m) ?? x);
    for (const m of this.presents) if (!vus.has(m)) m.removeFromParent(); for (const f of this.j.combattants) if (!vus.has(f.racine)) f.racine.visible = false; this.presents = vus;
    terrain.t += this.dt ?? 0; const sol = new Map(a.sol.map((x) => [x.c, x])); for (const c of this.sols.keys()) { const x = sol.get(c); c.etat = x?.etat ?? 'sol'; c.y = x?.y ?? 0; terrain.placer(c); terrain.teinter(c); } terrain.envoyer();
  }
  /** La caméra se tient derrière l'auteur du K.-O. et regarde sa cible. Sans auteur, elle tourne autour de la victime. */
  filmer(k) {
    const { par, c } = this.ko, v = c.racine.position, q = (par ?? c).racine.position, dx = v.x - q.x, dz = v.z - q.z, d = Math.hypot(dx, dz), T = par?.taille ?? 1; if (!this.angle && this.angle !== 0) this.angle = d > 0.6 ? Math.atan2(dx, dz) : par ? par.racine.rotation.y : 0.4;
    if (par && d > 0.9) this.angle = tourne(this.angle, Math.atan2(dx, dz), k * 0.7); else if (!par) this.angle += (this.dt ?? 0) * 0.35;
    const coup = this.t > this.ko.t - RALENTI ? 1 : 0, recul = par ? 6.6 + T * 2.6 - coup * 1.4 : 12, s = Math.sin(this.angle), o = Math.cos(this.angle), cote = par ? T * (d < 5 ? 4.2 : 2.6) : 0, X = q.x - s * recul - o * cote, Z = q.z - o * recul + s * cote, Y = Math.max(0, q.y) * 0.5 + (par ? 3.6 + T * 3.4 : 8);
    const vise = par ? 0.42 + coup * 0.18 : 1; this.bouge.set(melange(q.x, v.x, vise), 1.3 + Math.max(-3, melange(q.y, v.y, vise)) * 0.7, melange(q.z, v.z, vise));
    this.camera.position.lerp(this.bouge.clone().set(X, Y, Z), k); this.cible.lerp(this.bouge, k); if (k === 1) this.cible.copy(this.bouge); const tremble = this.fx.secousse ** 2 * 0.12; this.camera.lookAt(this.cible.x + (Math.random() - 0.5) * tremble, this.cible.y, this.cible.z); this.camera.updateMatrixWorld(); this.degager(q, v);
  }
  /** Cache les décors coincés entre la caméra, le héros et sa cible. */
  degager(q, v) {
    const p = this.camera.position; for (const f of this.j.combattants) if (f !== this.ko.par && f !== this.ko.c && f.racine.visible && f.racine.position.distanceTo(p) < 6 * f.taille) f.racine.visible = false; // un curieux collé à l'objectif
    this.caches ??= new Set();
    const barre = (x, z, b, large) => { const dx = b.x - p.x, dz = b.z - p.z, l = Math.hypot(dx, dz) || 1, a = ((x - p.x) * dx + (z - p.z) * dz) / l; return a > -3 && a < l + 0.5 && Math.abs((x - p.x) * dz - (z - p.z) * dx) / l < large; }, gene = (x, z) => barre(x, z, q, 2.6) || barre(x, z, v, 1.9);
    for (const c of this.j.terrain.cases) for (const x of c.decors) if (Math.abs(x.o.x - p.x) < 22 && Math.abs(x.o.z - p.z) < 22) { if (gene(x.o.x, x.o.z)) { x.groupe.visible = false; this.caches.add(x.groupe); } else if (this.caches.delete(x.groupe)) x.groupe.visible = c.etat !== 'vide'; }
  }
  /** Remet le combat exactement dans l'état où il s'est arrêté. */
  ranger() {
    this.fx.vider(); for (const x of this.faits) if (x.genre === 'pose') x.o.m.visible = true; else if (x.genre === 'retire') x.o.m.removeFromParent(); for (const m of this.presents) m.removeFromParent();
    for (const [f, x, visible, vivant] of this.avant) { f.racine.position.set(x.x, x.y, x.z); f.racine.rotation.set(x.rx, x.ry, x.rz); f.racine.scale.setScalar(x.s); f.racine.visible = visible; if (vivant) this.j.scene.add(f.racine); }
    for (const [c, x] of this.sols) { Object.assign(c, x); this.j.terrain.placer(c); this.j.terrain.teinter(c); } this.j.terrain.envoyer(); for (const g of this.caches ?? []) g.visible = true;
  }
}
