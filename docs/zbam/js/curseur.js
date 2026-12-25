// Curseurs du jeu, dessinés à la taille choisie : un viseur en combat, une grosse flèche autocollant dans les menus.
const N = '%230c1c30', J = '%23ffd21f';
const url = (t, x, y, dessin) => `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${t}' height='${t}' viewBox='0 0 64 64' fill='none' stroke-linecap='round' stroke-linejoin='round'%3E${dessin.replace(/</g, '%3C').replace(/>/g, '%3E')}%3C/svg%3E") ${Math.round((x * t) / 64)} ${Math.round((y * t) / 64)}`;
const VISEUR = "<circle cx='32' cy='32' r='17'/><path d='M32 6v13M32 45v13M6 32h13M45 32h13'/>", FLECHE = "M10 7L52 30 34 35 26 53Z";
const viseur = [['white', 15], [N, 11], [J, 5.5]].map(([c, l]) => `<g stroke='${c}' stroke-width='${l}'>${VISEUR}</g>`).join('') + `<circle cx='32' cy='32' r='5' fill='%23ff2d55' stroke='white' stroke-width='2.5'/>`;
const fleche = (c) => `<path d='${FLECHE}' stroke='white' stroke-width='13'/><path d='${FLECHE}' stroke='${N}' stroke-width='8' fill='${c}'/>`;

/** taille va de 0 à 10, comme les autres réglages. */
export function curseurs(taille) {
  const s = document.documentElement.style, t = 36 + taille * 6;
  s.setProperty('--viseur', url(t, 32, 32, viseur)); s.setProperty('--viseur-image', url(t, 32, 32, viseur).replace(/\) [\d ]+$/, ')')); s.setProperty('--viseur-taille', t + 'px'); const m = Math.round(t * 0.95); s.setProperty('--fleche', url(m, 10, 7, fleche('white'))); s.setProperty('--fleche-image', url(m, 10, 7, fleche('white')).replace(/\) [\d ]+$/, ')')); s.setProperty('--doigt', url(m, 10, 7, fleche(J)));
}
