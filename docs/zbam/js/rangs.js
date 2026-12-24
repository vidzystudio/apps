// Le système de rangs : cinq rangs de trois niveaux, puis le rang Zbam qui monte sans limite.
export const RANGS = [
  { nom: 'CAILLOU', c: '#a9a4b8', d: '#726d85' }, { nom: 'BRONZE', c: '#e08a4a', d: '#a4552a' }, { nom: 'ARGENT', c: '#d5e0f0', d: '#8fa3c2' },
  { nom: 'OR', c: '#ffd21f', d: '#e09a12' }, { nom: 'DIAMANT', c: '#5fe3ff', d: '#2a9fe0' }, { nom: 'ZBAM', c: '#ff4d6d', d: '#b0204a' },
];
export const NIVEAU = 100, PALIER = NIVEAU * 3; // points pour un niveau, puis pour un rang entier
const PLACES = [[1, 45], [2, 32], [3, 25], [5, 18], [8, 10], [12, 3], [16, -8], [20, -15]];
const POINTS_KO = 3, KO_MAX = 8, GAINS = [0.6, 1, 1.4], SERIE = 10, SERIE_MAX = 50; // les bots faciles rapportent moins, les durs plus

/** Le rang, le niveau (1 à 3, ou 0 pour Zbam) et l'avancée qui correspondent à un total de points. */
export function rangDe(points) {
  const i = Math.min(RANGS.length - 1, Math.floor(points / PALIER)), reste = points - i * PALIER, dernier = i === RANGS.length - 1, niveau = dernier ? 0 : Math.floor(reste / NIVEAU) + 1;
  return { ...RANGS[i], i, niveau, titre: RANGS[i].nom + (niveau ? ' ' + niveau : ''), avance: dernier ? reste : reste % NIVEAU, dernier };
}
/** Points offerts en plus pour une victoire, selon le nombre de victoires d'affilée. */
export const bonusSerie = (serie) => Math.min(SERIE_MAX, Math.max(0, serie - 1) * SERIE);
/** Ce qu'une partie change. On ne perd jamais un rang déjà atteint, seulement des niveaux. */
export function resultat(points, place, kos, difficulte, serie = 0) {
  const base = PLACES.find(([p]) => place <= p)[1] + Math.min(KO_MAX, kos) * POINTS_KO, voulu = Math.round(base > 0 ? base * GAINS[difficulte] : base) + bonusSerie(serie);
  const apres = Math.max(rangDe(points).i * PALIER, points + voulu), a = rangDe(points), b = rangDe(apres), cran = (r) => r.i * 3 + r.niveau;
  return { avant: points, apres, gain: apres - points, monte: b.i > a.i ? 'rang' : cran(b) > cran(a) ? 'niveau' : '', baisse: cran(b) < cran(a) };
}

const IMAGES = ['caillou', 'bronze', 'argent', 'or', 'diamant', 'zbam'];
const etoile = (x, y, r) => `M${Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, l = i % 2 ? r * 0.48 : r; return `${(x + Math.cos(a) * l).toFixed(1)} ${(y + Math.sin(a) * l).toFixed(1)}`; }).join('L')}Z`;
/** L'écusson d'un rang, avec une étoile par niveau posée sur sa pointe. */
export function ecusson(i, niveau, taille) {
  const pips = Array.from({ length: niveau }, (_, k) => etoile(290 + (k - (niveau - 1) / 2) * 104, 492 - (niveau === 3 && k !== 1 ? 14 : 0), 56)), trait = (c, w, f = c) => pips.map((p) => `<path d="${p}" fill="${f}" stroke="${c}" stroke-width="${w}"/>`).join('');
  return `<div class="ecusson" style="width:${taille}px;height:${taille}px"><img src="images/rangs/${IMAGES[i]}.webp" alt=""><svg viewBox="0 0 580 580" stroke-linejoin="round" aria-hidden="true">${trait('#fff', 46)}${trait('#0c1c30', 28)}${trait('#0c1c30', 0, '#ffd21f')}</svg></div>`;
}
