// Mode Mon archipel : la partie gardée dans le navigateur du joueur.
import { TROUVAILLES, parId } from './cartes.js';
import { MONDES, NO, choisir, parcelles } from './archipel-plan.js';

const CLE = 'zbam-archipel', plans = {}, plan = () => (plans[NO] ??= parcelles());
/** Ce qui appartient à un archipel. Le reste (niveaux, cartes, temps de jeu) suit le héros partout. */
const terres = () => ({ ouvertes: ['0,0'], restes: {}, res: {}, boss: [], coffres: [], cabanes: {}, fini: false, fete: false, temps: 0, abattus: 0, chasse: 0 });
/** a : l'archipel où l'on est. autres : les terres des archipels où l'on n'est pas, par numéro. */
export const neuve = () => ({ v: 1, a: 0, autres: {}, ...terres(), niv: { outil: 0, force: 0, vie: 0, vitesse: 0 }, cartes: [], xp: 0, rang: 0, betes: 0, t: 0 });
/** Les cartes de combat des premières parties deviennent des trouvailles de la même rareté. */
function convertir(l) {
  const bonnes = []; for (const [i, id] of l.entries()) { if (TROUVAILLES.some((x) => x.id === id)) { bonnes.push(id); continue; } const r = parId[id]?.rarete; if (r === undefined) continue; const x = TROUVAILLES.filter((y) => y.rarete === r && bonnes.filter((k) => k === y.id).length < y.max); bonnes.push((x[(i * 5) % x.length] ?? parId.besace).id); } return bonnes;
}
export const sauvegarde = {
  /** La partie en cours, ou null s'il n'y en a pas (ou si elle est illisible). Règle aussi les cinq mondes sur l'archipel où l'on est. */
  lire() { let d = null; try { d = JSON.parse(localStorage.getItem(CLE) || 'null'); if (d?.v !== 1 || !Array.isArray(d.ouvertes)) d = null; else { const n = neuve(); d = { ...n, ...d, niv: { ...n.niv, ...d.niv } }; } } catch { d = null; } if (d) d.cartes = convertir(d.cartes); choisir(d?.a ?? 0); return d; },
  ecrire(d) { try { localStorage.setItem(CLE, JSON.stringify(d)); } catch { /* stockage refusé */ } },
  effacer() { try { localStorage.removeItem(CLE); } catch { /* stockage refusé */ } },
  /** On peut aller dans un archipel quand celui d'avant est complet. */
  permis(d, n) { return n === 0 || (n > 0 && !!d && !!(n - 1 === d.a ? d.fini : d.autres[n - 1]?.fini)); },
  /** Change d'archipel : on range les terres d'ici, on ressort celles de là-bas. */
  voyager(n) {
    const d = this.lire(); if (!d || n === d.a || !this.permis(d, n)) return; const ici = Object.fromEntries(Object.keys(terres()).map((k) => [k, d[k]]));
    d.autres[d.a] = ici; Object.assign(d, terres(), d.autres[n]); delete d.autres[n]; d.a = n; this.ecrire(d); choisir(n);
  },
  /** En pourcentage : tout l'archipel, puis chaque monde. */
  avancee(d) { const o = new Set(d?.ouvertes ?? []), pc = (l) => Math.floor((l.filter((p) => o.has(p.id)).length / l.length) * 100); return { total: pc(plan()), mondes: MONDES.map((m) => pc(plan().filter((p) => p.monde === m.i))) }; },
};
