// Une partie complète : terrain, 20 combattants, projectiles, butin et effondrement du sol.
import * as THREE from './lib/three.module.js';
import { tirelire } from './tirelire.js';
import { DEGATS_ENTRE_BOTS, MENAGEMENT, NIVEAUX, PARTIE, RAYON, RYTHME } from './reglages.js';
import { Terrain } from './terrain.js';
import { Combattant } from './combattant.js';
import { Cerveau } from './bots.js';
import { HEROS } from './sorts.js';
import { gantRobot } from './robot.js';
import { tirer as tirerCartes } from './cartes.js';
import { MANCHES } from './modes.js';
import { G, forme, vetir } from './toon.js';
import { sons } from './sons.js';

const NOMS = ['Patate', 'Kiki', 'Moustache', 'Gros Ben', 'Pixel', 'Cornichon', 'Turbo', 'Nono', 'Biscotte', 'Zozo', 'Tornade', 'Mimi', 'Raclette', 'Boulon', 'Chipie', 'Gaspard', 'Tatane', 'Flash', 'Croûton', 'Pépite', 'Bidule', 'Zigzag'];
const BRUITS = ['BIM', 'BAM', 'VLAN', 'PAF', 'BOUM'];
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const lumineux = (c) => new THREE.MeshBasicMaterial({ color: c, fog: false });
const JAUNE = lumineux(0xffe04a), BLANC = lumineux(0xffffff), MENTHE = lumineux(0x7dff6a), ORANGE = lumineux(0xffa21f);
const RAYON_LUMIERE = new THREE.CylinderGeometry(0.5, 0.8, 1, 16, 1, true);
const teinte = {}; const lum = (c) => (teinte[c] ??= lumineux(c));
const POINTE = new THREE.ConeGeometry(0.2, 1.1, 6).rotateX(Math.PI / 2);

function formeTir(o) {
  if (o.type === 'gant') { const g = vetir(o.skin, () => gantRobot(1)); g.scale.setScalar(1.25); return g; }
  const k = o.gros ?? 1;
  if (o.type === 'gland' || o.type === 'neige') { const g = new THREE.Group(); g.add(forme('vol-' + o.type, FORMES[o.type])); g.scale.setScalar(k); return g; }
  if (DESSINS[o.type]) { const g = new THREE.Group(); for (const [geo, c, e, y] of DESSINS[o.type]) { const m = new THREE.Mesh(geo, c === 'teinte' ? lum(o.couleur ?? 0x7fe0ff) : lum(c)); m.scale.setScalar(e); m.position.y = y; g.add(m); } g.scale.setScalar(k); return g; }
  const [geo, mat, s] = { epine: [POINTE, MENTHE, 1], balle: [POINTE, ORANGE, 1.15], foudre: [G.boule, JAUNE, 0.36 * (o.gros ?? 1)] }[o.type];
  const g = new THREE.Group(), coeur = new THREE.Mesh(geo, BLANC); coeur.scale.setScalar(0.55); coeur.position.y = 0.6; g.add(new THREE.Mesh(geo, mat), coeur); g.scale.setScalar(s); return g;
}

// Les tirs lumineux : [forme, couleur, échelle, hauteur], du plus grand au plus petit
const CROISSANT = new THREE.TorusGeometry(1.2, 0.2, 6, 18, 2.4).rotateZ(Math.PI / 2 - 1.2).rotateX(Math.PI / 2).translate(0, 0, -0.8), VAGUE = new THREE.TorusGeometry(1.3, 0.42, 7, 16, 2.2).rotateZ(Math.PI / 2 - 1.1).rotateX(Math.PI / 2).translate(0, 0, -0.9);
const FLECHE = new THREE.CylinderGeometry(0.07, 0.07, 1.5, 6).rotateX(Math.PI / 2).translate(0, 0, -0.5), GOUTTE = new THREE.ConeGeometry(0.42, 1.3, 9).rotateX(-Math.PI / 2).translate(0, 0, -0.55);
const DESSINS = {
  lame: [[CROISSANT, 0xff9a4a, 1, 0], [CROISSANT, 0xffffff, 0.86, 0.12]], vague: [[VAGUE, 0x2f9bf0, 1, 0], [CROISSANT, 0xd6f6ff, 1, 0.35]],
  fleche: [[FLECHE, 0xffe04a, 1.2, 0], [POINTE, 0xffffff, 0.8, 0]], feu: [[GOUTTE, 0xff5a1f, 1, 0], [G.boule, 0xff8a2a, 0.46, 0], [G.boule, 0xffe04a, 0.3, 0.3]],
  fantome: [[GOUTTE, 0x9dff6a, 1, 0], [G.boule, 0xc8ff9a, 0.44, 0], [G.petite, 0x1d3a1a, 0.12, 0.42]], bulle: [[G.boule, 'teinte', 0.62, 0], [G.petite, 0xffffff, 0.2, 0.52]],
};
const SOLS = { epine: [MENTHE, 0x8dff6a], glace: [lum(0xa8ecff), 0x5cc8ff], feu: [lum(0xff7a2a), 0xff7a2a], lanterne: [lum(0xc8ff4a), 0xb5ee3c], source: [lum(0x7fe0ff), 0x5cc8ff] };

export class Partie {
  /** ui affiche tout : mot, nombre, journal, annonce, compteur, choisir, blesse. */
  constructor({ scene, fx, ui, niveau, noms, mode, map, tournoi = null, ligne = null }) {
    const moi = ligne?.moi ?? 0; // en ligne, chacun est le joueur sur son propre écran
    Object.assign(this, { scene, fx, ui, tournoi, ligne, noms, mode, map, t: 0, tGeyser: 14, pieces: 0, bossBattus: 0, boss: null, monEquipe: mode.equipe ? noms[moi].equipe : null, gel: 0, fini: null, tirs: [], pieges: [], dangers: [], objetsVol: [], attente: [], butins: [] });
    this.regler(niveau); this.terrain = this.batir(); scene.add(this.terrain.groupe);
    const a = Math.random() * 6.28, d = Math.random() * (mode.duel ? 1.5 : mode.boss ? 4 : 12), centre = ligne?.zone ?? { x: Math.cos(a) * d, z: Math.sin(a) * d }; this.zone = { ...centre, etape: 0, temps: mode.premier, r: 90, fini: false };
    this.placerButin(); this.combattants = this.departs().map((c, i) => { const n = noms[i], f = new Combattant(this, HEROS[n.h], n.nom, c.x, c.z, i === moi, { skin: n.skin, equipe: n.equipe, trainee: ligne ? tirelire.objet('trainee', n.trainee) : i ? null : tirelire.objet('trainee', tirelire.equipe('trainee')) }); for (const id of n.cartes ?? tirerCartes(mode.cartes, [], mode.dorees).map((k) => k.id)) f.prendre(id); if (n.humain) f.humain = true; if (tournoi) this.equiper(f, i); f.vie = f.vieMax; if (ligne) { f.distant = i !== moi && (!ligne.hote || !!n.humain); if (ligne.hote && !n.humain) f.cerveau = new Cerveau(); } else if (i) f.cerveau = new Cerveau(); return f; });
    this.joueur = this.combattants[moi]; this.vivants = this.combattants.length; this.effetKo = tirelire.objet('ko', tirelire.equipe('ko')); this.preparerZone(); if (mode.boss && ligne?.hote !== false) this.plusTard(6, () => this.lacherBoss(1));
  }
  batir() { return new Terrain(this.ligne?.graine ?? Math.floor(Math.random() * 1e6), this.map); }
  /** Le niveau des bots, choisi dans les réglages. En mode Sans fin, il monte à chaque manche. */
  regler(n) { this.niveau = this.tournoi ? MANCHES.niveau(NIVEAUX[n], this.tournoi.manche) : NIVEAUX[n]; }
  /** Mode Sans fin : le joueur retrouve ses cartes, ses objets et ses K.-O. Les autres, gagnants eux aussi, arrivent avec les leurs. */
  equiper(f, i) {
    const t = this.tournoi; if (!i) { for (const id of t.cartes) f.prendre(id); f.kos = t.kos; f.majVie(); if (t.objets) f.objets = { ...t.objets }; return; }
    for (let n = MANCHES.cartes(t.manche, t.cartes.length); n > 0; n--) f.prendre(tirerCartes(1, f.cartes)[0].id); if (t.manche > 1) f.kos = t.manche;
  }
  static composer(moi, hero, mode) {
    const n = [...NOMS].sort(() => Math.random() - 0.5); let tenues = 5; // peu de tenues différentes en même temps, pour ne pas alourdir le chargement
    return Array.from({ length: mode.combattants }, (_, i) => ({ equipe: mode.equipe ? Math.floor(i / mode.equipe) : null, ...(i ? { nom: n[i], h: Math.floor(Math.random() * HEROS.length), skin: tenues-- > 0 ? tirelire.tenueBot() : 0 } : { nom: moi, h: hero, skin: tirelire.tenue(HEROS[hero].id) }) }));
  }

  /** Des points de départ éloignés les uns des autres. Une équipe part ensemble. */
  departs() {
    if (this.mode.duel) return [-9, 9].map((x) => this.terrain.cases.filter((c) => !this.terrain.obstacles.some((o) => dist(o, c) < o.r + 1.2)).sort((a, b) => dist(a, { x, z: 0 }) - dist(b, { x, z: 0 }))[0]);
    const { equipe, combattants, bord } = this.mode; if (!equipe) return this.eparpiller(combattants, bord);
    return this.eparpiller(combattants / equipe, bord).flatMap((c) => { const l = [c]; for (const v of [...c.voisins, ...c.voisins.flatMap((x) => x?.voisins ?? [])]) if (v && l.length < equipe && !l.includes(v) && !this.terrain.obstacles.some((o) => dist(o, v) < o.r + 0.9)) l.push(v); while (l.length < equipe) l.push(c); return l; });
  }
  eparpiller(n, bord) {
    const libres = this.terrain.cases.filter((c) => Math.hypot(c.x, c.z) < bord && !this.terrain.glisse(c) && !c.voisins.includes(null) && !this.terrain.obstacles.some((o) => dist(o, c) < o.r + 1.2)), choix = [libres[Math.floor(Math.random() * libres.length)]];
    while (choix.length < n) { let m = null, d0 = -1; for (const c of libres) { const d = Math.min(...choix.map((o) => dist(o, c))); if (d > d0) { d0 = d; m = c; } } choix.push(m); }
    return choix.sort(() => Math.random() - 0.5);
  }

  // ---------- Boucle ----------
  maj(dt) {
    this.t += dt; const T = this.terrain;
    T.maj(dt, (c) => { const k = this.pres(c); if (k) { this.fx.poussiere(c, 5, 2); this.fx.secouer(0.16 * k); sons.eboule(k, this.cote(c)); } });
    this.majZone(dt);
    const pretes = this.attente.filter((a) => (a.t -= dt) <= 0); this.attente = this.attente.filter((a) => a.t > 0); for (const a of pretes) a.f();
    this.dangers = this.dangers.filter((d) => { if (d.suit) { d.x = d.suit.p.x; d.z = d.suit.p.z; } return (d.t -= dt) > 0; });
    if (this.map.geysers && !this.fini && (this.tGeyser -= dt) <= 0) this.geyser();
    if (this.mode.retour && !this.fini) for (const f of this.combattants) if (!f.vivant && f.retour > 0 && (f.retour -= dt) <= 0) this.ramener(f);
    for (const f of this.combattants) if (f.vivant) { f.cerveau?.agir(this, f, dt); f.maj(this, dt); f.trace?.maj(dt, f.p, f.mode === 'sol' && !f.cache); }
    this.ecarter(); this.majTirs(dt); this.majPieges(dt); this.majButin(dt);
  }
  /** On ne se marche pas dessus. */
  ecarter() {
    const T = this.terrain, l = this.combattants.filter((f) => f.vivant && f.mode === 'sol' && f.action !== 'dash' && !f.saut);
    const pousser = (p, x, z) => { if (T.sur(p.x + x, p.z + z, 0.35)) { p.x += x; p.z += z; } };
    for (let i = 0; i < l.length; i++) for (let k = i + 1; k < l.length; k++) { const a = l[i], b = l[k], dx = b.p.x - a.p.x, dz = b.p.z - a.p.z, d = Math.hypot(dx, dz) || 0.01, m = RAYON * (a.taille + b.taille); if (d < m) { const q = (m - d) / 2 / d; if (!a.distant) pousser(a.p, -dx * q, -dz * q); if (!b.distant) pousser(b.p, dx * q, dz * q); } }
  }
  /** Un geyser de lave jaillit, souvent près du joueur, après un avertissement au sol. */
  geyser() {
    this.tGeyser = 1.1 + Math.random() * 1.3; if (this.mode.duel) this.tGeyser *= 3; const h = this.ligne && this.combattants.filter((f) => f.humain && f.vivant), p = (h?.[Math.floor(Math.random() * h.length)] ?? this.joueur).p, pres = Math.random() < 0.6, l = this.terrain.cases.filter((c) => c.etat === 'sol' && (!pres || dist(c, p) < 15)), c = l[Math.floor(Math.random() * l.length)]; if (!c) return; const r = 2.9, o = { x: c.x, z: c.z }; this.jaillir(o, r); }
  jaillir(o, r = 2.9) {
    this.danger(null, o, r, 1.25);
    this.plusTard(1.25, () => {
      const k = this.pres(o); if (k) { this.fx.onde({ x: o.x, y: 0, z: o.z }, r, false, 0xff5a1f); for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, v = Math.random() * 3.2; this.fx.grain(o.x + Math.cos(a) * v * 0.3, 0.3, o.z + Math.sin(a) * v * 0.3, Math.cos(a) * v, 9 + Math.random() * 13, Math.sin(a) * v, 0.24 + Math.random() * 0.26, 0.9, [0xff5a1f, 0xffb52a, 0xffe04a][i % 3], 0.6, 26); } this.bruit(o, 'feu', 0.25); }
      for (const f of this.combattants) { const dx = f.p.x - o.x, dz = f.p.z - o.z, d = Math.hypot(dx, dz) || 1; if (f.vivant && f.mode === 'sol' && d < r + 0.4) this.infliger(f, f.humain ? 26 : 16, { dx: dx / d, dz: dz / d, recul: 13, lourd: true }); }
    });
  }
  // ---------- Équipes et boss ----------
  allies(a, b) { return a !== b && a?.equipe !== null && a?.equipe === b?.equipe; }
  /** Les équipes qui ont encore quelqu'un debout. */
  equipes() { return new Set(this.combattants.filter((c) => c.vivant).map((c) => c.equipe)); }
  ramener(f) { const a = this.combattants.find((c) => c !== f && c.vivant && c.equipe === f.equipe); if (!a) { f.retour = 0; return; } const r = this.refuge(a.p); f.revenir(this, r); this.vivants++; this.ui.compteur(this.vivants); if (f.estJoueur) this.ui.annonce('TE REVOILÀ', 'vert'); }
  lacherBoss(n) {
    if (this.fini) return; const l = HEROS.map((_, i) => i).filter((i) => HEROS[i] !== this.combattants[0].hero && !(this.vus ??= []).includes(i)), h = l[Math.floor(Math.random() * l.length)]; this.vus.push(h); const c = this.refuge({ x: this.zone.x, z: this.zone.z });
    const f = this.boss = new Combattant(this, HEROS[h], HEROS[h].n, c.x, c.z, false, { equipe: 9, boss: n, skin: n === 3 ? 3 : 0 }); f.cerveau = new Cerveau(); f.p.y = 26; f.mode = 'retour'; f.vy = -10; this.combattants.push(f); this.vivants++; this.ui.annonce(`BOSS ${n} SUR ${this.mode.boss}`, 'rouge'); this.ui.boss(f); sons.alarme();
  }
  /** Un boss de moins : tout le monde se soigne, deux coffres dorés tombent, puis le suivant arrive. */
  bossBattu() {
    const n = ++this.bossBattus; this.boss = null; this.ui.boss(null); if (n >= this.mode.boss) return this.gagner(); this.ui.annonce('BOSS BATTU !', 'jaune'); sons.coffre();
    for (const f of this.combattants) if (f.equipe === 0) { if (!f.vivant) this.ramener(f); f.vie = f.vieMax; }
    for (const k of [-1, 1]) { const c = this.refuge({ x: this.joueur.p.x + k * 5, z: this.joueur.p.z - 4 }); this.lacher('dore', c.x, c.z).chute = 14; } this.plusTard(11, () => this.lacherBoss(n + 1));
  }
  gagner() { const f = this.joueur; if (!f.vivant) { const r = this.refuge(this.combattants.find((c) => c.vivant && c.equipe === f.equipe)?.p ?? f.p); f.revenir(this, r); f.p.y = 0; f.mode = 'sol'; } this.fini = { gagne: true, place: 1, total: this.total() }; }
  total() { return this.mode.boss ? 2 : this.mode.equipe ? this.mode.combattants / this.mode.equipe : this.mode.combattants; }
  plusTard(t, f) { this.attente.push({ t, f }); }
  /** De 1 (sur le joueur) à 0 (hors de l'écran). */
  pres(p) { return Math.max(0, 1 - dist(p, (this.suivi ?? this.joueur).p) / 32); }
  /** Côté d'où vient un son, de -1 (gauche) à 1 (droite). */
  cote(p) { return (p.x - this.joueur.p.x) / 26; }
  /** Les sons du joueur passent devant ceux des autres. */
  bruit(p, nom, secousse = 0) { const k = this.pres(p); if (!k) return; sons[nom](p === this.joueur.p ? 1 : k * 0.6, this.cote(p)); if (secousse) this.fx.secouer(secousse * k); }
  mot(t, p, o) { if (this.pres(p)) this.ui.mot(t, p, o); }
  arc(f, r, tour = false) { if (this.pres(f.p)) this.fx.arc(f.p, Math.atan2(f.dir.x, f.dir.z), r, f.hero.c, tour); }
  boum(f, p, r, secousse) { if (this.pres(p)) this.fx.onde(p, r, true, f.hero.proche || f.hero.id === 'etoile' ? null : f.hero.c); this.bruit(p, 'onde', secousse); }

  /** Nombre de combattants attendus à cet instant, d'après RYTHME. */
  attendus() { const t = this.t / this.mode.tempo, q = this.mode.combattants / PARTIE.combattants, i = RYTHME.findIndex(([x]) => x > t); if (i < 0) return 1; const [t0, n0] = RYTHME[i - 1], [t1, n1] = RYTHME[i]; return (n0 + ((n1 - n0) * (t - t0)) / (t1 - t0)) * q; }

  // ---------- Combat ----------
  ennemis(f, r) { return this.combattants.filter((o) => o !== f && o.vivant && o.mode === 'sol' && !this.allies(f, o) && dist(o.p, f.p) < r + RAYON * o.taille).sort((a, b) => dist(a.p, f.p) - dist(b.p, f.p)); }
  viseurs(o) { return this.combattants.filter((f) => f.vivant && f.cerveau?.cible === o).length; }
  /** Petite aide à la visée : si un ennemi est presque dans l'axe, on le vise. */
  assister(f, a) { let m = 0.13, r = a; for (const o of this.ennemis(f, 13)) { const b = Math.atan2(o.p.x - f.p.x, o.p.z - f.p.z), d = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))); if (d < m) { m = d; r = b; } } return r; }

  /** Tout ce qui fait mal passe par ici. continu : feu et pièges. chute : tombé dans le vide. secondaire : ne déclenche pas d'autres cartes. */
  infliger(c, n, { par = null, dx = 0, dz = 0, recul = 0, continu = false, chute = false, lourd = false, secondaire = false, statut = null } = {}) {
    if (!c.vivant || this.fini || (par && this.allies(par, c)) || (!chute && (c.mode !== 'sol' || (c.invul > 0 && !continu)))) return false;
    if (par && !chute) { if (this.mode.duel) n *= 0.62 * (par.cerveau ? 0.55 + this.niveau.degats * 0.6 : 1); else if (c.humain && par.humain) n *= 0.62; else if (c.humain) n *= this.niveau.degats * (par.boss ? 1 : Math.min(1, 0.45 + this.t / (180 * this.mode.tempo))); else if (par.humain) n *= this.niveau.force; else if (this.mode.boss) n *= par.boss ? 0.55 : 0.42; else n *= DEGATS_ENTRE_BOTS * (this.vivants <= this.attendus() ? MENAGEMENT : 1.3); c.agresseur = par; c.tAgresseur = 6; }
    c.calme = 0; const abs = Math.min(c.bouclier, n), reel = Math.min(c.vie, n - abs); c.bouclier -= abs; c.vie -= n - abs;
    if (par && !chute) { par.degats += reel; if (par.m.vol) par.soigner(reel * par.m.vol); }
    if (!continu && !chute) this.encaisser(c, n, { par, dx, dz, recul, lourd, secondaire });
    if (c.vie <= 0) this.ko(c, par, chute); else if (statut) this.affecter(c, statut); return true;
  }
  /** Effets qui durent : sonné, ralenti ou changé en crapaud. */
  affecter(c, { etourdi = 0, ralenti = 0, crapaud = 0 }) {
    if (c.boss) { etourdi *= 0.25; crapaud = 0; ralenti *= 0.5; }
    if (etourdi) { c.etourdi = Math.max(c.etourdi, etourdi); if (c.action !== 'dash') { c.action = null; c.saut = null; } } if (crapaud) { c.crapaud = crapaud; c.action = null; c.saut = null; }
    if (ralenti) { c.ralenti = Math.max(c.ralenti, ralenti); c.tRalenti = Math.max(c.tRalenti, 1.4); }
  }
  encaisser(c, n, { par, dx, dz, recul, lourd, secondaire }) {
    const k = recul * (par?.m.recul ?? 1) * c.m.stable * (1 + 0.55 * (1 - Math.max(0, c.vie) / c.vieMax)); // moins il a de vie, plus il s'envole
    c.v.x += dx * k; c.v.z += dz * k; this.montrerCoup(c, n, { par, dx, dz, lourd });
    if (!par || secondaire) return;
    if (par.m.feu) { c.feu = 2; c.dpsFeu = par.m.feu; c.parFeu = par; } if (par.m.glace) { c.ralenti = Math.max(c.ralenti, par.m.glace); c.tRalenti = 1.3; }
    if (par.m.etincelle && ++par.coups % 3 === 0) this.rebond(par, c, 1, par.m.etincelle, 8);
  }
  /** Ce qu'on voit et qu'on entend d'un coup. */
  montrerCoup(c, n, { par, dx, dz, lourd }) {
    const pres = this.pres(c.p), moi = par?.estJoueur || c.estJoueur; c.flash = 0.07; c.blanchir(true); c.modele.ecrase = Math.min(1, c.modele.ecrase + 0.35);
    if (pres) { const q = { x: c.p.x - dx * 0.4, y: 1.3, z: c.p.z - dz * 0.4 }; this.fx.choc(q, lourd ? 3.4 : moi ? 2.5 : 1.7); this.fx.etincelles(q, dx, dz, moi ? 9 : 4); sons[lourd ? 'lourd' : 'coup'](pres * (moi ? 1 : 0.35), this.cote(c.p)); }
    if (moi) {
      this.ui.nombre(Math.round(n), c.p, c.estJoueur); if (c.estJoueur) this.ui.blesse(); else if (lourd || Math.random() < 0.25) this.ui.mot(BRUITS[Math.floor(Math.random() * BRUITS.length)], c.p, { taille: lourd ? 1.3 : 1 });
      this.gel = Math.max(this.gel, lourd ? 0.08 : c.estJoueur ? 0.03 : 0.045); this.fx.secouer(lourd ? 0.8 : 0.32);
    }
  }
  /** Tombé dans le vide. */
  tomber(f) { this.infliger(f, PARTIE.degatsChute * (this.zone.fini ? 2 : 1), { par: f.tAgresseur > 0 ? f.agresseur : null, chute: true }); }
  ko(c, par, chute) {
    if (par === c || !par?.vivant) par = null;
    if (c.m.chance && !c.relevee) { c.relevee = true; c.m.chance = 0; c.vie = c.vieMax * 0.5; c.invul = 1.5; this.relever(c); return; }
    const place = this.mode.equipe ? this.equipes().size : this.vivants, sol = !chute && this.terrain.solide(c.p.x, c.p.z) ? { x: c.p.x, z: c.p.z } : this.refuge(c.p); c.vie = 0; c.vivant = false; this.vivants--; this.temoin?.('ko', { par, c, chute, t: this.t, vie: par ? Math.max(1, Math.round((par.vie / par.vieMax) * 100)) : 0 });
    if (par) { par.kos++; par.majVie(); par.soigner(PARTIE.soinKo); par.dashs = Math.max(par.dashs, par.m.dashes); par.recharge.dash = 0; par.recharge.ulti = Math.max(0, par.recharge.ulti - PARTIE.ultiKo); }
    this.montrerKo(par, c, chute, sol);
    if (!this.mode.duel) this.depouiller(c, par, sol); this.suites(c, par, place);
  }
  /** Ce qu'on voit et qu'on entend d'un K.-O. */
  montrerKo(par, c, chute, sol) {
    if (!chute && this.pres(c.p)) { this.fx.choc({ x: c.p.x, y: 1, z: c.p.z }, 5); this.fx.poussiere(c.p, 16, 2.6); this.fx.eclatsCouleur(c.p, c.skin?.ton ?? c.hero.c); }
    if (par?.estJoueur && this.effetKo) this.feterKo(sol);
    if (par?.estJoueur) this.enchainer(c);
    if (this.pres(sol) || par?.estJoueur) { this.ui.mot(par?.estJoueur && this.effetKo ? this.effetKo.mot : 'K.-O. !', { x: sol.x, y: 0, z: sol.z }, { h: 2.8, taille: par?.estJoueur ? 1.9 : 1.2, classe: 'rouge', duree: 1.1 }); sons.ko(par?.estJoueur || c.estJoueur ? 1 : 0.4 * this.pres(sol), this.cote(sol)); }
    this.ui.journal(par, c, chute); this.ui.compteur(this.vivants); this.compter(); c.retirer(); if (c.estJoueur) this.serieKo = this.suiteKo = 0;
  }
  /** Ce que laisse un combattant K.-O. */
  depouiller(c, par, sol) {
    if (this.tournoi?.manche > 1 ? Math.random() < MANCHES.butin(this.tournoi.manche) : c.cartes.length || Math.random() < 0.4) this.lacher('carte', sol.x, sol.z); if (Math.random() < 0.6) this.lacher(Math.random() < 0.6 ? 'potion' : 'bombe', sol.x + 0.9, sol.z);
    if (par?.estJoueur) for (let i = 0; i < 2; i++) this.lacher('piece', sol.x - 0.9 + i * 0.4, sol.z + 0.9 - i * 0.5);
  }
  /** La partie continue, ou c'est fini. place : celle du combattant K.-O. */
  suites(c, par, place) {
    if (c.boss) return this.bossBattu();
    if (this.mode.equipe) {
      const reste = this.equipes(); if (reste.has(c.equipe)) { c.retour = this.mode.retour; return; } // l'équipe tient : il reviendra
      for (const f of this.combattants) if (f.equipe === c.equipe) f.retour = 0;
      if (c.equipe === 0) this.fini = { gagne: false, par, place: this.mode.boss ? 2 : place, total: this.total() }; else if (reste.size === 1 && reste.has(0) && !this.mode.boss) this.gagner(); return;
    }
    if (c.estJoueur) this.fini = { gagne: false, par, place, total: this.total() }; else if (this.vivants === 1 && this.joueur.vivant) this.gagner();
  }
  relever(c) { if (this.pres(c.p)) this.fx.onde(c.p, 4.5); this.mot('SECONDE CHANCE', c.p, { taille: 1.2, classe: 'vert', duree: 1 }); }
  /** Les K.-O. du joueur qui s'enchaînent : double, triple... Sinon on salue les longues séries sans tomber. */
  enchainer(c) {
    this.suiteKo = this.t - (this.tKo ?? -99) < 9 ? this.suiteKo + 1 : 1; this.tKo = this.t; this.serieKo = (this.serieKo ?? 0) + 1; const n = this.suiteKo;
    const titre = n > 1 ? ['DOUBLE K.-O. !', 'TRIPLE K.-O. !', 'QUADRUPLE K.-O. !', 'MASSACRE !', 'ZBAM TOTAL !'][Math.min(4, n - 2)] : { 5: 'EN FEU !', 8: 'INARRÊTABLE !', 12: 'LÉGENDAIRE !' }[this.serieKo] ?? ''; this.ui.exploit(c, titre, n); if (titre) sons.pret('ulti');
  }
  /** L'effet de K.-O. choisi par le joueur en boutique. */
  feterKo(p) {
    const { id, c } = this.effetKo, k = c.map((x) => new THREE.Color(x).getHex()), q = { x: p.x, y: 1.4, z: p.z }, al = (v) => (Math.random() - 0.5) * v;
    if (id === 'foudre') { for (let i = 0; i < 6; i++) this.fx.foudre(p, { x: p.x + Math.sin(i * 1.05) * 4.5, z: p.z + Math.cos(i * 1.05) * 4.5 }); this.bruit(p, 'foudre'); return; }
    if (id === 'fantome') { for (let i = 0; i < 40; i++) this.fx.grain(q.x + al(1.1), 1 + Math.random(), q.z + al(1.1), al(0.8), 3 + Math.random() * 3, al(0.8), 0.3, 1.2, k[i % 2], 0.4); this.bruit(p, 'fantome'); return; }
    if (id === 'glacon') { this.fx.onde({ x: p.x, y: 0, z: p.z }, 4, false, 0x9fe4ff); for (let i = 0; i < 40; i++) this.fx.grain(q.x, 0.8, q.z, al(17), 4 + Math.random() * 9, al(17), 0.16 + Math.random() * 0.2, 1, k[i % 3], 2, 24); this.bruit(p, 'glace'); return; }
    const coups = id === 'artifice' ? 3 : 1; for (let n = 0; n < coups; n++) this.plusTard(n * 0.22, () => { const o = { x: q.x + (n ? al(5) : 0), y: id === 'artifice' ? 3.5 : 1.4, z: q.z + (n ? al(5) : 0) }; if (id === 'artifice') this.fx.choc(o, 2); for (let i = 0; i < (coups > 1 ? 30 : 60); i++) { const a = Math.random() * 6.28, h = Math.random() * 2 - 1, r = Math.sqrt(1 - h * h) * (coups > 1 ? 9 : 7); this.fx.grain(o.x, o.y, o.z, Math.cos(a) * r, coups > 1 ? h * 8 + 2 : 7 + Math.random() * 8, Math.sin(a) * r, 0.15 + Math.random() * 0.08, 1.2, k[i % k.length], 2, coups > 1 ? 7 : 14); } });
  }
  /** Annonce les moments où il ne reste plus grand monde. */
  compter() {
    if (this.mode.boss) return; if (this.mode.equipe) { const n = this.equipes().size; if (n < (this.nEquipes ?? 6) && this.equipes().has(0)) { this.nEquipes = n; if (n > 1) { this.ui.annonce(n === 2 ? 'PLUS QUE 2 ÉQUIPES !' : `PLUS QUE ${n} ÉQUIPES`, n < 4 ? 'jaune' : '', 'reste'); sons.reste(); } } return; } if (!this.joueur.vivant) return; const n = this.vivants; if (n === 2) { this.ui.annonce('PLUS QUE 2, DUEL !', 'rouge', 'reste'); sons.alarme(); }
    else if ([10, 5, 3].includes(n) && n < this.mode.combattants) { this.ui.annonce(`PLUS QUE ${n} EN VIE`, n > 5 ? '' : 'jaune', 'reste'); sons.reste(); }
  }
  cone(f, { portee, angle, degats, recul }) {
    let n = 0; const { x, z } = f.dir;
    for (const c of this.ennemis(f, portee)) { const dx = c.p.x - f.p.x, dz = c.p.z - f.p.z, l = Math.hypot(dx, dz) || 1, face = (dx * x + dz * z) / l; if (face < 0 || (l > 1.6 * c.taille && Math.acos(Math.min(1, face)) > Math.atan2(angle + RAYON * 0.6 * c.taille, l))) continue; if (this.infliger(c, degats * f.puissance(), { par: f, dx: x, dz: z, recul })) n++; }
    if (!this.casser(f.p.x + x * 1.8, f.p.z + z * 1.8, 1.7, { par: f, degats: degats * f.puissance() }) && !n) this.bruit(f.p, 'vent');
  }
  cercle(f, p, r, o) { for (const c of this.combattants) { if (c === f || !c.vivant || this.allies(f, c)) continue; const dx = c.p.x - p.x, dz = c.p.z - p.z, l = Math.hypot(dx, dz) || 1; if (l < r + RAYON * 0.7 * c.taille && !o.pris?.has(c)) { o.pris?.add(c); this.infliger(c, o.degats * f.puissance(), { ...o, par: f, dx: dx / l, dz: dz / l }); } } this.casser(p.x, p.z, r, { par: f, degats: o.degats * f.puissance() }); }
  attirer(f, c) { if (c.boss) return; const dx = f.p.x - c.p.x, dz = f.p.z - c.p.z, l = Math.hypot(dx, dz) || 1, k = Math.max(0, l - 1.8) * 6.2; this.jeter(c, (dx / l) * k, (dz / l) * k); }
  /** Envoie valser quelqu'un. */
  jeter(c, vx, vz) { c.v.x = vx; c.v.z = vz; c.etourdi = 0.45; c.action = null; c.saut = null; }
  /** Un éclair qui saute d'ennemi en ennemi. */
  rebond(f, c, n, degats, portee) {
    const vus = new Set([c, f]); let de = c;
    for (let i = 0; i < n; i++) { const a = de, s = this.ennemis(a, portee).find((o) => !vus.has(o)); if (!s) return; vus.add(s); de = s; this.plusTard(0.07 * (i + 1), () => { if (!s.vivant) return; if (this.pres(s.p)) this.fx.foudre(a.p, s.p); const dx = s.p.x - a.p.x, dz = s.p.z - a.p.z, l = Math.hypot(dx, dz) || 1; this.infliger(s, degats * f.puissance(), { par: f, dx: dx / l, dz: dz / l, recul: 5, secondaire: true }); }); }
  }
  /** Prévient d'une attaque au sol, pour qu'on puisse l'esquiver. */
  danger(f, p, r, t, suit = null) { this.dangers.push({ par: f, x: p.x, z: p.z, r, t, suit, vu: new Map() }); if (this.pres(p)) this.fx.cible(suit ? suit.p : p, r, t, !f ? 0xff6a1f : f.estJoueur ? 0xffe04a : this.allies(f, this.joueur) ? 0x5cc8ff : 0xff3d5e); }
  briserSol(p, r, delai) { for (const c of this.terrain.cases) if (dist(c, p) < r) this.terrain.effondrer(c, delai, 7); }

  tirer(f, o) {
    const b = o.depuis ?? f.p, a = o.vers ? Math.atan2(o.vers.p.x - b.x, o.vers.p.z - b.z) : Math.atan2(f.dir.x, f.dir.z) + (o.angle ?? 0), dx = Math.sin(a), dz = Math.cos(a), c = o.cote ?? 0, m = formeTir({ ...o, skin: f.skin });
    const t = { ...o, par: f, x: b.x + dx * 0.9 + dz * c, z: b.z + dz * 0.9 - dx * c, dx, dz, reste: o.portee, m, vus: o.vus ?? new Set(o.ignore ? [o.ignore] : []) }; m.position.set(t.x, 1.15, t.z); m.rotation.y = a; this.scene.add(m); this.tirs.push(t); if (this.pres(f.p)) this.fx.lueur({ x: t.x, y: 1.2, z: t.z }, f.hero.c);
  }
  /** Un tir guidé tourne peu à peu vers l'ennemi le plus proche. */
  guider(t, dt) {
    let c = null, d0 = 9; for (const o of this.combattants) if (o !== t.par && o.vivant && o.mode === 'sol' && !this.allies(t.par, o) && !(o.invisible > 0)) { const d = dist(o.p, t); if (d < d0) { d0 = d; c = o; } } if (!c) return;
    const a = Math.atan2(t.dx, t.dz), e = Math.atan2(c.p.x - t.x, c.p.z - t.z) - a, b = a + Math.max(-t.guide * dt, Math.min(t.guide * dt, Math.atan2(Math.sin(e), Math.cos(e)))); t.dx = Math.sin(b); t.dz = Math.cos(b); t.m.rotation.y = b;
  }
  /** Garde les éléments d'une liste qui sont encore utiles. Ceux ajoutés pendant le tri (un tir qui rebondit, par exemple) sont conservés, sinon ils resteraient sur la carte. */
  trier(nom, garde) { const l = this[nom], n = l.length, gardes = l.filter(garde); this[nom] = gardes.concat(l.slice(n)); }
  majTirs(dt) { this.trier('tirs', (t) => { if (t.guide) this.guider(t, dt); if (t.grossit) { const g = 1 + t.grossit * t.vitesse * dt / (t.gros ?? 1); t.gros *= g; t.rayon *= g; t.m.scale.multiplyScalar(g); } if (t.roule) t.m.children[0].rotation.x += dt * 9; const n = Math.ceil((t.vitesse * dt) / 0.45), pas = (t.vitesse * dt) / n; let fin = false; for (let i = 0; i < n && !fin; i++) { t.x += t.dx * pas; t.z += t.dz * pas; t.reste -= pas; fin = t.reste <= 0 || this.arreter(t); } t.m.position.set(t.x, t.roule ? Math.max(1.15, t.rayon * 0.9) : 1.15, t.z); if (fin) { this.scene.remove(t.m); if (t.fin) t.fin({ x: t.x, z: t.z }); } return !fin; }); }
  /** Vrai si le tir touche quelqu'un, une caisse ou un obstacle. */
  arreter(t) {
    for (const c of this.combattants) if (c !== t.par && c.vivant && c.mode === 'sol' && !c.invul && !this.allies(t.par, c) && !t.vus.has(c) && dist(c.p, t) < t.rayon + RAYON * 0.9 * c.taille) { t.vus.add(c); if (t.degats) this.infliger(c, t.degats * t.par.puissance(), { par: t.par, dx: t.dx, dz: t.dz, recul: t.recul, lourd: t.lourd, statut: t.statut }); if (c.vivant) t.touche?.(c); if (!t.perce) return true; }
    if (this.casser(t.x, t.z, t.rayon, { par: t.par, degats: (t.degats || 6) * t.par.puissance(), une: !t.perce, vus: t.vus }) && !t.perce) return true; if (t.traverse) return false;
    if (!this.terrain.obstacles.some((o) => !o.mort && !o.bas && dist(o, t) < o.r + 0.2)) return false; if (this.pres(t)) this.fx.etincelles({ x: t.x, y: 1.1, z: t.z }, -t.dx, -t.dz, 4); return true;
  }
  lancerObjet(f, p, duree, type, arrive) { const m = forme('vol-' + type, FORMES[type]); this.scene.add(m); this.objetsVol.push({ m, de: { x: f.p.x, z: f.p.z }, a: p, t: 0, duree, arrive }); }
  /** Une zone au sol. genre : son décor. vol : rend la vie prise. soin : soigne son lanceur. hate : accélère son lanceur. */
  poserPiege(f, p, r, duree, dps, ralenti, { genre = 'epine', vol = 0, soin = 0, hate = false } = {}) {
    const [matiere, teinteSol] = SOLS[genre];
    const m = new THREE.Group(); m.position.set(p.x, 0, p.z);
    for (let i = 0; i < 26; i++) { const a = i * 2.4, d = Math.sqrt(i / 26) * r * 0.95, e = new THREE.Mesh(POINTE, i % 3 ? matiere : BLANC); e.position.set(Math.cos(a) * d, 0.25, Math.sin(a) * d); e.rotation.set(-1.25 + (i % 3) * 0.2, a, 0); e.scale.setScalar(genre === 'glace' ? 0.4 : 0.75); m.add(e); }
    if (genre === 'lanterne') m.add(forme('vol-lanterne', FORMES.lanterne));
    this.scene.add(m); if (this.pres(p)) this.fx.cible(p, r, duree, f.estJoueur ? teinteSol : this.allies(f, this.joueur) ? 0x5cc8ff : 0xff3d5e, true); this.pieges.push({ par: f, x: p.x, z: p.z, r, t: duree, dps, ralenti, m, vol, soin, hate });
  }
  majPieges(dt) {
    this.trier('pieges', (z) => { if ((z.t -= dt) <= 0) { this.scene.remove(z.m); return false; } const f = z.par; if (f.vivant && dist(f.p, z) < z.r) { if (z.soin) f.soigner(z.soin * dt); if (z.hate) f.hate = 0.3; } for (const c of this.combattants) if (c !== z.par && c.vivant && c.mode === 'sol' && !this.allies(f, c) && dist(c.p, z) < z.r) { c.ralenti = Math.max(c.ralenti, z.ralenti); c.tRalenti = 0.25; if (z.dps && this.infliger(c, z.dps * dt * f.puissance(), { par: f, continu: true }) && z.vol && f.vivant) f.soigner(z.dps * dt * z.vol); } return true; });
    this.trier('objetsVol', (o) => { o.t += dt; const k = Math.min(1, o.t / Math.min(o.duree, 0.55)); o.m.position.set(o.de.x + (o.a.x - o.de.x) * k, 0.4 + Math.sin(k * Math.PI) * 3 + (1 - k), o.de.z + (o.a.z - o.de.z) * k); o.m.rotation.set(k * 6, 0, k * 4); if (o.t < o.duree) return true; this.scene.remove(o.m); o.arrive(); return false; });
  }

  // ---------- Butin ----------
  placerButin() {
    if (this.mode.duel) return;
    const T = this.terrain, n = T.iles.length - 1, semer = (type, total, centre, marge) => { for (let i = 0; i < total; i++) { const p = T.place(i < centre ? 0 : 1 + (i % n), marge); if (p) this.lacher(type, p.x, p.z); } };
    const k = this.tournoi ? MANCHES.butin(this.tournoi.manche) : 1; semer('coffre', Math.round(PARTIE.coffres * k), 12, 0.9); semer('caisse', PARTIE.caisses, 14, 0.6); semer('piece', 26, 6, 0.3);
  }
  lacher(type, x, z) {
    const m = forme('butin-' + type, FORMES[type]); m.position.set(x, 0, z); if (type === 'coffre') m.rotation.y = Math.random() - 0.5; this.scene.add(m); const vie = type === 'dore' ? PARTIE.vieDore : PARTIE.vieCoffre, b = { type, x, z, m, vie, vieMax: vie, choc: 0, pris: false, k: 0, t: Math.random() * 6, age: 0, chute: 0 };
    if (['caisse', 'coffre', 'dore'].includes(type)) { b.o = { x, z, r: type === 'caisse' ? 0.62 : 0.85, bas: true }; this.terrain.obstacles.push(b.o); }
    if (type === 'dore' || type === 'carte') { const h = type === 'dore' ? 14 : 3.5, f = new THREE.Mesh(RAYON_LUMIERE, new THREE.MeshBasicMaterial({ color: type === 'dore' ? 0xffe04a : 0xff8fce, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide, fog: false })); f.scale.y = h; f.position.y = h / 2; m.add(f); }
    this.butins.push(b); this.temoin?.('pose', b); return b;
  }
  retirer(b) { b.pris = true; this.temoin?.('retire', b); this.scene.remove(b.m); if (b.o) b.o.mort = true; }
  casser(x, z, r, { par, degats, une = false, vus = null }) {
    let n = false; for (const b of this.butins) {
      if (!b.o || b.pris || b.chute > 0 || vus?.has(b) || Math.hypot(b.x - x, b.z - z) > r + 0.65) continue; vus?.add(b); if (b.type !== 'caisse') { this.taperCoffre(b, par, degats); n = true; if (une) break; continue; } this.retirer(b); n = true; const k = this.pres(b), d = Math.random();
      if (k) { sons.bois(k, this.cote(b)); for (let i = 0; i < 9; i++) this.fx.grain(b.x, 0.7, b.z, (Math.random() - 0.5) * 12, 4 + Math.random() * 6, (Math.random() - 0.5) * 12, 0.16, 0.6, i % 2 ? 0xc78a4d : 0x9a6235, 1, 28); }
      if (par.estJoueur) this.lacher('piece', b.x + 0.7, b.z); if (d < 0.75) this.lacher(d < 0.45 ? 'potion' : 'bombe', b.x, b.z); if (une) break;
    } return n;
  }
  /** On ouvre un coffre en tapant dessus. Celui qui donne le dernier coup prend les cartes. */
  taperCoffre(b, f, n) {
    b.vie -= n; b.choc = 1; const k = this.pres(b), p = { x: b.x, y: 1, z: b.z }; if (k) { sons.tape(k * (f.estJoueur ? 1 : 0.5), this.cote(b)); if (b.vie <= 0) sons.bois(k, this.cote(b)); this.fx.etincelles(p, b.x - f.p.x, b.z - f.p.z, 7); } if (f.estJoueur) { this.ui.nombre(n, b.m.position, false); this.fx.secouer(0.15); }
    if (b.vie > 0) return; this.retirer(b); if (k) { this.fx.choc(p, 3.8); this.fx.eclatsCouleur(b, '#ffd21f'); if (f.estJoueur) this.gel = Math.max(this.gel, 0.06); } if (f.estJoueur) this.ouverts = (this.ouverts ?? 0) + 1; this.offrir(f, b.type === 'dore');
  }
  majButin(dt) {
    this.butins = this.butins.filter((b) => !b.pris);
    for (const b of this.butins) {
      b.t += dt; b.age += dt; const c = this.terrain.caseEn(b.x, b.z);
      if (!c || c.etat === 'chute' || c.etat === 'vide') { if (c?.retour) { b.m.visible = false; continue; } b.m.position.y -= dt * 16; if (b.o) b.o.mort = true; if (b.m.position.y < -30) this.retirer(b); continue; }
      b.m.visible = true; if (b.type === 'caisse') continue; const proche = (r) => this.combattants.find((o) => !o.boss && (b.type !== 'piece' || o.estJoueur) && o.vivant && o.mode === 'sol' && dist(o.p, b) < r && !(o.objets[b.type] >= PARTIE.butinMax));
      if (b.type !== 'coffre' && b.type !== 'dore') {
        b.m.position.y = 0.35 + Math.sin(b.t * 3) * 0.14; b.m.rotation.y = b.t * 1.6; const f = b.age > 0.35 && proche(b.type === 'piece' ? 2.1 : 1.5); if (!f) continue; this.retirer(b);
        if (b.type === 'piece') { this.pieces++; sons.ramasse(); this.ui.mot('+5', b, { taille: 0.75, classe: 'jaune', h: 1.6 }); continue; }
        if (b.type === 'carte') this.offrir(f, false); else { f.objets[b.type]++; this.ramasser(f, b); } continue;
      }
      if (b.chute > 0) { b.chute = Math.max(0, b.chute - dt * 14); b.m.position.y = b.chute; continue; }
      b.choc = Math.max(0, b.choc - dt * 5); b.m.scale.set(1 + b.choc * 0.16, 1 - b.choc * 0.16, 1 + b.choc * 0.16); b.m.rotation.z = Math.sin(b.t * 45) * 0.12 * b.choc;
    }
  }
  ramasser(f, b) { if (f.estJoueur) { sons.ramasse(); this.ui.mot(b.type === 'potion' ? '+1 POTION' : '+1 BOMBE', b, { taille: 0.8, classe: '', h: 1.6 }); } }
  offrir(f, dore) { const t = tirerCartes(3, f.cartes, dore); if (!t.length) return; if (f.cerveau) f.prendre(t[Math.floor(Math.random() * t.length)].id); else { sons.coffre(); this.ui.choisir(t, dore); } }

  // ---------- Effondrement ----------
  preparerZone() { const z = this.zone, r = this.mode.rayons[z.etape]; if (r === undefined) { z.fini = true; z.temps = Infinity; return; } z.r = r; this.terrain.condamner((c) => dist(c, z) > r); if (!this.terrain.cases.some((c) => c.etat === 'sol' && !c.condamnee)) { const c = this.terrain.cases.filter((x) => x.etat === 'sol').sort((a, b) => dist(a, z) - dist(b, z))[0]; if (c) { c.condamnee = false; this.terrain.teinter(c); } } }
  majZone(dt) {
    const z = this.zone, avant = z.temps; z.temps -= dt; if (avant > 10 && z.temps <= 10) { this.ui.annonce('LE SOL VA TOMBER', 'rouge'); sons.alarme(); } if (z.temps > 0) return;
    const l = this.terrain.cases.filter((c) => c.condamnee || (c.etat !== 'sol' && dist(c, z) > z.r)).sort((a, b) => dist(b, z) - dist(a, z)); l.forEach((c, i) => { c.condamnee = false; this.terrain.effondrer(c, 1.6 + (i / l.length) * PARTIE.dureeEffondrement); });
    z.etape++; z.temps = this.mode.entre; const etape = z.etape;
    if (this.mode.duel) { this.plusTard(PARTIE.dureeEffondrement + 2, () => this.preparerZone()); return; }
    for (const f of this.combattants) if (f.cerveau && f.vivant && !f.boss) { const c = tirerCartes(1, f.cartes, false)[0]; if (c) f.prendre(c.id); } // les bots montent en puissance eux aussi
    this.plusTard(PARTIE.dureeEffondrement + 2, () => { this.preparerZone(); if (etape > 4) return; const c = this.refuge({ x: z.x + (Math.random() - 0.5) * z.r, z: z.z + (Math.random() - 0.5) * z.r }); this.lacher('dore', c.x, c.z).chute = 14; this.ui.annonce('COFFRE DORÉ', 'jaune'); });
  }
  /** La case sûre la plus proche, de préférence loin du vide. */
  refuge(p) {
    let m = null, d0 = 1e9; const T = this.terrain;
    for (const c of T.cases) { if (c.etat !== 'sol' || c.condamnee) continue; const d = dist(c, p) + (c.voisins.some((v) => v?.etat !== 'sol') ? 3 : 0); if (d < d0 && !T.obstacles.some((o) => !o.mort && dist(o, c) < o.r + 0.6)) { d0 = d; m = c; } }
    return m ?? T.cases.find((c) => c.etat === 'sol') ?? { x: 0, z: 0 };
  }

  liberer() { this.terrain.liberer(); for (const f of this.combattants) { f.retirer(); f.trace?.retirer(); } for (const o of [...this.butins, ...this.tirs, ...this.pieges, ...this.objetsVol]) this.scene.remove(o.m); this.fx.vider(); }
}

function coffre(P, bois = 0xb8713a, metal = 0xffc93a) {
  P.add(G.cube, bois, { p: [0, 0.4, 0], s: [1.5, 0.8, 1] }).add(G.tube, bois, { p: [0, 0.82, 0], s: [0.5, 1.5, 0.5], r: [0, 0, Math.PI / 2] });
  for (const x of [-0.55, 0.55]) P.add(G.cube, metal, { p: [x, 0.42, 0], s: [0.18, 0.88, 1.08] }).add(G.tube, metal, { p: [x, 0.82, 0], s: [0.55, 0.18, 0.55], r: [0, 0, Math.PI / 2] }); P.add(G.cube, metal, { p: [0, 0.75, 0.52], s: [0.34, 0.38, 0.14] });
}
function caisse(P) {
  P.add(G.cube, 0x9c6238, { p: [0, 0.5, 0], s: 0.94 }); const T = [0xd0935a, 0xb87a45, 0xc58850];
  for (let i = 0; i < 3; i++) { const d = (i - 1) * 0.3, c = T[i]; P.add(G.cube, c, { p: [d, 1, 0], s: [0.27, 0.06, 0.96], contour: false }); for (const s of [-1, 1]) P.add(G.cube, c, { p: [d, 0.5, s * 0.49], s: [0.27, 0.8, 0.06], contour: false }).add(G.cube, c, { p: [s * 0.49, 0.5, d], s: [0.06, 0.8, 0.27], contour: false }); }
  for (const s of [-1, 1]) for (const h of [0.08, 0.95]) P.add(G.cube, 0x6d4530, { p: [0, h, s * 0.5], s: [1.1, 0.15, 0.12], contour: false }).add(G.cube, 0x6d4530, { p: [s * 0.5, h, 0], s: [0.12, 0.15, 1.1], contour: false });
}
function potion(P) { P.add(G.boule, 0x2ee6a0, { p: [0, 0.4, 0], s: [0.4, 0.38, 0.4] }).add(G.tube, 0xeafff6, { p: [0, 0.85, 0], s: [0.15, 0.3, 0.15] }).add(G.tube, 0xc78a4d, { p: [0, 1.05, 0], s: [0.18, 0.14, 0.18] }); }
function bombe(P) { P.add(G.boule, 0x3a3f5c, { p: [0, 0.45, 0], s: 0.44 }).add(G.tube, 0x7b798c, { p: [0, 0.9, 0], s: [0.16, 0.16, 0.16] }).add(G.petite, 0xff8a2a, { p: [0.08, 1.1, 0], s: 0.13 }); }
function carte(P) { P.add(G.cube, 0xffffff, { p: [0, 0.8, 0], s: [0.8, 1.1, 0.08] }).add(G.cube, 0xff5fb0, { p: [0, 0.8, 0], s: [0.64, 0.94, 0.12], contour: false }).add(G.caillou, 0xffd21f, { p: [0, 0.8, 0], s: [0.2, 0.2, 0.12], contour: false }); }
function piece(P) { P.add(G.tube, 0xffc21a, { p: [0, 0.55, 0], s: [0.42, 0.14, 0.42], r: [Math.PI / 2, 0, 0] }).add(G.tube, 0xffe27a, { p: [0, 0.55, 0], s: [0.31, 0.17, 0.31], r: [Math.PI / 2, 0, 0], contour: false }); for (const q of [-1, 1]) P.add(G.cube, 0xe08a12, { p: [0, 0.68, q * 0.09], s: [0.3, 0.07, 0.04], contour: false }).add(G.cube, 0xe08a12, { p: [0, 0.42, q * 0.09], s: [0.3, 0.07, 0.04], contour: false }).add(G.cube, 0xe08a12, { p: [0, 0.55, q * 0.09], s: [0.34, 0.07, 0.04], r: [0, 0, q * 0.75], contour: false }); }
function gland(P) { P.add(G.boule, 0xd99a3a, { p: [0, -0.06, 0.08], s: [0.34, 0.34, 0.42] }).add(G.boule, 0x7a4a2a, { p: [0, 0.02, -0.2], s: [0.4, 0.4, 0.26] }).add(G.tube, 0x7a4a2a, { p: [0, 0.02, -0.5], s: [0.07, 0.24, 0.07], r: [Math.PI / 2, 0, 0] }); }
function neige(P) { P.add(G.galet, 0xf4fbff, { s: 0.52, flat: true }); }
function fiole(P) { P.add(G.boule, 0xff7a2a, { s: 0.38 }).add(G.tube, 0xeafff6, { p: [0, 0.42, 0], s: [0.14, 0.3, 0.14] }); }
function lanterne(P) { P.add(G.cube, 0xc8ff4a, { p: [0, 0.65, 0], s: [0.6, 0.8, 0.6] }).add(G.tube, 0x5b5140, { p: [0, 0.18, 0], s: [0.5, 0.18, 0.5] }).add(G.cone, 0x5b5140, { p: [0, 1.25, 0], s: [0.55, 0.45, 0.55], flat: true }); }
const epine = (P) => P.add(G.galet, 0x63b52f, { s: 0.4, flat: true });
export const FORMES = { gland, neige, fiole, lanterne, epine, coffre: (P) => coffre(P), dore: (P) => coffre(P, 0xffb01f, 0xffffff), caisse, potion, bombe, carte, piece };
