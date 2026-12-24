// Les spells des trois premiers héros, et la liste de tous les persos. Chaque sort a un moment d'impact (agir), et parfois un effet au lancement (debut).
// ia(d) dit à un bot s'il est utile de lancer le sort sur une cible à la distance d.
import { SORTS_PERSOS } from './sorts-persos.js';
import { versPoint } from './visee.js';

export const EMPLACEMENTS = ['direct', 'a', 'e', 'dash', 'ulti'];

export const SORTS = {
  robot: {
    direct: { nom: 'Direct', icone: 'poing', texte: 'Un gros coup de poing qui repousse.', recharge: 0.38, duree: 0.3, impact: 0.07, mobile: 0.72, elan: 5, ia: (d) => d < 3.2,
      agir(j, f) { if (j.pres(f.p)) j.fx.trainee({ x: f.p.x + f.dir.x * 1.9, z: f.p.z + f.dir.z * 1.9 }, Math.atan2(f.dir.x, f.dir.z)); j.cone(f, { portee: 3.3 * (0.6 + 0.4 * f.m.zone), angle: 0.85, degats: 16, recul: 13 }); } },
    a: { nom: 'Onde de choc', icone: 'onde', texte: 'Frappe le sol et projette tout le monde autour.', recharge: 6, duree: 0.52, impact: 0.3, mobile: 0.2, ia: (d) => d < 4.6,
      agir(j, f) { const r = 5.4 * f.m.zone; j.boum(f, f.p, r, 0.8); j.cercle(f, f.p, r, { degats: 26, recul: 23, lourd: true }); f.modele.ecrase = 1; } },
    e: { nom: 'Aimant', icone: 'aimant', texte: 'Attrape un ennemi et le ramène à tes poings.', recharge: 9, duree: 0.42, impact: 0.12, mobile: 0.5, ia: (d) => d > 4 && d < 10,
      agir(j, f) { j.tirer(f, { type: 'gant', vitesse: 27, portee: 11.5, rayon: 0.75 * f.m.zone, degats: 12, recul: 0, touche: (c) => j.attirer(f, c) }); j.bruit(f.p, 'dash'); } },
    dash: { nom: 'Turbo', icone: 'dash', texte: 'Fonce et bouscule. Rien ne te touche pendant le dash.', recharge: 3, duree: 0.18, vitesse: 29, bouscule: 9 },
    ulti: { nom: 'ZBAM !', icone: 'zbam', texte: "Saute sur ta cible et fait tomber un bout de l'île.", recharge: 32, duree: 0.85, impact: 0.62, ia: (d) => d < 9,
      debut(j, f) { f.saut = { de: { x: f.p.x, z: f.p.z }, a: versPoint(f, 10) }; j.danger(f, f.saut.a, 6 * f.m.zone, 0.62); j.bruit(f.p, 'dash'); },
      agir(j, f) { const r = 6 * f.m.zone; j.boum(f, f.p, r, 1); j.mot('ZBAM !', f.p, { h: 3.6, taille: 2.2, duree: 0.9 }); j.cercle(f, f.p, r, { degats: 52, recul: 28, lourd: true }); f.modele.ecrase = 1; j.briserSol(f.p, 2.6, 1.3); } },
  },
  cactus: {
    direct: { nom: 'Épines', icone: 'epines', texte: 'Deux tirs rapides et précis.', recharge: 0.5, duree: 0.24, impact: 0.05, mobile: 0.82, ia: (d) => d < 12,
      agir(j, f) { for (const k of [0, 1]) j.plusTard(k * 0.07, () => f.vivant && j.tirer(f, { type: 'epine', cote: k ? 0.7 : -0.7, vitesse: 30, portee: 13.5, rayon: 0.32 * f.m.zone, degats: 8.5, recul: 3.5 })); j.bruit(f.p, 'tir'); } },
    a: { nom: 'Rafale', icone: 'rafale', texte: 'Six épines en éventail, et tu recules d\'un bond.', recharge: 6.5, duree: 0.34, impact: 0.09, mobile: 0.5, ia: (d) => d < 7,
      agir(j, f) { for (let i = 0; i < 6; i++) j.tirer(f, { type: 'epine', angle: (i - 2.5) * 0.13, vitesse: 29, portee: 9.5, rayon: 0.36 * f.m.zone, degats: 9, recul: 7 }); if (j.terrain.sur(f.p.x - f.dir.x * 3.4, f.p.z - f.dir.z * 3.4, 0.5)) { f.v.x -= f.dir.x * 15; f.v.z -= f.dir.z * 15; } j.bruit(f.p, 'tir'); j.bruit(f.p, 'lourd', 0.3); } },
    e: { nom: 'Piège', icone: 'piege', texte: "Un tapis d'épines qui ralentit et pique.", recharge: 9, duree: 0.4, impact: 0.18, mobile: 0.6, ia: (d) => d < 9,
      agir(j, f) { const p = versPoint(f, 10); j.lancerObjet(f, p, 0.4, 'epine', () => j.poserPiege(f, p, 3.1 * f.m.zone, 5, 9, 0.5)); } },
    dash: { nom: 'Roulade', icone: 'dash', texte: 'Esquive tout et recharge ta rafale plus vite.', recharge: 3, duree: 0.24, vitesse: 23, apres(f) { f.recharge.a = Math.max(0, f.recharge.a - 2); } },
    ulti: { nom: 'Plein midi', icone: 'zbam', texte: 'Tire sur tous les ennemis proches, sans viser.', recharge: 32, duree: 1.05, impact: 0.2, mobile: 0.55, ia: (d) => d < 12,
      agir(j, f) {
        j.mot('PLEIN MIDI', f.p, { h: 3.6, taille: 1.6, duree: 0.9 });
        for (let k = 0; k < 5; k++) j.plusTard(k * 0.17, () => { if (!f.vivant) return; const c = j.ennemis(f, 15).slice(0, 5); for (const x of c) j.tirer(f, { type: 'balle', vers: x, vitesse: 34, portee: 17, rayon: 0.5, degats: 13, recul: 6 }); if (c.length) j.bruit(f.p, 'tir', 0.2); });
      } },
  },
  etoile: {
    direct: { nom: 'Éclair', icone: 'eclair', texte: 'Une boule de foudre droit devant.', recharge: 0.52, duree: 0.26, impact: 0.07, mobile: 0.8, ia: (d) => d < 11.5,
      agir(j, f) { j.tirer(f, { type: 'foudre', vitesse: 25, portee: 13, rayon: 0.5 * f.m.zone, degats: 17, recul: 5 }); j.bruit(f.p, 'foudre'); } },
    a: { nom: 'Chaîne', icone: 'chaine', texte: 'La foudre saute sur trois ennemis.', recharge: 6.5, duree: 0.34, impact: 0.12, mobile: 0.5, ia: (d) => d < 10,
      agir(j, f) { j.tirer(f, { type: 'foudre', gros: 1.6, vitesse: 28, portee: 13, rayon: 0.75 * f.m.zone, degats: 19, recul: 5, touche: (c) => j.rebond(f, c, 2, 16, 7.5) }); j.bruit(f.p, 'foudre', 0.2); } },
    e: { nom: 'Comète', icone: 'comete', texte: 'Tombe du ciel après une seconde.', recharge: 8.5, duree: 0.4, impact: 0.15, mobile: 0.4, ia: (d) => d < 11,
      agir(j, f) { const p = versPoint(f, 12), r = 3.3 * f.m.zone; j.danger(f, p, r, 0.85); j.bruit(f.p, 'magie'); if (j.pres(p)) j.fx.comete(p, 0.85); j.plusTard(0.85, () => { j.boum(f, p, r, 0.6); j.cercle(f, p, r, { degats: 34, recul: 20, lourd: true }); }); } },
    dash: { nom: 'Clignement', icone: 'dash', texte: 'Disparaît et réapparaît plus loin.', recharge: 3.4, duree: 0.1, vitesse: 62 },
    ulti: { nom: 'Supernova', icone: 'zbam', texte: 'Se charge une seconde, puis explose autour de toi.', recharge: 32, duree: 1.35, impact: 1, mobile: 0.45, ia: (d) => d < 5.5,
      debut(j, f) { j.danger(f, f.p, 7.5 * f.m.zone, 1, f); j.bruit(f.p, 'magie'); },
      agir(j, f) { const r = 7.5 * f.m.zone; j.boum(f, f.p, r, 1); j.mot('SUPERNOVA', f.p, { h: 3.8, taille: 1.9, duree: 0.9 }); j.cercle(f, f.p, r, { degats: 55, recul: 26, lourd: true }); } },
  },
  ...SORTS_PERSOS,
};

// proche : se bat au contact. flotte : ne fait pas de poussière en marchant.
export const HEROS = [
  { id: 'robot', n: 'ROBOT BOXEUR', s: 'Robot', r: 'Corps à corps', c: '#ffd21f', d: '#ff8a2a', v: [9, 7, 7], distance: 2, proche: true },
  { id: 'cactus', n: 'CACTUS COW-BOY', s: 'Cactus', r: 'Distance', c: '#66e35c', d: '#ff7a8a', v: [6, 6, 8], distance: 7.5 },
  { id: 'etoile', n: 'ÉTOILE ROYALE', s: 'Étoile', r: 'Mage', c: '#7f9bff', d: '#ffd21f', v: [5, 6, 10], distance: 7.5, flotte: true },
  { id: 'renard', n: 'RENARD ÉPÉISTE', s: 'Renard', r: 'Corps à corps', c: '#ff8a3a', d: '#ffffff', v: [6, 9, 8], distance: 2, proche: true },
  { id: 'scarabee', n: 'SCARABÉE CHEVALIER', s: 'Scarabée', r: 'Tank', c: '#2fc5b5', d: '#ffd21f', v: [10, 4, 8], distance: 2.2, proche: true },
  { id: 'crabe', n: 'CRABE PIRATE', s: 'Crabe', r: 'Corps à corps', c: '#ff5a4d', d: '#ffd21f', v: [8, 7, 7], distance: 2, proche: true },
  { id: 'raton', n: 'RATON FARCEUR', s: 'Raton', r: 'Distance', c: '#d3a878', d: '#86d154', v: [6, 8, 7], distance: 7.5 },
  { id: 'chouette', n: 'CHOUETTE ARCHÈRE', s: 'Chouette', r: 'Très longue portée', c: '#b9a5ff', d: '#ffd21f', v: [5, 6, 9], distance: 10.5 },
  { id: 'pingouin', n: 'PINGOUIN POLAIRE', s: 'Pingouin', r: 'Contrôle', c: '#5cc8ff', d: '#ff9a3a', v: [8, 5, 7], distance: 6.5 },
  { id: 'sorciere', n: 'GRENOUILLE SORCIÈRE', s: 'Grenouille', r: 'Mage', c: '#b56bff', d: '#9be04a', v: [5, 6, 9], distance: 7.5 },
  { id: 'citrouille', n: 'CITROUILLE HANTÉE', s: 'Citrouille', r: 'Mage', c: '#b5ee3c', d: '#ff8f2e', v: [6, 6, 8], distance: 7, flotte: true },
  { id: 'axolotl', n: 'AXOLOTL DES MERS', s: 'Axolotl', r: 'Soin et contrôle', c: '#ff8fc7', d: '#5cc8ff', v: [7, 6, 7], distance: 5.5 },
];
