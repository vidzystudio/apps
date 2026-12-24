// La fin de partie sur la map : la caméra descend sur le héros, qui célèbre à sa façon, ou qui voit des étoiles s'il a perdu.
import * as THREE from './lib/three.module.js';
import { forme } from './toon.js';
import { FORMES } from './partie.js';
import { sons } from './sons.js';

const HAUT = -Math.PI / 2, sin = Math.sin, V = (x, y, z) => new THREE.Vector3(x, y, z);
/** Va de 0 à 1 en douceur entre les instants a et b. */
const de = (u, a, b) => { const k = Math.min(1, Math.max(0, (u - a) / (b - a))); return k * k * (3 - 2 * k); };
const cloche = (u, a, b) => (u <= a || u >= b ? 0 : sin(((u - a) / (b - a)) * Math.PI));
const DEBUT = 0.75; // le temps que la caméra arrive

// Chaque geste reçoit c (les outils ci-dessous), u (le temps du premier geste) et v (le temps de la pose finale, qui boucle).
// duree : fin du premier geste. boucle : durée de la pose finale, qui se répète.
const GESTES = {
  // Il fait tourner son épée puis la lève vers le ciel
  renard: { duree: 1.7, boucle: 3.2, geste(c, u, v) {
    const k = de(u, 0, 0.35), haut = de(u, 0.45, 1.05), pompe = cloche(v, 0.5, 1.1) * 0.35;
    c.droite(1.05, 0.95 + haut * 1.4 + pompe, 0.7 - haut * 0.4, k); c.m.droite.rotation.set(k * 0.5 + haut * (HAUT - 0.5 - Math.PI * 2), 0, haut * 0.1); c.gauche(-0.78, 0.85, 0.3, haut);
    c.m.corps.position.y -= cloche(u, 0, 0.7) * 0.2; c.m.corps.rotation.x -= haut * 0.14; c.m.corps.rotation.z += haut * 0.06;
    if (c.quand(0.45)) sons.vent(1.4); if (c.quand(1.08) || c.quand(1.7 + 0.8)) { const p = c.bout(c.m.droite, 0, 0, 2.2); c.fx.choc(p, 1.7); c.fx.etincelles(p, 1, 0, 9); c.fx.etincelles(p, -1, 0, 9); sons.pret('e'); }
  } },
  // Il écrase le sol, plante son marteau et cogne sur son bouclier
  scarabee: { duree: 2.1, boucle: 2.6, geste(c, u, v) {
    const monte = de(u, 0, 0.6), frappe = de(u, 0.8, 0.98), plante = de(u, 1.45, 1.95), coup = cloche(v, 0.3, 0.6) + cloche(v, 0.7, 1);
    c.droite(0.5 + plante * 0.95, 1 + monte * 1.9 - frappe * 1.3 + plante * 0.75, 0.6 - monte * 0.4 + frappe * 0.9 - plante * 0.55, 1); c.m.droite.rotation.set(-0.9 + monte * (HAUT + 0.3) + frappe * 2.6 + plante * (Math.PI / 2 - 0.43), 0, 0);
    c.gauche(-0.6, 1.25, 0.85 + coup * 0.4, plante); c.m.corps.rotation.x += -monte * 0.2 + frappe * 0.45 - plante * 0.32;
    if (c.quand(0.98)) { const p = c.lieu(0.3, 0, 2.3); c.onde(p, 4.5, true, c.couleur); c.fx.secouer(0.75); c.m.ecrase = 0.8; sons.onde(0.9); }
    for (const x of [0.45, 0.85]) if (c.quand(2.1 + x)) { c.fx.etincelles(c.lieu(-0.6, 1.3, 1.5), 0, 1, 7); sons.bois(0.7); }
  } },
  // La danse du crabe : de côté, pinces en l'air, et clac clac
  crabe: { duree: 0.6, boucle: 2.4, allure: 0.9, geste(c, u, v) {
    const k = de(u, 0, 0.5), pas = sin((v / 2.4) * Math.PI * 2), clac = [0.3, 0.6, 1.5, 1.8].reduce((s, x) => s + cloche(v, x - 0.12, x + 0.12), 0);
    c.decale(pas * 0.75 * k); c.droite(1.2, 2.25 + sin(v * Math.PI * 2 / 1.2) * 0.18, 0.35, k); c.m.droite.rotation.set(HAUT * k, 0, -0.25 * k); c.m.droite.scale.x = 1 - clac * 0.4;
    c.gauche(-1.25, 2.25 - sin(v * Math.PI * 2 / 1.2) * 0.18, 0.35, k); c.m.gauche.rotation.x = HAUT * k; c.m.gauche.scale.setScalar(1.5 - clac * 0.3); c.m.corps.rotation.z -= pas * 0.16 * k;
    for (const x of [0.3, 0.6, 1.5, 1.8]) if (c.quand(0.6 + x)) { c.fx.etincelles(c.bout(c.m.droite, 0, 0, 1.7), 1, 0, 6); sons.bois(0.55); }
  } },
  // Il tire un gland en l'air, le rattrape et le brandit comme un trophée
  raton: { duree: 2.2, boucle: 2.6, geste(c, u, v) {
    const vise = de(u, 0, 0.35) * (1 - de(u, 0.7, 1)), attend = de(u, 0.7, 1.1), lance = cloche(v, 0.5, 1.3), g = c.objet('gland');
    c.gauche(-0.35, 2, 0.95, vise); c.m.gauche.rotation.x = -1.2 * vise; c.droite(0.35, 1.2, 0.75, vise * (1 - de(u, 0.5, 0.55))); c.droite(1, 2.45 - cloche(u, 1.65, 1.95) * 0.35 - cloche(v, 1.25, 1.5) * 0.2, 0.35, attend); c.gauche(-0.8, 0.85, 0.35, attend);
    c.m.corps.rotation.x -= 0.22 * (vise + attend * (1 - de(u, 1.6, 1.8)) + lance * 0.6) + 0.06 * attend; const vol = (u - 0.52) / 1.15;
    if (u < 0.52) g.position.set(0.2, 1.65, 0.95); else if (vol < 1) g.position.set(0.2 + vol * 0.8, 1.9 + sin(vol * Math.PI) * 7 + vol * 1.05, 0.95 - vol * 0.6); else g.position.set(1, 3 - cloche(u, 1.65, 1.95) * 0.35 + lance * 1.6, 0.35);
    g.scale.setScalar(0.8 + de(u, 1.67, 2) * 0.9); g.rotation.set(vol < 1 ? u * 14 : HAUT + lance * 6.28 * 0, u * 0.6, 0); if (c.quand(0.52)) sons.tir(0.8);
    if (c.quand(1.67) || c.quand(2.2 + 1.3)) { c.fx.choc(c.lieu(1, 3.1, 0.4), 1.6); c.m.ecrase = 0.4; sons.pret('e'); }
  } },
  // Elle décoche une flèche vers le ciel, qui éclate en feu d'artifice
  chouette: { duree: 1.6, boucle: 2.8, geste(c, u, v) {
    const tend = de(u, 0, 0.5) * (1 - de(u, 1.1, 1.5)), leve = de(u, 1.1, 1.5), tire = u > 0.75;
    c.gauche(-0.25, 2.1, 0.95, tend); c.gauche(-1.1, 2.45 + cloche(v, 0.3, 0.8) * 0.2, 0.35, leve); c.m.gauche.rotation.x = -1.05 * tend - 0.2 * leve; c.droite(0.35, tire ? 1.75 : 1.35, tire ? 0.7 : 0.35, tend); c.droite(0.72, 0.95, 0.45, leve); c.m.corps.rotation.x -= tend * 0.3 + leve * 0.1;
    if (c.quand(0.75)) sons.tir(); if (u > 0.75 && u < 1.15) { const h = (u - 0.75) * 16, p = c.lieu(-0.2, 2.5 + h, 1.2 - h * 0.4); for (let i = 0; i < 3; i++) c.fx.grain(p.x, p.y - i * 0.25, p.z, 0, -2, 0, 0.2, 0.3, i ? 0xffffff : 0xffe04a); }
    if (c.quand(1.12)) c.feu(0.6, 4.4, -1.5, 0xffd21f); if (c.quand(1.4)) c.feu(-1.6, 3.6, -1.5, c.couleur); if (c.quand(1.6 + 0.6)) c.feu(1.7, 3.9, -1.5, 0xff5fb0); if (c.quand(1.6 + 1.3)) c.feu(-1.9, 4.2, -1.5, 0x39d5ff);
  } },
  // Il tire trois salves de neige en l'air, puis salue sous les flocons
  pingouin: { duree: 1.9, boucle: 3, geste(c, u, v) {
    const k = de(u, 0, 0.35), salue = de(u, 1.4, 1.8), recul = [0.5, 0.85, 1.2].reduce((s, x) => s + cloche(u, x, x + 0.25), 0) + cloche(v, 1.6, 1.9);
    c.droite(1.6, 1.35 - recul * 0.3, 0.55, k); c.m.droite.rotation.set(-1.25 * k, 0, 0); c.gauche(-0.45, 1.5, 0.9, k * (1 - salue)); c.gauche(-1.2, 2.1 + sin(v * Math.PI * 2 / 0.5) * 0.12 * salue, 0.35, salue); c.m.gauche.position.x += sin(v * Math.PI * 2 / 0.5) * 0.2 * salue; c.m.corps.rotation.x -= 0.12 * k + recul * 0.08; c.m.corps.rotation.z += salue * 0.08;
    for (const x of [0.5, 0.85, 1.2, 1.9 + 1.6]) if (c.quand(x)) { const p = c.bout(c.m.droite, -0.55, 0, 1.6); c.fx.lueur(p, 0xffffff); for (let i = 0; i < 22; i++) c.fx.grain(p.x, p.y, p.z, (Math.random() - 0.5) * 7, 7 + Math.random() * 7, (Math.random() - 0.5) * 7, 0.1 + Math.random() * 0.14, 1.5, i % 3 ? 0xffffff : 0x9fe8ff, 1, 9); sons.coup(0.7); }
    if (u > 0.9 && c.hasard(14)) { const p = c.lieu((Math.random() - 0.5) * 6, 5, (Math.random() - 0.5) * 5); c.fx.grain(p.x, p.y, p.z, (Math.random() - 0.5) * 1.5, -1.4, 0, 0.12, 3, 0xffffff, 0.2); }
  } },
  // Elle rassemble sa magie et s'élève, une flamme dans chaque main
  sorciere: { duree: 1.5, boucle: 3, geste(c, u, v) {
    const k = de(u, 0, 0.5), lache = de(u, 0.85, 1.1), vole = de(u, 0.7, 1.4), a = u * 9;
    c.decale(0, vole * 0.55 + sin((v / 3) * Math.PI * 4) * 0.1 * lache); c.droite(0.5 + sin(a) * 0.25, 1.3 + Math.cos(a) * 0.3, 0.95, k * (1 - lache)); c.gauche(-0.5 - sin(a) * 0.25, 1.3 - Math.cos(a) * 0.3, 0.95, k * (1 - lache)); c.droite(1.35, 2.2, 0.35, lache); c.gauche(-1.35, 2.2, 0.35, lache); c.m.corps.rotation.x -= lache * 0.12;
    if (u < 0.9 && c.hasard(50)) { const b = Math.random() * 6.28, p = c.lieu(sin(b) * 2.4, 1.3 + Math.cos(b) * 1.4, 1), q = c.lieu(0, 1.3, 1); c.fx.grain(p.x, p.y, p.z, (q.x - p.x) * 3, (q.y - p.y) * 3, (q.z - p.z) * 3, 0.16, 0.35, Math.random() < 0.5 ? 0xb04dff : 0xff8a2a, 0); }
    if (c.quand(0.95)) { c.onde(c.lieu(0, 0, 0), 4, false, 0xb04dff); c.feu(0, 3.8, -1.2, 0xb04dff); sons.onde(0.6); } if (lache > 0.5 && c.hasard(55)) for (const x of [-1.35, 1.35]) { const p = c.lieu(x + (Math.random() - 0.5) * 0.2, 2.5 + c.y, 0.35); c.fx.grain(p.x, p.y, p.z, 0, 2.6, 0, 0.26, 0.4, Math.random() < 0.4 ? 0xffe04a : Math.random() < 0.5 ? 0xff8a2a : 0xb04dff, 0); }
  } },
  // Elle disparaît, surgit en grand pour faire peur, puis rigole
  citrouille: { duree: 1.8, boucle: 2.8, geste(c, u, v) {
    const peur = de(u, 0.75, 0.9) * (1 - de(u, 1.4, 1.75)), rit = cloche(v, 0.2, 1.7), pose = de(u, 1.4, 1.75);
    c.taille(u < 0.75 ? 1 - de(u, 0.05, 0.3) : de(u, 0.72, 0.88) * (1 + peur * 0.12)); c.droite(1.25, 2.15, 0.7, peur); c.gauche(-1.25, 2.5, 0.7, peur); c.droite(0.55, 1.15, 0.75, pose); c.gauche(-1.15, 2.5 + sin((v / 2.8) * Math.PI * 4) * 0.12, 0.4, pose); c.m.gauche.rotation.z = sin((v / 2.8) * Math.PI * 4) * 0.35 * pose;
    c.m.corps.rotation.z += peur * sin(u * 45) * 0.06; c.m.corps.rotation.x += peur * 0.18 - rit * 0.2; c.m.corps.position.y += Math.abs(sin(v * 16)) * 0.16 * rit;
    if (c.quand(0.15) || c.quand(0.75)) { const p = c.lieu(0, 0, 0); c.fx.poussiere(p, 20, 2.4); for (let i = 0; i < 16; i++) c.fx.grain(p.x, 1.4, p.z, (Math.random() - 0.5) * 9, Math.random() * 5, (Math.random() - 0.5) * 9, 0.3, 0.5, i % 2 ? 0x4a3560 : 0xc8ff4a, 3); } if (c.quand(0.78)) { sons.onde(0.8); c.fx.secouer(0.5); }
    if (pose && c.hasard(12)) { const p = c.lieu(-1.15, 1.9, 0.5); c.fx.grain(p.x, p.y, p.z, (Math.random() - 0.5), 1.6, 0, 0.13, 0.8, 0xc8ff4a, 0.5); }
  } },
  // Il frappe le sol de son bâton et un geyser le soulève
  axolotl: { duree: 1.5, boucle: 2.6, geste(c, u, v) {
    const leve = de(u, 0, 0.45), frappe = de(u, 0.55, 0.7), eau = de(u, 0.72, 1.2), fete = de(u, 1, 1.4);
    c.decale(0, eau * 0.75 + sin((v / 2.6) * Math.PI * 4) * 0.12 * fete); c.droite(1.05, 1.1 + leve * 1.1 - frappe * 1.3 + fete * 1.15, 0.6, 1); c.m.droite.rotation.z = -0.15 * fete; c.gauche(-1.2, 2.05, 0.35, fete); c.m.corps.rotation.x -= fete * 0.1;
    if (c.quand(0.7)) { c.onde(c.lieu(0, 0, 0.3), 4.2, false, 0x39b5ff); sons.onde(0.7); } if (eau > 0.05 && c.hasard(110)) for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28, r = 0.55 + Math.random() * 0.35, p = c.lieu(sin(a) * r, 0.1, Math.cos(a) * r); c.fx.grain(p.x, p.y, p.z, sin(a) * 1.8, 3.4 + Math.random() * 2.4, Math.cos(a) * 1.8, 0.17 + Math.random() * 0.16, 0.6, i ? 0xffffff : 0x39b5ff, 0.5, 12); }
  } },
  // Trois directs vers la caméra, un uppercut, puis les gants qui se cognent en l'air
  robot: { duree: 2, boucle: 2.4, geste(c, u, v) {
    const upper = de(u, 1.05, 1.25) * (1 - de(u, 1.45, 1.7)), haut = de(u, 1.45, 1.8), choc = cloche(v, 0.9, 1.3), pompe = sin((v / 2.4) * Math.PI * 4) * 0.12;
    c.gant(1, 0.45, 3.5, 0.9, upper); c.gant(0, -1.1, 1, 0.5, upper); for (const i of [0, 1]) c.gant(i, (i ? 1 : -1) * (1.4 - choc * 0.92), 2.75 + pompe + choc * 0.45, 0.25, haut); c.m.corps.rotation.x -= upper * 0.2 + haut * 0.08; c.m.corps.position.y += upper * 0.25;
    for (const x of [0.07, 0.42, 0.77]) if (c.quand(x)) sons.vent(1.3); if (c.quand(1.15)) { sons.coup(0.8); c.fx.choc(c.lieu(0.45, 3.7, 1), 2); } if (c.quand(2 + 1.1)) { const p = c.lieu(0, 3.3, 0.5); c.fx.choc(p, 2.4); c.fx.etincelles(p, 1, 0, 9); c.fx.etincelles(p, -1, 0, 9); c.fx.secouer(0.3); sons.coup(0.9); }
  }, action: (u) => (u < 1.05 ? { action: 'direct', tAction: (u % 0.35) * 0.86, cote: Math.floor(u / 0.35) & 1 } : null) },
  // Il fait tourner ses pistolets, tire en l'air et souffle sur le canon
  cactus: { duree: 2.3, boucle: 3.2, geste(c, u, v) {
    const [g, d] = c.m.mains, tourne = 1 - de(u, 0.6, 0.75), tire = de(u, 0.65, 0.8) * (1 - de(u, 1.6, 1.9)), souffle = de(u, 1.7, 2.1), T = [0.85, 1.05, 1.25, 1.45], recul = (i) => T.reduce((s, x, n) => s + (n % 2 === i ? cloche(u, x, x + 0.18) : 0), 0);
    c.vers(d, 1.1, 1.25, 0.75, tourne); c.vers(g, -1.1, 1.25, 0.75, tourne); c.vers(d, 1.2, 2.5 - recul(1) * 0.3, 0.3, tire); c.vers(g, -1.2, 2.5 - recul(0) * 0.3, 0.3, tire); c.vers(d, 0.5, 1.02, 1.25, souffle); c.vers(g, -0.95, 0.75, 0.3, souffle);
    d.rotation.x = u < 0.7 ? -u * 27 : HAUT * tire - 1.3 * souffle; g.rotation.x = u < 0.7 ? -u * 27 : HAUT * tire + 0.9 * souffle; c.m.corps.rotation.x += souffle * 0.06 + cloche(v, 1.9, 2.5) * 0.16; c.m.corps.rotation.z -= souffle * 0.06;
    if (c.quand(0.05)) sons.vent(1.2); T.forEach((x, n) => { if (c.quand(x)) { const p = c.bout(n % 2 ? d : g, 0, 0.24, 1.1); c.fx.choc(p, 1.5); c.fx.etincelles(p, 1, 0, 5); sons.tir(1.2); } });
    if ((u > 2 && u < 2.3) || (v > 0.2 && v < 1.4)) if (c.hasard(16)) { const p = c.bout(d, 0, 0.24, 1); c.fx.grain(p.x, p.y, p.z, (Math.random() - 0.5) * 0.7, 1.5, 0, 0.16, 0.9, 0xf4f0f4, 0.4); }
  } },
  // Elle s'élève, les bras ouverts, et la foudre tombe autour d'elle
  etoile: { duree: 1.6, boucle: 2.8, geste(c, u, v) {
    const vole = de(u, 0.1, 0.9), ouvre = de(u, 0.7, 1), [g, d] = c.m.mains, k = de(u, 0, 0.4) * (1 - ouvre), y = sin((v / 2.8) * Math.PI * 4) * 0.1 * ouvre;
    c.decale(0, vole * 0.6 + y); c.vers(g, -0.25, 0.8, 0.95, k); c.vers(d, 0.25, 0.8, 0.95, k); c.vers(g, -1.3, 2.2, 0.35, ouvre); c.vers(d, 1.3, 2.2, 0.35, ouvre); for (const m of [g, d]) m.scale.setScalar(1 + ouvre * 0.4 + k * 0.4);
    if (c.quand(0.85) || c.quand(1.6 + 1.2)) { const p = c.lieu(0, 0, 0); for (let i = 0; i < 5; i++) c.fx.foudre(p, { x: p.x + sin(i * 1.257) * 4.5, z: p.z + Math.cos(i * 1.257) * 4.5 }); c.onde(p, 4, false, 0x7f8dff); sons.foudre(); }
    if (ouvre && c.hasard(26)) { const a = c.t * 5 + (Math.random() < 0.5 ? Math.PI : 0), p = c.lieu(sin(a) * 1.7, 1.5 + c.y + sin(c.t * 2) * 0.5, Math.cos(a) * 1.7); c.fx.grain(p.x, p.y, p.z, 0, 0.5, 0, 0.17, 0.7, Math.random() < 0.6 ? 0xffd21f : 0xffffff, 0); }
  } },
};

/** Le perdant : il s'envole, s'écrase sur le dos, puis s'assoit, sonné, des étoiles autour de la tête. */
const SONNE = { duree: 1.9, boucle: 4, action: (u) => ({ assis: de(u, 1.25, 1.75) }), geste(c, u, v) {
  const vol = de(u, 0, 0.55), rebond = cloche(u, 0.55, 0.85), assis = de(u, 1.25, 1.75), r = c.f.racine, balance = sin((v / 4) * Math.PI * 4) * assis, m = c.m;
  c.decale(0, cloche(u, 0, 0.55) * 2.1 + rebond * 0.35 + vol * 0.62 * (1 - assis)); r.rotation.x = -vol * (Math.PI * 2.5) + assis * 1.32 + (vol >= 1 ? Math.PI * 2 : 0); r.rotation.z = balance * 0.13;
  m.corps.position.y -= assis * 0.28; m.corps.rotation.x += Math.cos((v / 4) * Math.PI * 4) * 0.1 * assis; if (m.pieds) m.pieds.forEach((p) => { p.position.z += assis * 0.75; p.position.y += assis * 0.16; p.rotation.x = -assis * 0.9; });
  const mou = vol, bas = 0.55 + (1 - assis) * 0.5; if (m.epaule) { c.droite(1.15, bas, 0.45, mou); m.droite.rotation.set(0.12 * assis, 0.5 * assis, 0); c.gauche(-1.1, bas, 0.45, mou); } else if (m.gants) for (const k of [0, 1]) c.gant(k, k ? 1.45 : -1.45, bas, 0.5, mou); else m.mains.forEach((g, k) => { c.vers(g, k ? 1.15 : -1.15, bas, 0.45, mou); g.rotation.x = 0.5 * assis; });
  if (c.quand(0.55)) { const p = c.lieu(0, 0, -0.8); c.fx.poussiere(p, 34, 3.4); c.fx.secouer(0.6); m.ecrase = 0.9; sons.onde(0.55); } if (c.quand(0.85)) c.fx.poussiere(c.lieu(0, 0, -0.8), 12, 2);
  const k = de(u, 1.45, 1.8); for (let i = 0; i < 4; i++) { const o = c.objet('sonne', i), a = c.t * 3.2 + i * 1.571; o.scale.setScalar(Math.max(0.001, k)); o.position.set(sin(a) * 1.25, (c.m.haut ? 2.75 : 3.05) + sin(a * 2) * 0.12, Math.cos(a) * 1.05); o.rotation.set(0, c.t * 4 + i, 0); }
} };
/** Une petite étoile dorée, pour celui qui voit trente-six chandelles. */
function sonne(P) { const f = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5, r = i % 2 ? 0.13 : 0.29; f[i ? 'lineTo' : 'moveTo'](sin(a) * r, Math.cos(a) * r); } P.add(new THREE.ExtrudeGeometry(f, { depth: 0.1, bevelEnabled: false }), 0xffd21f, { p: [0, 0, -0.05] }); }

/** Un héros qui joue son geste devant la caméra. */
class Acteur {
  constructor(scene, f, base, geste, attente) {
    Object.assign(this, { fx: scene.fx, angle: scene.angle, f, base, m: f.modele, couleur: f.hero.c, attente, t: 0, u: -1, avant: -1, objets: {}, depart: f.angle, ...geste });
    f.invisible = f.crapaud = f.flash = 0; f.cache = false; f.racine.visible = true; f.blanchir(false); f.racine.traverse((o) => { if (o.geometry?.type === 'RingGeometry') o.visible = false; }); f.racine.rotation.order = 'YXZ'; f.p.copy(base); scene.j.scene.add(f.racine);
  }

  // ---------- Outils des gestes ----------
  vers(o, x, y, z, k) { o.position.x += (x - o.position.x) * k; o.position.y += (y - o.position.y) * k; o.position.z += (z - o.position.z) * k; }
  droite(x, y, z, k) { this.m.epaule.rotation.y *= 1 - k; this.vers(this.m.droite, x, y - 1.05, z, k); }
  gauche(x, y, z, k) { this.vers(this.m.gauche, x, y, z, k); }
  gant(i, x, y, z, k) { const g = this.m.gants[i], b = this.m.bras[i]; this.vers(g, x, y, z, k); const v = g.position.clone().sub(b.position); b.scale.z = Math.max(0.05, v.length() - 0.5 * g.scale.x); b.rotation.set(-Math.atan2(v.y, Math.hypot(v.x, v.z)), Math.atan2(v.x, v.z), 0, 'YXZ'); }
  decale(x, y = 0) { this.x = x; this.y = y; }
  taille(k) { this.f.racine.scale.setScalar(Math.max(0.001, this.f.taille * k)); }
  /** Un point autour du héros, x vers la droite de l'écran et z vers la caméra. */
  lieu(x, y, z) { const s = sin(this.angle), c = Math.cos(this.angle), k = this.f.taille; return V(this.base.x + (x * c + z * s) * k, y * k, this.base.z + (z * c - x * s) * k); }
  bout(o, x, y, z) { this.f.racine.updateMatrixWorld(true); return o.localToWorld(V(x, y, z)); }
  /** Vrai une seule fois, quand le geste passe par l'instant x. Les instants de la pose finale reviennent à chaque boucle. */
  quand(x) { return this.u >= this.avant ? x > this.avant && x <= this.u : x > this.avant || (x <= this.u && x > this.duree); }
  hasard(parSeconde) { return Math.random() < parSeconde * this.dt; }
  objet(type, n = 0) { return (this.objets[type + n] ??= (() => { const g = new THREE.Group(); g.add(forme('vol-' + type, FORMES[type] ?? sonne)); this.f.racine.add(g); return g; })()); }
  /** L'onde du jeu, avec un éclair plus doux : ici la caméra est tout près. */
  onde(...o) { this.fx.onde(...o); this.fx.eclair.intensity = 12; }
  feu(x, y, z, c) { const p = this.lieu(x, y, z); this.fx.choc(p, 2.2); for (let i = 0; i < 34; i++) { const a = Math.random() * 6.28, h = Math.random() * 2 - 1, r = Math.sqrt(1 - h * h) * 7; this.fx.grain(p.x, p.y, p.z, Math.cos(a) * r, h * 7 + 1, sin(a) * r, 0.17, 0.9, i % 3 ? new THREE.Color(c).getHex() : 0xffffff, 2.2, 6); } sons.ko(); }

  maj(dt) {
    this.t += dt; this.dt = dt; const { f, m, t, attente } = this, c = Math.max(0, t - attente), u = c < this.duree ? c : this.duree + ((c - this.duree) % this.boucle), v = Math.max(0, u - this.duree), joue = t > attente; this.avant = this.u; this.u = joue ? u : -1;
    const d = this.angle - this.depart; f.racine.rotation.set(0, this.depart + Math.atan2(sin(d), Math.cos(d)) * de(t, 0, Math.max(0.2, attente - 0.1)), 0); f.racine.scale.setScalar(f.taille); this.x = this.y = 0;
    m.animer(dt, { t, allure: joue ? this.allure ?? 0 : 0, action: null, tAction: 0, cote: 0, humeur: this.geste === SONNE.geste ? (this.t < 1.6 ? 'aie' : 'triste') : joue ? (sin(t * 1.4) > 0 ? 'joie' : 'sourire') : undefined, ...(joue && this.action?.(u)), penche: { x: 0, z: 0 } }); if (m.gauche) { m.gauche.rotation.set(0, 0, 0); m.gauche.scale.setScalar(1); m.droite.scale.setScalar(1); }
    if (joue) this.geste(this, u, v); f.p.copy(this.lieu(this.x, 0, 0)); f.p.y = this.y * f.taille;
  }
}

/** La fin de partie, filmée sur la map. En cas de défaite, le vainqueur du duel fête son coup derrière le joueur. */
export class Celebration {
  constructor(j, fx, camera, { gagne, par }) {
    const f = j.joueur, T = j.terrain; Object.assign(this, { j, fx, camera, f, gagne, t: 0 });
    for (const l of ['tirs', 'pieges', 'objetsVol']) { for (const o of j[l]) j.scene.remove(o.m); j[l] = []; } // plus rien ne vole
    let p = f.p; if ((gagne && f.mode !== 'sol') || p.y < -0.5 || !T.solide(p.x, p.z)) p = j.refuge(p); this.base = V(p.x, 0, p.z); this.proteger();
    // La caméra se place du côté le plus dégagé, et on cache ce qui reste devant elle
    const gene = (a) => this.devant(a).length; this.angle = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05].reduce((m, a) => (gene(a) < gene(m) ? a : m), 0); for (const o of this.devant(this.angle)) o.visible = false;
    for (const b of j.butins) if (!b.o && Math.hypot(b.x - p.x, b.z - p.z) < 16) b.m.visible = false; // les cartes et potions au sol gênent la vue
    this.acteurs = [new Acteur(this, f, this.base, gagne ? GESTES[f.hero.id] : SONNE, gagne ? DEBUT : 0.05)];
    if (!gagne && par?.vivant) { const lieu = [2.9, -2.9].map((x) => this.acteurs[0].lieu(x, 0, -2.4)).find((q) => T.sur(q.x, q.z, 0.4) && !T.obstacles.some((o) => !o.mort && Math.hypot(o.x - q.x, o.z - q.z) < o.r + 0.8)); if (lieu) this.acteurs.push(new Acteur(this, par, lieu, GESTES[par.hero.id], 1.5)); }
    const pris = new Set(this.acteurs.map((a) => a.f)); this.autres = j.combattants.filter((c) => c.vivant && !pris.has(c)); for (const c of this.autres) if (Math.hypot(c.p.x - this.base.x, c.p.z - this.base.z) < 11) c.racine.visible = false;
    this.p0 = camera.position.clone(); this.q0 = camera.quaternion.clone(); this.oeil = new THREE.PerspectiveCamera();
  }
  /** Le sol tient bon sous le héros, même si le reste continue de tomber. */
  proteger() { for (const c of this.j.terrain.cases) if (c.etat === 'alerte' && Math.hypot(c.x - this.base.x, c.z - this.base.z) < 6) { c.etat = 'sol'; c.condamnee = false; this.j.terrain.teinter(c); } }
  /** Les décors et objets entre le héros et la caméra. */
  devant(a) {
    const s = sin(a), c = Math.cos(a), bouche = (x, z) => { const dx = x - this.base.x, dz = z - this.base.z, loin = dx * s + dz * c, cote = Math.abs(dx * c - dz * s); return loin > -1.2 && loin < 11 && cote < 3.5; };
    return [...this.j.terrain.cases.flatMap((x) => x.decors.filter((d) => !d.o.mort && bouche(d.o.x, d.o.z)).map((d) => d.groupe)), ...this.j.butins.filter((b) => !b.pris && b.m.visible && bouche(b.x, b.z)).map((b) => b.m)];
  }
  maj(dt) {
    this.t += dt; this.j.terrain.maj(dt, () => {}); this.fx.maj(dt); for (const a of this.acteurs) a.maj(dt); const calme = { t: this.t, allure: 0, action: null, tAction: 0, cote: 0, penche: { x: 0, z: 0 } }; for (const c of this.autres) c.modele.animer(dt, calme); this.filmer();
  }
  /** La caméra descend en face du héros, puis avance très lentement. */
  filmer() {
    const { camera: cam, oeil: o, t, gagne } = this, k = de(t, 0, gagne ? 1.25 : 0.9), a = this.angle + sin(t * 0.35) * 0.1, g = this.f.taille * (this.f.modele.haut && gagne ? 1.17 : 1), r = ((gagne ? 8.7 : 8.9) - Math.min(1, t / 9) * 0.9) * g * Math.max(1, 1.45 / cam.aspect), s = this.fx.secousse ** 2 * 0.25, b = this.base;
    o.position.set(b.x + sin(a) * r, (gagne ? 2.9 : 3.6) * g, b.z + Math.cos(a) * r); o.lookAt(b.x, (gagne ? 2.3 : 1.6) * g, b.z); cam.position.lerpVectors(this.p0, o.position, k); cam.position.x += sin(t * 47) * s; cam.position.y += sin(t * 61) * s; cam.quaternion.slerpQuaternions(this.q0, o.quaternion, k);
    const w = innerWidth, h = innerHeight; cam.setViewOffset(w, h, -w * 0.13 * k, 0, w, h); cam.updateMatrixWorld();
  }
  fin() { this.camera.clearViewOffset(); }
}
