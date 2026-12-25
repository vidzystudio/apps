// Mode Mon archipel : explorer, récolter, s'améliorer et agrandir son monde. Une Partie sans chrono ni adversaires, qui se sauvegarde toute seule.
import * as THREE from './lib/three.module.js';
import { Partie } from './partie.js';
import { Combattant } from './combattant.js';
import { Cerveau } from './bots.js';
import { HEROS } from './sorts.js';
import { AMBIANCE } from './toon.js';
import { TROUVAILLES, tirer } from './cartes.js';
import { METAUX, metal } from './outils.js';
import { Apprenti } from './apprenti.js';
import { LUMIERES } from './maps.js';
import { sons } from './sons.js';
import { tirelire } from './tirelire.js';
import { Fantome, Monde, Passage, Volants } from './archipel-terrain.js';
import { Bete } from './archipel-bete.js';
import { Panneau } from './archipel-ui.js';
import { neuve, sauvegarde } from './archipel-sauvegarde.js';
import { AMELIORATIONS, BONUS, CABANE, MONDES, NIVEAU_MAX, NO, RESSOURCES, coutNiveau, echelle, experience } from './archipel-plan.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), manque = (c, res) => Object.entries(c).find(([r, n]) => (res[r] ?? 0) < n), tout = (c) => Object.values(c).reduce((s, n) => s + n, 0), hero = (id) => HEROS.find((h) => h.id === id);
const REPOUSSE = 24, RETOUR_BETES = 45, PIECE = 5, COFFRES = 170;

export class Exploration extends Partie {
  // ---------- Mise en place, appelée par Partie ----------
  batir() { this.d = sauvegarde.lire() ?? neuve(); return new Monde(20261225 + this.d.a * 7919, this.map); }
  placerButin() {
    const T = this.terrain, d = this.d; this.nids = []; this.fantomes = new Map(); this.volants = new Volants(this.scene); this.paye = {}; this.tSauve = 5; this.vuesPieces = 0; this.monde = 0;
    for (const x of T.dalles) T.poserDalle(x, AMELIORATIONS[x.i].c);
    for (const id of d.ouvertes) { const p = T.parId.get(id); if (p) { T.ouvrir(p, true); this.garnir(p); } } for (const [id, r] of Object.entries(d.restes)) { const p = T.parId.get(id); if (p && !p.ouverte) p.reste = r; }
    T.posee = (c) => { if (this.pres(c)) { this.fx.poussiere(c, 7, 2.4); this.fx.secouer(0.16); } this.bruit(c, 'pose'); }; T.prete = (p) => { this.garnir(p); if (this.pres(p)) this.fx.onde({ x: p.x, y: 0, z: p.z }, 5.5, false, 0xffffff); }; T.gene = (f) => dist(f, this.joueur.p) < f.o.r + 1.1; T.envoyer();
    for (const c of T.cabanes) { const s = d.cabanes[c.p.id]; if (s) c.n = Math.min(CABANE.plein(c.p.monde), s.n + Math.max(0, (Date.now() - s.t) / 1000) * CABANE.rythme(c.p.monde)); }
  }
  departs() { const p = this.terrain.parId.get('0,0'); return [{ x: p.x, z: p.z }]; }
  preparerZone() { Object.assign(this.zone, { temps: 1e9, r: 999, fini: false }); const f = this.joueur, d = this.d; this.origine = f.base; this.panneau = new Panneau(this.ui); this.equiper(f); this.paisible = null; this.tDanger = 0; this.tCoffre = 45; this.t = 200; // les monstres frappent tout de suite à pleine force
    for (const id of d.cartes) f.prendre(id); this.marchander(f.m.prix); for (const p of this.terrain.parcelles) if (!p.ouverte && d.restes[p.id]) p.reste = Object.fromEntries(Object.entries(p.cout).map(([r, n]) => [r, Math.min(n, d.restes[p.id][r] ?? n)])); f.puissance = () => Combattant.prototype.puissance.call(f) * BONUS.force(d.niv.force); f.auBord = (j, ax, az) => Combattant.prototype.auBord.call(f, j, ax, az, 99); /* ici, on ne tombe qu'en dashant */ this.muscler(); f.vie = f.vieMax; }
  majZone() {}
  attendus() { return 1; }

  /** Applique les niveaux achetés à la forge. */
  muscler() { const f = this.joueur, n = this.d.niv; f.base = { ...this.origine, vie: this.origine.vie + BONUS.vie(n.vie), vitesse: this.origine.vitesse * BONUS.vitesse(n.vitesse) }; const avant = f.vieMax; f.majVie(); f.vie = Math.min(f.vieMax, f.vie + Math.max(0, f.vieMax - avant)); }
  /** Ce qui vit sur une parcelle : monstres, coffre ou gardien. */
  garnir(p) {
    if (p.genre === 'monstres') this.nids.push({ p, l: [], t: 0 }); if (p.genre === 'coffre' && !this.d.coffres.includes(p.id)) { const b = this.lacher('dore', p.x, p.z); b.parcelle = p; b.chute = 10; b.vie = b.vieMax = 130 * (1 + p.monde) * echelle('force', p.monde); }
    if (p.genre === 'arene' && this.d.boss.length <= p.monde) this.arene = p;
  }

  // ---------- Chaque image ----------
  maj(dt) {
    super.maj(dt); const f = this.joueur, d = this.d; d.t += dt; d.temps += dt; this.majDanger(dt); this.majVolantes(dt); this.majCoffres(dt); this.majRang(); if (!f.vivant && f.retour > 0 && (f.retour -= dt) <= 0) { f.retour = 0; f.revenir(this, this.terrain.parId.get('0,0')); f.vie = f.vieMax; this.vivants++; this.ui.annonce('TE REVOILÀ', 'vert'); }
    this.volants.maj(dt, f, (x, z) => this.terrain.solide(x, z), (o) => { d.res[o.r] = (d.res[o.r] ?? 0) + o.n; this.panneau.gain(o.r, o.n); sons.ramasse(0.7); }, (o) => { if (this.pres(o)) this.fx.grain(o.x, 0.2, o.z, 0, 2, 0, 0.2, 0.3, RESSOURCES[o.r].d); });
    if (this.pieces !== this.vuesPieces) { tirelire.ajouter((this.pieces - this.vuesPieces) * PIECE); this.vuesPieces = this.pieces; }
    if (f.vivant && f.calme > 5) f.vie = Math.min(f.vieMax, f.vie + f.vieMax * 0.03 * dt); // un héros à grosse barre ne met pas une minute à s'en remettre
    this.majNids(dt); this.majCabanes(dt); this.majGardien(dt); this.majPaiement(dt); this.majPassage(dt); this.ambiancer(dt); if ((this.tSauve -= dt) <= 0) this.sauver();
  }
  majNids(dt) {
    for (const n of this.nids) { n.l = n.l.filter((b) => b.vivant); if (n.l.length || dist(n.p, this.joueur.p) > 40) { if (!n.l.length) n.t -= dt; continue; } if ((n.t -= dt) > 0) continue; n.t = RETOUR_BETES; for (let i = 0; i < 3; i++) { const b = new Bete(this, n.p.monde, n.p, i); n.l.push(b); this.combattants.push(b); if (this.pres(b.p)) this.fx.poussiere(b.p, 10, 2); } }
    if (this.combattants.length > 1 && this.combattants.some((c) => !c.vivant && !c.estJoueur)) this.combattants = this.combattants.filter((c) => c.vivant || c.estJoueur);
  }
  majCabanes(dt) {
    for (const c of this.terrain.cabanes) { if (!c.p.ouverte) continue; const plein = CABANE.plein(c.p.monde); c.n = Math.min(plein, c.n + dt * CABANE.rythme(c.p.monde) * this.joueur.m.cabane); if (c.n < 1 || !this.joueur.vivant || dist(c, this.joueur.p) > 3.6 || (c.t = (c.t ?? 0) - dt) > 0) continue; const k = Math.min(Math.floor(c.n), Math.max(1, Math.ceil(c.n / 14))); c.n -= k; c.t = 0.05; this.volants.jaillir(c.m.r, c.x - 1.1, c.z + 0.85, k, 1.1); }
  }
  /** Le gardien dort dans son arène et se réveille quand on y entre. Si on s'enfuit, il se rendort. */
  majGardien() {
    const p = this.arene, f = this.joueur; if (!p) return; const g = this.boss, proche = f.vivant && dist(p, f.p) < (g ? 24 : 7.5);
    if (!g && proche && this.joueur.mode === 'sol') {
      const m = MONDES[p.monde], h = hero(m.gardien), b = this.boss = new Combattant(this, h, h.n, p.x, p.z, false, { equipe: 9, boss: 1, skin: m.skin }); b.boss = p.monde + 1; b.echelle = b.taille = 1.65 + p.monde * 0.13; b.base = { ...b.base, vie: m.vieGardien }; b.m = b.forces(); b.m.degats = m.coup; b.vieMax = m.vieGardien; b.vie = p.reveil ? Math.min(b.vieMax, p.reveil.vie + (this.t - p.reveil.t) * b.vieMax * 0.005) : b.vieMax; /* il ne se soigne que petit à petit : on peut revenir l'achever */ b.cerveau = new Cerveau(); b.p.y = 26; b.mode = 'retour'; b.vy = -10; this.combattants.push(b); this.ui.boss(b); this.ui.annonce('LE GARDIEN SE RÉVEILLE', 'rouge'); sons.alarme();
    } else if (g && !proche) { p.reveil = { vie: g.vie, t: this.t }; g.retirer(); this.boss = null; this.ui.boss(null); }
  }

  // ---------- Récolter ----------
  casser(x, z, r, o) {
    let n = super.casser(x, z, r, o); if (!o.par.estJoueur || !o.outil) return n; // un spell ne récolte rien : les arbres et les rochers sont l'affaire de la hache et de la pioche
    for (const f of this.terrain.filons) { if (f.coupe || !f.p.ouverte || f.o.mort || o.vus?.has(f) || Math.hypot(f.x - x, f.z - z) > r + f.o.r + 0.15) continue; o.vus?.add(f); this.taper(f, o.degats); n = true; if (o.une) break; } return n;
  }
  taper(f, n) {
    const R = RESSOURCES[f.r], k = this.d.niv.outil, avant = f.vie, M = this.joueur.m; f.vie -= n * BONUS.recolte(k); if (Math.random() < M.veine) { f.vie = 0; this.ui.mot('COUP DE VEINE !', f, { h: 3, taille: 0.9, classe: 'jaune', duree: 0.8 }); } f.choc = 1; const p = { x: f.x, y: 1.1, z: f.z }, fini = f.vie <= 0, part = (v) => Math.ceil((Math.max(0, v) / f.vieMax) * 5), u = part(avant) - part(f.vie); // cinq morceaux par arbre ou rocher, au fil des coups
    this.bruit(f, R.bruit); if (this.pres(f)) for (let i = 0; i < 6; i++) this.fx.grain(p.x, p.y, p.z, (Math.random() - 0.5) * 11, 3 + Math.random() * 5, (Math.random() - 0.5) * 11, 0.1 + Math.random() * 0.1, 0.5, i % 2 ? R.c : R.d, 1, 26);
    for (let i = 0; i < u; i++) { const v = BONUS.rendement(k) * M.recolte; this.volants.jaillir(f.r, f.x, f.z, Math.floor(v) + (Math.random() < v % 1 ? 1 : 0), f.r === 'bois' ? 1.6 : 0.9); }
    if (!f.domino) this.d.xp += u; if (!fini) return; f.coupe = true; f.o.mort = true; this.d.abattus++; if (Math.random() < M.piece) this.lacher('piece', f.x + 0.6, f.z + 0.4); f.t = this.d.ouvertes.length < 6 ? 6 : REPOUSSE * M.pousse;
    if (M.domino && !f.domino) for (const x of this.terrain.filons) if (x !== f && !x.coupe && !x.o.mort && x.pousse >= 1 && x.p.ouverte && dist(x, f) < 4.2) { x.domino = true; this.plusTard(0.16, () => { if (!x.coupe) this.taper(x, 1e6); x.domino = false; }); } /* au tout début il n'y a que deux arbres : pas d'attente */ f.chute = 0; if (this.pres(f)) { this.fx.poussiere(f, 12, 2.2); this.fx.secouer(0.22); } this.bruit(f, f.r === 'bois' ? 'eboule' : 'lourd');
  }
  /** La hache et la pioche : un coup à part, le même pour tous les héros. */
  equiper(f) {
    f.sorts = { ...f.sorts, recolte: { recharge: 0.44, duree: 0.42, impact: 0.2, mobile: 0.6, agir: () => this.recolter(f) } }; f.modele.sorts = f.sorts;
    const mains = { hache: ['bois', 'sucre', 'spore'] }; this.genreOutil = (r) => (mains.hache.includes(r) ? 'hache' : 'pioche'); this.genre = 'hache'; this.volantes = [];
  }
  recolter(f) {
    const n = 18 * BONUS.force(this.d.niv.outil) * f.m.outil, but = this.butOutil && !this.butOutil.coupe && !this.butOutil.pris ? this.butOutil : null; if (!but) { this.bruit(f.p, 'vent', 0.4); return; }
    const p = { x: but.x, z: but.z }, large = f.m.large; if (this.pres(p)) { this.fx.etincelles({ x: p.x + (f.p.x - p.x) * 0.3, y: 1.2, z: p.z + (f.p.z - p.z) * 0.3 }, p.x - f.p.x, p.z - f.p.z, 5); this.fx.secouer(0.1); }
    if (but.type) super.casser(p.x, p.z, 0.4, { par: f, degats: n, une: true }); else this.taper(but, n);
    if (large) for (const x of this.terrain.filons) if (x !== but && !x.coupe && !x.o.mort && x.pousse >= 1 && x.p.ouverte && dist(x, p) < 1.4 + large + x.o.r) this.taper(x, n * 0.7);
  }
  /** Le calme ou le danger. Les spells et l'arme ne sortent que quand un monstre ou un gardien s'approche. */
  majDanger(dt) {
    const f = this.joueur, F = f.modele, d = this.d; let menace = !!this.boss; for (const b of this.combattants) if (b !== f && b.vivant && dist(b.p, f.p) < (this.paisible ? 8.5 : 11)) menace = true;
    this.tDanger = menace ? 1.4 : this.tDanger - dt; const paisible = this.tDanger <= 0 || !f.vivant;
    if (paisible !== this.paisible) { const premier = this.paisible === null; this.paisible = paisible; this.panneau.combat(!paisible); if (!premier && f.vivant) { sons.lame(paisible ? 0.25 : 0.7); if (this.pres(f.p)) this.fx.poussiere(f.p, 6, 1.4); if (!paisible && !d.averti) { d.averti = true; this.ui.annonce('COMBAT ! TES SPELLS SONT LÀ', 'rouge'); } } }
    if (f.action === 'recolte' || (paisible && f.vivant)) { const c = metal(this.d.niv.outil - 10 * Math.max(0, NO - 1)); if (!F.metier || F.metier.genre !== this.genre || F.metier.c !== c) F.metier = { genre: this.genre, c }; } else F.metier = null;
  }
  /** Les apprentis suivent le héros et piochent la ressource la plus proche. */
  majVolantes(dt) {
    const f = this.joueur, T = this.terrain; while (this.volantes.length < f.m.volante) this.volantes.push(new Apprenti(this.scene, f.p.x - 1, f.p.z - 1, this.volantes.length));
    this.volantes.forEach((v, i) => {
      if (!v.but || v.but.coupe || dist(v.but, f.p) > 8) { v.but = null; let d0 = 7; for (const x of T.filons) { const l = dist(x, f.p); if (l < d0 && !x.coupe && !x.o.mort && x.pousse >= 1 && x !== this.volantes[1 - i]?.but && x !== this.butOutil) { d0 = l; v.but = x; } } }
      v.g.visible = f.vivant; if (v.maj(dt, f.vivant ? v.but : null, f, (x, z) => T.solide(x, z)) && v.but) this.taper(v.but, 14 * BONUS.force(this.d.niv.outil) * f.m.outil);
    });
  }
  /** De temps en temps, un coffre doré tombe du ciel quelque part dans le monde ouvert. */
  majCoffres(dt) {
    if ((this.tCoffre -= dt) > 0) return; this.tCoffre = COFFRES; if (this.butins.filter((b) => b.type === 'dore' && !b.pris && !b.parcelle).length > 1) return;
    const f = this.joueur, l = this.terrain.parcelles.filter((p) => p.ouverte && !['forge', 'arene', 'monstres'].includes(p.genre) && dist(p, f.p) > 7 && dist(p, f.p) < 34); if (!l.length) { this.tCoffre = 20; return; }
    const p = l[Math.floor(Math.random() * l.length)], q = this.refuge(p), b = this.lacher('dore', q.x, q.z); b.chute = 16; b.vie = b.vieMax = 110 * (1 + p.monde) * echelle('force', p.monde); this.ui.annonce('UN COFFRE EST TOMBÉ !', 'jaune'); sons.pret('a');
  }
  /** Récolter et battre des monstres fait monter le héros de rang : il choisit alors une trouvaille. On attend qu'il soit au calme. */
  majRang() {
    const d = this.d, b = experience(d.rang); if (d.xp < b || !this.paisible || !this.joueur.vivant || this.joueur.mode !== 'sol' || d.fini && !d.fete) return; d.xp -= b; d.rang++; this.fx.onde({ x: this.joueur.p.x, y: 0, z: this.joueur.p.z }, 4, false, 0xffd21f); this.fx.eclatsCouleur(this.joueur.p, '#ffd21f'); sons.pret('ulti'); this.proposer(`NIVEAU ${d.rang + 1} !`);
  }
  proposer(titre) { this.ui.choisir(tirer(3, this.joueur.cartes, false, TROUVAILLES), titre); }
  offrir(f) { sons.coffre(); this.proposer('COFFRE DORÉ'); }
  /** Une remise sur tout ce qui n'est pas encore ouvert. k : 0,9 pour 10 % de moins. */
  marchander(k) { if (k >= 1) return; for (const p of this.terrain.parcelles) if (!p.ouverte) for (const r of Object.keys(p.cout)) { p.cout[r] = Math.max(1, Math.round(p.cout[r] * k)); p.reste[r] = Math.min(p.cout[r], Math.round(p.reste[r] * k)); } }
  /** Le joueur vient de prendre une carte. */
  prise(id) { if (id === 'marchand') this.marchander(0.9); this.sauver(); }

  /** Le héros travaille tout seul : il tape le monstre ou la ressource à portée, sauf si on attaque soi-même. d : la direction du déplacement. */
  aider(f, d) {
    const c = f.entree; if (c.veut && this.paisible) { c.veut = 'recolte'; if (f.action) c.veut = null; } else if (c.veut) return; if (f.action) return; const long = f.hero.proche ? 0 : Math.min(2.2, f.hero.distance * 0.3); let but = null, d0 = 2.7 + long; this.butOutil = null;
    for (const b of this.combattants) if (b !== f && b.vivant && b.mode === 'sol') { const l = dist(b.p, f.p) - 0.6 * b.taille; if (l < d0) { d0 = l; but = b.p; } }
    const arme = !!but; if (!but) { d0 = 2.0; for (const b of this.butins) if (b.type === 'dore' && !b.pris && b.chute <= 0 && dist(b, f.p) - 0.85 < d0) { d0 = dist(b, f.p) - 0.85; but = b; } }
    if (!but) for (const x of this.terrain.filons) { if (x.coupe || x.o.mort || x.pousse < 1) continue; const l = dist(x, f.p) - x.o.r; if (l < d0 && ((!d.x && !d.z) || (x.x - f.p.x) * d.x + (x.z - f.p.z) * d.z > 0)) { d0 = l; but = x; } } // en passant devant, il ne se retourne pas
    if (!but) return; if (arme) c.veut = 'direct'; else { c.veut = 'recolte'; this.butOutil = but; this.genre = but.type ? 'pioche' : this.genreOutil(but.r); } c.angle = Math.atan2(but.x - f.p.x, but.z - f.p.z); f.point.x = but.x; f.point.z = but.z;
  }

  // ---------- Ouvrir des parcelles et monter de niveau ----------
  /** Ce qui empêche d'ouvrir une parcelle, en deux mots. Vide si on peut. */
  verrou(p) {
    if (!p.monde) return ''; if (this.d.boss.length < p.monde) return `BATS D'ABORD LE GARDIEN DE ${MONDES[p.monde - 1].nom}`; return p.genre === 'porte' || this.porte(p.monde).ouverte ? '' : 'PASSE PAR LA PORTE';
  }
  porte(k) { return (this.portes ??= MONDES.map((m) => this.terrain.parcelles.find((p) => p.monde === m.i && p.genre === 'porte')))[k]; }
  majPaiement(dt) {
    const T = this.terrain, f = this.joueur, d = this.d, vues = new Set(), l = []; let but = null, d0 = 3.3;
    for (const p of T.frontiere()) {
      const loin = dist(p, f.p); if (loin > 34) continue; const ferme = this.verrou(p); if (ferme && p.genre !== 'porte') continue; vues.add(p); let g = this.fantomes.get(p); if (!g) this.fantomes.set(p, g = new Fantome(this.scene, p));
      g.maj(dt, this.t, ferme ? 0 : 1 - tout(p.reste) / tout(p.cout), ferme ? 'ferme' : manque(p.reste, d.res) ? 'non' : 'pret'); const pres = Math.min(...p.cases.map((c) => dist(c, f.p))); if (!ferme && pres < d0) { d0 = pres; but = { p, x: p.x, z: p.z, reste: p.reste, total: tout(p.cout) }; }
      if (loin < 19) l.push({ cle: p.id, x: p.x, z: p.z, nom: p.nom, c: p.monde || p.genre === 'forge' ? MONDES[p.monde].map.c : '', reste: ferme ? null : p.reste, sous: ferme, p });
    }
    for (const [p, g] of this.fantomes) if (!vues.has(p)) { g.retirer(); this.fantomes.delete(p); }
    for (const x of T.dalles) {
      if (!x.p.ouverte || dist(x, f.p) > 15) continue; const A = AMELIORATIONS[x.i], n = d.niv[A.id], max = n >= NIVEAU_MAX, sur = dist(x, f.p) < 1.35; if (!sur) x.fermee = false; const reste = max ? null : (x.reste ??= coutNiveau(n)); if (sur && !max && !x.fermee) but = { dalle: x, x: x.x, z: x.z, reste, total: tout(coutNiveau(n)) };
      l.push({ cle: 'dalle' + x.i, x: x.x, z: x.z, h: sur ? 5.6 : 1.5, nom: `${A.nom} ${max ? 'MAX' : 'NIV. ' + (n + 1)}`, c: A.c, reste: max ? null : reste, sous: max ? `${A.texte} ${A.valeur(n)}` : `${A.texte}<i>${A.valeur(n)}<u></u><strong>${A.valeur(n + 1)}</strong></i>`, x0: x });
    }
    for (const c of T.cabanes) if (c.p.ouverte && dist(c, f.p) < 15) l.push({ cle: 'cabane' + c.p.id, x: c.x, z: c.z, h: 3.6, nom: c.p.nom, sous: `${Math.floor(c.n)} / ${CABANE.plein(c.p.monde)}` });
    if (this.passage && dist(this.passage, f.p) < 15) l.push({ cle: 'passage', x: this.passage.x, z: this.passage.z, h: 4.4, nom: 'PORTAIL', c: '#9ff4ff', sous: 'Reste dessus pour voyager' });
    const cible = but?.p ?? but?.dalle; if (cible !== this.cible) { this.cible = cible; this.tCible = 0; this.acompte = 0; } this.tCible += dt; for (const o of l) o.gros = (o.p ?? o.x0) === cible && !!cible; this.liste = l;
    if (!but || !f.vivant || f.mode !== 'sol' || this.tCible < 0.28) return; this.acompte += (dt * but.total) / 1.15; let u = Math.floor(this.acompte); this.acompte -= u; let parti = false;
    for (const r of Object.keys(but.reste)) { const n = Math.min(u, but.reste[r], d.res[r] ?? 0); if (!n) continue; but.reste[r] -= n; d.res[r] -= n; u -= n; parti = true; if ((this.tVol = (this.tVol ?? 0) + n) > but.total / 26) { this.tVol = 0; this.volants.payer(r, f.p, but); this.bruit(f.p, 'clic'); } }
    if (parti && tout(but.reste) <= 0) { if (but.p) this.ouvrir(but.p); else this.ameliorer(but.dalle); }
  }
  ouvrir(p) {
    const d = this.d; this.fantomes.get(p)?.retirer(); this.fantomes.delete(p); this.terrain.ouvrir(p); d.ouvertes.push(p.id); delete d.restes[p.id]; sons.coffre(); this.fx.secouer(0.4); this.cible = null; const m = MONDES[p.monde];
    if (p.genre === 'porte') { this.panneau.grandTitre('NOUVEAU MONDE', m.nom, m.map.c); sons.pret('ulti'); this.offrirZblings(100, p); } else if (['forge', 'cabane', 'arene', 'coffre'].includes(p.genre)) this.ui.annonce(p.nom + ' !', 'jaune');
    else if (this.terrain.parcelles.every((x) => x.monde !== p.monde || x.ouverte)) { this.panneau.grandTitre(m.nom, '100 % DÉCOUVERT', m.map.c); sons.victoire(); this.fx.onde({ x: p.x, y: 0, z: p.z }, 14, false, m.map.c); this.offrirZblings(150, p); }
    this.terminer(); this.sauver();
  }
  ameliorer(x) {
    const A = AMELIORATIONS[x.i]; this.d.niv[A.id]++; x.reste = null; x.fermee = true; this.muscler(); const f = this.joueur; if (A.id === 'vie') f.vie = f.vieMax; sons.pret('ulti'); this.fx.onde({ x: x.x, y: 0, z: x.z }, 3, false, A.c); this.fx.eclatsCouleur(f.p, A.c); if (A.id === 'outil' && metal(this.d.niv.outil) !== metal(this.d.niv.outil - 1)) this.ui.annonce(`OUTILS ${METAUX[metal(this.d.niv.outil - 10 * Math.max(0, NO - 1))].nom}`, 'jaune'); this.ui.mot(`${A.texte.toUpperCase()} ${A.valeur(this.d.niv[A.id])}`, f.p, { h: 4, taille: 1.6, classe: 'jaune', duree: 1.3 }); this.fx.secouer(0.3); this.sauver();
  }
  /** L'archipel est complet : un portail apparaît chez soi. Y rester un instant fait voyager. */
  majPassage(dt) {
    if (!this.d.fini) return; if (!this.d.fete) { if (this.t > 201.5 && this.joueur.vivant && !this.tirs.length) this.finale = true; return; } // une partie finie avant la mise à jour a droit à sa fête aussi
    const f = this.joueur, q = this.portail(); q.maj(dt); const l = dist(q, f.p); q.dedans = l < 2 && f.vivant && f.mode === 'sol' ? (q.dedans ?? 0) + dt : 0; if (q.dedans > 0.7 && !this.voyage) { this.voyage = true; sons.pret('ulti'); }
  }
  portail() {
    if (this.passage) return this.passage; const c = this.terrain.parId.get('0,0').cases[6]; for (const f of this.terrain.filons) if (dist(f, c) < 4.2) { f.coupe = true; f.o.mort = true; f.t = 1e9; f.dedans.visible = false; } for (const x of this.terrain.cases) for (const d of x.decors) if (dist(d.o, c) < 4.2) { d.groupe.visible = false; d.o.mort = true; }
    this.terrain.obstacles = this.terrain.obstacles.filter((o) => dist(o, c) > 4.2); return (this.passage = new Passage(this.scene, c.x, c.z));
  }
  /** Ce qui s'affiche à la fin : le temps, la récolte, les combats. */
  bilan() { const d = this.d, premier = !d.a && !Object.keys(d.autres).length; return { no: d.a, temps: premier ? d.t : d.temps, parcelles: d.ouvertes.length, abattus: d.abattus, betes: premier ? d.betes : d.chasse, rang: d.rang + 1 }; }
  offrirZblings(n, p) { tirelire.ajouter(n); this.ui.mot(`+${n} ZBLINGS`, p, { h: 3, taille: 1.4, classe: 'jaune', duree: 1.8 }); }
  /** Tout est ouvert et les cinq gardiens sont battus. */
  terminer() { if (this.d.fini || this.d.boss.length < MONDES.length || this.terrain.parcelles.some((x) => !x.ouverte)) return; this.d.fini = true; this.d.fete = false; tirelire.ajouter(500); this.t = Math.min(this.t, 200); this.plusTard(1.6, () => { this.t = 202; }); }

  // ---------- K.-O. et butin ----------
  ko(c, par, chute) {
    if (c.estJoueur) {
      if (c.m.chance && !c.relevee) return super.ko(c, par, chute); if (this.boss) this.defaite = this.niveaux(); c.vie = 0; c.vivant = false; this.vivants--; this.fx.poussiere(c.p, 16, 2.6); this.fx.eclatsCouleur(c.p, c.skin?.ton ?? c.hero.c); sons.ko(1, 0); c.retirer(); c.retour = 3; return; // on ne perd rien, on rentre à la maison
    }
    const sol = this.terrain.solide(c.p.x, c.p.z) ? { x: c.p.x, z: c.p.z } : this.refuge(c.p); c.vie = 0; c.vivant = false; if (par?.estJoueur) { par.kos = Math.min(30, par.kos + 1); par.majVie(); par.recharge.dash = 0; par.recharge.ulti = Math.max(0, par.recharge.ulti - (c.boss ? 0 : 2)); }
    if (this.pres(sol)) { this.fx.choc({ x: sol.x, y: 1, z: sol.z }, c.boss ? 6 : 3.2); this.fx.eclatsCouleur(sol, c.hero.c); this.fx.poussiere(sol, 12, 2.2); } sons.ko(c.boss ? 1 : 0.5 * this.pres(sol), this.cote(sol)); c.retirer();
    if (c.bete) { this.d.betes++; this.d.chasse++; this.d.xp += 5 + c.k; const v = Math.round(BONUS.rendement(this.d.niv.outil) * this.joueur.m.recolte); for (let i = 0; i < 4 + c.k; i++) this.volants.jaillir(i % 3 ? MONDES[c.k].r : 'pierre', sol.x, sol.z, v); if (Math.random() < 0.35) this.lacher('piece', sol.x + 0.5, sol.z); if (Math.random() < 0.16) this.lacher('potion', sol.x - 0.6, sol.z); return; }
    const m = MONDES[this.arene.monde]; this.d.boss.push(m.gardien); this.arene = null; this.boss = null; this.ui.boss(null); this.ui.mot('K.-O. !', { x: sol.x, y: 0, z: sol.z }, { h: 3.4, taille: 2.2, classe: 'rouge', duree: 1.4 }); this.gel = 0.12; this.fx.secouer(1); sons.victoire();
    this.panneau.grandTitre('GARDIEN BATTU', MONDES[m.i + 1] ? `${MONDES[m.i + 1].nom} T'ATTEND` : 'IL N\'EN RESTE PLUS UN SEUL', m.map.c); for (let i = 0; i < 30; i++) this.volants.jaillir(m.r, sol.x, sol.z, Math.round((3 + m.i) * echelle('rendement', m.i))); this.offrirZblings(200, sol); const b = this.refuge({ x: sol.x, z: sol.z + 3 }); const x = this.lacher('dore', b.x, b.z); x.chute = 14; this.terminer(); this.sauver();
  }
  retirer(b) { super.retirer(b); if (b.parcelle && !this.d.coffres.includes(b.parcelle.id)) { this.d.coffres.push(b.parcelle.id); this.offrirZblings(50, b); } }

  // ---------- Guider ----------
  niveaux() { return Object.values(this.d.niv).reduce((s, n) => s + n, 0); }
  /** Le prochain but, et où aller. Sert à la consigne, à la flèche et aux essais automatiques. */
  objectif() {
    const T = this.terrain, d = this.d, res = d.res, ici = this.joueur.p, plusPres = (l) => l.reduce((a, b) => (!a || dist(b, ici) < dist(a, ici) ? b : a), null);
    if (this.boss) return { texte: `Bats le gardien : ${this.boss.nom.toLowerCase()}`, p: this.boss.p, combat: true }; const coffre = this.butins.find((b) => b.type === 'dore' && !b.pris && dist(b, ici) < 40); if (coffre) return { texte: 'Ouvre le coffre doré : il donne une trouvaille', p: coffre };
    const libres = T.frontiere().filter((p) => !this.verrou(p)), forge = T.parcelles.find((p) => p.genre === 'forge'), k = Math.min(4, d.boss.length), poids = (p) => tout(p.reste) + (p.genre === 'forge' ? -60 : 0) + (p.monde < k ? 90 : 0), moins = (l) => l.sort((a, b) => poids(a) - poids(b))[0];
    const vers = (cout, p, texte, au) => { const m = manque(cout, res); if (!m) return { texte, p, au }; const [r, n] = m, source = plusPres(T.filons.filter((f) => f.r === r && f.p.ouverte && !f.coupe && !f.o.mort)) ?? plusPres(T.filons.filter((f) => f.r === r && f.p.ouverte)); return { texte: `${RESSOURCES[r].nom[0].toUpperCase() + RESSOURCES[r].nom.slice(1)} : ${res[r] ?? 0} sur ${n}, pour ${p.but}`, p: source ?? p, recolte: true }; };
    const trouvable = (c) => Object.keys(c).every((r) => (res[r] ?? 0) >= c[r] || T.filons.some((f) => f.r === r && f.p.ouverte)), dalle = T.dalles.filter((x) => x.p.ouverte && d.niv[AMELIORATIONS[x.i].id] < NIVEAU_MAX && trouvable(coutNiveau(d.niv[AMELIORATIONS[x.i].id]))).sort((a, b) => d.niv[AMELIORATIONS[a.i].id] - d.niv[AMELIORATIONS[b.i].id])[0], but = moins(libres), bas = 10 * NO; if (d.fini && this.passage) return { texte: `Prends le portail : un nouvel archipel t'attend`, p: this.passage, au: true };
    if (d.ouvertes.length === 1 && (res.bois ?? 0) < 8) return { texte: 'Approche-toi d\'un arbre : ton héros coupe tout seul', p: plusPres(T.filons.filter((f) => f.p.ouverte && f.r === 'bois' && !f.coupe)) ?? but, recolte: true };
    if (forge.ouverte && dalle) { const n = d.niv[AMELIORATIONS[dalle.i].id]; if (n < bas + 2 * (k + 1) && !manque(coutNiveau(n), res)) return { texte: `Monte sur la dalle ${AMELIORATIONS[dalle.i].nom} de la forge`, p: dalle, au: true }; }
    if (this.arene?.ouverte && d.boss.length === this.arene.monde && (!dalle || this.niveaux() > (this.defaite ?? -1)) && ( // battu par le gardien : un passage à la forge d'abord
      !but || d.niv.force >= bas + 2 * this.arene.monde + 1)) return { texte: `Entre dans l'arène et bats le gardien de ${MONDES[this.arene.monde].nom}`, p: this.arene, combat: true };
    if (but) return vers(but.reste, Object.assign(but, { but: `ouvrir : ${but.nom}` }), d.ouvertes.length < 3 ? 'Va au bord de la zone jaune et reste là pour l\'ouvrir' : `Va ouvrir : ${but.nom}`, true);
    if (dalle) { const n = d.niv[AMELIORATIONS[dalle.i].id]; return vers(coutNiveau(n), Object.assign(dalle, { but: `${AMELIORATIONS[dalle.i].nom.toLowerCase()} ${n + 1}` }), `Monte sur la dalle ${AMELIORATIONS[dalle.i].nom}`, true); } return { texte: '', p: null };
  }
  /** Appelée par l'interface, une fois la caméra en place. */
  afficher(dt) {
    const f = this.joueur, P = this.panneau; P.maj(dt, f); P.etiquettes(this.liste ?? [], this.d.res); P.ressources(this.d.res); P.rang(this.d.rang, this.d.xp / experience(this.d.rang)); if ((this.tBut = (this.tBut ?? 0) - dt) <= 0) { this.tBut = 0.4; this.but = this.objectif(); P.objectif(this.but.texte); P.titre(`${MONDES[this.monde].nom} ${this.ouvertes(this.monde)} %`); }
    if (!this.fleche) { const s = new THREE.Shape([[0, 0.75], [0.5, -0.35], [0, -0.08], [-0.5, -0.35]].map((p) => new THREE.Vector2(...p))); this.fleche = new THREE.Group(); for (const [c, k, y] of [[0x0c1c30, 1.32, 0], [0xffd21f, 1, 0.02]]) { const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: c, fog: false, side: THREE.DoubleSide })); m.rotation.x = Math.PI / 2; m.scale.setScalar(k); m.position.y = y; this.fleche.add(m); } this.scene.add(this.fleche); }
    const b = this.but?.p, l = b ? dist(b, f.p) : 0; this.fleche.visible = f.vivant && f.mode === 'sol' && l > 5; if (b && l > 0.1) { const a = Math.atan2(b.x - f.p.x, b.z - f.p.z), r = 2 + Math.sin(this.t * 6) * 0.12; this.fleche.position.set(f.p.x + Math.sin(a) * r, 0.14, f.p.z + Math.cos(a) * r); this.fleche.rotation.y = a; }
  }
  ouvertes(k) { const l = this.terrain.parcelles.filter((p) => p.monde === k); return Math.floor((l.filter((p) => p.ouverte).length / l.length) * 100); }
  /** Le ciel, la brume et la météo suivent le monde où l'on marche. */
  ambiancer(dt) {
    const c = this.terrain.caseEn(this.joueur.p.x, this.joueur.p.z); if (c && c.ile !== this.monde) { this.monde = c.ile; this.map.meteo = MONDES[c.ile].map.meteo ?? null; this.ui.annonce(MONDES[c.ile].nom, ''); }
    const L = LUMIERES[MONDES[this.monde].map.lumiere], k = 1 - Math.exp(-dt * 1.8), t = (this.teintes ??= { a: new THREE.Color() }).a; for (const [x, v] of [[this.scene.background, L.ciel], [this.scene.fog.color, L.brume], [AMBIANCE.uFond.value, L.fond], [AMBIANCE.uNuage.value, L.nuages]]) x.lerp(t.set(v), k);
  }

  // ---------- Garder ----------
  sauver() {
    const d = this.d, T = this.terrain; if (this.libere) return; this.tSauve = 5; d.cartes = [...this.joueur.cartes]; for (const p of T.frontiere()) if (tout(p.reste) < tout(p.cout)) d.restes[p.id] = p.reste; for (const c of T.cabanes) if (c.p.ouverte) d.cabanes[c.p.id] = { n: Math.floor(c.n), t: Date.now() }; sauvegarde.ecrire(d);
  }
  liberer() { this.sauver(); this.libere = true; this.map.meteo = null; this.panneau.retirer(); this.volants.liberer(); for (const v of this.volantes) v.retirer(); for (const g of this.fantomes.values()) g.retirer(); this.passage?.retirer(); this.fleche?.removeFromParent(); super.liberer(); }
}
