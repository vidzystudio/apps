// Tous les chiffres qui changent les sensations de jeu. Distances en mètres, temps en secondes.
export const PARTIE = {
  combattants: 20,
  premierEffondrement: 85, entreEffondrements: 42, dureeEffondrement: 8,
  rayons: [60, 43, 30, 20, 13, 7.5, 3], // rayon encore debout après chaque effondrement
  degatsChute: 40, coffres: 62, caisses: 80, vieCoffre: 45, vieDore: 130,
  repos: 5, regeneration: 7, // après 5 s sans coup reçu, on récupère 7 points de vie par seconde
  soinKo: 35, ultiKo: 7, butinMax: 3,
};

// taille : côté du monde. Une grande île au centre, un anneau de six îles, puis un deuxième anneau plus loin.
export const TERRAIN = { hex: 2.3, taille: 180, centre: 21, iles: 6, distance: 42, rayonIle: 12.5, loin: 70, rayonLoin: 11, pont: 3.3 };

export const HEROS_STATS = {
  robot: { vie: 200, vitesse: 7.7 },
  cactus: { vie: 165, vitesse: 7.4 },
  etoile: { vie: 150, vitesse: 7.2 },
  renard: { vie: 170, vitesse: 8.3 },
  scarabee: { vie: 235, vitesse: 6.9 },
  crabe: { vie: 190, vitesse: 7.6 },
  raton: { vie: 155, vitesse: 7.8 },
  chouette: { vie: 145, vitesse: 7.3 },
  pingouin: { vie: 185, vitesse: 7 },
  sorciere: { vie: 150, vitesse: 7.3 },
  citrouille: { vie: 160, vitesse: 7.3 },
  axolotl: { vie: 175, vitesse: 7.3 },
};

// Dégâts faits au joueur par les bots, force du joueur contre eux, précision, réaction, et combien peuvent viser le joueur en même temps.
export const NIVEAUX = [
  { nom: 'FACILE', degats: 0.35, force: 0.95, erreur: 0.3, reaction: 0.42, surJoueur: 1 },
  { nom: 'NORMAL', degats: 0.5, force: 0.78, erreur: 0.17, reaction: 0.26, surJoueur: 2 },
  { nom: 'DUR', degats: 0.85, force: 0.7, erreur: 0.08, reaction: 0.15, surJoueur: 4 },
];
export const DEGATS_ENTRE_BOTS = 0.6;
/** Rythme voulu : combien de combattants devraient rester après t secondes. En avance sur ce rythme, les bots se ménagent entre eux. */
export const RYTHME = [[0, 20], [45, 19], [85, 16], [130, 13], [175, 10], [220, 7], [265, 4], [310, 2], [380, 1]];
export const MENAGEMENT = 0.1;

export const RAYON = 0.75;
export const REACTIVITE = 14;
export const TREVE = 40; // secondes sans qu'un bot vienne chercher le joueur
export const CAMERA = { hauteur: 28, recul: 19.5, angle: 36, avance: 0.17 };
export const GRAVITE = 42;
