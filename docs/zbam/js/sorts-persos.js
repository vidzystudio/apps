// Les spells des neuf persos ajoutés après le premier test. Même format que sorts.js.
import { versPoint } from './visee.js';

const devant = (f, d) => ({ x: f.p.x + f.dir.x * d, z: f.p.z + f.dir.z * d });
/** al : f.alea pour ce qui fait mal (chaque joueur en ligne tire les mêmes nombres), Math.random pour le décor. */
const autour = (p, r, al = Math.random) => { const a = al() * 6.28, d = Math.sqrt(al()) * r; return { x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d }; };
/** Frappe en cercle avec prévention au sol. */
const frappe = (j, f, p, r, t, o, secousse = 0.4) => { j.danger(f, p, r, t); j.plusTard(t, () => { j.boum(f, p, r, secousse); j.cercle(f, p, r, o); }); };

export const SORTS_PERSOS = {
  renard: {
    direct: { nom: 'Coup de lame', icone: 'epee', texte: 'Un grand coup d\'épée qui touche tout devant toi.', recharge: 0.36, duree: 0.28, impact: 0.06, mobile: 0.8, elan: 5, ia: (d) => d < 3.3,
      agir(j, f) { j.arc(f, 3.6); j.bruit(f.p, 'lame'); j.cone(f, { portee: 3.4 * (0.6 + 0.4 * f.m.zone), angle: 2, degats: 12, recul: 7 }); } },
    a: { nom: 'Tourbillon', icone: 'tourbillon', texte: 'Tourne sur toi-même et tranche trois fois autour de toi.', recharge: 6, duree: 0.75, impact: 0.08, mobile: 0.9, tourne: true, ia: (d) => d < 3.6,
      agir(j, f) { for (let i = 0; i < 3; i++) j.plusTard(i * 0.2, () => { if (!f.vivant) return; const r = 4 * f.m.zone; j.arc(f, r, true); j.cercle(f, f.p, r, { degats: 12, recul: i === 2 ? 15 : 2 }); j.bruit(f.p, 'lame'); }); } },
    e: { nom: 'Lame volante', icone: 'croissant', texte: 'Une lame d\'air qui traverse tout le monde.', recharge: 7, duree: 0.34, impact: 0.12, mobile: 0.5, ia: (d) => d > 3 && d < 12,
      agir(j, f) { j.tirer(f, { type: 'lame', gros: f.m.zone, vitesse: 24, portee: 14, rayon: 1.2 * f.m.zone, degats: 24, recul: 9, perce: true }); j.bruit(f.p, 'lame', 0.2); } },
    dash: { nom: 'Fente', icone: 'dash', texte: 'Fonce l\'épée en avant et tranche au passage.', recharge: 2.8, duree: 0.18, vitesse: 31, bouscule: 14 },
    ulti: { nom: 'Mille coupes', icone: 'zbam', texte: 'Saute d\'un ennemi à l\'autre en six coups.', recharge: 32, duree: 1.05, impact: 0.08, mobile: 0.1, tourne: true, ia: (d) => d < 8,
      agir(j, f) {
        j.mot('MILLE COUPES', f.p, { h: 3.6, taille: 1.6, duree: 0.9 }); f.invul = Math.max(f.invul, 1.05); let dernier = null;
        for (let i = 0; i < 6; i++) j.plusTard(i * 0.15, () => {
          if (!f.vivant || f.mode !== 'sol') return; const l = j.ennemis(f, 11), c = l.find((o) => o !== dernier) ?? l[0]; if (!c) return; dernier = c; const a = f.alea() * 6.28, x = c.p.x + Math.sin(a) * 1.7, z = c.p.z + Math.cos(a) * 1.7;
          if (j.terrain.sur(x, z, 0.4)) { if (j.pres(f.p)) j.fx.lueur({ x: f.p.x, y: 1.2, z: f.p.z }, f.hero.c); f.p.x = x; f.p.z = z; } f.angle = Math.atan2(c.p.x - f.p.x, c.p.z - f.p.z); f.dir = { x: Math.sin(f.angle), z: Math.cos(f.angle) }; j.arc(f, 3.4);
          j.infliger(c, 19 * f.puissance(), { par: f, dx: f.dir.x, dz: f.dir.z, recul: i === 5 ? 20 : 2, lourd: i === 5 }); j.bruit(f.p, 'lame', 0.2);
        });
      } },
  },
  scarabee: {
    direct: { nom: 'Marteau', icone: 'marteau', texte: 'Lent, mais ça fait très mal.', recharge: 0.72, duree: 0.46, impact: 0.2, mobile: 0.55, elan: 4, ia: (d) => d < 3.4,
      agir(j, f) { const p = devant(f, 2.2), r = 2.1 * (0.5 + 0.5 * f.m.zone); if (j.pres(p)) { j.fx.poussiere(p, 7, 1.8); j.fx.onde(p, r, false, f.hero.c); } j.bruit(p, 'pose', 0.2); j.cercle(f, p, r, { degats: 24, recul: 17 }); } },
    a: { nom: 'Fissure', icone: 'piege', texte: 'Le sol explose en ligne droite et sonne les ennemis.', recharge: 7, duree: 0.6, impact: 0.28, mobile: 0.15, ia: (d) => d < 10,
      agir(j, f) { const pris = new Set(); for (let i = 0; i < 5; i++) { const p = devant(f, 2.4 + i * 2.1); if (!j.terrain.solide(p.x, p.z)) break; j.plusTard(i * 0.08, () => { j.boum(f, p, 1.8 * f.m.zone, 0.25); j.cercle(f, p, 1.8 * f.m.zone, { degats: 22, recul: 8, statut: { etourdi: 0.6 }, pris }); }); } } },
    e: { nom: 'Carapace', icone: 'bouclier', texte: 'Un gros bouclier, et tout le monde recule.', recharge: 10, duree: 0.36, impact: 0.1, mobile: 0.8, ia: (d) => d < 4,
      agir(j, f) { f.bouclier = Math.min(60, f.bouclier + 48); const r = 3.8 * f.m.zone; j.boum(f, f.p, r, 0.3); j.cercle(f, f.p, r, { degats: 8, recul: 19 }); } },
    dash: { nom: 'Charge', icone: 'dash', texte: 'Une longue charge qui emporte ce qui traîne.', recharge: 3.6, duree: 0.3, vitesse: 24, bouscule: 16 },
    ulti: { nom: 'Séisme', icone: 'zbam', texte: 'Trois secousses, chacune plus large que la précédente.', recharge: 34, duree: 1.3, impact: 0.45, mobile: 0.2, ia: (d) => d < 6,
      debut(j, f) { j.danger(f, f.p, 4.5 * f.m.zone, 0.45); },
      agir(j, f) { const p = { x: f.p.x, z: f.p.z }; j.mot('SÉISME', p, { h: 3.8, taille: 2, duree: 0.9 }); [4.5, 7, 9.5].forEach((r, i) => { r *= f.m.zone; if (i) j.plusTard(i * 0.4 - 0.35, () => j.danger(f, p, r, 0.35)); j.plusTard(i * 0.4, () => { j.boum(f, p, r, 1); j.cercle(f, p, r, { degats: 26, recul: 12, lourd: true, statut: { etourdi: 0.35 } }); }); }); } },
  },
  crabe: {
    direct: { nom: 'Grosse pince', icone: 'pince', texte: 'Un revers de pince bien lourd.', recharge: 0.44, duree: 0.32, impact: 0.08, mobile: 0.72, elan: 5, ia: (d) => d < 3.2,
      agir(j, f) { j.arc(f, 3.4); j.cone(f, { portee: 3.3 * (0.6 + 0.4 * f.m.zone), angle: 1.4, degats: 16, recul: 9 }); } },
    a: { nom: 'Par-dessus bord', icone: 'aimant', texte: 'Attrape les ennemis devant toi et les jette derrière.', recharge: 6.5, duree: 0.42, impact: 0.12, mobile: 0.4, ia: (d) => d < 3.6,
      agir(j, f) { j.arc(f, 4); for (const c of j.ennemis(f, 3.8 * f.m.zone)) { const dx = c.p.x - f.p.x, dz = c.p.z - f.p.z; if (dx * f.dir.x + dz * f.dir.z < 0 || !j.infliger(c, 22 * f.puissance(), { par: f, lourd: true })) continue; if (!c.vivant) continue; j.jeter(c, -f.dir.x * 31, -f.dir.z * 31); } j.bruit(f.p, 'dash', 0.4); } },
    e: { nom: 'Bulles', icone: 'bulle', texte: 'Cinq grosses bulles lentes qui coincent ceux qu\'elles touchent.', recharge: 8.5, duree: 0.38, impact: 0.12, mobile: 0.6, ia: (d) => d < 9,
      agir(j, f) { for (let i = 0; i < 5; i++) j.tirer(f, { type: 'bulle', angle: (i - 2) * 0.3, vitesse: 9 + (i % 2) * 2, portee: 12, rayon: 0.8 * f.m.zone, gros: f.m.zone, degats: 9, recul: 0, statut: { etourdi: 0.8 } }); j.bruit(f.p, 'bulle'); } },
    dash: { nom: 'Pas de côté', icone: 'dash', texte: 'Court, mais il revient très vite.', recharge: 1.9, duree: 0.15, vitesse: 29, bouscule: 7 },
    ulti: { nom: 'À l\'abordage', icone: 'zbam', texte: 'Dix boulets de canon tombent là où tu vises.', recharge: 33, duree: 0.8, impact: 0.25, mobile: 0.5, ia: (d) => d < 12,
      agir(j, f) { const c = versPoint(f, 13); j.mot('À L\'ABORDAGE', f.p, { h: 3.6, taille: 1.6, duree: 0.9 }); for (let i = 0; i < 10; i++) j.plusTard(i * 0.14, () => { const p = i ? autour(c, 5, f.alea) : c, r = 2.7 * f.m.zone; if (j.pres(p)) j.fx.comete(p, 0.6, 0x34323f); frappe(j, f, p, r, 0.6, { degats: 27, recul: 15, lourd: true }, 0.5); }); } },
  },
  raton: {
    direct: { nom: 'Lance-gland', icone: 'gland', texte: 'Un gland qui rebondit sur un deuxième ennemi.', recharge: 0.46, duree: 0.24, impact: 0.07, mobile: 0.85, ia: (d) => d < 12,
      agir(j, f) { j.tirer(f, { type: 'gland', vitesse: 29, portee: 13.5, rayon: 0.42 * f.m.zone, degats: 14, recul: 5, touche: (c) => { const s = j.ennemis(c, 7).find((o) => o !== f); if (s) j.tirer(f, { type: 'gland', depuis: c.p, vers: s, vitesse: 24, portee: 8, rayon: 0.42, degats: 8, recul: 3, ignore: c }); } }); j.bruit(f.p, 'gland'); } },
    a: { nom: 'Sac à glands', icone: 'bombe', texte: 'Lance trois glands explosifs.', recharge: 7, duree: 0.42, impact: 0.12, mobile: 0.6, ia: (d) => d < 10,
      agir(j, f) { const c = versPoint(f, 11); for (let i = 0; i < 3; i++) { const p = i ? autour(c, 3, f.alea) : c, r = 2.5 * f.m.zone, t = 0.6 + i * 0.14; j.danger(f, p, r, t); j.lancerObjet(f, p, t, 'gland', () => { j.boum(f, p, r, 0.3); j.cercle(f, p, r, { degats: 19, recul: 15 }); }); } } },
    e: { nom: 'Ni vu ni connu', icone: 'masque', texte: 'Invisible et plus rapide pendant 3 secondes.', recharge: 11, duree: 0.2, impact: 0.05, mobile: 1, ia: (d) => d < 6,
      agir(j, f) { f.invisible = 3; f.hate = 3; if (j.pres(f.p)) j.fx.poussiere(f.p, 18, 2.6); j.bruit(f.p, 'dash'); } },
    dash: { nom: 'Coup fourré', icone: 'dash', texte: 'Laisse un piège derrière toi.', recharge: 3.2, duree: 0.2, vitesse: 27, apres(f, j) { j.poserPiege(f, { x: f.p.x, z: f.p.z }, 1.9 * f.m.zone, 4, 11, 0.55); } },
    ulti: { nom: 'Gland géant', icone: 'zbam', texte: 'Il roule, il roule, et il écrase tout.', recharge: 32, duree: 0.7, impact: 0.3, mobile: 0.4, ia: (d) => d < 13,
      agir(j, f) { j.mot('GLAND GÉANT', f.p, { h: 3.6, taille: 1.7, duree: 0.9 }); j.tirer(f, { type: 'gland', gros: 4.5 * f.m.zone, roule: true, vitesse: 15, portee: 28, rayon: 2 * f.m.zone, degats: 50, recul: 27, lourd: true, perce: true, traverse: true, fin: (p) => { j.boum(f, p, 3.5, 0.6); j.cercle(f, p, 3.5, { degats: 25, recul: 18 }); } }); j.bruit(f.p, 'onde', 0.6); } },
  },
  chouette: {
    direct: { nom: 'Flèche', icone: 'fleche', texte: 'Va plus loin que tous les autres tirs.', recharge: 0.7, duree: 0.34, impact: 0.13, mobile: 0.7, ia: (d) => d < 16,
      agir(j, f) { j.tirer(f, { type: 'fleche', vitesse: 38, portee: 18, rayon: 0.38 * f.m.zone, degats: 17, recul: 6 }); j.bruit(f.p, 'fleche'); } },
    a: { nom: 'Flèche perçante', icone: 'epines', texte: 'Se charge un instant, puis traverse tout.', recharge: 7, duree: 0.62, impact: 0.42, mobile: 0.35, ia: (d) => d < 18,
      agir(j, f) { j.tirer(f, { type: 'fleche', gros: 1.7, vitesse: 48, portee: 25, rayon: 0.75 * f.m.zone, degats: 36, recul: 17, lourd: true, perce: true, traverse: true }); f.v.x -= f.dir.x * 7; f.v.z -= f.dir.z * 7; j.bruit(f.p, 'fleche'); j.bruit(f.p, 'lourd', 0.35); } },
    e: { nom: 'Pluie de flèches', icone: 'pluie', texte: 'Une zone où il ne fait pas bon rester.', recharge: 9, duree: 0.42, impact: 0.15, mobile: 0.5, ia: (d) => d < 14,
      agir(j, f) { const p = versPoint(f, 15), r = 3.6 * f.m.zone; j.danger(f, p, r, 0.7); for (let i = 0; i < 6; i++) j.plusTard(0.7 + i * 0.22, () => { if (j.pres(p)) for (let k = 0; k < 7; k++) { const q = autour(p, r); j.fx.grain(q.x, 9, q.z, 0, -42, 0, 0.13, 0.22, k % 2 ? 0xffe04a : 0xffffff, 0, 0, 0.05); } j.bruit(p, 'fleche'); j.cercle(f, p, r, { degats: 8, recul: 1, statut: { ralenti: 0.3 } }); }); } },
    dash: { nom: 'Coup d\'aile', icone: 'dash', texte: 'Un long vol plané, hors de portée.', recharge: 3.4, duree: 0.34, vitesse: 21 },
    ulti: { nom: 'Œil de lune', icone: 'zbam', texte: 'Trois flèches immenses qui traversent la carte.', recharge: 33, duree: 1.25, impact: 0.4, mobile: 0.4, ia: (d) => d < 20,
      agir(j, f) { j.mot('ŒIL DE LUNE', f.p, { h: 3.6, taille: 1.6, duree: 0.9 }); for (let i = 0; i < 3; i++) j.plusTard(i * 0.28, () => { if (!f.vivant) return; const a = f.cerveau ? 0 : f.entree.angle - Math.atan2(f.dir.x, f.dir.z); j.tirer(f, { type: 'fleche', gros: 3, angle: a, vitesse: 55, portee: 55, rayon: 1.2 * f.m.zone, degats: 34, recul: 16, lourd: true, perce: true, traverse: true }); j.bruit(f.p, 'fleche', 0.5); j.bruit(f.p, 'dash'); }); } },
  },
  pingouin: {
    direct: { nom: 'Boule de neige', icone: 'neige', texte: 'Ralentit ceux qu\'elle touche.', recharge: 0.5, duree: 0.26, impact: 0.07, mobile: 0.78, ia: (d) => d < 10.5,
      agir(j, f) { j.tirer(f, { type: 'neige', vitesse: 25, portee: 12, rayon: 0.55 * f.m.zone, degats: 12, recul: 6, statut: { ralenti: 0.25 } }); j.bruit(f.p, 'neige'); } },
    a: { nom: 'Souffle glacé', icone: 'rafale', texte: 'Un gros jet de neige qui gèle sur place.', recharge: 7, duree: 0.75, impact: 0.08, mobile: 0.6, ia: (d) => d < 6.5,
      agir(j, f) { for (let i = 0; i < 9; i++) j.plusTard(i * 0.065, () => { if (!f.vivant) return; const a = f.cerveau ? 0 : f.entree.angle - Math.atan2(f.dir.x, f.dir.z); j.tirer(f, { type: 'neige', gros: 0.8, angle: a + (f.alea() - 0.5) * 0.7, vitesse: 21, portee: 8, rayon: 0.6 * f.m.zone, degats: 6, recul: 5, statut: { ralenti: 0.55 }, traverse: true }); if (i % 3 === 0) j.bruit(f.p, 'neige'); }); } },
    e: { nom: 'Patinoire', icone: 'piege', texte: 'Une plaque de glace qui ralentit les autres et t\'accélère.', recharge: 9, duree: 0.38, impact: 0.15, mobile: 0.7, ia: (d) => d < 9,
      agir(j, f) { const p = versPoint(f, 9); j.lancerObjet(f, p, 0.4, 'neige', () => { j.bruit(p, 'glace'); j.poserPiege(f, p, 4 * f.m.zone, 6, 8, 0.55, { genre: 'glace', hate: true }); }); } },
    dash: { nom: 'Glissade', icone: 'dash', texte: 'À plat ventre, et loin.', recharge: 3.1, duree: 0.32, vitesse: 24, bouscule: 9 },
    ulti: { nom: 'Avalanche', icone: 'zbam', texte: 'Une boule de neige qui grossit et gèle tout le monde.', recharge: 32, duree: 0.7, impact: 0.3, mobile: 0.4, ia: (d) => d < 12,
      agir(j, f) { j.mot('AVALANCHE', f.p, { h: 3.6, taille: 1.8, duree: 0.9 }); j.tirer(f, { type: 'neige', gros: 1.6, roule: true, grossit: 0.13, vitesse: 16, portee: 25, rayon: 1.1 * f.m.zone, degats: 42, recul: 10, lourd: true, perce: true, traverse: true, statut: { etourdi: 1.1, ralenti: 0.5 } }); j.bruit(f.p, 'onde', 0.6); j.bruit(f.p, 'glace'); } },
  },
  sorciere: {
    direct: { nom: 'Boule de feu', icone: 'flamme', texte: 'Explose en touchant, et brûle un peu autour.', recharge: 0.62, duree: 0.28, impact: 0.08, mobile: 0.78, ia: (d) => d < 11,
      agir(j, f) { const r = 1.9 * f.m.zone; j.tirer(f, { type: 'feu', vitesse: 22, portee: 13, rayon: 0.5 * f.m.zone, degats: 0, recul: 0, fin: (p) => { if (j.pres(p)) j.fx.onde(p, r, false, '#ff7a2a'); j.bruit(p, 'pose'); j.cercle(f, p, r, { degats: 18, recul: 8 }); } }); j.bruit(f.p, 'feu'); } },
    a: { nom: 'Potion instable', icone: 'potion', texte: 'Une fiole qui laisse une flaque brûlante.', recharge: 7.5, duree: 0.4, impact: 0.14, mobile: 0.6, ia: (d) => d < 10,
      agir(j, f) { const p = versPoint(f, 11), r = 3.1 * f.m.zone; j.danger(f, p, r, 0.5); j.lancerObjet(f, p, 0.5, 'fiole', () => { j.boum(f, p, r, 0.3); j.cercle(f, p, r, { degats: 14, recul: 5 }); j.poserPiege(f, p, r, 4, 13, 0.2, { genre: 'feu' }); }); } },
    e: { nom: 'Crapaud !', icone: 'grenouille', texte: 'Transforme un ennemi en petit crapaud sans pouvoirs.', recharge: 10, duree: 0.4, impact: 0.14, mobile: 0.6, ia: (d) => d < 10,
      agir(j, f) { j.tirer(f, { type: 'bulle', couleur: 0xb56bff, gros: 0.8, vitesse: 21, portee: 13, rayon: 0.8 * f.m.zone, degats: 10, recul: 0, statut: { crapaud: 2.4 }, touche: (c) => { j.mot('COÂ', c.p, { taille: 1, duree: 0.9 }); if (j.pres(c.p)) j.fx.eclatsCouleur(c.p, f.hero.c); } }); j.bruit(f.p, 'magie'); } },
    dash: { nom: 'Bond', icone: 'dash', texte: 'Un saut de grenouille par-dessus tout.', recharge: 3.1, duree: 0.27, vitesse: 24 },
    ulti: { nom: 'Météore', icone: 'zbam', texte: 'Énorme, brûlant, et en plein sur leur tête.', recharge: 33, duree: 0.8, impact: 0.2, mobile: 0.4, ia: (d) => d < 12,
      agir(j, f) { const p = versPoint(f, 14), r = 6 * f.m.zone; j.bruit(f.p, 'feu'); j.bruit(f.p, 'magie'); j.mot('MÉTÉORE', f.p, { h: 3.6, taille: 1.9, duree: 0.9 }); if (j.pres(p)) j.fx.comete(p, 1.15, 0xff7a2a, 2.6); frappe(j, f, p, r, 1.15, { degats: 58, recul: 24, lourd: true }, 1); j.plusTard(1.15, () => j.poserPiege(f, p, r * 0.8, 4, 12, 0.2, { genre: 'feu' })); } },
  },
  citrouille: {
    direct: { nom: 'Fantôme', icone: 'fantome', texte: 'Il suit sa cible tout seul.', recharge: 0.58, duree: 0.28, impact: 0.08, mobile: 0.82, ia: (d) => d < 11,
      agir(j, f) { j.tirer(f, { type: 'fantome', guide: 2.4, vitesse: 16, portee: 13, rayon: 0.45 * f.m.zone, degats: 12, recul: 4 }); j.bruit(f.p, 'fantome'); } },
    a: { nom: 'Bouh !', icone: 'onde', texte: 'Fait fuir tout le monde autour de toi.', recharge: 7.5, duree: 0.42, impact: 0.16, mobile: 0.5, ia: (d) => d < 4.5,
      agir(j, f) { const r = 5.6 * f.m.zone; j.boum(f, f.p, r, 0.4); j.bruit(f.p, 'fantome'); j.mot('BOUH !', f.p, { h: 3.6, taille: 1.6, duree: 0.8 }); j.cercle(f, f.p, r, { degats: 16, recul: 21, statut: { etourdi: 0.55 } }); } },
    e: { nom: 'Lanterne', icone: 'lanterne', texte: 'Aspire la vie de ceux qui s\'approchent et te la donne.', recharge: 10, duree: 0.4, impact: 0.15, mobile: 0.6, ia: (d) => d < 8,
      agir(j, f) { const p = versPoint(f, 8); j.lancerObjet(f, p, 0.4, 'lanterne', () => j.poserPiege(f, p, 4 * f.m.zone, 5, 9, 0.25, { genre: 'lanterne', vol: 0.8 })); } },
    dash: { nom: 'Pouf', icone: 'dash', texte: 'Disparaît un court instant.', recharge: 3.4, duree: 0.2, vitesse: 27, apres(f) { f.invisible = Math.max(f.invisible, 0.9); } },
    ulti: { nom: 'Nuit des fantômes', icone: 'zbam', texte: 'Quatorze fantômes partent à la chasse.', recharge: 32, duree: 1, impact: 0.2, mobile: 0.6, ia: (d) => d < 12,
      agir(j, f) { j.mot('NUIT DES FANTÔMES', f.p, { h: 3.6, taille: 1.4, duree: 0.9 }); for (let i = 0; i < 14; i++) j.plusTard(i * 0.05, () => f.vivant && j.tirer(f, { type: 'fantome', guide: 4.5, angle: (i / 14) * 6.28, vitesse: 14, portee: 24, rayon: 0.55 * f.m.zone, degats: 10, recul: 6, traverse: true })); j.bruit(f.p, 'fantome'); } },
  },
  axolotl: {
    direct: { nom: 'Vaguelette', icone: 'vague', texte: 'Large et courte, elle touche tout le monde.', recharge: 0.55, duree: 0.28, impact: 0.08, mobile: 0.8, ia: (d) => d < 8,
      agir(j, f) { j.tirer(f, { type: 'vague', gros: f.m.zone, vitesse: 21, portee: 9, rayon: 1.25 * f.m.zone, degats: 12, recul: 8, perce: true }); j.bruit(f.p, 'eau'); } },
    a: { nom: 'Geyser', icone: 'geyser', texte: 'Jaillit sous les pieds et sonne la cible.', recharge: 6.5, duree: 0.38, impact: 0.12, mobile: 0.55, ia: (d) => d < 11,
      agir(j, f) { const p = versPoint(f, 12), r = 2.9 * f.m.zone; j.plusTard(0.5, () => { j.bruit(p, 'eau'); if (j.pres(p)) for (let i = 0; i < 26; i++) j.fx.grain(p.x + (Math.random() - 0.5) * 2, 0.4, p.z + (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 5, 10 + Math.random() * 13, (Math.random() - 0.5) * 5, 0.35, 0.7, i % 3 ? 0x5cc8ff : 0xffffff, 1, 26); }); frappe(j, f, p, r, 0.5, { degats: 27, recul: 14, statut: { etourdi: 0.6 } }); } },
    e: { nom: 'Source', icone: 'coeur', texte: 'Une source qui te soigne tant que tu restes dedans.', recharge: 13, duree: 0.36, impact: 0.12, mobile: 0.8, ia: (d) => d < 7,
      agir(j, f) { j.bruit(f.p, 'eau'); j.poserPiege(f, { x: f.p.x, z: f.p.z }, 3.8 * f.m.zone, 5, 0, 0.2, { genre: 'source', soin: 13 }); if (j.pres(f.p)) j.fx.onde(f.p, 3.8, false, '#5cc8ff'); } },
    dash: { nom: 'Plongeon', icone: 'dash', texte: 'Plonge, ressort, et récupère un peu de vie.', recharge: 3.3, duree: 0.24, vitesse: 25, apres(f) { f.soigner(7); } },
    ulti: { nom: 'Tsunami', icone: 'zbam', texte: 'Une vague géante qui emporte tout devant toi.', recharge: 33, duree: 0.85, impact: 0.4, mobile: 0.3, ia: (d) => d < 12,
      agir(j, f) { j.mot('TSUNAMI', f.p, { h: 3.6, taille: 2, duree: 0.9 }); const vus = new Set(); for (let i = -3; i <= 3; i++) j.tirer(f, { type: 'vague', gros: 1.9, cote: i * 1.8 * f.m.zone, vitesse: 17, portee: 24, rayon: 1.3 * f.m.zone, degats: 42, recul: 31, lourd: true, perce: true, traverse: true, vus }); j.bruit(f.p, 'onde', 0.8); j.bruit(f.p, 'eau'); } },
  },
};
