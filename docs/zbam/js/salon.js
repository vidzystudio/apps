// Jouer avec des potes : le salon, les manches du Duel, la revanche. Ce fichier fait le lien entre les écrans, le réseau (reseau.js) et la partie (ligne.js).
import { ouvrirSalon, rejoindreSalon } from './reseau.js';
import { PartieHote, PartieInvitee } from './ligne.js';
import { MAPS, mapDe } from './maps.js';
import { MODES, modeDe } from './modes.js';
import { HEROS } from './sorts.js';
import { parId, tirer } from './cartes.js';
import { TRAINEES, tirelire } from './tirelire.js';
import { sons } from './sons.js';
import { Partie } from './partie.js';

export const MODES_POTES = ['classique', 'eclair', 'trio', 'boss', 'party'], PLACES = { duel: 2, prive: 4 }, TEMPS_CARTE = 8;
const NOM_BOT = 'Le bot', propre = (t, defaut) => String(t ?? '').replace(/[^\p{Script=Latin}0-9 _-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14) || defaut, entier = (v, max) => (Number.isInteger(v) && v >= 0 && v < max ? v : 0);
const attendre = (t) => new Promise((r) => setTimeout(r, t)), ids = (l) => (Array.isArray(l) ? l.filter((id) => parId[id]) : []);
/** L'arène du Duel : une île ronde, aux couleurs de n'importe quelle map. */
const arene = (map) => ({ ...map, duel: true, plan: (al, A) => ({ iles: [{ x: 0, z: 0, r: 15, amb: A[0] }], ponts: [] }) });

export class Ligne {
  /** jeu : ce que principal.js prête. aller(écran), creer(Classe, options), fermer(), informer(texte, couleur), pseudo(), hero(), map(). */
  constructor(jeu) { Object.assign(this, { jeu, actif: false, hote: false, salon: null, lien: null, liens: new Map(), s: null, erreur: '', attend: false, prochain: 1, serie: 0, saisie: '' }); setInterval(() => this.battre(), 250); }
  /** Sans compte, on peut quand même se donner un nom. */
  get surnom() { try { return localStorage.getItem('zbam-surnom') || ''; } catch { return ''; } }
  nommer(t) { try { localStorage.setItem('zbam-surnom', propre(t, '')); } catch { /* stockage refusé */ } this.changer(); }
  get moi() { return this.s?.joueurs.find((x) => x.id === this.id); }
  get autres() { return this.s?.joueurs.filter((x) => x.id !== this.id) ?? []; }
  carteDeVisite() { const h = this.jeu.hero(); return { nom: propre(this.jeu.pseudo() || this.surnom, ''), h, skin: tirelire.tenue(HEROS[h].id), trainee: tirelire.equipe('trainee') ?? '' }; }
  lire(v, n) { const h = entier(v?.h, HEROS.length); return { nom: propre(v?.nom, `Joueur ${n}`), h, skin: entier(v?.skin, 4), trainee: TRAINEES.some((t) => t.id === v?.trainee) ? v.trainee : '' }; }

  // ---------- Le salon ----------
  async ouvrir(genre) {
    this.quitter(); const n = ++this.serie; Object.assign(this, { actif: true, hote: true, id: 0, erreur: '', attend: true, s: { genre, code: '', mode: 'classique', map: 'hasard', joueurs: [{ id: 0, pret: true, ...this.lire(this.carteDeVisite(), 1) }] } }); this.jeu.aller('salon');
    try { const salon = await ouvrirSalon((lien) => this.accueillir(lien)); if (n !== this.serie) return salon.fermer(); this.salon = salon; this.s.code = salon.code; salon.perdu = () => { this.salon = null; if (this.s) { this.s.code = ''; this.erreur = 'Le code a expiré. Rouvre un salon pour inviter quelqu\'un d\'autre.'; this.montrer(); } }; } catch (e) { if (n !== this.serie) return; this.erreur = e.message; }
    this.attend = false; this.montrer();
  }
  async rejoindre(code) {
    code = String(code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4); this.quitter(); this.saisie = code; if (code.length < 4) { this.erreur = 'Le code fait 4 caractères.'; return this.jeu.aller('potes'); }
    const n = ++this.serie; this.erreur = ''; this.attend = true; this.jeu.aller('potes');
    try { const lien = await rejoindreSalon(code); if (n !== this.serie) return lien.couper(); Object.assign(this, { actif: true, hote: false, lien }); lien.recu = (m) => this.ecouter(m); lien.perdu = () => this.chefParti(); lien.envoyer({ t: 'bonjour', moi: this.carteDeVisite() }); setTimeout(() => { if (this.lien === lien && !this.s) lien.couper(); }, 9000); }
    catch (e) { if (n !== this.serie) return; this.erreur = e.message; this.attend = false; this.jeu.aller('potes'); }
  }
  chefParti() { if (!this.actif || this.hote) return; const refus = this.refus; this.quitter(); this.erreur = refus ?? 'La connexion avec le chef du salon est coupée.'; this.refus = null; this.jeu.fermer(); this.jeu.aller('potes'); }
  accueillir(lien) {
    lien.recu = (m) => {
      if (m.t !== 'bonjour' || this.liens.has(lien.num)) return; if (!this.s || !this.hote) return lien.couper();
      if (this.s.joueurs.length >= PLACES[this.s.genre]) { lien.envoyer({ t: 'refus', m: 'Ce salon est déjà plein.' }); setTimeout(() => lien.couper(), 600); return; }
      const id = lien.num = this.prochain++; this.liens.set(id, lien); this.s.joueurs.push({ id, pret: false, ...this.lire(m.moi, this.s.joueurs.length + 1) }); this.unique(); sons.pret('ulti'); if (this.enJeu) this.jeu.informer(`${this.s.joueurs.at(-1).nom.toUpperCase()} T'ATTEND AU SALON`); lien.recu = (x) => this.entendre(id, x); this.partager();
    };
    lien.perdu = () => { if (lien.num === undefined || !this.liens.delete(lien.num) || !this.s) return; const x = this.s.joueurs.find((y) => y.id === lien.num); this.s.joueurs = this.s.joueurs.filter((y) => y !== x); if (x) this.parti(x); };
  }
  /** Deux joueurs ne portent jamais le même nom. */
  unique() { const vus = new Set(); for (const x of this.s.joueurs) { let n = x.nom, k = 2; while (vus.has(n.toLowerCase())) n = `${x.nom.slice(0, 12)} ${k++}`; x.nom = n; vus.add(n.toLowerCase()); } }
  parti(x) {
    this.jeu.informer(`${x.nom.toUpperCase()} EST PARTI`, 'rouge'); const j = this.jeu.j; if (this.choix) { delete this.choix.reste[x.id]; } this.prets?.delete(x.id);
    if (this.s.genre === 'duel' && (this.enJeu || this.duel) && this.ordre.includes(x.id)) { this.enJeu = false; this.duel = null; this.choix = null; this.jeu.fermer(); if (this.salon) this.salon.calme = false; this.partager(); this.jeu.aller('salon'); return; }
    if (j?.ligne && this.enJeu) j.abandonner(j.combattants[this.ordre.indexOf(x.id)]); this.partager(); this.verifier();
  }
  /** L'hôte envoie le salon à tout le monde et redessine le sien. */
  partager() { for (const [id, l] of this.liens) l.envoyer({ t: 'salon', s: { ...this.s, enJeu: !!this.enJeu }, id }); this.montrer(); }
  montrer() { let ou = this.jeu.ecran(); if (!this.s) return ou === 'potes' && this.jeu.aller(ou); if (ou.startsWith('fin') && !this.fin) ou = 'salon'; if (['salon', 'salonheros', 'finduel', 'finprive'].includes(ou)) this.jeu.aller(ou); }
  diffuser(m, vif) { const t = JSON.stringify(m); for (const id of this.ordre ?? []) this.liens.get(id)?.envoyer(t, vif); }

  /** Un message d'un invité, chez l'hôte. */
  entendre(id, m) {
    const x = this.s?.joueurs.find((y) => y.id === id); if (!x) return;
    if (m.t === 'jeu') { const j = this.jeu.j; if (m.g === this.partie && j?.ligne?.hote) j.recevoir(j.combattants[this.ordre.indexOf(id)], m); }
    else if (m.t === 'moi') { Object.assign(x, this.lire({ ...m.moi, nom: propre(m.moi?.nom, x.nom) }, 2)); this.unique(); this.partager(); }
    else if (m.t === 'pret') { x.pret = !!m.v; if (x.pret) sons.carte(); this.partager(); }
    else if (m.t === 'charge') { if (m.g === this.partie) { this.prets?.add(id); this.verifier(); } }
    else if (m.t === 'carte') this.recevoirCarte(id, m.id);
    else if (m.t === 'ausalon') { if (this.duel?.fini && this.ordre.includes(id)) this.auSalon(); }
    else if (m.t === 'revanche') { if (this.duel?.fini) { this.duel.veut.add(id); this.voirRevanche(); } }
  }
  /** Un message de l'hôte, chez un invité. */
  ecouter(m) {
    const j = this.jeu.j; if (['recit', 'go'].includes(m.t) && m.g === this.partie && this.bati !== m.g) { this.avance.push(m); return; } // sa partie n'est pas encore construite : on garde la suite pour après
    if (m.t === 'etat') { if (m.g === this.partie && j?.ligne && this.enJeu) j.etat(m); } else if (m.t === 'recit') { if (m.g === this.partie && j?.ligne) j.raconter(m.l); }
    else if (m.t === 'refus') this.refus = propre(m.m, '') ? 'Ce salon est déjà plein.' : null;
    else if (m.t === 'salon') this.recevoirSalon(m);
    else if (m.t === 'prepare') { this.enJeu = true; this.annoncer(m); }
    else if (m.t === 'debut') this.construire(m);
    else if (m.t === 'go') { if (m.g === this.partie) this.demarrer(); }
    else if (m.t === 'manche') this.finManche(m);
    else if (m.t === 'veut') { if (this.fin) { this.fin.veut = true; this.montrer(); } }
    else if (m.t === 'fin') this.finPrive(m);
    else if (m.t === 'salle') { this.enJeu = false; this.duel = this.fin = null; this.jeu.fermer(); this.jeu.aller('salon'); }
  }
  recevoirSalon(m) {
    const s = m.s; if (!s || !Array.isArray(s.joueurs) || !PLACES[s.genre]) return; const neuf = !this.s; this.id = m.id;
    this.s = { genre: s.genre, code: propre(s.code, ''), mode: MODES_POTES.includes(s.mode) ? s.mode : 'classique', map: MAPS.some((x) => x.id === s.map) ? s.map : 'hasard', enJeu: !!s.enJeu, joueurs: s.joueurs.slice(0, 4).map((x, i) => ({ id: x.id, pret: !!x.pret, ...this.lire(x, i + 1) })) };
    this.attend = false; if (neuf) { sons.pret('ulti'); this.jeu.aller('salon'); } else if (this.s.genre === 'duel' && !this.s.enJeu && this.enJeu && this.s.joueurs.length < 2) { this.enJeu = false; this.jeu.fermer(); this.jeu.aller('salon'); } else this.montrer();
  }
  /** On change de héros, de mode ou de map dans le salon. */
  changer() { const v = this.carteDeVisite(), x = this.moi; if (!x) return; if (this.hote) { Object.assign(x, this.lire({ ...v, nom: v.nom || x.nom }, 1)); this.unique(); this.partager(); } else this.lien?.envoyer({ t: 'moi', moi: v }); }
  regler(k, v) { if (!this.hote || !this.s) return; if (k === 'mode' ? MODES_POTES.includes(v) : v === 'hasard' || MAPS.some((m) => m.id === v)) { this.s[k] = v; this.partager(); } }
  pret() { const x = this.moi; if (!x || this.hote) return; x.pret = !x.pret; this.lien?.envoyer({ t: 'pret', v: x.pret }); this.montrer(); }
  get peutLancer() { return this.hote && !this.enJeu && this.s.joueurs.length > 1 && this.s.joueurs.every((x) => x.pret); }
  quitter() {
    this.serie++; if (this.hote) this.salon?.fermer(); const l = [...this.liens.values()]; this.liens.clear(); for (const x of l) { x.perdu = () => {}; x.couper(); } if (this.lien) { this.lien.perdu = () => {}; this.lien.couper(); }
    Object.assign(this, { actif: false, hote: false, salon: null, lien: null, s: null, enJeu: false, attend: false, duel: null, fin: null, choix: null, prets: null, ordre: null, erreur: '' });
  }

  // ---------- Lancer une partie ----------
  /** contreBot : le Duel d'entraînement, sans personne d'autre. */
  lancer(contreBot = false) {
    if (!this.hote || (!contreBot && !this.peutLancer)) return; const s = this.s, duel = s.genre === 'duel'; this.enJeu = true; this.fin = null; this.ordre = s.joueurs.map((x) => x.id); if (contreBot) this.ordre = [0]; if (this.salon) this.salon.calme = true;
    if (duel) { this.duel = { score: [0, 0], cartes: [[], []], degats: [0, 0], meilleure: [0, 0], manche: 0, veut: new Set(), fini: false, bot: contreBot, botH: Math.floor(Math.random() * HEROS.length) }; this.manche(); } else this.prive();
  }
  /** Les deux combattants du Duel. */
  duellistes() { const d = this.duel, l = this.ordre.map((id) => this.s.joueurs.find((x) => x.id === id)); if (d.bot) l.push({ nom: NOM_BOT, h: d.botH, skin: tirelire.tenueBot(), trainee: '', bot: true }); return l.map((x, i) => ({ nom: x.nom, h: x.h, skin: x.skin, trainee: x.trainee, humain: !x.bot, equipe: null, cartes: [...d.cartes[i]] })); }
  manche() { const d = this.duel; d.manche++; d.noms ??= null; this.preparer(modeDe('duel'), mapDe(this.s.map), this.duellistes()); }
  prive() {
    const mode = modeDe(this.s.mode), l = this.ordre.map((id) => this.s.joueurs.find((x) => x.id === id)), bots = Partie.composer('', 0, mode).slice(1), prendre = () => tirer(mode.cartes, [], mode.dorees).map((c) => c.id);
    const noms = Array.from({ length: mode.combattants }, (_, i) => { const x = l[i] ? { nom: l[i].nom, h: l[i].h, skin: l[i].skin, trainee: l[i].trainee, humain: true } : { ...bots[i - 1], humain: false }; return { ...x, equipe: mode.equipe ? Math.floor(i / mode.equipe) : null, cartes: prendre() }; }); this.preparer(mode, mapDe(this.s.map), noms);
  }
  /** L'hôte construit la partie, puis envoie de quoi faire la même à chacun. */
  async preparer(mode, map, noms) {
    const g = this.partie = (this.partie ?? 0) + 1, d = this.duel, annonce = { t: 'prepare', g, mode: mode.id, map: map.id, noms, ordre: [...this.ordre], score: d?.score ?? null, manche: d?.manche ?? 0 }; this.prets = new Set(); this.pret0 = false; this.diffuser(annonce); this.annoncer(annonce); const t0 = performance.now();
    await attendre(350); if (g !== this.partie || !this.enJeu) return; const graine = Math.floor(Math.random() * 1e9), ligne = this.options({ hote: true, moi: 0, graine, envoyer: (m, vif) => this.diffuser({ ...m, g }, vif), terminee: (r, t) => this.terminee(g, r, t) });
    const j = this.jeu.creer(PartieHote, { mode, map: mode.duel ? arene(map) : map, noms, ligne }); this.diffuser({ t: 'debut', g, mode: mode.id, map: map.id, ...j.depart() }); this.pret0 = true; this.limite = performance.now() + 15000; this.mini = t0 + (mode.duel ? 2600 : 2000); this.verifier();
  }
  options(o) { return { offre: (l, d) => this.jeu.offrir(l, d), choisi: () => this.jeu.choisi(), ...o }; }
  /** Tout le monde a fini de charger ? Au bout de 15 secondes, on n'attend plus. */
  verifier() { if (!this.hote || !this.prets || !this.pret0) return; const tard = performance.now() > this.limite; if (performance.now() < this.mini || (!tard && this.ordre.some((id) => id && this.liens.has(id) && !this.prets.has(id)))) return; this.prets = null; this.diffuser({ t: 'go', g: this.partie }); this.demarrer(); }
  annoncer(m) {
    const mode = MODES.find((x) => x.id === m.mode), map = MAPS.find((x) => x.id === m.map); if (!mode || !map || !Array.isArray(m.noms)) return; this.jeu.fermer(); if (!this.hote) { this.partie = m.g; this.ordre = null; this.bati = 0; this.avance = []; }
    const noms = m.noms.slice(0, 20).map((n, i) => ({ ...this.lire(n, i + 1), humain: !!n.humain, equipe: n.equipe === null ? null : entier(n.equipe, 10), cartes: ids(n.cartes) })), rang = Math.max(0, m.ordre?.indexOf(this.id) ?? 0); this.rang = rang; this.vs = { mode, map, noms, rang, score: m.score, manche: m.manche }; this.fin = null; sons.pret('ulti'); this.jeu.aller('versus');
  }
  construire(m) {
    if (m.g !== this.partie || !this.vs || !Array.isArray(m.departs) || !Array.isArray(m.butins)) return; const { mode, map, noms, rang } = this.vs, g = m.g;
    setTimeout(() => { if (g !== this.partie || !this.lien) return; this.jeu.creer(PartieInvitee, { mode, map: mode.duel ? arene(map) : map, noms, ligne: this.options({ hote: false, moi: rang, graine: m.graine, zone: m.zone, departs: m.departs, butins: m.butins, envoyer: (x, vif) => this.lien?.envoyer({ ...x, g }, vif) }) }); this.bati = g; this.lien.envoyer({ t: 'charge', g }); for (const x of this.avance.splice(0)) this.ecouter(x); }, 60);
  }
  demarrer() { const j = this.jeu.j; if (!j?.ligne) return; this.jeu.demarrer(); if (j.mode.duel) j.ui.annonce(`MANCHE ${this.vs.manche}`, 'jaune'); else j.ui.logo(); }
  battre() { this.verifier(); const c = this.choix; if (c && this.hote && performance.now() > c.fin) { for (const i of Object.keys(c.reste)) this.recevoirCarte(+i, c.offres[i][0]); } if (c) this.jeu.compteRebours(Math.max(0, Math.ceil((c.fin - performance.now()) / 1000))); }

  // ---------- Fin d'une manche ou d'une partie ----------
  terminee(g, r, t) {
    if (g !== this.partie || !this.enJeu) return; if (!this.duel) { const m = { t: 'fin', g, res: r.res, total: r.total, gagne: r.gagnant >= 0, duree: t }; this.diffuser(m); this.enJeu = false; if (this.salon) this.salon.calme = false; for (const x of this.s.joueurs) x.pret = x.id === 0; this.finPrive(m); this.partager(); return; }
    const d = this.duel, j = this.jeu.j, n = r.gagnant === 1 ? 1 : 0; d.score[n]++; j.combattants.forEach((f, i) => { d.degats[i] += Math.round(f.degats); }); if (!d.meilleure[n] || t < d.meilleure[n]) d.meilleure[n] = t; d.fini = d.score[n] >= modeDe('duel').duel; if (d.fini) this.enJeu = false;
    const offres = d.fini ? null : [0, 1].map((i) => tirer(3, d.cartes[i], i !== n).map((c) => c.id)), m = { t: 'manche', g, score: [...d.score], gagnant: n, fini: d.fini, degats: [...d.degats], meilleure: [...d.meilleure], offres };
    if (offres) { const reste = {}, o = {}; this.ordre.forEach((id, i) => { reste[id] = i; o[id] = offres[i]; }); this.choix = { reste, offres: o, fin: performance.now() + TEMPS_CARTE * 1000 + 500 }; if (d.bot) d.cartes[1].push(offres[1][Math.floor(Math.random() * 3)]); } this.diffuser(m); this.finManche(m);
  }
  finManche(m) {
    if (!Array.isArray(m.score) || !this.vs) return; const i = this.rang, k = 1 - i, gagne = m.gagnant === i, noms = this.vs.noms; this.vs.score = m.score; if (!this.hote) this.choix = m.offres ? { fin: performance.now() + TEMPS_CARTE * 1000 } : null;
    const base = { noms, rang: i, moi: m.score[i], lui: m.score[k], gagne, map: this.vs.map };
    if (m.fini) { const contre = this.noter(noms[k], gagne); this.fin = { ...base, degats: m.degats[i], meilleure: m.meilleure[i], contre, veut: false, demande: false }; sons[gagne ? 'victoire' : 'defaite'](); this.jeu.aller('finduel'); return; }
    this.fin = { ...base, offre: ids(m.offres[i]).map((id) => parId[id]), choisie: null, cartes: noms[i].cartes }; sons.coffre(); this.jeu.aller('cartesduel');
  }
  /** Le score contre chaque pote est gardé dans le navigateur. */
  noter(x, gagne) { if (!x?.humain) return null; let l = {}; try { l = JSON.parse(localStorage.getItem('zbam-duels') || '{}') || {}; } catch { /* stockage refusé */ } const k = x.nom.toLowerCase(), r = Array.isArray(l[k]) ? l[k] : [0, 0]; r[gagne ? 0 : 1]++; l[k] = r; try { localStorage.setItem('zbam-duels', JSON.stringify(l)); } catch { /* stockage refusé */ } return r; }
  choisirCarte(id) { const f = this.fin; if (!f?.offre || f.choisie || !f.offre.some((c) => c.id === id)) return; f.choisie = id; sons.carte(); this.jeu.aller('cartesduel'); if (this.hote) this.recevoirCarte(0, id); else this.lien?.envoyer({ t: 'carte', id }); }
  recevoirCarte(id, carte) {
    const c = this.choix; if (!this.hote || !c || !(id in c.reste)) return; const i = c.reste[id]; if (!c.offres[id].includes(carte)) carte = c.offres[id][0]; delete c.reste[id]; this.duel.cartes[i].push(carte);
    if (id === 0 && this.fin && !this.fin.choisie) { this.fin.choisie = carte; this.jeu.aller('cartesduel'); } if (Object.keys(c.reste).length) return; this.choix = null; const g = this.partie; setTimeout(() => { if (this.duel && this.partie === g && !this.duel.fini && this.enJeu) this.manche(); }, 700);
  }
  revanche() {
    const f = this.fin; if (!f || f.demande) return; f.demande = true; if (!this.hote) { this.lien?.envoyer({ t: 'revanche' }); return this.jeu.aller('finduel'); }
    if (this.duel.bot) { this.enJeu = false; return this.lancer(true); } this.duel.veut.add(0); this.voirRevanche();
  }
  voirRevanche() { const d = this.duel; if (d.veut.size > 1) { this.enJeu = false; for (const x of this.s.joueurs) x.pret = true; return this.lancer(); } if (d.veut.has(0)) this.diffuser({ t: 'veut' }); else if (this.fin) this.fin.veut = true; this.jeu.aller('finduel'); }
  finPrive(m) { if (!Array.isArray(m.res) || !this.vs) return; this.enJeu = false; const l = m.res.slice(0, 4).map((x) => ({ i: entier(x.i, 20), place: entier(x.place, 30), kos: entier(x.kos, 99), degats: entier(x.degats, 1e6) })).filter((x) => this.vs.noms[x.i]).sort((a, b) => a.place - b.place || b.kos - a.kos); this.fin = { res: l, total: entier(m.total, 30), noms: this.vs.noms, rang: this.rang, mode: this.vs.mode, duree: +m.duree || 0 }; const moi = l.find((x) => x.i === this.rang); sons[moi?.place === 1 ? 'victoire' : 'defaite'](); this.jeu.aller('finprive'); }
  /** Retour au salon, sans se quitter. */
  auSalon() { if (!this.hote && this.vs?.mode.duel) this.lien?.envoyer({ t: 'ausalon' }); this.fin = null; this.jeu.fermer(); if (this.hote && this.duel) { this.duel = null; this.enJeu = false; this.choix = null; if (this.salon) this.salon.calme = false; this.diffuser({ t: 'salle' }); this.partager(); } this.jeu.aller('salon'); }
}
