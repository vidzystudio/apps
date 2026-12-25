// Les cartes de pouvoir. Elles se cumulent, y compris plusieurs fois la même.
export const RARETES = [{ nom: 'COMMUNE', couleur: '#39d5ff', poids: 60 }, { nom: 'RARE', couleur: '#ff5fb0', poids: 30 }, { nom: 'LÉGENDAIRE', couleur: '#ffd21f', poids: 10 }];
const c = (id, icone, nom, texte, rarete, effet, max = 9) => ({ id, icone, nom, texte, rarete, effet, max });

export const CARTES = [
  c('bras', 'poing', 'Gros bras', 'Tes dégâts augmentent de 15 %.', 0, (m) => { m.degats *= 1.15; }),
  c('cuirasse', 'coeur', 'Cuirasse', 'Tu gagnes 25 points de vie max.', 0, (m) => { m.vie += 25; }),
  c('ressort', 'dash', 'Semelles à ressort', 'Tu cours 10 % plus vite.', 0, (m) => { m.vitesse *= 1.1; }, 4),
  c('montre', 'eclair', 'Montre cassée', 'Tes spells rechargent 15 % plus vite.', 0, (m) => { m.recharge *= 0.85; }, 5),
  c('piment', 'poing', 'Piment', 'Tu attaques 18 % plus vite.', 0, (m) => { m.cadence *= 0.82; }, 4),
  c('claque', 'onde', 'Grosse claque', 'Tes coups repoussent 40 % plus loin.', 0, (m) => { m.recul *= 1.4; }, 3),
  c('ancre', 'bouclier', 'Ancre', 'Les coups te repoussent deux fois moins.', 0, (m) => { m.stable *= 0.5; }, 2),
  c('format', 'comete', 'Grand format', 'Tes spells sont 20 % plus larges.', 0, (m) => { m.zone *= 1.2; }, 4),
  c('vampire', 'coeur', 'Vampire', 'Tes dégâts te rendent 12 % de vie.', 1, (m) => { m.vol += 0.12; }, 4),
  c('ddash', 'dash', 'Double dash', 'Ton dash gagne une charge.', 1, (m) => { m.dashes += 1; }, 2),
  c('braise', 'comete', 'Braise', 'Tes coups brûlent pendant 2 secondes.', 1, (m) => { m.feu += 5; }, 4),
  c('glacon', 'piege', 'Glaçon', 'Tes coups ralentissent ta cible.', 1, (m) => { m.glace += 0.25; }, 2),
  c('coquille', 'bouclier', 'Coquille', 'Chaque spell te donne un petit bouclier.', 1, (m) => { m.coquille += 9; }, 4),
  c('fusee', 'zbam', 'Départ fusée', 'Ton dash explose là où tu étais.', 1, (m) => { m.fusee += 20; }, 3),
  c('survolte', 'chaine', 'Survolté', 'Un coup sur trois envoie un éclair.', 1, (m) => { m.etincelle += 12; }, 4),
  c('colere', 'poing', 'Colère', 'Presque K.-O., tu frappes 40 % plus fort.', 1, (m) => { m.colere += 0.4; }, 2),
  c('echo', 'poing', 'Écho', 'Une attaque sur trois part en double.', 2, (m) => { m.echo += 1; }, 1),
  c('final', 'zbam', 'Bouquet final', 'Ton ulti frappe une deuxième fois.', 2, (m) => { m.final += 1; }, 1),
  c('chance', 'coeur', 'Seconde chance', 'Tu te relèves une fois après un K.-O.', 2, (m) => { m.chance += 1; }, 1),
  c('festin', 'coeur', 'Festin', 'Chaque K.-O. te fait grandir : plus de vie, plus de dégâts.', 2, (m) => { m.festin += 1; }, 1),
];
/** Celles de Mon archipel : des trouvailles qui servent à récolter. Quelques cartes de combat simples s'y glissent. */
export const TROUVAILLES = [
  c('affutee', 'marteau', 'Lame affûtée', 'Ta hache et ta pioche cognent 20 % plus fort.', 0, (m) => { m.outil *= 1.2; }, 8),
  c('poignet', 'eclair', 'Bon poignet', 'Tu enchaînes les coups d\'outil 12 % plus vite.', 0, (m) => { m.rythme *= 0.88; }, 5),
  c('besace', 'gland', 'Grande besace', 'Tu récoltes 15 % de plus à chaque coup.', 0, (m) => { m.recolte += 0.15; }, 8),
  c('terreau', 'tourbillon', 'Bon terreau', 'Arbres et rochers repoussent 25 % plus vite.', 0, (m) => { m.pousse *= 0.75; }, 5),
  c('ouvriers', 'lanterne', 'Ouvriers motivés', 'Tes cabanes travaillent 40 % plus vite.', 0, (m) => { m.cabane += 0.4; }, 6),
  ...CARTES.filter((x) => ['bras', 'cuirasse', 'ressort'].includes(x.id)),
  c('large', 'onde', 'Grand coup', 'Ton outil touche aussi ce qui est juste à côté.', 1, (m) => { m.large += 1; }, 3),
  c('veine', 'zbam', 'Coup de veine', '1 coup d\'outil sur 10 abat tout d\'un seul coup.', 1, (m) => { m.veine += 0.1; }, 4),
  c('marchand', 'aimant', 'Bon négociant', 'Ouvrir une parcelle coûte 10 % moins cher.', 1, (m) => { m.prix *= 0.9; }, 4),
  c('tirelire', 'coeur', 'Tirelire cachée', '1 arbre ou rocher sur 8 cache une pièce.', 1, (m) => { m.piece += 0.125; }, 3),
  ...CARTES.filter((x) => ['ddash', 'vampire'].includes(x.id)),
  c('double', 'pluie', 'Double récolte', 'Tout ce que tu récoltes compte double.', 2, (m) => { m.recolte *= 2; }, 1),
  c('volante', 'apprenti', 'Apprenti', 'Un petit apprenti casqué te suit et pioche avec toi.', 2, (m) => { m.volante += 1; }, 2),
  c('domino', 'chaine', 'Effet domino', 'Ce que tu abats fait tomber ses voisins.', 2, (m) => { m.domino += 1; }, 1),
];
export const parId = Object.fromEntries([...CARTES, ...TROUVAILLES].map((x) => [x.id, x]));

/** Les effets d'un combattant sans aucune carte. */
export const neutre = () => ({ degats: 1, vie: 0, vitesse: 1, recharge: 1, cadence: 1, recul: 1, stable: 1, zone: 1, vol: 0, dashes: 1, feu: 0, glace: 0, coquille: 0, fusee: 0, etincelle: 0, colere: 0, echo: 0, final: 0, chance: 0, festin: 0, outil: 1, rythme: 1, recolte: 1, pousse: 1, cabane: 1, large: 0, veine: 0, prix: 1, piece: 0, volante: 0, domino: 0 });

const pc = (v) => `${v < 0 ? '-' : '+'}${Math.round(Math.abs(v) * 100)} %`;
// Ce que chaque carte fait bouger : le nom de l'effet, puis sa valeur d'après le total des cartes.
const MESURES = {
  bras: ['Dégâts', (m) => pc(m.degats - 1)], cuirasse: ['Vie max', (m) => `+${m.vie}`], ressort: ['Vitesse', (m) => pc(m.vitesse - 1)], montre: ['Temps de recharge', (m) => pc(m.recharge - 1)], piment: ['Temps entre attaques', (m) => pc(m.cadence - 1)],
  claque: ['Force qui repousse', (m) => pc(m.recul - 1)], ancre: ['Recul que tu prends', (m) => pc(m.stable - 1)], format: ['Taille des spells', (m) => pc(m.zone - 1)], vampire: ['Vie rendue', (m) => pc(m.vol).slice(1)], ddash: ['Charges de dash', (m) => m.dashes],
  affutee: ["Force de l'outil", (m) => pc(m.outil - 1)], poignet: ["Temps entre coups d'outil", (m) => pc(m.rythme - 1)], besace: ['Récolte', (m) => pc(m.recolte - 1)], terreau: ['Temps de repousse', (m) => pc(m.pousse - 1)], ouvriers: ['Vitesse des cabanes', (m) => pc(m.cabane - 1)],
  large: ['Portée du coup', (m) => `+${m.large} m`], veine: ['Chance par coup', (m) => pc(m.veine).slice(1)], marchand: ['Prix des parcelles', (m) => pc(m.prix - 1)], tirelire: ['Chance de pièce', (m) => pc(m.piece).slice(1)], volante: ['Apprentis', (m) => m.volante],
  braise: ['Brûlure par seconde', (m) => m.feu], glacon: ['Ralentit de', (m) => pc(m.glace).slice(1)], coquille: ['Bouclier par spell', (m) => `+${m.coquille}`], fusee: ["Dégâts de l'explosion", (m) => m.fusee], survolte: ["Dégâts de l'éclair", (m) => m.etincelle], colere: ['Dégâts bonus', (m) => pc(m.colere)],
};
/** Pour une carte déjà prise : combien on en a, et de combien à combien son effet va passer. Sinon null. */
export function passage(id, possedees) {
  const n = possedees.filter((i) => i === id).length; if (!n || !MESURES[id]) return null; const m = neutre(), [nom, valeur] = MESURES[id];
  for (const i of possedees) parId[i].effet(m); const avant = valeur(m); parId[id].effet(m); return { n, nom, avant, apres: valeur(m) };
}

/** Tire n cartes différentes. Un coffre doré donne au moins des rares. */
export function tirer(n, possedees, dore = false, liste = CARTES) {
  const reste = liste.filter((x) => possedees.filter((i) => i === x.id).length < x.max && (!dore || x.rarete > 0)), choix = []; if (!reste.length) reste.push(parId.bras, parId.cuirasse); // plus rien à prendre : ces deux-là n'ont pas de fin
  const poids = (x) => (RARETES[x.rarete].poids / liste.filter((y) => y.rarete === x.rarete).length) * (dore && x.rarete === 2 ? 3 : 1);
  while (choix.length < n && reste.length) {
    let k = Math.random() * reste.reduce((s, x) => s + poids(x), 0), i = 0;
    while ((k -= poids(reste[i])) > 0 && i < reste.length - 1) i++;
    choix.push(reste.splice(i, 1)[0]);
  }
  return choix;
}
