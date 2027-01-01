// Un combattant, joueur ou bot : déplacement, spells, vie, cartes et objets.
import * as THREE from './lib/three.module.js';
import { GRAVITE, HEROS_STATS, PARTIE, RAYON, REACTIVITE } from './reglages.js';
import { SORTS } from './sorts.js';
import { neutre, parId } from './cartes.js';
import { creerModele } from './modele.js';
import { hasard, matierePieces } from './toon.js';
import { Trainee } from './trainees.js';
import { tenueDe } from './skins.js';

const FANTOME = matierePieces.clone(); Object.assign(FANTOME, { transparent: true, opacity: 0.45 });
const BLANC = new THREE.MeshBasicMaterial({ color: 0xffffff });
const borne = (v) => Math.max(-1, Math.min(1, v));

export class Combattant {
  /** o : skin (0 à 3), equipe (numéro ou null), boss (niveau, ou 0), trainee (celle de la boutique, ou null). */
  constructor(j, hero, nom, x, z, estJoueur, { skin = 0, equipe = null, boss = 0, trainee = null } = {}) {
    Object.assign(this, { hero, nom, estJoueur, equipe, boss, trainee, skin: tenueDe(hero.id, skin), echelle: 1, vol: null, tPassage: 0, retour: 0, sorts: SORTS[hero.id], base: HEROS_STATS[hero.id], vivant: true, cartes: [], m: neutre(), kos: 0, degats: 0, objets: { potion: 1, bombe: 0 } });
    Object.assign(this, { v: { x: 0, z: 0 }, vy: 0, angle: Math.random() * 6, dir: { x: 0, z: 1 }, point: { x, z }, mode: 'sol', t: Math.random() * 9, pas: 0, taille: 1 }); // mode : sol, chute ou retour
    Object.assign(this, { action: null, tAction: 0, touche: false, cote: 0, saut: null, dashs: 1, coups: 0, attaques: 0, recharge: { direct: 0, a: 0, e: 0, dash: 0, ulti: SORTS[hero.id].ulti.recharge * 0.55 } });
    Object.assign(this, { invul: 0, etourdi: 0, ralenti: 0, tRalenti: 0, feu: 0, dpsFeu: 0, parFeu: null, bouclier: 0, potion: 0, calme: 0, flash: 0, agresseur: null, tAgresseur: 0, relevee: false, invisible: 0, hate: 0, crapaud: 0 });
    this.humain = estJoueur; this.distant = false; this.alea = Math.random; // humain : les règles du joueur, même s'il joue sur un autre ordinateur. distant : il est dirigé d'ailleurs
    this.entree = { dx: 0, dz: 0, angle: 0, veut: null, bond: false };
    this.modele = creerModele(hero.id, this.skin); this.racine = this.modele.racine; this.p = this.racine.position.set(x, 0, z); j.scene.add(this.racine);
    this.mailles = []; this.racine.traverse((o) => { if (o.isMesh && o.castShadow) this.mailles.push([o, o.material]); });
    const allie = !estJoueur && equipe !== null && equipe === j.monEquipe;
    if (estJoueur || allie) {
      const rond = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.15, 40), new THREE.MeshBasicMaterial({ color: allie ? 0x5cc8ff : 0x2ee6a0, transparent: true, opacity: 0.85, depthWrite: false }));
      rond.rotation.x = -Math.PI / 2; rond.position.y = 0.06; this.racine.add(rond);
    }
    this.allie = allie; this.trace = trainee ? new Trainee(j.scene, trainee) : null; if (boss) this.grandir(boss); this.vieMax = this.vie = this.base.vie;
  }

  /** Un boss : le même héros, en géant, plus costaud à chaque fois. */
  grandir(n) { this.echelle = this.taille = 2.1 + n * 0.2; this.base = { vie: [0, 1900, 2700, 3700][n], vitesse: this.base.vitesse * 0.82 }; this.m = this.forces(); }
  forces() { const m = neutre(); if (this.boss) Object.assign(m, { degats: 1.5 + this.boss * 0.3, zone: 1.45, recharge: 0.75, stable: 0.12, recul: 1.35 }); return m; }

  // ---------- Cartes, vie et objets ----------
  prendre(id) {
    this.cartes.push(id); this.m = this.forces(); for (const c of this.cartes) parId[c].effet(this.m); if (this.relevee) this.m.chance = 0;
    const avant = this.vieMax; this.majVie(); this.vie += this.vieMax - avant; if (id === 'ddash') this.dashs++;
  }
  majVie() { this.vieMax = this.base.vie + this.m.vie + (this.m.festin ? Math.min(30, this.kos) * 10 : 0); }
  soigner(n) { this.vie = Math.min(this.vieMax, this.vie + n); }
  puissance() { return this.m.degats * (this.vie < this.vieMax * 0.4 ? 1 + this.m.colere : 1) * (this.m.festin ? 1 + Math.min(30, this.kos) * 0.06 : 1); }
  boire() { if (!this.objets.potion || this.vie >= this.vieMax) return false; this.objets.potion--; this.potion = 1; return true; }
  jeterBombe(j) {
    if (!this.objets.bombe || this.mode !== 'sol') return false; this.objets.bombe--; j.lance?.(this, 'bombe');
    const dx = this.point.x - this.p.x, dz = this.point.z - this.p.z, k = Math.min(1, 10 / (Math.hypot(dx, dz) || 1)), p = { x: this.p.x + dx * k, z: this.p.z + dz * k };
    j.danger(this, p, 3.6, 1.05); j.lancerObjet(this, p, 1.05, 'bombe', () => { j.boum(this, p, 3.6, 0.6); j.cercle(this, p, 3.6, { degats: 36, recul: 22, lourd: true }); }); return true;
  }

  // ---------- Spells ----------
  lancer(j, nom) {
    const s = this.sorts[nom], e = this.entree;
    if (this.etourdi > 0 || this.crapaud > 0 || this.mode !== 'sol' || (this.action && (!['direct', 'recolte'].includes(this.action) || nom === 'direct' || nom === 'recolte'))) return false;
    if (nom === 'dash' ? this.dashs < 1 : this.recharge[nom === 'recolte' ? 'direct' : nom] > 0) return false;
    if (nom === 'dash') { const l = Math.hypot(e.dx, e.dz); this.dir = l > 0.1 ? { x: e.dx / l, z: e.dz / l } : { x: Math.sin(this.angle), z: Math.cos(this.angle) }; }
    else { const a = this.estJoueur && nom !== 'recolte' ? j.assister(this, e.angle) : e.angle; this.dir = { x: Math.sin(a), z: Math.cos(a) }; }
    this.graine = Math.floor(Math.random() * 1e9); this.engager(j, nom); j.lance?.(this, nom); return true;
  }
  /** Le sort part pour de bon, dans la direction this.dir. Un combattant dirigé d'ailleurs passe directement par ici. */
  engager(j, nom) {
    const s = this.sorts[nom]; this.alea = hasard(this.graine); this.angle = Math.atan2(this.dir.x, this.dir.z);
    if (nom !== 'dash') this.invisible = 0; this.action = nom; this.tAction = 0; this.touche = false;
    if (nom === 'dash') {
      this.dashs--; if (this.recharge.dash <= 0) this.recharge.dash = s.recharge * this.m.recharge * j.mode.recharge;
      this.invul = Math.max(this.invul, s.duree + 0.06); this.bouscules = new Set(); j.bruit(this.p, 'dash'); if (j.pres(this.p)) j.fx.poussiere(this.p, 8, 2); s.apres?.(this, j);
      if (this.m.fusee) { const p = { x: this.p.x, y: 0, z: this.p.z }; if (j.pres(p)) j.fx.onde(p, 3.2); j.cercle(this, p, 3.2, { degats: this.m.fusee, recul: 12 }); }
      return;
    }
    if (nom === 'direct') { this.recharge.direct = s.recharge * this.m.cadence; this.attaques++; }
    else if (nom === 'recolte') this.recharge.direct = s.recharge * this.m.rythme;
    else { this.recharge[nom] = s.recharge * this.m.recharge * j.mode.recharge * (this.humain || j.mode.duel ? 1 : 1.35); this.bouclier = Math.min(60, this.bouclier + this.m.coquille); }
    this.cote = 1 - this.cote;
    if (s.elan) { this.v.x += this.dir.x * s.elan; this.v.z += this.dir.z * s.elan; } s.debut?.(j, this);
  }
  frapper(j, s) {
    const encore = (t) => j.plusTard(t, () => this.vivant && this.mode === 'sol' && s.agir(j, this)); s.agir(j, this);
    if (this.action === 'direct' && this.m.echo && this.attaques % 3 === 0) encore(0.12); if (this.action === 'ulti' && this.m.final) encore(0.75);
  }

  // ---------- Chaque image ----------
  maj(j, dt) {
    if (this.distant) return j.suivre(this, dt);
    this.t += dt; const p = this.p, m = this.m, e = this.entree, v = this.v;
    this.majEtats(j, dt); if (!this.vivant) return; if (this.mode !== 'sol') return this.voler(j, dt);

    if (e.bond) { e.bond = false; this.lancer(j, 'dash'); } if (e.veut) this.lancer(j, e.veut);
    const s = this.action && this.sorts[this.action];
    if (s) {
      this.tAction += dt;
      if (s.impact && !this.touche && this.tAction >= s.impact) { this.touche = true; if (this.saut) { p.x = this.saut.a.x; p.z = this.saut.a.z; } this.frapper(j, s); }
      if (this.tAction >= s.duree) { if (this.action === 'dash') { v.x *= 0.3; v.z *= 0.3; } this.action = null; this.saut = null; }
    }
    const glace = j.terrain.glisse(p), vol = this.saut && !this.touche, bouge = this.etourdi > 0 ? 0 : 1; let vit = this.base.vitesse * m.vitesse * (1 - this.ralenti) * (this.hate > 0 ? 1.3 : 1);
    if (this.action === 'dash') {
      const d = this.sorts.dash; v.x = this.dir.x * d.vitesse; v.z = this.dir.z * d.vitesse; if (j.pres(p)) j.fx.grain(p.x, 1.1, p.z, 0, 0, 0, 0.5, 0.24, this.hero.c);
      if (d.bouscule) for (const o of j.ennemis(this, 1.9)) if (!this.bouscules.has(o)) { this.bouscules.add(o); j.infliger(o, d.bouscule * this.puissance(), { par: this, dx: this.dir.x, dz: this.dir.z, recul: 12 }); }
    } else if (vol) {
      const k = this.tAction / s.impact, { de, a } = this.saut; p.x = de.x + (a.x - de.x) * k; p.z = de.z + (a.z - de.z) * k; v.x = v.z = 0; this.invul = Math.max(this.invul, 0.05);
    } else {
      if (this.action) vit *= s.mobile ?? 1; const r = Math.min(1, dt * (Math.hypot(v.x, v.z) > vit + 2 ? 5 : REACTIVITE) * (glace ? 0.17 : 1)); // un gros recul glisse plus longtemps
      v.x += (e.dx * bouge * vit - v.x) * r; v.z += (e.dz * bouge * vit - v.z) * r;
      if (!this.action && bouge) { const d = e.angle - this.angle; this.angle += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * (this.estJoueur ? 22 : 12)); }
    }
    if (!vol) {
      const ax = p.x, az = p.z; p.x += v.x * dt; p.z += v.z * dt; const c = j.terrain.sortirDesObstacles(p, RAYON * 0.9);
      if (c && this.action !== 'dash') { const d = v.x * c.x + v.z * c.z; if (d < -15) { if (j.pres(p)) j.fx.poussiere(p, 6, 1.6); j.bruit(p, 'pose'); } if (d < 0) { v.x -= d * c.x * 1.3; v.z -= d * c.z * 1.3; } }
      if (this.action !== 'dash') this.auBord(j, ax, az, vit); if (this.mode !== 'sol' || this.emprunter(j)) return;
    }
    const allure = Math.min(1, Math.hypot(v.x, v.z) / 7.6), sa = Math.sin(this.angle), ca = Math.cos(this.angle);
    if (allure > 0.6 && !this.action && !this.hero.flotte && (this.pas += dt) > 0.15 && j.pres(p)) { this.pas = 0; if (!this.trace) j.fx.poussiere(p, 1, 0.6); }
    this.racine.rotation.set(this.etourdi > 0 ? Math.sin(this.t * 30) * 0.12 : 0, this.angle, 0);
    this.animer(dt, { t: this.t, allure, action: this.action, tAction: this.tAction, cote: this.cote, penche: { x: borne((v.x * ca - v.z * sa) / 7.6), z: borne((v.x * sa + v.z * ca) / 7.6) } });
  }

  animer(dt, etat) { this.modele.etat = etat; this.modele.animer(dt, etat); }

  majEtats(j, dt) {
    this.tPassage -= dt; if (this.skin?.aura && !this.cache && Math.random() < dt * 11 && j.pres(this.p)) { const a = Math.random() * 6.28, r = 0.95 * this.taille; j.fx.grain(this.p.x + Math.sin(a) * r, 0.3 + Math.random() * 1.6, this.p.z + Math.cos(a) * r, 0, 1.6, 0, 0.13, 0.75, this.skin.aura[Math.random() < 0.6 ? 0 : 1], 0.5); }
    for (const k of ['hate', 'crapaud', 'invisible']) this[k] = Math.max(0, this[k] - dt);
    const cache = this.invisible > 0; if (cache !== this.cache && this.flash <= 0) { this.cache = cache; this.racine.visible = !cache || this.estJoueur; this.blanchir(false); }
    const p = this.p, m = this.m, pluie = (c, n, h) => { if (Math.random() < dt * 15 && j.pres(p)) j.fx.grain(p.x + (Math.random() - 0.5) * 1.4, h, p.z + (Math.random() - 0.5) * 1.4, 0, n, 0, 0.18, 0.45, c); };
    if (this.flash > 0 && (this.flash -= dt) <= 0) this.blanchir(false);
    for (const k of ['direct', 'a', 'e', 'ulti']) this.recharge[k] = Math.max(0, this.recharge[k] - dt);
    if (this.dashs < m.dashes && (this.recharge.dash -= dt) <= 0) { this.dashs++; this.recharge.dash = this.dashs < m.dashes ? this.sorts.dash.recharge * m.recharge * j.mode.recharge : 0; }
    this.invul = Math.max(0, this.invul - dt); this.etourdi = Math.max(0, this.etourdi - dt); this.tAgresseur -= dt; if ((this.tRalenti -= dt) <= 0) this.ralenti = 0;
    this.taille += (this.echelle * (m.festin ? 1 + Math.min(0.5, this.kos * 0.06) : 1) * (this.crapaud > 0 ? 0.5 : 1) - this.taille) * Math.min(1, dt * 4); this.racine.scale.setScalar(this.taille);
    if (this.potion > 0) { this.potion -= dt; this.soigner(48 * dt); pluie(0x2ee6a0, 4, 0.6); }
    if ((this.calme += dt) > PARTIE.repos && !j.zone.fini && !j.mode.sansRepos) this.soigner(PARTIE.regeneration * dt);
    if (this.feu > 0) { this.feu -= dt; pluie(Math.random() < 0.5 ? 0xff8a2a : 0xffd21f, 3, 1); j.infliger(this, this.dpsFeu * dt, { par: this.parFeu, continu: true }); }
  }

  /** En marchant on s'arrête au bord. Un dash ou un gros coup fait passer par-dessus. */
  auBord(j, ax, az, vit) {
    const p = this.p, T = j.terrain; if (T.sur(p.x, p.z, 0.35)) return;
    const pousse = Math.hypot(this.v.x, this.v.z) > vit + 3.5, glisser = (ok) => { if (ok(p.x, az)) p.z = az; else if (ok(ax, p.z)) p.x = ax; else { p.x = ax; p.z = az; } };
    if (!T.solide(p.x, p.z)) {
      if (!pousse && T.solide(ax, az)) return glisser((x, z) => T.solide(x, z));
      this.mode = 'chute'; this.action = null; this.saut = null; this.vy = 3; j.bruit(p, 'chute');
    } else if (!pousse && T.sur(ax, az, 0.35)) glisser((x, z) => T.sur(x, z, 0.35));
  }
  /** Marcher sur un trampoline ou un portail envoie vers son jumeau. */
  emprunter(j) {
    if (this.tPassage > 0 || this.boss) return false; const q = j.terrain.passage(this.p); if (!q) return false; const b = q.vers, o = j.terrain.iles[b.c.ile], l = Math.hypot(o.x - b.x, o.z - b.z) || 1; let a = { x: b.x + ((o.x - b.x) / l) * 2.2, z: b.z + ((o.z - b.z) / l) * 2.2 }; if (!j.terrain.sur(a.x, a.z, 0.4)) a = { x: b.x, z: b.z };
    this.vol = { de: { x: this.p.x, z: this.p.z }, a, t: 0, duree: q.portail ? 0.22 : 0.95, haut: q.portail ? 0 : 9 }; this.mode = 'vol'; this.action = null; this.v.x = this.v.z = 0; this.tPassage = 1.6; q.choc = b.choc = 1; if (this.cerveau) this.cerveau.but = this.cerveau.etape = null;
    if (j.pres(this.p)) j.fx.onde({ x: this.p.x, y: 0, z: this.p.z }, 2.4, false, q.portail ? 0x5ce0f0 : 0xff6fa4); j.bruit(this.p, q.portail ? 'magie' : 'bulle'); return true;
  }
  /** Revient en jeu à côté de son équipe, après un K.-O. */
  revenir(j, lieu) {
    this.vivant = true; this.retour = 0; this.vie = this.vieMax * 0.7; this.mode = 'retour'; this.vy = -6; this.p.set(lieu.x, 16, lieu.z); this.v.x = this.v.z = 0; this.invul = 2.2; this.etourdi = this.feu = this.crapaud = this.ralenti = this.invisible = this.flash = 0; this.action = this.saut = this.vol = null; this.cache = false; this.blanchir(false); this.racine.visible = true; this.racine.rotation.set(0, this.angle, 0); j.scene.add(this.racine); if (this.cerveau) Object.assign(this.cerveau, { but: null, etape: null, cible: null });
  }
  voler(j, dt) {
    const p = this.p; if (this.mode === 'vol') {
      const o = this.vol, k = Math.min(1, (o.t += dt) / o.duree); p.set(o.de.x + (o.a.x - o.de.x) * k, Math.sin(k * Math.PI) * o.haut, o.de.z + (o.a.z - o.de.z) * k); this.angle = Math.atan2(o.a.x - o.de.x, o.a.z - o.de.z); this.racine.rotation.set(o.haut ? k * Math.PI * 2 : 0, this.angle, 0); if (!o.haut) this.racine.scale.setScalar(this.taille * Math.max(0.05, Math.abs(1 - 2 * k)));
      if (k >= 1) { p.y = 0; this.mode = 'sol'; this.vol = null; this.modele.ecrase = 1; this.racine.rotation.x = 0; this.invul = Math.max(this.invul, 0.4); if (j.pres(p)) { j.fx.poussiere(p, 14, 2.4); if (!o.haut) j.fx.onde({ x: p.x, y: 0, z: p.z }, 2.4, false, 0x5ce0f0); } j.bruit(p, 'pose', o.haut ? 0.3 : 0); }
      this.animer(dt, { t: this.t, allure: 0, action: null, tAction: 0, cote: 0, penche: { x: 0, z: 0 } }); return;
    }
    this.vy -= GRAVITE * dt; p.y += this.vy * dt;
    if (this.mode === 'chute') {
      p.x += this.v.x * dt; p.z += this.v.z * dt; this.racine.rotation.x += dt * 6;
      if (p.y < -15) {
        j.tomber(this); if (!this.vivant) return;
        const r = j.refuge(p); this.mode = 'retour'; this.racine.rotation.x = 0; this.v.x = this.v.z = 0; this.vy = -6; p.set(r.x, 16, r.z); this.invul = 1.6; if (this.cerveau) this.cerveau.but = this.cerveau.etape = null;
      }
    } else if (p.y <= 0) { p.y = 0; this.mode = 'sol'; this.modele.ecrase = 1; if (j.pres(p)) j.fx.poussiere(p, 14, 2.4); j.bruit(p, 'pose', 0.3); }
    this.animer(dt, { t: this.t, allure: 0, action: null, tAction: 0, cote: 0, penche: { x: 0, z: 0 } });
  }
  blanchir(oui) { for (const [o, m] of this.mailles) o.material = oui ? BLANC : this.cache ? FANTOME : m; }
  retirer() { this.vivant = false; this.racine.removeFromParent(); this.trace?.vider(); }
}
