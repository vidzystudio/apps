// Une partie à plusieurs. Chacun dirige son héros sur son ordinateur, sans attendre le réseau. Celui qui a créé le salon (l'hôte) décide de tout le reste :
// dégâts, K.-O., butin, bots et sol qui tombe. Les invités rejouent les mêmes sorts chez eux, mais seulement pour les voir.
import { Partie } from './partie.js';
import { Combattant } from './combattant.js';
import { HEROS, EMPLACEMENTS } from './sorts.js';
import { parId, tirer } from './cartes.js';
import { PARTIE } from './reglages.js';
import { sons } from './sons.js';

const MODES_CORPS = ['sol', 'chute', 'retour', 'vol'], R = (v, k = 100) => Math.round(v * k), fini = (...l) => l.every(Number.isFinite), tourner = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const ENVOI = 1 / 30, CHOISIR = 7;

/** Ce que l'hôte et l'invité ont en commun : montrer un héros dirigé d'ailleurs. */
class Ensemble extends Partie {
  constructor(o) { super(o); this.tEnvoi = 0; this.combattants.forEach((f, i) => { f.num = i; f.file = []; f.fois = 0; }); this.potes = this.combattants.filter((f) => f.humain); }
  /** Un nouvel état reçu : on le range avec l'heure d'arrivée corrigée, pour que le mouvement reste régulier même si le réseau hésite. */
  noter(f, s) { const l = f.file; if (l.length && s.t <= l.at(-1).t) return; l.push(s); if (l.length > 12) l.shift(); }
  heure(t) { const e = performance.now() / 1000 - t; this.ecart = this.ecart === undefined || e < this.ecart ? e : this.ecart + (e - this.ecart) * 0.002; }
  suivre(f, dt) {
    const s = f.action && f.sorts[f.action], l = f.file; f.t += dt; f.majEtats(this, dt); if (!f.vivant) return;
    const quand = performance.now() / 1000 - (f.horloge ?? this.ecart ?? 0) - this.retard, n = l.at(-1); // on montre les autres un tout petit peu en retard, pour toujours savoir où ils vont
    if (n) {
      let a = l[0], b = n; for (let i = l.length - 1; i > 0; i--) if (l[i - 1].t <= quand) { a = l[i - 1]; b = l[i]; break; }
      const k = Math.max(0, Math.min(1.6, (quand - a.t) / (b.t - a.t || 1))), loin = Math.hypot(b.x - a.x, b.z - a.z) > 7; // un clignement ou un portail : il saute d'un coup
      const m = loin ? Math.round(Math.min(1, k)) : k; f.p.x = a.x + (b.x - a.x) * m; f.p.z = a.z + (b.z - a.z) * m; f.p.y = a.y + (b.y - a.y) * m; f.v.x = b.vx; f.v.z = b.vz; f.mode = b.mode; f.angle = tourner(a.a, b.a, Math.min(1, k)); if (f.humain) { f.entree.angle = b.e; if (b.px !== undefined) { f.point.x = b.px; f.point.z = b.pz; } }
      if (f.mode === 'sol') f.p.y = 0;
    }
    if (s && f.action === 'dash' && s.bouscule) for (const o of this.ennemis(f, 1.9)) if (!f.bouscules.has(o)) { f.bouscules.add(o); this.infliger(o, s.bouscule * f.puissance(), { par: f, dx: f.dir.x, dz: f.dir.z, recul: 12 }); }
    if (f.saut && !f.touche) f.invul = Math.max(f.invul, 0.05); if (s) { f.tAction += dt; if (s.impact && !f.touche && f.tAction >= s.impact) { f.touche = true; if (f.saut) { f.p.x = f.saut.a.x; f.p.z = f.saut.a.z; } f.frapper(this, s); } if (f.tAction >= s.duree) { f.action = null; f.saut = null; } }
    const v = f.v, allure = Math.min(1, Math.hypot(v.x, v.z) / 7.6), sa = Math.sin(f.angle), ca = Math.cos(f.angle), borne = (x) => Math.max(-1, Math.min(1, x / 7.6)), R0 = f.racine.rotation;
    if (f.mode === 'chute') R0.x += dt * 6; else R0.set(f.etourdi > 0 ? Math.sin(f.t * 30) * 0.12 : 0, f.angle, 0);
    if (f.action === 'dash' && this.pres(f.p)) this.fx.grain(f.p.x, 1.1, f.p.z, 0, 0, 0, 0.5, 0.24, f.hero.c);
    if (allure > 0.6 && !f.action && !f.hero.flotte && !f.trace && f.mode === 'sol' && (f.pas += dt) > 0.15 && this.pres(f.p)) { f.pas = 0; this.fx.poussiere(f.p, 1, 0.6); }
    const sol = f.mode === 'sol'; f.animer(dt, { t: f.t, allure: sol ? allure : 0, action: f.action, tAction: f.tAction, cote: f.cote, penche: sol ? { x: borne(v.x * ca - v.z * sa), z: borne(v.x * sa + v.z * ca) } : { x: 0, z: 0 } });
  }
  /** Le sort lancé par quelqu'un d'autre part aussi ici. */
  rejouer(f, m) {
    if (!f?.vivant || !fini(m.a, m.x, m.z, m.g)) return false; f.point.x = m.x; f.point.z = m.z;
    if (m.n === 'bombe') { if (!this.ligne.hote) f.objets.bombe = Math.max(1, f.objets.bombe); f.mode = 'sol'; return f.jeterBombe(this); } if (!EMPLACEMENTS.includes(m.n)) return false;
    f.dir = { x: Math.sin(m.a), z: Math.cos(m.a) }; f.entree.angle = m.a; f.graine = m.g; if (m.n === 'dash') f.dashs = Math.max(1, f.dashs); f.engager(this, m.n); return true;
  }
  /** Un de nos sorts part : tout le monde doit le voir. */
  recit(f, n) { const a = n === 'bombe' ? f.angle : Math.atan2(f.dir.x, f.dir.z); return { k: 'l', i: f.num, n, a: +a.toFixed(3), x: +f.point.x.toFixed(2), z: +f.point.z.toFixed(2), g: f.graine ?? 0 }; }
  corps(f) { return [R(f.p.x), R(f.p.y), R(f.p.z), R(f.v.x, 10), R(f.v.z, 10), R(f.angle), MODES_CORPS.indexOf(f.mode), R(f.entree.angle)]; }
  lireCorps(t, c) { if (!Array.isArray(c) || !fini(...c)) return null; return { t, x: c[0] / 100, y: c[1] / 100, z: c[2] / 100, vx: c[3] / 10, vz: c[4] / 10, a: c[5] / 100, mode: MODES_CORPS[c[6]] ?? 'sol', e: c[7] / 100 }; }
  /** Après un K.-O., on regarde un pote encore debout, sinon n'importe qui. */
  get regard() { const f = this.joueur; if (f.vivant) return (this.suivi = null) ?? f; if (!this.suivi?.vivant) this.suivi = this.potes.find((c) => c.vivant) ?? this.combattants.find((c) => c.vivant) ?? null; return this.suivi ?? f; }
  lacher(type, x, z) { return type === 'piece' ? { type } : super.lacher(type, x, z); } // pas de zblings entre potes
}

/** L'ordinateur de celui qui a créé le salon. */
export class PartieHote extends Ensemble {
  constructor(o) {
    super(o); this.retard = 0.06; this.recits = this.recits ?? []; this.butins.forEach((b) => { b.num ??= this.nButin = (this.nButin ?? 0) + 1; }); const T = this.terrain, tomber = T.effondrer.bind(T);
    T.effondrer = (c, t, r = 0) => { if (c.etat === 'sol' || (!r && c.retour)) (this.sols ??= []).push([c.i, +t.toFixed(2), r]); tomber(c, t, r); }; for (const f of this.combattants) f.nCartes = f.cartes.length; this.recits = [];
  }
  dire(m) { (this.recits ??= []).push(m); }
  /** Tout ce qu'il faut à un invité pour construire la même partie. */
  depart() { return { graine: this.ligne.graine, zone: { x: this.zone.x, z: this.zone.z }, noms: this.noms, departs: this.combattants.map((f) => [f.p.x, f.p.z]), butins: this.butins.map((b) => this.fiche(b)) }; }
  fiche(b) { return { n: b.num, type: b.type, x: +b.x.toFixed(2), z: +b.z.toFixed(2), chute: b.chute, a: +b.m.rotation.y.toFixed(2) }; }
  /** Un message d'un invité à propos de son héros. */
  recevoir(f, m) {
    if (m.k === 'm') { if (m.r !== f.fois || !fini(m.h, m.x, m.z, m.i)) return; const s = this.lireCorps(m.h, m.c); if (!s) return; const e = performance.now() / 1000 - m.h; f.horloge = f.horloge === undefined || e < f.horloge ? e : f.horloge + (e - f.horloge) * 0.002; s.px = m.x; s.pz = m.z; this.noter(f, s); f.invul = Math.max(f.invul, Math.min(1.2, m.i)); return; }
    if (m.k === 'l') { if (this.fini) return; if (this.rejouer(f, m)) this.dire({ ...this.recit(f, m.n), a: m.a, g: m.g, de: f.num }); }
    else if (m.k === 'vide') { if (f.vivant) this.tomber(f); }
    else if (m.k === 'boire') f.boire();
    else if (m.k === 'prend') this.donner(f, m.id);
  }
  lance(f, n) { if (!f.distant) this.dire(this.recit(f, n)); }
  maj(dt) {
    super.maj(dt); for (const f of this.potes) if (f.offres?.length && (f.tOffre -= dt) <= 0) this.donner(f, f.offres[0].l[0]);
    if ((this.tEnvoi += dt) < (this.mode.duel ? ENVOI : 1 / 20)) return; this.tEnvoi = 0; this.publier();
  }
  direCartes() { for (const f of this.combattants) while (f.nCartes < f.cartes.length) this.dire({ k: 'C', i: f.num, id: f.cartes[f.nCartes++] }); }
  publier() {
    this.direCartes();
    if (this.sols?.length) { this.dire({ k: 's', l: this.sols }); this.sols = []; }
    if (this.recits.length) { this.ligne.envoyer({ t: 'recit', l: this.recits.map((m) => (m.b ? { k: 'b', ...this.fiche(m.b) } : m)) }); this.recits = []; }
    const z = this.zone; this.ligne.envoyer({ t: 'etat', h: +(performance.now() / 1000).toFixed(3), z: z.fini ? -1 : +z.temps.toFixed(2), v: this.vivants, f: this.combattants.filter((f) => f.vivant).map((f) => [f.num, f.fois, R(f.vie, 10), R(f.vieMax), R(f.bouclier), R(f.etourdi), R(f.ralenti), R(f.invisible, 10), R(f.crapaud, 10), R(Math.max(0, f.feu), 10), f.kos, f.objets.potion, f.objets.bombe, R(f.degats), ...this.corps(f)]) }, true);
  }
  // ---------- Ce que l'hôte décide, et raconte ----------
  encaisser(c, n, o) { const x = c.v.x, z = c.v.z; super.encaisser(c, n, o); this.dire({ k: 'c', i: c.num, p: o.par?.num ?? -1, n: R(n, 10), dx: R(o.dx), dz: R(o.dz), l: o.lourd ? 1 : 0, x: R(c.v.x - x, 10), z: R(c.v.z - z, 10) }); }
  jeter(c, x, z) { super.jeter(c, x, z); this.dire({ k: 'j', i: c.num, x: R(x, 10), z: R(z, 10) }); }
  relever(c) { super.relever(c); this.dire({ k: 'S', i: c.num }); }
  montrerKo(par, c, chute, sol) { super.montrerKo(par, c, chute, sol); this.dire({ k: 'k', i: c.num, p: par?.num ?? -1, v: chute ? 1 : 0, x: R(sol.x), z: R(sol.z), n: this.vivants }); }
  preparerZone() { super.preparerZone(); const z = this.zone; this.dire({ k: 'z', r: z.r, fini: z.fini, e: z.etape, l: this.terrain.cases.filter((c) => c.condamnee).map((c) => c.i) }); }
  jaillir(o, r) { super.jaillir(o, r); this.dire({ k: 'g', x: R(o.x), z: R(o.z) }); }
  lacher(type, x, z) { const b = super.lacher(type, x, z); if (b.m) { b.num = this.nButin = (this.nButin ?? 0) + 1; this.dire({ b }); } return b; }
  retirer(b) { super.retirer(b); this.dire({ k: 'B', n: b.num }); }
  taperCoffre(b, f, n) { super.taperCoffre(b, f, n); if (!b.pris) this.dire({ k: 'V', n: b.num, v: R(b.vie), i: f.num }); }
  ramasser(f, b) { super.ramasser(f, b); if (f.distant) this.dire({ k: 'R', i: f.num, o: b.type }); }
  offrir(f, dore) {
    if (!f.humain) return super.offrir(f, dore); const l = tirer(3, f.cartes, dore); if (!l.length) return; (f.offres ??= []).push({ l: l.map((c) => c.id), d: !!dore }); if (f.offres.length === 1) this.proposer(f);
  }
  /** Le joueur est protégé pendant qu'il choisit, mais il n'a que quelques secondes : la partie continue. */
  proposer(f) { const { l, d } = f.offres[0]; f.tOffre = CHOISIR; f.invul = Math.max(f.invul, CHOISIR); if (f.distant) this.dire({ k: 'o', i: f.num, l, d }); else this.ligne.offre(l.map((id) => parId[id]), d); }
  donner(f, id) {
    const l = f.offres?.[0]?.l; if (!l) return; if (!l.includes(id)) id = l[0]; f.offres.shift(); f.prendre(id); this.direCartes(); f.invul = 0.8; if (f.estJoueur) this.ligne.choisi(); if (f.offres.length) this.proposer(f);
  }
  choisir(id) { this.donner(this.joueur, id); }
  lacherBoss(n) { super.lacherBoss(n); const f = this.boss; if (!f || f.num !== undefined) return; f.num = this.combattants.indexOf(f); f.file = []; f.fois = 0; f.nCartes = 0; this.dire({ k: 'boss', h: HEROS.indexOf(f.hero), n, x: R(f.p.x), z: R(f.p.z) }); }
  bossBattu() { super.bossBattu(); this.dire({ k: 'bb', n: this.bossBattus }); }
  ramener(f) { if (f.parti) { f.retour = 0; return; } super.ramener(f); if (!f.vivant) return; f.fois++; f.file = []; this.dire({ k: 'r', i: f.num, r: f.fois, x: R(f.p.x), z: R(f.p.z), n: this.vivants }); }
  // ---------- Fin ----------
  suites(c, par, place) {
    if (this.fini) return; c.place = place; if (c.boss) return this.bossBattu(); const { mode } = this;
    if (mode.duel) return this.finir(this.combattants.find((f) => f !== c));
    if (mode.equipe) { const reste = this.equipes(); if (reste.has(c.equipe)) { c.retour = mode.retour; this.dire({ k: 't', i: c.num, r: mode.retour }); return; } for (const f of this.combattants) if (f.equipe === c.equipe) { f.retour = 0; f.place = mode.boss ? 2 : place; } if (mode.boss || reste.size <= 1) return this.finir(this.combattants.find((f) => f.vivant)); }
    else if (this.vivants <= 1) return this.finir(this.combattants.find((f) => f.vivant));
    if (!this.potes.some((f) => f.vivant || f.retour > 0)) this.finir(null); // plus aucun pote debout : inutile de regarder les bots finir
  }
  gagner() { this.finir(this.combattants.find((f) => f.equipe === 0)); }
  finir(g) {
    if (this.fini) return; for (const f of this.combattants) if (f === g || (g && g.equipe !== null && f.equipe === g.equipe)) f.place = 1; this.fini = { ligne: true, gagnant: g?.num ?? -1 };
    this.fini.res = this.potes.map((f) => ({ i: f.num, nom: f.nom, place: f.place ?? 1, kos: f.kos, degats: Math.round(f.degats) })); this.fini.total = this.total(); this.plusTard(1.7, () => this.ligne.terminee(this.fini, this.t));
  }
  /** Un pote a quitté : son héros tombe K.-O. sur place. */
  abandonner(f) { if (f) f.parti = true; if (!f || !f.vivant || this.fini) { if (f) f.retour = 0; return; } f.distant = true; f.m.chance = 0; f.relevee = true; if (f.mode !== 'sol') f.mode = 'sol'; this.ko(f, null, false); f.retour = 0; }
}

/** L'ordinateur d'un invité. */
export class PartieInvitee extends Ensemble {
  constructor(o) { super(o); this.retard = this.mode.duel ? 0.08 : 0.11; for (const b of o.ligne.butins) this.poser(b); }
  departs() { return this.ligne.departs.map(([x, z]) => ({ x, z })); }
  placerButin() {} geyser() {} briserSol() {} ramener() {} bossBattu() {} suites() {} affecter() {} jeter() {} offrir() {} depouiller() {}
  infliger() { return false; }
  tomber() { if (this.fini) return; this.ligne.envoyer({ t: 'jeu', k: 'vide' }); }
  lance(f, n) { if (f === this.joueur) this.ligne.envoyer({ t: 'jeu', ...this.recit(f, n) }); }
  boire() { this.ligne.envoyer({ t: 'jeu', k: 'boire' }); }
  choisir(id) { this.ligne.envoyer({ t: 'jeu', k: 'prend', id }); this.ligne.choisi(); }
  majZone(dt) { const z = this.zone, avant = z.temps; z.temps -= dt; if (avant > 10 && z.temps <= 10) { this.ui.annonce('LE SOL VA TOMBER', 'rouge'); sons.alarme(); } z.temps = Math.max(0, z.temps); }
  /** Les coffres et les caisses arrêtent les tirs, mais c'est l'hôte qui les casse. */
  casser(x, z, r, { vus = null } = {}) { let n = false; for (const b of this.butins) { if (!b.o || b.pris || b.chute > 0 || vus?.has(b) || Math.hypot(b.x - x, b.z - z) > r + 0.65) continue; vus?.add(b); n = true; } return n; }
  majButin(dt) { const l = this.combattants; this.combattants = []; super.majButin(dt); this.combattants = l; } // on les anime, sans rien ramasser
  poser(b) { const o = this.lacher(b.type, b.x, b.z); o.num = b.n; o.chute = b.chute; o.m.rotation.y = b.a; if (b.type === 'dore' && b.chute) this.ui.annonce('COFFRE DORÉ', 'jaune'); }
  maj(dt) {
    super.maj(dt); if ((this.tEnvoi += dt) < ENVOI) return; this.tEnvoi = 0; const f = this.joueur; if (!f.vivant) return;
    this.ligne.envoyer({ t: 'jeu', k: 'm', r: f.fois, h: +(performance.now() / 1000).toFixed(3), x: +f.point.x.toFixed(2), z: +f.point.z.toFixed(2), i: +f.invul.toFixed(2), c: this.corps(f) }, true);
  }
  etat(m) {
    if (!fini(m.h, m.z, m.v) || !Array.isArray(m.f)) return; this.heure(m.h); const z = this.zone; z.fini = m.z < 0; z.temps = z.fini ? Infinity : Math.abs(z.temps - m.z) > 0.4 || !Number.isFinite(z.temps) ? m.z : z.temps; this.vivants = m.v;
    for (const e of m.f) {
      const f = this.combattants[e[0]]; if (!f || !f.vivant || e[1] !== f.fois || !fini(...e)) continue; const moi = f === this.joueur, etourdi = e[5] / 100;
      f.vie = e[2] / 10; f.vieMax = e[3] / 100; f.bouclier = e[4] / 100; if (moi && etourdi > f.etourdi + 0.12 && f.action !== 'dash') { f.action = null; f.saut = null; } f.etourdi = moi && Math.abs(etourdi - f.etourdi) < 0.12 ? f.etourdi : etourdi; f.ralenti = e[6] / 100; f.tRalenti = 0.3; f.crapaud = e[8] / 10; f.feu = e[9] / 10; f.dpsFeu = 0; if (f.kos !== e[10]) { f.kos = e[10]; if (moi) this.ui.compteur(); } f.objets.potion = e[11]; f.objets.bombe = e[12]; f.degats = e[13] / 100;
      if (moi) continue; f.invisible = e[7] / 10; const s = this.lireCorps(m.h, e.slice(14)); if (s) this.noter(f, s);
    }
  }
  recit1(m) {
    const f = this.combattants[m.i], par = this.combattants[m.p] ?? null, moi = f === this.joueur;
    switch (m.k) {
      case 'l': if (!moi) this.rejouer(f, m); break;
      case 'c': if (!f?.vivant) break; if (moi) { f.v.x += m.x / 10; f.v.z += m.z / 10; f.agresseur = par; f.tAgresseur = 6; } this.montrerCoup(f, m.n / 10, { par, dx: m.dx / 100, dz: m.dz / 100, lourd: !!m.l }); break;
      case 'j': if (moi && f.vivant) { f.v.x = m.x / 10; f.v.z = m.z / 10; f.etourdi = 0.45; f.action = null; f.saut = null; } break;
      case 'S': if (f) { f.relevee = true; f.m.chance = 0; f.invul = 1.5; this.relever(f); } break;
      case 'k': if (!f?.vivant) break; f.vie = 0; f.vivant = false; this.vivants = m.n; if (par) { par.kos++; par.majVie(); if (par === this.joueur) { par.dashs = Math.max(par.dashs, par.m.dashes); par.recharge.dash = 0; par.recharge.ulti = Math.max(0, par.recharge.ulti - PARTIE.ultiKo); } } if (moi) this.ligne.choisi(); this.montrerKo(par, f, !!m.v, { x: m.x / 100, z: m.z / 100 }); break;
      case 't': if (f) f.retour = m.r; break;
      case 'r': if (!f) break; f.fois = m.r; f.file = []; f.revenir(this, { x: m.x / 100, z: m.z / 100 }); this.vivants = m.n; this.ui.compteur(); if (moi) this.ui.annonce('TE REVOILÀ', 'vert'); break;
      case 'C': if (!f || !parId[m.id]) break; f.prendre(m.id); if (moi) { this.ui.cartes(); this.ligne.choisi(); } break;
      case 'o': if (moi) this.ligne.offre(m.l.map((id) => parId[id]).filter(Boolean), !!m.d); break;
      case 'R': if (moi) this.ramasser(f, { type: m.o, x: f.p.x, z: f.p.z }); break;
      case 's': for (const [i, t, r] of m.l) { const c = this.terrain.cases[i]; if (c) this.terrain.effondrer(c, t, r); } break;
      case 'z': { const z = this.zone, l = new Set(m.l); z.r = m.r; z.fini = m.fini; z.etape = m.e; this.terrain.condamner((c) => l.has(c.i)); break; }
      case 'g': this.jaillir({ x: m.x / 100, z: m.z / 100 }); break;
      case 'b': this.poser(m); break;
      case 'B': case 'V': {
        const b = this.butins.find((x) => x.num === m.n); if (!b || b.pris) break; const k = this.pres(b);
        if (m.k === 'V') { b.vie = m.v / 100; b.choc = 1; if (k) { sons.tape(k * 0.7, this.cote(b)); this.fx.etincelles({ x: b.x, y: 1, z: b.z }, 0, 1, 7); } break; }
        this.retirer(b); if (k && b.o && b.m.position.y > -1) { sons.bois(k, this.cote(b)); if (b.type === 'caisse') this.fx.poussiere(b, 8, 1.6); else { this.fx.choc({ x: b.x, y: 1, z: b.z }, 3.8); this.fx.eclatsCouleur(b, '#ffd21f'); } } break;
      }
      case 'bb': this.bossBattus = m.n; this.boss = null; this.ui.boss(null); if (m.n < this.mode.boss) { this.ui.annonce('BOSS BATTU !', 'jaune'); sons.coffre(); } break;
      case 'boss': { if (!HEROS[m.h]) break; const b = this.boss = new Combattant(this, HEROS[m.h], HEROS[m.h].n, m.x / 100, m.z / 100, false, { equipe: 9, boss: m.n, skin: m.n === 3 ? 3 : 0 }); Object.assign(b, { num: this.combattants.length, file: [], fois: 0, distant: true, mode: 'retour' }); b.p.y = 26; this.combattants.push(b); this.vivants++; this.ui.annonce(`BOSS ${m.n} SUR ${this.mode.boss}`, 'rouge'); this.ui.boss(b); sons.alarme(); break; }
    }
  }
  raconter(l) { if (Array.isArray(l)) for (const m of l) if (m && typeof m === 'object') this.recit1(m); }
}
