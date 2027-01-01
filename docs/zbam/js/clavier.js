// Les menus sans souris : les flèches (ou les touches de déplacement) vont d'un bouton à l'autre, Espace ou Entrée valide, Échap revient en arrière.
import { actionDe } from './touches.js';

const SENS = { haut: [0, -1], bas: [0, 1], gauche: [-1, 0], droite: [1, 0] }, FLECHES = { ArrowUp: 'haut', ArrowDown: 'bas', ArrowLeft: 'gauche', ArrowRight: 'droite' };
const racine = document.documentElement, CARTES = ['choix', 'manche', 'cartesduel'];
// Le bouton sélectionné quand un écran s'ouvre. Ailleurs, c'est le premier bouton jaune.
const DEPART = { choix: '.carte', manche: '.carte', cartesduel: 'button.carte', potes: '[data-salon]', salon: '[data-lancer], [data-pret], [data-lien], [data-bot]', salonheros: '[aria-pressed=true]', finduel: '[data-revanche], [data-ausalon]', finprive: '[data-ausalon]', pause: '[data-reprendre]', mescartes: '[data-reprendre]', grandecarte: '[data-reprendre]', reglages: '[data-bascule]', touches: '[data-touche]', compte: 'input, button', boutique: '[data-cadeau], .article, [data-essai]', rangs: '[data-va]', cartes: '[data-va]' };

export class Clavier {
  /** zone : l'élément qui contient les écrans. seul() dit si le joueur a choisi de jouer sans souris. */
  constructor(zone, seul) {
    Object.assign(this, { zone, seul, ecran: '', ouvert: 0, souvenir: {} });
    const souris = (e) => { if (e.type !== 'mousemove' || e.movementX || e.movementY) racine.classList.remove('clavier'); };
    for (const t of ['mousemove', 'mousedown', 'touchstart']) addEventListener(t, souris, { capture: true, passive: true });
  }
  get actif() { return racine.classList.contains('clavier'); }
  get choisi() { const b = document.activeElement; return b && b !== this.zone && this.zone.contains(b) ? b : null; }
  /** Les boutons et les champs visibles. Un réglage de 0 à 10 ne compte qu'une fois : gauche et droite changent sa valeur. */
  liste() { return [...this.zone.querySelectorAll('button, input')].filter((b) => !b.disabled && !b.dataset.regle?.endsWith('|1') && b.getClientRects().length); }
  viser(b) { racine.classList.add('clavier'); b?.focus({ preventScroll: true }); }
  depart() { return this.zone.querySelector(this.souvenir[this.ecran] ?? DEPART[this.ecran] ?? 'button.eti.jaune') ?? this.zone.querySelector(DEPART[this.ecran] ?? 'button.eti.jaune') ?? this.liste()[0]; }

  /** À appeler juste avant de redessiner un écran : retient le bouton choisi. */
  retenir() {
    const b = this.choisi; if (!b) return null; const r = b.getBoundingClientRect(), a = [...b.attributes].find((x) => x.name.startsWith('data-') || x.name === 'name');
    const cle = a && `[${a.name}="${CSS.escape(a.value)}"]`; if (this.ecran === 'menu' && cle) this.souvenir.menu = cle; return { cle, x: r.x + r.width / 2, y: r.y + r.height / 2 };
  }
  /** À appeler juste après : remet la sélection au même endroit, ou sur le bouton principal d'un nouvel écran. */
  replacer(ecran, garde) {
    const meme = ecran === this.ecran && !CARTES.includes(ecran); this.ecran = ecran; if (!meme) this.ouvert = performance.now();
    if (!this.actif && !this.seul()) return; let b = null;
    if (meme && garde) {
      b = garde.cle && this.zone.querySelector(garde.cle);
      if (!b) { const loin = (x) => { const r = x.getBoundingClientRect(); return Math.hypot(r.x + r.width / 2 - garde.x, r.y + r.height / 2 - garde.y); }; b = this.liste().sort((p, q) => loin(p) - loin(q))[0]; }
    }
    this.viser(b ?? this.depart());
  }
  /** Le bouton le plus proche dans une direction. Être bien en face compte plus qu'être près. */
  voisin(b, [dx, dz]) {
    const a = b.getBoundingClientRect(), ecart = (p0, p1, q0, q1) => Math.max(0, q0 - p1, p0 - q1); let mieux = null, note = Infinity;
    for (const x of this.liste()) {
      if (x === b) continue; const r = x.getBoundingClientRect(), cx = r.x + r.width / 2 - a.x - a.width / 2, cy = r.y + r.height / 2 - a.y - a.height / 2;
      const avance = dx ? cx * dx : cy * dz, seuil = dx ? Math.min(a.width, r.width) : Math.min(a.height, r.height); if (avance < seuil * 0.45) continue;
      const cote = dx ? ecart(a.top, a.bottom, r.top, r.bottom) : ecart(a.left, a.right, r.left, r.right), decale = Math.abs(dx ? cy : cx), n = avance + cote * 2.5 + decale * 0.35;
      if (n < note) { note = n; mieux = x; }
    }
    return mieux;
  }
  /** Une touche pressée hors du combat. Renvoie vrai si elle a servi. */
  touche(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing || !this.zone.querySelector('button')) return false;
    const champ = e.target.closest?.('input'), b = this.choisi, cartes = CARTES.includes(this.ecran), action = actionDe(e.code), sens = FLECHES[e.code] ?? (!champ && SENS[action] ? action : null);
    if (this.ecran === 'killcam' || (this.ecran === 'finarchipel' && this.zone.querySelector('[data-passer]'))) return false;
    if (sens) {
      if (champ && SENS[sens][0]) return false; if (e.repeat && cartes) return true;
      if (!b) { this.viser(this.depart()); return true; } racine.classList.add('clavier');
      if (b.dataset.regle && SENS[sens][0]) { this.zone.querySelector(`[data-regle="${b.dataset.regle.split('|')[0]}|${SENS[sens][0]}"]`)?.click(); return true; }
      const la = b.dataset.regle ? this.zone.querySelector(`[data-regle="${b.dataset.regle.split('|')[0]}|-1"]`) : b; let v = this.voisin(la, SENS[sens]);
      if (!v && cartes && SENS[sens][0] && b.dataset.carte) { const l = [...this.zone.querySelectorAll('.carte')]; v = l[SENS[sens][0] > 0 ? 0 : l.length - 1]; } // après la dernière carte, on revient à la première
      if (v) this.viser(v); return true;
    }
    const entree = e.code === 'Enter' || e.code === 'NumpadEnter';
    if (entree || e.code === 'Space') {
      if (champ) return false; if (e.repeat) return true; // une touche restée enfoncée ne valide rien
      if (performance.now() - this.ouvert < (cartes ? (entree ? 250 : 500) : // en plein combat, Espace sert au dash : une pression juste quand les cartes arrivent ne choisit rien
        ['ko', 'victoire', 'finarchipel', 'finduel', 'finprive'].includes(this.ecran) ? 700 : 0)) return true;
      if (!b) this.viser(this.depart()); else { racine.classList.add('clavier'); b.click(); } return true;
    }
    if (e.code === 'Escape' && !e.repeat && !['pause', 'mescartes', 'grandecarte', 'manche', 'choix', 'cartesduel', 'finarchipel'].includes(this.ecran)) { const r = [...this.zone.querySelectorAll('button[data-va]')].find((x) => /^(RETOUR|MENU|C'EST BON)$/.test(x.textContent.trim())); if (!r) return false; racine.classList.add('clavier'); r.click(); return true; }
    return false;
  }
}
