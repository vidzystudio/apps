// Les boutons des manettes, dessinés comme sur celle du joueur : Xbox, PlayStation ou Switch. Un code « Pad3 » désigne une place sur la manette, pas une lettre.
const FAMILLES = {
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'VUE', 'MENU', 'L3', 'R3'],
  ps: ['CROIX', 'ROND', 'CARRÉ', 'TRIANGLE', 'L1', 'R1', 'L2', 'R2', 'CREATE', 'OPTIONS', 'L3', 'R3'],
  switch: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', 'MOINS', 'PLUS', 'STICK G', 'STICK D'],
};
const CROIX = ['HAUT', 'BAS', 'GAUCHE', 'DROITE'], CENTRE = { 16: 'LOGO', 17: 'PAVÉ' };
const FORMES = ['<path d="M5 5l14 14M19 5L5 19"/>', '<circle cx="12" cy="12" r="8"/>', '<path d="M4.5 4.5h15v15h-15z"/>', '<path d="M12 3.5l9 16H3z"/>'];
const TOURNE = [0, 180, -90, 90];
let famille = 'xbox';

/** De quelle famille est cette manette, d'après le nom donné par le navigateur. */
export const familleDe = (id) => (/xbox|xinput|045e/i.test(id) ? 'xbox' : /054c|54c-|playstation|dualsense|dualshock|ps[345]\b|wireless controller/i.test(id) ? 'ps' : /057e|57e-|nintendo|switch|joy-?con|pro controller/i.test(id) ? 'switch' : 'xbox');
const numero = (code) => +code.slice(3);
/** Le nom d'un bouton en toutes lettres. */
export const nomBouton = (code) => { const n = numero(code); return FAMILLES[famille][n] ?? CROIX[n - 12] ?? CENTRE[n] ?? `BOUTON ${n + 1}`; };
function dessin(code) {
  const n = numero(code); if (n >= 12 && n < 16) return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 2h7v6.500h6.500v7h-6.500V22h-7v-6.500H2v-7h6.500z" fill="#8fa3bd"/><path d="M12 1l5 7.500H7z" fill="#ffd21f" transform="rotate(${TOURNE[n - 12]} 12 12)"/></svg>`;
  if (n < 4 && famille === 'ps') return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.400" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${FORMES[n]}</svg>`;
  return nomBouton(code);
}
/** Le bouton dessiné, à mettre dans une page. Il se redessine tout seul si on change de manette. */
export const glyphe = (code) => { const n = numero(code); return `<span class="pad ${n < 4 ? 'rond' : n > 11 && n < 16 ? 'fleche' : ''}" data-pad="${code}" data-famille="${famille}" role="img" aria-label="${nomBouton(code)}">${dessin(code)}</span>`; };
export function changerFamille(f) { if (f === famille) return; famille = f; for (const e of document.querySelectorAll('[data-pad]')) e.outerHTML = glyphe(e.dataset.pad); }
/** Une aide affichée dans un écran : la touche du clavier, ou le bouton quand on joue à la manette (voir .manette dans style.css). */
export const aide = (clavier, code) => `<kbd class="au-clavier">${clavier}</kbd><span class="a-la-manette">${glyphe(code)}</span>`;
