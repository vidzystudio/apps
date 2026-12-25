// La monnaie du jeu, les zblings : gagnés en jouant, dépensés en boutique. Aucun argent réel. Tout est gardé dans le navigateur du joueur.
import { SKINS, TOUS, skinDe } from './skins.js';
import { hasard } from './toon.js';

export const TRAINEES = [
  { id: 'braises', n: 'BRAISES', prix: 250, c: ['#ff5a1f', '#ffb52a', '#ffe04a'] }, { id: 'flocons', n: 'FLOCONS', prix: 250, c: ['#ffffff', '#bfeaff', '#7fd0ff'] }, { id: 'bulles', n: 'BULLES', prix: 350, c: ['#7fe0ff', '#ffffff', '#ff9fe0'] },
  { id: 'poison', n: 'POISON', prix: 350, c: ['#7dff3a', '#1fa04a', '#c8ff7a'] }, { id: 'galaxie', n: 'GALAXIE', prix: 600, c: ['#8a4dff', '#ff7af0', '#5cc8ff'] }, { id: 'arcenciel', n: 'ARC-EN-CIEL', prix: 900, c: ['#ff4d6d', '#ffb52a', '#ffe04a', '#5fe06a', '#5cc8ff', '#b06bff'] },
];
export const EFFETS_KO = [
  { id: 'confettis', n: 'CONFETTIS', prix: 300, mot: 'BRAVO !', c: ['#ff4d6d', '#ffd21f', '#2ee6a0', '#5cc8ff'] }, { id: 'foudre', n: 'COUP DE FOUDRE', prix: 450, mot: 'KRAAK !', c: ['#ffe04a', '#ffffff'] },
  { id: 'fantome', n: 'PETIT FANTÔME', prix: 450, mot: 'BOUH !', c: ['#c8ff9a', '#f6efee'] }, { id: 'glacon', n: 'GLAÇON', prix: 600, mot: 'GLAGLA !', c: ['#bfeaff', '#ffffff', '#5cc8ff'] }, { id: 'artifice', n: "FEU D'ARTIFICE", prix: 900, mot: 'ZBOUM !', c: ['#ff5fb0', '#ffd21f', '#39d5ff'] },
];
const RAYONS = { trainee: TRAINEES, ko: EFFETS_KO };

const DEFIS = [
  { id: 'ko', t: (n) => `Mets ${n} K.-O.`, n: 6, prix: 120, m: (r) => r.kos }, { id: 'coffres', t: (n) => `Ouvre ${n} coffres`, n: 8, prix: 100, m: (r) => r.coffres }, { id: 'degats', t: (n) => `Fais ${n.toLocaleString('fr-FR')} dégâts`, n: 2500, prix: 120, m: (r) => r.degats },
  { id: 'pieces', t: (n) => `Ramasse ${n} pièces sur la map`, n: 12, prix: 100, m: (r) => r.pieces }, { id: 'victoire', t: () => 'Gagne une partie', n: 1, prix: 200, m: (r) => +r.gagne }, { id: 'parties', t: (n) => `Joue ${n} parties`, n: 3, prix: 120, m: () => 1 },
  { id: 'trio', t: () => 'Joue une partie en Trio', n: 1, prix: 120, m: (r) => +(r.mode === 'trio') }, { id: 'boss', t: (n) => `Bats ${n} boss`, n: 2, prix: 180, m: (r) => r.boss }, { id: 'party', t: () => 'Joue une Zbam Party', n: 1, prix: 120, m: (r) => +(r.mode === 'party') }, { id: 'eclair', t: () => 'Finis dans les 3 premiers en Éclair', n: 1, prix: 150, m: (r) => +(r.mode === 'eclair' && r.place <= 3) },
  { id: 'infini', t: () => 'Gagne une manche en Sans fin', n: 1, prix: 180, m: (r) => +(r.mode === 'infini' && r.gagne) },
  { id: 'persos', t: (n) => `Joue avec ${n} persos différents`, n: 2, prix: 120, m: (r, d) => { d.vus = [...new Set([...(d.vus ?? []), r.hero])]; return d.vus.length - d.fait; } },
];
const jourDe = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
const tirage = (l, n, al) => { const reste = [...l]; return Array.from({ length: Math.min(n, l.length) }, () => reste.splice(Math.floor(al() * reste.length), 1)[0]); };

const VIDE = () => ({ zblings: 500, skins: [], trainee: [], ko: [], porte: {}, trainees: '', effet: '', jour: 0, cadeau: 0, defis: [] });
let e = VIDE();
try { const lu = JSON.parse(localStorage.getItem('zbam-tirelire') || 'null'); if (lu && typeof lu === 'object') { e = { ...e, ...lu }; e.zblings = Math.max(0, Math.floor(+e.zblings || 0)); for (const k of ['skins', 'trainee', 'ko', 'defis']) if (!Array.isArray(e[k])) e[k] = []; if (!e.porte || typeof e.porte !== 'object') e.porte = {}; } } catch { /* stockage refusé */ }
const garder = () => { try { localStorage.setItem('zbam-tirelire', JSON.stringify(e)); } catch { /* stockage refusé */ } };
/** À minuit, trois nouveaux défis, une nouvelle vitrine et un nouveau cadeau. */
function reveil() {
  const j = jourDe(); if (e.jour === j) return; e.jour = j; const al = hasard(j); e.defis = tirage(DEFIS, 3, al).map((d) => ({ id: d.id, fait: 0, pris: false })); garder();
}
const noel = () => { const d = new Date(); return d.getMonth() === 11 && d.getDate() >= 20; };

export const tirelire = {
  get solde() { return e.zblings; },
  get nombre() { return e.skins.length; },
  a(genre, id) { return e[genre === 'skin' ? 'skins' : genre].includes(id); },
  /** La tenue portée par un héros : 0 pour l'originale. */
  tenue(id) { const n = e.porte[id] | 0; return n && SKINS[id][n - 1] && e.skins.includes(`${id}:${n - 1}`) ? n : 0; },
  porter(id, n) { if (n && !e.skins.includes(`${id}:${n - 1}`)) return false; e.porte[id] = n; garder(); return true; },
  equipe(genre) { return genre === 'trainee' ? e.trainees : e.effet; },
  equiper(genre, id) { if (id && !e[genre].includes(id)) return; const k = genre === 'trainee' ? 'trainees' : 'effet'; e[k] = e[k] === id ? '' : id; garder(); },
  objet: (genre, id) => RAYONS[genre].find((o) => o.id === id),
  /** La vitrine du jour : cinq skins, le premier à moins 30 %. À Noël, ceux de saison passent devant. */
  vitrine() {
    reveil(); const al = hasard(e.jour * 7), l = [...(noel() ? tirage(TOUS.filter((s) => s.noel), 2, al) : []), ...tirage(TOUS.filter((s) => s.niveau === 2), 1, al)]; l.push(...tirage(TOUS.filter((s) => s.niveau < 2 && !l.includes(s)), 5 - l.length, al)); return l;
  },
  /** Des zblings trouvés hors d'une partie classée, dans l'archipel. */
  ajouter(n) { e.zblings += n; garder(); },
  prix(skin) { return this.vitrine()[0] === skin ? Math.round(skin.prix * 0.07) * 10 : skin.prix; },
  /** Achète et enfile. Renvoie faux si la tirelire est trop vide. */
  acheter(genre, id) {
    const o = genre === 'skin' ? skinDe(id) : RAYONS[genre]?.find((x) => x.id === id); if (!o || this.a(genre, id)) return false; const p = genre === 'skin' ? this.prix(o) : o.prix; if (e.zblings < p) return false;
    e.zblings -= p; e[genre === 'skin' ? 'skins' : genre].push(id); if (genre === 'skin') e.porte[o.id] = o.i + 1; else e[genre === 'trainee' ? 'trainees' : 'effet'] = id; garder(); return true;
  },
  get cadeau() { reveil(); return e.cadeau === e.jour ? null : noel() ? { n: 'CADEAU DE NOËL', zblings: 400 } : { n: 'CADEAU DU JOUR', zblings: 100 }; },
  ouvrirCadeau() { const c = this.cadeau; if (!c) return 0; e.cadeau = e.jour; e.zblings += c.zblings; garder(); return c.zblings; },
  defis() { reveil(); return e.defis.map((x) => { const d = DEFIS.find((y) => y.id === x.id); return { ...x, texte: d.t(d.n), n: d.n, prix: d.prix, fini: x.fait >= d.n }; }); },
  /** Compte les gains d'une partie. r : mode, gagne, place, total, kos, degats, coffres, pieces, boss, hero, niveau, serie (victoires d'affilée). */
  gagner(r) {
    reveil(); const k = [0.7, 1, 1.4][r.niveau], devant = 1 - (r.place - 1) / Math.max(1, r.total - 1), l = [['Partie jouée', Math.round(20 * k)], ['Place', Math.round(devant ** 2 * 60 * k)], ['K.-O.', Math.round(Math.min(15, r.kos) * 8 * k)], ['Victoire', r.gagne ? Math.round(80 * k) : 0], [`Série de ${r.serie} victoires`, Math.min(150, Math.max(0, r.serie - 1) * 25)], ['Boss battus', Math.round(r.boss * 40 * k)], ['Pièces ramassées', r.pieces * 5]].filter((x) => x[1] > 0);
    for (const x of e.defis) { const d = DEFIS.find((y) => y.id === x.id); if (!d || x.pris) continue; x.fait = Math.min(d.n, x.fait + Math.max(0, Math.round(d.m(r, x)))); if (x.fait >= d.n) { x.pris = true; l.push(['Défi : ' + d.t(d.n), d.prix]); } }
    const total = l.reduce((s, x) => s + x[1], 0); e.zblings += total; garder(); return { lignes: l, total };
  },
  /** Une tenue au hasard pour un bot : il vit sa vie, il a aussi fait des achats. */
  tenueBot: () => (Math.random() < 0.7 ? 1 + Math.floor(Math.random() * 3) : 0),
};
