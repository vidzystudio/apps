// La kill cam : on enregistre le combat, puis on en rejoue un extrait vu d'en haut, comme en jeu. Perdu : comment on est tombé. Gagné : sa meilleure action.
import * as THREE from './lib/three.module.js';
import { sons } from './sons.js';
import { CAMERA } from './reglages.js';

const PAS = 1 / 30, MEMOIRE = 11; // secondes gardées en permanence
const AVANT = 3, SUITE = 1, ACTION = 6.5, RALENTI = 0.55; // secondes montrées avant un K.-O., gardées après, durée maximale d'un enchaînement, ralenti juste avant le coup
const melange = (a, b, k) => a + (b - a) * k, tourne = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const pose = (m) => ({ m, x: m.position.x, y: m.position.y, z: m.position.z, rx: m.rotation.x, ry: m.rotation.y, rz: m.rotation.z, s: m.scale.x });
const MULTIPLES = ['', 'K.-O. !', 'DOUBLE !', 'TRIPLE !', 'QUADRUPLE !'];

export class Film {
  constructor(j, fx) {
    // images : la position de tout le monde. faits : effets et sons, avec leur date. butins : tout ce qui est apparu ou a disparu au sol depuis le début
    Object.assign(this, { j, fx, images: [], faits: [], butins: [], kos: [], dernier: -1, action: null, mort: null, tVue: 0 });
    fx.temoin = (genre, o) => this.noter(genre, o); sons.temoin = (...o) => this.noter('son', o); j.temoin = (genre, b) => this.noter(genre, b);
  }
  noter(genre, o) { if (genre === 'ko') this.kos.push(o); else (genre === 'pose' || genre === 'retire' ? this.butins : this.faits).push({ t: this.j.t, genre, o }); }
  /** À appeler après chaque image de combat. */
  prendre() {
    const { j } = this; if (j.t - this.dernier < PAS) return; this.dernier = j.t; const T = j.terrain;
    if (this.vRouges !== T.vRouges) { this.vRouges = T.vRouges; this.rouges = new Set(T.cases.filter((c) => c.condamnee)); } // les cases qui vont tomber ne changent qu'aux effondrements
    this.images.push({
      t: j.t, degats: j.joueur.degats, rouges: this.rouges, heros: j.combattants.filter((f) => f.vivant).map((f) => ({ f, ...pose(f.racine), etat: f.modele.etat, blanc: f.flash > 0 })), objets: [...j.tirs, ...j.objetsVol, ...j.pieges].map((o) => pose(o.m)),
      sol: T.cases.filter((c) => c.etat !== 'sol').map((c) => (c.etat === 'vide' ? (c.enVide ??= { c, y: c.y, etat: 'vide' }) : { c, y: c.y, etat: c.etat })),
    });
    const vieux = j.t - MEMOIRE; let n = 0; while (this.images[n].t < vieux) n++; if (n > 30) this.images.splice(0, n); if (this.faits[0]?.t < vieux - 3) this.faits = this.faits.filter((x) => x.t >= vieux - 1);
    this.juger();
  }
  /** Garde l'extrait si c'est la plus belle action du joueur, ou sa chute. fin : le combat s'arrête, on n'attend plus la suite. */
  juger(fin = false) {
    const { j } = this, moi = j.joueur, pret = (o) => fin || j.t >= o.t + SUITE;
    while (this.kos.length && pret(this.kos[0])) {
      const o = this.kos.shift(); if (o.c === moi) { this.mort = this.extrait(o.t - AVANT, [o]); continue; } if (o.par !== moi) continue;
      (this.miens ??= []).push(o); const l = this.miens = this.miens.filter((x) => o.t - x.t < ACTION - 2), t0 = l[0].t - 2.4, degats = this.degats(t0);
      this.garder(l.reduce((s, x) => s + 100 + (x.c.boss ? 160 : 0) + (x.chute ? 15 : 0) + Math.max(0, 60 - x.vie) * 0.7, 0) + (l.length > 1 ? 60 : 0) + Math.min(70, degats * 0.2) + (fin && j.fini?.gagne ? 35 : 0), t0, [...l], { degats, dernier: fin });
    }
    if (!this.miens && (fin || j.t > this.tVue)) { this.tVue = j.t + 0.5; const degats = this.degats(j.t - 4.5); if (degats > 25) this.garder(Math.min(90, degats * 0.2), j.t - 4.5, [], { degats }); } // pas encore de K.-O. : la plus grosse rafale
  }
  degats(t0) { return Math.round(this.j.joueur.degats - (this.images.find((x) => x.t >= t0) ?? this.images[0])?.degats || 0); }
  garder(points, t0, kos, o) { if (points >= (this.action?.points ?? 0)) this.action = { ...this.extrait(t0, kos), points, ...o }; }
  extrait(t0, kos) { const images = this.images.filter((x) => x.t >= t0 - PAS); return { images, faits: this.faits.filter((x) => x.t >= t0 - 1), kos, t0: images[0]?.t ?? t0, t1: this.j.t }; }
  /** Arrête d'enregistrer et rend l'extrait à revoir, ou rien s'il n'y a rien à montrer. */
  finir(gagne) {
    this.juger(true); this.couper(); const x = gagne ? this.action : this.mort; if (!x || x.images.length < 15) return null; const n = x.kos.length, o = x.kos.at(-1);
    x.genre = gagne ? 'action' : 'mort'; if (gagne) x.titre = n > 1 ? `${['DOUBLE', 'TRIPLE', 'QUADRUPLE'][n - 2] ?? 'ÉNORME'} K.-O.` : !n ? 'GROSSE RAFALE' : o.c.boss ? 'BOSS AU TAPIS' : o.vie <= 20 ? 'SUR LE FIL' : x.dernier ? 'LE COUP DE LA VICTOIRE' : o.chute ? 'DANS LE VIDE' : 'BIEN JOUÉ'; return x;
  }
  couper() { this.fx.temoin = sons.temoin = this.j.temoin = null; }
}

export class KillCam {
  /** x : l'extrait rendu par Film.finir. recul : le réglage de la caméra du joueur. */
  constructor(film, camera, x, recul) {
    const { j, fx } = film; Object.assign(this, { j, fx, x, camera, recul, images: x.images, kos: x.kos, reel: 0, apres: 0, fini: false, presents: new Set(), i: 0, vus: 0, t: x.t0, zoom: 1 });
    this.avant = j.combattants.map((f) => [f, pose(f.racine), f.racine.visible, f.vivant]); this.sols = new Map(); // tout remettre en place à la fin
    const noter = (c) => { if (!this.sols.has(c)) this.sols.set(c, { etat: c.etat, y: c.y, condamnee: c.condamnee }); };
    for (const c of j.terrain.cases) if (c.etat !== 'sol' || c.condamnee) noter(c); for (const im of x.images) { for (const { c } of im.sol) noter(c); if (im.rouges !== this.rouges) for (const c of this.rouges = im.rouges) noter(c); }
    fx.vider(); j.joueur.trace?.vider(); for (const l of ['tirs', 'objetsVol', 'pieges']) for (const o of j[l]) o.m.removeFromParent();
    // Les objets reviennent là où ils étaient au début de l'extrait
    this.butins = film.butins.filter((b) => b.t >= this.t); for (const b of [...this.butins].reverse()) if (b.genre === 'pose') b.o.m.visible = false; else { j.scene.add(b.o.m); b.o.m.visible = true; }
    this.faits = x.faits.filter((y) => y.t >= this.t); for (const y of x.faits) if (y.t < this.t && y.genre === 'effet' && y.t + y.o.duree > this.t) this.effet(y.o, this.t - y.t); // les zones au sol déjà en place
    for (const f of j.combattants) { f.blanc = false; f.blanchir(false); } this.cible = new THREE.Vector3(); this.point = new THREE.Vector3(); this.montrer(); this.filmer(1);
  }
  effet(o, t = 0) { const ordre = o.mesh.renderOrder; this.fx.ajouter(o.mesh, o.duree, o.maj).renderOrder = ordre; this.fx.vivants.at(-1).t = t; }
  jouer(x) { if (x.genre === 'effet') this.effet(x.o); else if (x.genre === 'grain') this.fx.grain(...x.o); else if (x.genre === 'son') sons[x.o[0]]((x.o[1] ?? 1) * 0.8, x.o[2]); }
  /** Le K.-O. qui vient, ou le dernier. */
  get ko() { return this.kos[Math.min(this.vus, this.kos.length - 1)]; }
  /** Celui d'en face : le tueur si on est tombé, sinon la cible. */
  get autre() { const o = this.ko; return o && (this.x.genre === 'mort' ? o.par : o.c); }
  maj(dt) {
    const suivant = this.kos[this.vus], reste = suivant ? suivant.t - this.t : 9, dernier = this.vus >= this.kos.length - 1; this.reel += dt;
    const lent = this.kos.length && (this.vus >= this.kos.length || reste < (dernier ? RALENTI : 0.2)); this.dt = dt * (lent ? 0.32 : 1); this.t += this.dt; if (suivant && this.t >= suivant.t) { this.vus++; this.coup(); } if (this.kos.length ? this.vus >= this.kos.length : this.t >= this.x.t1) this.apres += dt;
    while (this.butins.length && this.butins[0].t <= this.t) this.ranger1(this.butins.shift()); while (this.faits.length && this.faits[0].t <= this.t) this.jouer(this.faits.shift());
    this.fx.maj(this.dt); this.montrer(); this.tracer(); this.zoom += ((lent ? 0.86 : 1) - this.zoom) * (1 - Math.exp(-dt * 6)); this.filmer(1 - Math.exp(-dt * 6)); this.reperer(); if (this.apres > (this.kos.length ? 1.6 : 0.3)) this.fini = true;
  }
  ranger1(b) { if (b.genre === 'pose') b.o.m.visible = true; else b.o.m.removeFromParent(); }
  /** Place tout le monde comme à l'instant voulu, entre deux images enregistrées. */
  montrer() {
    const l = this.images; while (this.i < l.length - 2 && l[this.i + 1].t <= this.t) this.i++; const a = l[this.i], b = l[this.i + 1] ?? a, k = b === a ? 0 : Math.max(0, Math.min(1, (this.t - a.t) / (b.t - a.t))), vus = new Set(), { scene, terrain } = this.j;
    const placer = (m, x, y) => { const loin = Math.hypot(y.x - x.x, y.z - x.z) > 5, q = loin ? (k < 0.5 ? 0 : 1) : k; m.position.set(melange(x.x, y.x, q), melange(x.y, y.y, q), melange(x.z, y.z, q)); m.rotation.set(tourne(x.rx, y.rx, k), tourne(x.ry, y.ry, k), tourne(x.rz, y.rz, k)); m.scale.setScalar(x.s); vus.add(m); if (m.parent !== scene) scene.add(m); m.visible = true; };
    for (const x of a.heros) { if (this.kos.some((o) => o.c === x.f && this.t > o.t)) continue; placer(x.m, x, b.heros.find((y) => y.f === x.f) ?? x); if (x.f.blanc !== x.blanc) { x.f.blanc = x.blanc; x.f.blanchir(x.blanc); } if (x.etat) x.f.modele.animer(this.dt ?? 0.016, { ...x.etat, t: this.t, tAction: x.etat.tAction + (x.etat.action ? this.t - a.t : 0) }); }
    for (const x of a.objets) placer(x.m, x, b.objets.find((y) => y.m === x.m) ?? x);
    for (const m of this.presents) if (!vus.has(m)) m.removeFromParent(); for (const f of this.j.combattants) if (!vus.has(f.racine)) f.racine.visible = false; this.presents = vus;
    terrain.t += this.dt ?? 0; const sol = new Map(a.sol.map((x) => [x.c, x])); for (const c of this.sols.keys()) { const x = sol.get(c), etat = x?.etat ?? 'sol', y = x?.y ?? 0, rouge = a.rouges.has(c); if (etat === c.etat && y === c.y && rouge === c.condamnee && etat !== 'alerte') continue; Object.assign(c, { etat, y, condamnee: rouge }); terrain.placer(c); terrain.teinter(c); } terrain.envoyer();
  }
  tracer() { const { trace, racine: r } = this.j.joueur; if (trace) trace.maj(this.dt, r.position, !!r.parent && r.visible && r.position.y < 0.6 && r.position.y > -0.5); }
  /** La vue du joueur en combat : d'en haut, centrée sur lui, un peu décalée vers celui d'en face. */
  filmer(k) {
    const p = this.j.joueur.racine.position, o = this.autre?.racine.position, dx = o ? o.x - p.x : 0, dz = o ? o.z - p.z : 0, d = Math.hypot(dx, dz), q = d ? Math.min(0.4, 4.5 / d) : 0, c = this.cible; this.point.set(p.x + dx * q, 0, p.z + dz * q); c.lerp(this.point, k);
    const s = this.fx.secousse ** 2 * 0.11, t = this.t * 47, z = Math.max(1, 1.4 / this.camera.aspect) * (0.75 + this.recul * 0.05) * this.zoom, sx = Math.sin(t) * s; this.camera.position.set(c.x + sx, CAMERA.hauteur * z + Math.sin(t * 1.3) * s, c.z + CAMERA.recul * z); this.camera.lookAt(c.x + sx, 0.8, c.z - 0.5); this.camera.updateMatrixWorld(); this.degager();
  }
  /** Un arbre ou une ruine qui cache un des deux héros s'efface le temps du passage. */
  degager() {
    const deux = [this.j.joueur, this.autre].filter(Boolean).map((f) => f.racine.position); this.decors ??= this.j.terrain.cases.flatMap((c) => c.decors.map((d) => ({ c, d })));
    for (const x of this.decors) { const { o, groupe } = x.d, gene = deux.some((p) => o.z > p.z - 0.4 && o.z < p.z + 4.6 && Math.abs(o.x - p.x) < 2.3); if (gene) { groupe.visible = false; x.cache = true; } else if (x.cache) { x.cache = false; groupe.visible = x.c.etat !== 'vide'; } }
  }
  /** Les étiquettes au-dessus du joueur et de celui d'en face. */
  reperer() {
    const montrer = (id, f, nom) => {
      const e = document.getElementById(id); if (!e) return; const vu = f && f.racine.visible && f.racine.parent; e.hidden = !vu; if (!vu) return; if (nom && e.firstChild.textContent !== nom) e.firstChild.textContent = nom;
      const v = this.point.copy(f.racine.position); v.y = Math.max(0, v.y) + 3.5 * f.taille; v.project(this.camera); const l = e.offsetParent, L = l.clientWidth, H = l.clientHeight, borne = (a, m, n) => Math.max(m, Math.min(n, a)); e.style.transform = `translate(${borne(((v.x + 1) / 2) * L, 130, L - 130)}px,${borne(((1 - v.y) / 2) * H, 215, H - 220)}px) translate(-50%,-100%)`;
    }; montrer('kc-moi', this.j.joueur); montrer('kc-lui', this.autre, this.autre?.nom.toUpperCase());
  }
  /** Le mot qui claque au moment du K.-O. */
  coup() { const e = document.getElementById('kc-coup'); if (!e) return; e.textContent = this.x.genre === 'mort' ? 'K.-O. !' : MULTIPLES[Math.min(4, this.vus)]; e.animate([{ opacity: 0, scale: 2.6 }, { opacity: 1, scale: 0.92, offset: 0.12 }, { opacity: 1, scale: 1, offset: 0.2 }, { opacity: 1, scale: 1.03, offset: 0.85 }, { opacity: 0, scale: 1.05 }], { duration: 1500, fill: 'both' }); }
  /** Remet le combat exactement dans l'état où il s'est arrêté. */
  ranger() {
    this.fx.vider(); this.j.joueur.trace?.vider(); for (const b of this.butins) this.ranger1(b); for (const m of this.presents) m.removeFromParent();
    for (const [f, x, visible, vivant] of this.avant) { f.racine.position.set(x.x, x.y, x.z); f.racine.rotation.set(x.rx, x.ry, x.rz); f.racine.scale.setScalar(x.s); f.racine.visible = visible; if (vivant) this.j.scene.add(f.racine); }
    for (const [c, x] of this.sols) { Object.assign(c, x); this.j.terrain.placer(c); this.j.terrain.teinter(c); } for (const { c, d, cache } of this.decors ?? []) if (cache) d.groupe.visible = c.etat !== 'vide'; this.j.terrain.envoyer();
  }
}
