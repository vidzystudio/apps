// Les touches du jeu, modifiables dans les réglages. On retient la position physique (code) et le nom affiché de chaque touche.
const D = (action, texte, code, nom) => ({ action, texte, code, nom });
export const COMMANDES = [
  D('haut', 'Monter', 'KeyW', 'Z'), D('bas', 'Descendre', 'KeyS', 'S'), D('gauche', 'Aller à gauche', 'KeyA', 'Q'), D('droite', 'Aller à droite', 'KeyD', 'D'),
  D('potion', 'Boire une potion', 'Digit1', '1'), D('bombe', 'Lancer une bombe', 'Digit2', '2'), D('cartes', 'Voir mes cartes', 'Tab', 'TAB'), D('pause', 'Pause', 'KeyP', 'P'),
  D('direct', 'Taper', 'Souris0', 'CLIC'), D('a', 'Premier spell', 'KeyQ', 'A'), D('e', 'Deuxième spell', 'KeyE', 'E'), D('dash', 'Dash', 'Space', 'ESPACE'), D('ulti', 'Ulti', 'KeyR', 'R'),
];
// Toujours actives en plus, tant que le joueur ne les a pas données à autre chose
const SECOURS = { ArrowUp: 'haut', ArrowDown: 'bas', ArrowLeft: 'gauche', ArrowRight: 'droite', Numpad1: 'potion', Numpad2: 'bombe', Escape: 'pause' };
// En visée automatique, la main droite tape au clavier : J K L M en AZERTY
const MAIN_DROITE = { KeyJ: ['direct', 'J'], KeyK: ['a', 'K'], KeyL: ['e', 'L'], Semicolon: ['ulti', 'M'] };
let clavier = false;
export const toutClavier = (v) => { clavier = v; };
/** L'action de la main droite pour une touche qui ne sert encore à rien. */
export const mainDroite = (code) => MAIN_DROITE[code]?.[0];
const NOMS = { Souris0: 'CLIC', Souris1: 'MOLETTE', Souris2: 'CLIC DR.', Souris3: 'SOURIS 4', Souris4: 'SOURIS 5', Space: 'ESPACE', Tab: 'TAB', Enter: 'ENTRÉE', Backspace: 'RETOUR', ShiftLeft: 'MAJ', ShiftRight: 'MAJ DR.', CapsLock: 'VERR.', ArrowUp: 'HAUT', ArrowDown: 'BAS', ArrowLeft: 'GAUCHE', ArrowRight: 'DROITE', Delete: 'SUPPR', Insert: 'INSER', Home: 'DÉBUT', End: 'FIN', PageUp: 'PAGE +', PageDown: 'PAGE -' };
const INTERDITES = /^(Escape|F\d+|Control|Alt|Meta|OS|ContextMenu|PrintScreen|Pause|ScrollLock|NumLock|Unidentified|$)/;

const parDefaut = () => Object.fromEntries(COMMANDES.map((c) => [c.action, { code: c.code, nom: c.nom }]));
let actuelles = parDefaut();
try { const lues = JSON.parse(localStorage.getItem('zbam-touches') || '{}'); for (const c of COMMANDES) if (typeof lues[c.action]?.code === 'string') actuelles[c.action] = { code: lues[c.action].code, nom: String(lues[c.action].nom).slice(0, 10) }; } catch { /* stockage refusé */ }
const garder = () => { try { localStorage.setItem('zbam-touches', JSON.stringify(actuelles)); } catch { /* stockage refusé */ } };

/** Le nom à afficher pour une action, sans danger dans du HTML. */
export const touche = (action) => actuelles[action].nom.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/** La touche à montrer en combat : celle de la main droite en visée automatique, si elle est libre. */
export const toucheJeu = (action) => { const m = clavier && Object.entries(MAIN_DROITE).find(([code, [a]]) => a === action && actionDe(code) === a); return m ? m[1][1] : touche(action); };
export const actionDe = (code) => COMMANDES.find((c) => actuelles[c.action].code === code)?.action ?? SECOURS[code] ?? (clavier ? MAIN_DROITE[code]?.[0] : undefined);
export const permise = (code) => !INTERDITES.test(code);

function nommer(code, cle) {
  if (NOMS[code]) return NOMS[code]; const chiffre = /^(Digit|Numpad)(\d)$/.exec(code); if (chiffre) return (chiffre[1] === 'Numpad' ? 'PAVÉ ' : '') + chiffre[2];
  return (cle && cle.trim() ? cle : code.replace(/^(Key|Numpad)/, '')).toUpperCase().slice(0, 10);
}
/** Donne une touche à une action. Si elle servait déjà ailleurs, les deux actions échangent leurs touches. */
export function associer(action, code, cle) {
  const autre = COMMANDES.find((c) => c.action !== action && actuelles[c.action].code === code);
  if (autre) actuelles[autre.action] = actuelles[action]; actuelles[action] = { code, nom: nommer(code, cle) }; garder();
}
export function reinitialiser() { actuelles = parDefaut(); garder(); }
