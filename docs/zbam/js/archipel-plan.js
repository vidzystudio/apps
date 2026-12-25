// Mode Mon archipel : le plan du monde. Des parcelles de sept cases, cinq mondes par archipel, ce qu'on y récolte et ce que coûte chaque chose.
import { CONTREES } from './archipel-mondes.js';
import { MAPS } from './maps.js';
import { TERRAIN } from './reglages.js';
import { hasard } from './toon.js';

const R3 = Math.sqrt(3), S = TERRAIN.hex, carte = (id) => [...MAPS, ...CONTREES].find((m) => m.id === id);

/** Les ressources. c et d : ses deux couleurs. bruit : le son du coup. */
export const RESSOURCES = {
  bois: { nom: 'bois', c: '#c98a52', d: '#f2c792', bruit: 'bois' }, pierre: { nom: 'pierre', c: '#a99bb4', d: '#e9dfe6', bruit: 'tape' },
  givre: { nom: 'givre', c: '#5cc8ff', d: '#dff6ff', bruit: 'glace' }, braise: { nom: 'braise', c: '#ff6a2a', d: '#ffd45a', bruit: 'feu' },
  sucre: { nom: 'sucre', c: '#ff6fa4', d: '#ffffff', bruit: 'bulle' }, etoile: { nom: "poussière d'étoile", c: '#a97bff', d: '#fff0a8', bruit: 'magie' },
  spore: { nom: 'spores', c: '#35d898', d: '#e4ffd0', bruit: 'bulle' }, ambre: { nom: 'ambre', c: '#ffa01f', d: '#ffe48a', bruit: 'tape' },
  jade: { nom: 'jade', c: '#3cc884', d: '#c8fadc', bruit: 'glace' }, rouage: { nom: 'rouages', c: '#e8b040', d: '#fff0c0', bruit: 'tape' },
};
export const RES = Object.keys(RESSOURCES);

/** Tous les mondes connus. Chacun a ses couleurs, sa ressource, son monstre et son gardien. debut : il peut être le premier d'un archipel. */
const THEMES = [
  { id: 'iles', nom: 'LA PRAIRIE', debut: true, gardien: 'crabe', bete: { nom: 'Souchon', corps: 0xb98055, clair: 0xe6b984, tete: 0x8fce4a, yeux: [2.6, 2.2, 0.5] } },
  { id: 'pole', nom: 'LE PÔLE', r: 'givre', cabane: 'GLACIÈRE', gardien: 'pingouin', bete: { nom: 'Glaçouille', corps: 0x8cc4ec, clair: 0xe6f6ff, tete: 0xffffff, yeux: [0.4, 1.4, 3] } },
  { id: 'marmite', nom: 'LA MARMITE', r: 'braise', cabane: 'FOURNAISE', gardien: 'robot', bete: { nom: 'Braisou', corps: 0x6a4a62, clair: 0x9a7488, tete: 0xff7a2a, yeux: [3, 1.2, 0.2] } },
  { id: 'sucrerie', nom: 'LA SUCRERIE', r: 'sucre', cabane: 'CONFISERIE', gardien: 'sorciere', bete: { nom: 'Guimauve', corps: 0xff9cc4, clair: 0xffe6f3, tete: 0x3ed0ac, yeux: [2.6, 0.5, 1.4] } },
  { id: 'nebuleuse', nom: 'LA NÉBULEUSE', r: 'etoile', cabane: 'OBSERVATOIRE', gardien: 'citrouille', bete: { nom: 'Cométin', corps: 0x7a62d8, clair: 0xb8aafa, tete: 0x5ce4f6, yeux: [0.6, 2.8, 3] } },
  { id: 'lagon', nom: 'LE LAGON', debut: true, gardien: 'axolotl', bete: { nom: 'Cocolin', corps: 0x8a5a40, clair: 0xd8b088, tete: 0x5cc050, yeux: [0.5, 2.6, 2.8] } },
  { id: 'marais', nom: 'LE MARAIS', r: 'spore', cabane: 'SERRE', gardien: 'chouette', bete: { nom: 'Moussignon', corps: 0xf0e4d0, clair: 0xfff8e8, tete: 0xff5a9c, yeux: [0.4, 3, 1.6] } },
  { id: 'canyon', nom: 'LE CANYON', r: 'ambre', cabane: 'MINE', gardien: 'cactus', bete: { nom: 'Piquou', corps: 0x4ca85a, clair: 0x9adc6a, tete: 0xff5f8d, yeux: [3, 2.2, 0.4] } },
  { id: 'jade', nom: 'LE JARDIN', r: 'jade', cabane: 'PAGODE', gardien: 'renard', bete: { nom: 'Lampiou', corps: 0xe04a40, clair: 0xffd878, tete: 0x3a2c40, yeux: [3, 2.6, 1] } },
  { id: 'rouages', nom: 'LES ROUAGES', r: 'rouage', cabane: 'ATELIER', gardien: 'scarabee', bete: { nom: 'Boulonneau', corps: 0x8890a4, clair: 0xd8dce8, tete: 0xffc84a, yeux: [0.4, 2.4, 3] } },
].map((m, f) => ({ ...m, f, map: carte(m.id) }));

/** La force de chaque étape d'un archipel, de la première à la cinquième. */
const ETAPES = [
  { gardien: 520, vie: 45, degats: 18, vitesse: 4.2 }, { gardien: 1200, vie: 95, degats: 28, vitesse: 4.4 }, { gardien: 2200, vie: 160, degats: 40, vitesse: 4.7 }, { gardien: 3500, vie: 250, degats: 50, vitesse: 4.9 }, { gardien: 5200, vie: 370, degats: 60, vitesse: 5.2 },
], FILON = [45, 95, 150, 220, 310];

const NOMS = ['LES PREMIÈRES ÎLES', 'LES TERRES LOINTAINES', 'LES ÎLES RENVERSÉES', 'LES ÎLES OUBLIÉES', 'LE BOUT DU CIEL', 'LES ÎLES FOLLES', 'LES ÎLES DES GÉANTS', 'LE GRAND LARGE', 'LES ÎLES SANS NOM'];
export const nomArchipel = (n) => NOMS[n] ?? `LE GRAND LARGE ${n - 7}`;

/** L'archipel en cours : son numéro (0 pour le premier), ses cinq mondes dans l'ordre où ils s'ouvrent, et le dernier niveau de la forge. */
export let NO = -1, NIVEAU_MAX = 10;
export const MONDES = [];
/** Change d'archipel. Les deux premiers sont dessinés ; ensuite, cinq mondes tirés au sort, toujours les mêmes pour un numéro donné. */
export function choisir(n) {
  if (n === NO) return; NO = n; NIVEAU_MAX = 10 * (n + 1); let l;
  if (n < 2) l = THEMES.slice(n * 5, n * 5 + 5); else { const al = hasard(7700 + n * 131), debuts = THEMES.filter((m) => m.debut), reste = THEMES.filter((m) => !m.debut); l = [debuts[n % 2]]; while (l.length < 5) l.push(reste.splice(Math.floor(al() * reste.length), 1)[0]); }
  MONDES.splice(0, 5, ...l.map((m, i) => { const e = ETAPES[i]; return { ...m, i, r: i ? m.r : 'bois', cabane: i ? m.cabane : 'SCIERIE', skin: n ? 3 : 0, coup: (0.7 + 0.3 * i) * echelle('coup', i) * rage(), vieGardien: Math.round(e.gardien * echelle('force', i) * endurance()), bete: { ...m.bete, vitesse: e.vitesse, vie: Math.round(e.vie * echelle('force', i) * endurance()), degats: Math.round(e.degats * echelle('coup', i) * rage()) } }; }));
}
export const BONUS = { recolte: (n) => 1 + 0.4 * n, rendement: (n) => 1 + 0.25 * n, force: (n) => 1 + 0.2 * n, vie: (n) => 30 * n, vitesse: (n) => 1 + 0.035 * Math.min(n, 10) + 0.01 * Math.max(0, n - 10), coup: (n) => 170 + 30 * n };
/** Le héros garde ses niveaux d'un archipel à l'autre : tout grandit d'autant. k : l'étape. */
export const echelle = (b, k) => BONUS[b](10 * NO + 2 * k) / BONUS[b](2 * k);
/** Il garde aussi ses cartes : les monstres encaissent mieux et tapent plus fort. */
const endurance = () => 1 + 0.9 * NO, rage = () => 1 + 0.3 * Math.min(NO, 4);
/** Combien il faut taper pour casser un arbre, un rocher ou un filon. */
export const vieFilon = (r, k) => (r === 'bois' ? 45 : r === 'pierre' ? 60 : FILON[k]) * (1 + 0.25 * k) * echelle('recolte', k);

/** La map que le jeu charge pour ce mode. La météo change selon le monde où l'on marche. */
export const ARCHIPEL = { ...carte('iles'), id: 'archipel', nom: 'MON ARCHIPEL', meteo: null };

export const GENRES = {
  depart: 'CHEZ TOI', bois: 'BOSQUET', pierre: 'CARRIÈRE', filon: 'FILON', monstres: 'REPAIRE', coffre: 'TRÉSOR', forge: 'LA FORGE', cabane: 'CABANE', porte: 'PORTE', arene: "L'ARÈNE",
};
/** Ce qui pousse sur les sept cases : a arbre, p pierre, r ressource du monde, q ruine. La première case est au milieu. */
export const SEMIS = {
  depart: ' a p a', bois: 'aa aa p', pierre: 'pp p ap', filon: 'rr rr a', monstres: '  r  a ', coffre: ' p  a  ', forge: 'F1 2 34', cabane: 'C r  a ', porte: ' r  r  ', arene: ' q q q ',
};

const PRAIRIE = [['depart'], ['bois', 'forge', 'pierre', 'bois', 'coffre', 'monstres'], ['pierre', 'bois', 'coffre', 'monstres', 'bois', 'pierre', 'cabane', 'bois', 'monstres', 'arene', 'bois', 'pierre']];
const ANNEAUX = { 3: ['filon', 'porte', 'pierre', 'bois'], 4: ['monstres', 'filon', 'cabane', 'filon', 'monstres'], 5: ['coffre', 'filon', 'arene', 'monstres', 'filon', 'bois'] };
const prix = (o, x = 1) => Object.fromEntries(Object.entries(o).filter(([, n]) => n > 0).map(([k, v]) => [k, v * x]).map(([k, n]) => [k, n < 20 ? Math.round(n) : Math.round(n / 5) * 5]));

function cout(p, rang) {
  const { monde: k, genre, anneau } = p, e = echelle('rendement', k) * (NO ? 1.3 : 1); if (genre === 'depart') return {};
  if (!k) { if (anneau === 1) return prix({ bois: 8 + rang * 5, pierre: rang > 1 ? rang * 3 : 0 }, e); const x = genre === 'arene' ? 2.2 : 0.8 + rang * 0.06; return prix({ bois: 45 * x, pierre: 32 * x }, e); }
  const r = MONDES[k].r, avant = MONDES[k - 1].r, f = 1 + 0.3 * (k - 1);
  if (genre === 'porte') return prix(k === 1 ? { bois: 140, pierre: 110 } : { [avant]: 110 * f, bois: 160 * f }, e);
  if (genre === 'arene') return prix({ [r]: 170 * f, pierre: 140 * f }, e);
  return prix({ 3: { [r]: 26 * f, bois: 60 * f }, 4: { [r]: 48 * f, pierre: 70 * f }, 5: { [r]: 72 * f, [avant]: k > 1 ? 50 * f : 0, bois: k > 1 ? 0 : 90 } }[anneau], e);
}

const centre = (i, j) => { const q = 2 * i - j, r = i + 3 * j; return { i, j, q, r, x: S * R3 * (q + r / 2), z: 1.5 * S * r, id: `${i},${j}` }; };
const AUTOUR = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
/** Les parcelles d'un archipel, toujours les mêmes. Le premier est une grande croix ; les autres poussent au hasard, chacun avec sa forme. */
export function parcelles() {
  let l; if (!NO) l = croix(); else for (let g = 0; !l; g++) l = pousser(hasard(5200 + NO * 977 + g * 31));
  l.forEach((p) => { p.nom = p.genre === 'cabane' ? MONDES[p.monde].cabane : p.genre === 'porte' ? MONDES[p.monde].nom : GENRES[p.genre]; });
  const table = new Map(l.map((p) => [p.id, p])); for (const p of l) p.voisines = AUTOUR.map(([a, b]) => table.get(`${p.i + a},${p.j + b}`)).filter(Boolean);
  return l;
}

/** Un archipel qui pousse : chaque monde part d'une porte collée à un monde d'avant et s'étale jusqu'à son arène, tout au bout. Rend null si un monde manque de place. */
function pousser(al) {
  const table = new Map(), l = [], chaine = NO % 3 !== 0, libre = (i, j) => { const c = centre(i, j); return !table.has(c.id) && Math.hypot(c.x, c.z) < 72 ? c : null; }, autour = (p) => AUTOUR.map(([a, b]) => libre(p.i + a, p.j + b)).filter(Boolean), pris = (p, k) => AUTOUR.filter(([a, b]) => { const v = table.get(`${p.i + a},${p.j + b}`); return v && (v.monde === k) }).length;
  const poser = (c, monde, anneau, pas) => { const p = { ...c, monde, anneau, pas }; table.set(p.id, p); l.push(p); return p; };
  /** Ajoute une case au bord du monde k : plutôt vers dir, plutôt collée aux siennes, plutôt loin des autres. */
  const etendre = (k, dir) => { let mieux = null, note = -1e9; for (const p of l) if (p.monde === k) for (const c of autour(p)) { const tous = AUTOUR.filter(([a, b]) => table.has(`${c.i + a},${c.j + b}`)).length, a = pris(c, k), n = al() * 1.7 + a * 0.45 - (tous - a) * 1.1 + ((c.x * dir.x + c.z * dir.z) / 10.5) * 0.35 - p.pas * 0.22; if (n > note) { note = n; mieux = { c, pas: p.pas + 1 }; } } return mieux; };
  const fixer = (g, genres, k) => g.forEach((p, i) => { p.genre = genres[i]; p.cout = cout(p, i); }), large = (g) => { const l = g.filter((p) => pris(p, p.monde) > 2); return l.length ? l : g; }, bout = (g, d) => large(g).reduce((a, b) => (Math.hypot(b.x - d.x, b.z - d.z) > Math.hypot(a.x - d.x, a.z - d.z) ? b : a));
  const vers = (a) => ({ x: Math.cos(a), z: Math.sin(a) }), depart = poser(centre(0, 0), 0, 0, 0), a0 = al() * 6.28; fixer([depart], ['depart'], 0);
  const un = AUTOUR.map(([a, b]) => poser(centre(a, b), 0, 1, 1)); fixer(un, PRAIRIE[1], 0); const deux = []; for (let i = 0; i < 12; i++) { const m = etendre(0, vers(a0 + 3.14)); deux.push(poser(m.c, 0, 2, m.pas)); }
  { const chef = bout(deux, depart), reste = deux.filter((p) => p !== chef); reste.splice(PRAIRIE[2].indexOf('arene'), 0, chef); fixer(reste, PRAIRIE[2], 0); }
  for (let k = 1; k < 5; k++) {
    const base = l.filter((p) => p.monde === (chaine || k > 3 ? k - 1 : 0)), place = (c) => { let n = 0; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (Math.abs(i + j) <= 3 && libre(c.i + i, c.j + j)) n++; return n; };
    const portes = base.flatMap((p) => autour(p).map((c) => ({ c, n: place(c) + al() * 9 + (chaine ? p.pas * 1.2 : 0) }))).sort((p, q) => q.n - p.n); if (!portes.length || portes[0].n < 22) return null;
    const porte = poser(portes[0].c, k, 3, 0), v = { x: 0, z: 0 }; for (const p of base) { v.x += porte.x - p.x; v.z += porte.z - p.z; } const n = Math.hypot(v.x, v.z) || 1, dir = { x: v.x / n, z: v.z / n }, g = [];
    for (let i = 0; i < 14; i++) { const m = etendre(k, dir); if (!m) return null; g.push(poser(m.c, k, 0, m.pas)); }
    const chef = bout(g, porte), r = g.filter((p) => p !== chef).sort((p, q) => p.pas - q.pas); fixer([porte], ['porte'], k); [[3, 3], [4, 5], [5, 5]].forEach(([an, nb]) => { const t = r.splice(0, nb); t.forEach((p) => { p.anneau = an; }); if (an === 5) t.push(Object.assign(chef, { anneau: 5 })); fixer(t, { 3: ['filon', 'pierre', 'bois'], 4: ['filon', 'monstres', 'cabane', 'filon', 'monstres'], 5: ['coffre', 'filon', 'monstres', 'filon', 'bois', 'arene'] }[an], k); });
  }
  return l;
}

/** Le premier archipel : la prairie au milieu, puis un monde au nord, à l'est, au sud et à l'ouest. */
function croix() {
  const l = [];
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) {
    const anneau = Math.max(Math.abs(i), Math.abs(j), Math.abs(i + j)); if (anneau > 5) continue; const p = { ...centre(i, j), anneau }; p.a = Math.atan2(p.x, -p.z); // 0 au nord, puis vers l'est
    if (anneau < 3) p.monde = 0; else { const s = Math.round(p.a / (Math.PI / 2)), e = p.a - s * (Math.PI / 2); if (Math.abs(e) > 0.62) continue; p.monde = 1 + ((s + 4) % 4); p.ecart = e; }
    l.push(p);
  }
  for (const m of MONDES) for (let n = 0; n <= 5; n++) {
    const g = l.filter((p) => p.monde === m.i && p.anneau === n).sort((p, q) => (m.i ? p.ecart - q.ecart : (p.a + 6.4) % 6.2832 - (q.a + 6.4) % 6.2832)); if (!g.length) continue;
    if (!m.i) g.forEach((p, i) => { p.genre = PRAIRIE[n][i]; }); else { // la porte et l'arène sont au milieu de leur rangée
      const reste = [...ANNEAUX[n]], chef = { 3: 'porte', 4: 'cabane', 5: 'arene' }[n]; reste.splice(reste.indexOf(chef), 1); const mi = g.reduce((a, b) => (Math.abs(b.ecart) < Math.abs(a.ecart) - 0.01 ? b : a)); mi.genre = chef; for (const p of g) p.genre ??= reste.shift() ?? 'filon';
    }
    g.forEach((p, i) => { p.cout = cout(p, i); });
  }
  return l;
}

const virgule = (v) => String(Math.round(v * 100) / 100).replace('.', ',');
/** Les quatre dalles de la forge. valeur(n) : ce qu'elles donnent au niveau n. */
export const AMELIORATIONS = [
  { id: 'outil', nom: 'OUTILS', texte: 'Récolte', c: '#ffd21f', valeur: (n) => `x${virgule(BONUS.rendement(n))}` }, { id: 'force', nom: 'ARME', texte: 'Dégâts aux monstres', c: '#ff5a5a', valeur: (n) => `x${virgule(BONUS.force(n))}` },
  { id: 'vie', nom: 'ARMURE', texte: 'Points de vie', c: '#2ee6a0', valeur: (n) => `+${BONUS.vie(n)}` }, { id: 'vitesse', nom: 'BOTTES', texte: 'Vitesse de course', c: '#5cc8ff', valeur: (n) => `+${Math.round((BONUS.vitesse(n) - 1) * 100)} %` },
];
/** Le prix du niveau suivant. n : niveau actuel. Ceux des archipels d'avant se rattrapent au prix du plus petit. */
export function coutNiveau(n) {
  const m = Math.max(0, n - 10 * NO), t = m >> 1, e = echelle('rendement', t); if (m < 2) return prix(m ? { bois: 50, pierre: 35 } : { bois: 20, pierre: 10 }, e); const r = MONDES[t].r;
  return prix(m % 2 ? { [r]: 75 * (1 + 0.3 * t), pierre: 60 + 25 * m } : { [r]: 38 * (1 + 0.3 * t), bois: 60 + 25 * m }, e);
}
/** Une cabane travaille toute seule, même quand on ne joue pas, jusqu'à ce qu'elle soit pleine. k : son étape. */
export const CABANE = { rythme: (k) => 0.3 * echelle('rendement', k), plein: (k) => Math.round(120 * echelle('rendement', k)) };
/** Ce qu'il faut récolter pour que le héros gagne son niveau suivant, et choisisse une trouvaille. */
export const experience = (n) => Math.min(700, 90 + 35 * n);
choisir(0);
