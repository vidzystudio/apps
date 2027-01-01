// Les modes de jeu. Ils se jouent en solo contre des bots, ou entre potes (ligne.js).
import { PARTIE } from './reglages.js';

const BASE = { combattants: PARTIE.combattants, equipe: 0, premier: PARTIE.premierEffondrement, entre: PARTIE.entreEffondrements, rayons: PARTIE.rayons, tempo: 1, cartes: 0, recharge: 1, retour: 0, boss: 0, bord: 90 };
// combattants : joueur compris. equipe : taille des équipes. premier et entre : rythme des effondrements. tempo : 1 pour une partie normale, moins pour aller plus vite.
// cartes : cartes au départ. recharge : multiplie le temps de recharge des spells. retour : secondes avant de revenir après un K.-O. bord : distance maximale des départs.
export const MODES = [
  { ...BASE, id: 'classique', nom: 'CLASSIQUE', icone: 'zbam', c: '#ffd21f', d: '#ff8a2a', texte: '20 combattants, 1 seul debout. Le seul mode qui fait bouger ton rang.', court: '20 combattants, 1 seul debout', rang: true },
  { ...BASE, id: 'infini', nom: 'SANS FIN', icone: 'tourbillon', c: '#ff8a2a', d: '#ffd21f', texte: 'Tu gagnes ? Tu repars aussitôt contre d\'autres gagnants, avec toutes tes cartes.', court: 'Un tournoi qui ne s\'arrête jamais', combattants: 14, infini: true, premier: 40, entre: 22, rayons: [48, 33, 22, 13, 7, 3], tempo: 0.5, bord: 60 },
  { ...BASE, id: 'eclair', nom: 'ÉCLAIR', icone: 'eclair', c: '#5fe3ff', d: '#ffffff', texte: '12 combattants, 3 cartes au départ et un sol pressé de tomber. Deux minutes chrono.', court: '12 combattants, 2 minutes', combattants: 12, premier: 30, entre: 21, rayons: [40, 28, 18, 11, 6, 3], tempo: 0.42, cartes: 3, bord: 52 },
  { ...BASE, id: 'trio', nom: 'TRIO', icone: 'bouclier', c: '#2ee6a0', d: '#0c8f63', texte: '6 équipes de 3. Tes deux alliés se battent avec toi, et on revient tant que l\'équipe tient.', court: '6 équipes de 3', combattants: 18, equipe: 3, retour: 9 },
  { ...BASE, id: 'boss', nom: 'CHASSE AU BOSS', icone: 'pince', c: '#ff4d6d', d: '#ffd21f', texte: 'Toi et trois alliés contre des héros géants. Trois boss, de plus en plus costauds.', court: '4 contre 1 géant', combattants: 4, equipe: 4, retour: 10, boss: 3, premier: 75, entre: 50, rayons: [60, 45, 32, 24], bord: 26, cartes: 2 },
  { ...BASE, id: 'party', nom: 'ZBAM PARTY', icone: 'comete', c: '#c07bff', d: '#ff5fb0', texte: 'Le grand n\'importe quoi : les spells rechargent trois fois plus vite et tout le monde part avec deux cartes rares.', court: 'Tous les spells, tout le temps', combattants: 16, recharge: 0.33, cartes: 2, dorees: true, premier: 60, entre: 32, tempo: 0.72, bord: 66 },
  // Le 1v1 entre potes : une petite arène sans coffres, en plusieurs manches. repos : la vie ne remonte pas toute seule.
  { ...BASE, id: 'duel', nom: 'DUEL 1V1', icone: 'epee', c: '#ff4d6d', d: '#ffffff', texte: '', court: 'Premier à 3 manches', combattants: 2, duel: 3, premier: 35, entre: 16, rayons: [11, 7.5, 4.8, 2.6], tempo: 0.01, bord: 11, sansRepos: true },
  // Hors de la liste des combats : il a son propre bouton dans le menu
  { ...BASE, id: 'archipel', nom: 'MON ARCHIPEL', icone: 'marteau', c: '#2ee6a0', d: '#ffd21f', texte: '', court: 'Explore, récolte, agrandis', combattants: 1, monde: true, premier: 1e9 },
];
export const COMBATS = MODES.filter((m) => !m.monde && !m.duel);
/** Mode Sans fin : ce qui change à chaque manche. mienne : nombre de cartes du joueur en y entrant. */
export const MANCHES = {
  /** Moins de butin après la première manche, pour que chaque carte compte encore. */
  butin: (manche) => (manche < 2 ? 1 : 0.5),
  /** Les adversaires ont gagné autant de manches que lui. Chacun arrive avec presque autant de cartes, puis davantage. */
  cartes: (manche, mienne) => (manche < 2 ? 0 : Math.round(mienne * Math.min(1.15, 0.6 + manche * 0.05) * (0.75 + Math.random() * 0.4))),
  /** Ils visent mieux, réagissent plus vite et frappent plus fort, sans jamais s'arrêter de progresser. */
  niveau: (base, manche) => { const n = manche - 1; return { ...base, degats: base.degats * (1 + 0.12 * n), erreur: base.erreur * 0.9 ** n, reaction: Math.max(0.09, base.reaction * 0.92 ** n), surJoueur: base.surJoueur + Math.floor(n / 3) }; },
};
export const modeDe = (id) => MODES.find((m) => m.id === id) ?? MODES[0];
