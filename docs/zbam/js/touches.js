// Les touches du jeu, modifiables dans les réglages. On retient la position physique (code) et le nom affiché de chaque touche.
const D = (action, texte, code, nom) => ({ action, texte, code, nom });
export const COMMANDES = [
  D('haut', 'Monter', 'KeyW', 'Z'), D('bas', 'Descendre', 'KeyS', 'S'), D('gauche', 'Aller à gauche', 'KeyA', 'Q'), D('droite', 'Aller à droite', 'KeyD', 'D'),
  D('potion', 'Boire une potion', 'Digit1', '1'), D('bombe', 'Lancer une bombe', 'Digit2', '2'), D('cartes', 'Voir mes cartes', 'Tab', 'TAB'), D('pause', 'Pause', 'KeyP', 'P'),
  D('direct', 'Taper', 'Souris0', 'CLIC'), D('a', 'Premier spell', 'KeyQ', 'A'), D('e', 'Deuxième spell', 'KeyE', 'E'), D('dash', 'Dash', 'Space', 'ESPACE'), D('ulti', 'Ulti', 'KeyR', 'R'),
];
// Toujours actives en plus, tant que le joueur ne les a pas données à autre chose
const SECOURS = { ArrowUp: 'haut', ArrowDown: 'bas', ArrowLeft: 'gauche', ArrowRight: 'droite', Numpad1: 'potion', Numpad2: 'bombe', Escape: 'pause' };
// Au clavier seul, la main droite tape : J K L M en AZERTY
const MAIN_DROITE = { direct: { code: 'KeyJ', nom: 'J' }, a: { code: 'KeyK', nom: 'K' }, e: { code: 'KeyL', nom: 'L' }, ulti: { code: 'Semicolon', nom: 'M' } };
const NOMS = { Souris0: 'CLIC', Souris1: 'MOLETTE', Souris2: 'CLIC DR.', Souris3: 'SOURIS 4', Souris4: 'SOURIS 5', Space: 'ESPACE', Tab: 'TAB', Enter: 'ENTRÉE', Backspace: 'RETOUR', ShiftLeft: 'MAJ', ShiftRight: 'MAJ DR.', CapsLock: 'VERR.', ArrowUp: 'HAUT', ArrowDown: 'BAS', ArrowLeft: 'GAUCHE', ArrowRight: 'DROITE', Delete: 'SUPPR', Insert: 'INSER', Home: 'DÉBUT', End: 'FIN', PageUp: 'PAGE +', PageDown: 'PAGE -' };
const INTERDITES = /^(Escape|F\d+|Control|Alt|Meta|OS|ContextMenu|PrintScreen|Pause|ScrollLock|NumLock|Unidentified|$)/;

// Deux jeux de touches séparés : avec la souris, et au clavier seul. Changer l'un ne touche pas à l'autre.
const parDefaut = { souris: () => Object.fromEntries(COMMANDES.map((c) => [c.action, { code: c.code, nom: c.nom }])), clavier: () => ({ ...parDefaut.souris(), ...MAIN_DROITE }) };
const jeux = { souris: parDefaut.souris(), clavier: parDefaut.clavier() }; let mode = 'souris';
const lire = (m, lues) => { for (const c of COMMANDES) if (typeof lues?.[c.action]?.code === 'string') jeux[m][c.action] = { code: lues[c.action].code, nom: String(lues[c.action].nom).slice(0, 10) }; };
try { // les deux sont gardés ensemble, pour suivre le compte du joueur
  const lues = JSON.parse(localStorage.getItem('zbam-touches') || '{}'); lire('souris', lues);
  if (lues.clavier) lire('clavier', lues.clavier); // sinon, on reprend les touches de déplacement et d'objets déjà changées avec la souris
  else for (const c of COMMANDES) if (!(c.action in MAIN_DROITE) && !Object.values(MAIN_DROITE).some((t) => t.code === jeux.souris[c.action].code)) jeux.clavier[c.action] = jeux.souris[c.action];
} catch { /* stockage refusé */ }
const garder = () => { try { localStorage.setItem('zbam-touches', JSON.stringify({ ...jeux.souris, clavier: jeux.clavier })); } catch { /* stockage refusé */ } };
const cherche = (m, code) => COMMANDES.find((c) => jeux[m][c.action].code === code)?.action;
/** Choisit le jeu de touches en cours : vrai pour le clavier seul. */
export const toutClavier = (v) => { mode = v ? 'clavier' : 'souris'; };
/** L'attaque ou le spell que cette touche lance au clavier seul, s'il y en a. */
export const mainDroite = (code) => { const a = cherche('clavier', code); return a in MAIN_DROITE ? a : undefined; };

/** Le nom à afficher pour une action, sans danger dans du HTML. */
export const touche = (action) => jeux[mode][action].nom.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/** Au clavier seul, les touches du mode souris marchent encore tant qu'elles ne servent pas à autre chose. */
export const actionDe = (code) => cherche(mode, code) ?? SECOURS[code] ?? cherche('souris', code);
export const permise = (code) => !INTERDITES.test(code);

function nommer(code, cle) {
  if (NOMS[code]) return NOMS[code]; const chiffre = /^(Digit|Numpad)(\d)$/.exec(code); if (chiffre) return (chiffre[1] === 'Numpad' ? 'PAVÉ ' : '') + chiffre[2];
  return (cle && cle.trim() ? cle : code.replace(/^(Key|Numpad)/, '')).toUpperCase().slice(0, 10);
}
/** Donne une touche à une action. Si elle servait déjà ailleurs, les deux actions échangent leurs touches. */
export function associer(action, code, cle) {
  const l = jeux[mode], autre = COMMANDES.find((c) => c.action !== action && l[c.action].code === code);
  if (autre) l[autre.action] = l[action]; l[action] = { code, nom: nommer(code, cle) }; garder();
}
export function reinitialiser() { jeux[mode] = parDefaut[mode](); garder(); }
