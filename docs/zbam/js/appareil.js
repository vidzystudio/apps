// Sur quel appareil on joue. TEL : un écran tactile sans souris (téléphone ou tablette). Tout ce qui est propre au téléphone passe par là, l'ordinateur ne change pas.
const veut = (q) => matchMedia(q).matches;
export const TEL = (veut('(pointer:coarse)') && veut('(hover:none)')) || (navigator.maxTouchPoints > 1 && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent));
/** L'iPhone ne sait pas mettre une page en plein écran : il faut l'ajouter à l'écran d'accueil. */
export const PLEIN = !!document.documentElement.requestFullscreen;
/** Vrai si le jeu est ouvert depuis l'écran d'accueil. */
export const INSTALLE = veut('(display-mode:standalone)') || veut('(display-mode:fullscreen)') || navigator.standalone === true;

if (TEL) {
  document.documentElement.classList.add('tel');
  document.querySelector('meta[name=viewport]').content = 'width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover';
  const tete = (genre, o) => document.head.append(Object.assign(document.createElement(genre), o));
  tete('link', { rel: 'stylesheet', href: 'tel.css' }); tete('link', { rel: 'manifest', href: 'zbam.webmanifest' }); tete('link', { rel: 'apple-touch-icon', href: 'images/icone-tel.png' });
  for (const [name, content] of [['apple-mobile-web-app-capable', 'yes'], ['mobile-web-app-capable', 'yes'], ['apple-mobile-web-app-status-bar-style', 'black-translucent'], ['apple-mobile-web-app-title', 'Zbam'], ['theme-color', '#0c1c30']]) tete('meta', { name, content });
  const debout = panneau(); document.body ? document.body.append(debout) : addEventListener('DOMContentLoaded', () => document.body.append(debout));
  for (const t of ['gesturestart', 'dblclick']) document.addEventListener(t, (e) => e.preventDefault(), { passive: false }); // ni zoom à deux doigts, ni zoom au double appui
}

/** Le jeu se joue couché : ce panneau le dit quand le téléphone est debout (voir tel.css). */
function panneau() { return Object.assign(document.createElement('div'), { id: 'tourne', innerHTML: '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="17" y="5" width="30" height="54" rx="6" fill="#fff"/><rect x="21" y="12" width="22" height="38" fill="#ffd21f"/></svg><span class="eti jaune">TOURNE TON TÉLÉPHONE</span>' }); }
/** Plein écran et paysage, quand le téléphone sait le faire. À appeler depuis un appui du joueur. */
export function grandEcran() {
  if (!TEL || !PLEIN || INSTALLE || document.fullscreenElement) return;
  document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
}
