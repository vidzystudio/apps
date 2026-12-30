// L'aperçu des réglages : à droite de l'écran, on voit tout de suite ce que change le réglage choisi.
import { ICONES } from './icones.js';
import { NIVEAUX } from './reglages.js';
import { EMPLACEMENTS, HEROS, SORTS } from './sorts.js';
import { vitesse } from './souris.js';
import { sons } from './sons.js';

const N = '#0c1c30', L = 660, H = 430;
const TEXTES = {
  auto: (v) => (v ? 'Tu joues d\'une main : ton héros vise et tape tout seul les ennemis, les coffres et les caisses.' : 'Tu vises avec la souris : tes coups partent vers le viseur.'), plein: (v) => (v ? 'Le jeu prend tout l\'écran.' : 'Le jeu reste dans la fenêtre du navigateur.'), beau: (v) => (v ? 'Halos, couleurs riches et ombres douces.' : 'Plus simple, pour un ordinateur qui rame.'),
  musique: (v) => (v ? 'Écoute : la musique suit le réglage.' : 'Musique coupée.'), effets: (v) => (v ? 'Un coup part à chaque changement.' : 'Effets coupés.'), secousses: (v) => (v ? 'L\'image tremble à chaque gros coup.' : 'L\'image ne bouge jamais.'), taille: () => 'Les spells, la carte et les textes pendant le combat.',
  vibre: (v) => (v ? 'La manette tremble quand tu prends un coup et à chaque K.-O.' : 'La manette ne bouge jamais.'), assiste: (v) => (v ? 'Stick droit au repos : ton héros vise tout seul l\'ennemi le plus proche. À toi de taper.' : 'Tu vises toujours toi-même avec le stick droit.'),
  sensi: () => 'Pour le même geste de la main, voilà le chemin que fait ton viseur. Essaie dans le cadre.', curseur: () => 'La taille de ton viseur et de la flèche.', recul: () => 'Ce que tu vois autour de toi. La molette le règle aussi en jeu.', niveau: (v) => ['Ils visent mal et tapent doucement.', 'Ils se défendent bien, sans te punir.', 'Ils esquivent, visent juste et tapent fort.'][v],
  nombres: (v) => (v ? 'Les dégâts s\'affichent à chaque coup.' : 'Aucun chiffre à l\'écran.'), noms: (v) => (v ? 'Le nom de chacun est au-dessus de sa barre de vie.' : 'Seules les barres de vie restent.'), killcam: (v) => (v ? 'À la fin, on revoit ta meilleure action, ou comment tu es mort.' : 'On passe direct à l\'écran de fin.'),
};
const fond = (o) => `<img src="images/apercu${o.beau ? '' : '-leger'}.webp" alt="">`, viseur = '<b class="viseur"></b>';
const barre = (n, hero = HEROS[5]) => `<div class="ap-vie" style="left:60.5%;top:9%">${n ? `<span>${hero.s}</span>` : ''}<i></i></div>`;
/** Une petite interface de combat, à l'échelle du cadre. */
function interfaceMini(e) { const h = HEROS[e.hero], s = SORTS[h.id], k = (0.75 + e.options.taille * 0.05) * 0.43; return `<div class="ap-ui" style="--e:${k}"><div class="ap-carte"></div><div class="ap-plaque">12 EN VIE</div><div class="ap-spells">${EMPLACEMENTS.map((x) => `<div class="${x === 'ulti' ? 'ulti' : ''}">${ICONES[s[x].icone](x === 'ulti' ? N : h.c, x === 'ulti' ? '#fff' : h.d)}</div>`).join('')}</div></div>`; }

const SCENES = {
  auto: (e) => `${fond(e.options)}${barre(true)}${e.options.auto ? `<b class="viseur ap-colle"></b><div class="ap-touches"><kbd>A</kbd><kbd>E</kbd><kbd>R</kbd></div>` : '<b class="viseur ap-promene"></b>'}<svg class="ap-trait ${e.options.auto ? 'fixe' : ''}" viewBox="0 0 660 430"><path d="M296 250L446 206"/></svg>`,
  plein: () => { const v = !!document.fullscreenElement; return `<div class="ap-ecran ${v ? 'plein' : ''}"><div><u></u><img src="images/apercu.webp" alt=""></div></div>`; },
  beau: (e) => `${fond(e.options)}<div class="ap-duo"><img src="images/apercu${e.options.beau ? '-leger' : ''}.webp" alt=""><span>${e.options.beau ? 'LÉGERS' : 'BEAUX'}</span></div>`,
  musique: (e) => egaliseur(e.options.musique, '#ffd21f'), effets: (e) => egaliseur(e.options.effets, '#ff5fb0'),
  secousses: (e) => `<div class="ap-secoue" data-s="${e.options.secousses}">${fond(e.options)}</div><div class="ap-choc"></div>`,
  taille: (e) => fond(e.options) + interfaceMini(e),
  sensi: (e) => { const k = vitesse(e.options.sensi), d = Math.min(560, 200 * k); return `<div class="ap-sensi"><p>TA MAIN</p><div class="ap-piste"><u style="width:200px"></u><b class="main" style="--d:200px"></b></div><p>TON VISEUR</p><div class="ap-piste"><u style="width:${d}px"></u><b class="viseur" style="--d:${d}px"></b></div><em>x ${String(Math.round(k * 10) / 10).replace('.', ',')}</em></div><b class="viseur ap-essai" hidden></b>`; },
  vibre: (e) => `${fond(e.options)}<svg class="ap-pad ${e.options.vibre ? 'tremble' : ''}" viewBox="0 0 200 130" aria-hidden="true"><path d="M52 14h96c26 0 38 28 44 62 6 32-20 50-40 24l-10-14H58l-10 14C28 126 2 108 8 76 14 42 26 14 52 14z" fill="#fff" stroke="#0c1c30" stroke-width="8"/><g fill="#0c1c30"><circle cx="58" cy="46" r="13"/><circle cx="122" cy="66" r="13"/></g><circle cx="150" cy="32" r="7" fill="#ffd21f"/><circle cx="150" cy="58" r="7" fill="#2ee6a0"/><circle cx="137" cy="45" r="7" fill="#39a9ff"/><circle cx="163" cy="45" r="7" fill="#ff4d6d"/></svg>`,
  assiste: (e) => `${fond(e.options)}${barre(true)}<b class="viseur ${e.options.assiste ? 'ap-colle' : 'ap-promene'}"></b>`,
  curseur: (e) => `${fond(e.options)}${barre(true)}<b class="viseur" style="left:62%;top:46%;translate:-50% -50%"></b><b class="fleche"></b>`,
  recul: (e) => `<div class="ap-zoom" style="scale:${1.45 / (0.75 + e.options.recul * 0.05)}">${fond(e.options)}</div>`,
  niveau: (e) => { const v = NIVEAUX[e.options.niveau], l = [['Dégâts', v.degats / 0.85], ['Précision', 1 - v.erreur / 0.4], ['Réflexes', 1 - v.reaction / 0.55]]; return `${fond(e.options)}<div class="ap-niveau">${l.map(([n, k]) => `<div><span>${n}</span><i><u style="width:${k * 100}%"></u></i></div>`).join('')}</div>`; },
  nombres: (e) => `${fond(e.options)}${barre(e.options.noms)}${e.options.nombres ? '<b class="ap-chiffre">24</b><b class="ap-chiffre deux">38</b>' : ''}`,
  noms: (e) => fond(e.options) + barre(e.options.noms),
  killcam: (e) => `<div class="${e.options.killcam ? 'ap-ralenti' : ''}">${fond(e.options)}</div>${e.options.killcam ? '<div class="ap-bande"></div><div class="ap-bande bas"></div><div class="eti ap-kc" style="font-size:26px"><i class="rec"></i>KILL CAM</div>' : '<div class="eti ap-kc jaune" style="font-size:44px">VICTOIRE</div>'}`,
};
const egaliseur = (v, c) => `<div class="ap-egal" style="--c:${c}">${Array.from({ length: 15 }, (_, i) => `<i style="--h:${v * (0.45 + 0.55 * Math.abs(Math.sin(i * 1.7 + 1)))}%;--i:${(i * 7) % 11}"></i>`).join('')}</div>`;

/** Le contenu du cadre. k : le réglage dont on parle, n : son nom. */
export function apercu(e, k, n) { const v = k === 'plein' ? !!document.fullscreenElement : e.options[k]; return `<div class="cadre" data-scene="${k}">${SCENES[k](e)}</div><div class="ap-texte"><div class="eti jaune" style="font-size:32px;--t:-2deg">${n}</div><p>${TEXTES[k](v)}</p></div>`; }

/** Ce que le CSS ne sait pas faire : la secousse comme en jeu, le cadre d'essai de la souris et le son d'un coup. */
export function animer(zone, e, change) {
  const c = zone.querySelector('.cadre'), k = c?.dataset.scene; if (!c) return; if (k === 'effets' && change && e.options.effets) { sons.lourd(1); sons.tape(0.8); }
  if (k === 'secousses') { const b = c.firstElementChild, s = +b.dataset.s, choc = c.lastElementChild; let fort = 0, avant = performance.now(), attente = 0.25; const pas = (t) => { if (!c.isConnected) return; const dt = Math.min(0.05, (t - avant) / 1000); avant = t; if ((attente -= dt) <= 0) { attente = 1.7; fort = 1; choc.animate([{ opacity: 1, scale: 0.2 }, { opacity: 0, scale: 1.5 }], 420); } fort = Math.max(0, fort - dt * 1.9); const f = fort * fort * s * 2.6; b.style.transform = `translate(${Math.sin(t * 0.047) * f}px,${Math.sin(t * 0.061) * f}px)`; requestAnimationFrame(pas); }; requestAnimationFrame(pas); }
  if (k === 'sensi') { const v = c.lastElementChild, p = { x: L / 2, y: H / 2 }, f = vitesse(e.options.sensi); c.onmouseenter = () => { v.hidden = false; c.classList.add('essai'); }; c.onmouseleave = () => { v.hidden = true; c.classList.remove('essai'); }; c.onmousemove = (x) => { const z = c.getBoundingClientRect().width / L; p.x = Math.max(0, Math.min(L, p.x + (x.movementX / z) * f)); p.y = Math.max(0, Math.min(H, p.y + (x.movementY / z) * f)); v.style.left = p.x + 'px'; v.style.top = p.y + 'px'; }; }
}
