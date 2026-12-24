// Sensibilité de la souris. Le navigateur ne laisse pas changer la vitesse du vrai curseur : dès que le réglage
// n'est pas au milieu, le jeu capture la souris pendant le combat et déplace son propre viseur.
export const vitesse = (n) => (n <= 5 ? 0.3 + n * 0.14 : 1 + (n - 5) * 0.3); // de x 0,3 à x 2,5, et x 1 au milieu
const borne = (v, m) => Math.max(0, Math.min(m - 1, v));

export class Souris {
  /** zone : l'élément du combat. enJeu() dit si un combat est en cours. lachee() est appelée quand le joueur libère la souris avec Échap. */
  constructor(zone, viseur, enJeu, lachee) {
    Object.assign(this, { zone, viseur, enJeu, x: innerWidth / 2, y: innerHeight / 2, facteur: 1, voulue: false });
    addEventListener('mousemove', (e) => {
      if (this.prise) { this.x = borne(this.x + e.movementX * this.facteur, innerWidth); this.y = borne(this.y + e.movementY * this.facteur, innerHeight); this.placer(); } else { this.x = e.clientX; this.y = e.clientY; }
    }, true);
    for (const t of ['mousedown', 'keydown']) addEventListener(t, (e) => { if (e.code !== 'Escape') this.prendre(); }, true); // le navigateur demande un geste du joueur
    document.addEventListener('pointerlockchange', () => { viseur.hidden = !this.prise; this.placer(); if (this.prise && !this.enJeu()) this.lacher(); else if (!this.prise && this.voulue) { this.voulue = false; if (enJeu()) lachee(); } });
  }
  get prise() { return document.pointerLockElement === this.zone; }
  regler(n) { this.facteur = vitesse(n); }
  /** Capture la souris si le réglage le demande. Si le navigateur refuse, le curseur normal continue de marcher. */
  prendre() {
    if (this.facteur === 1 || this.prise || !this.enJeu() || !this.zone.requestPointerLock) return;
    this.voulue = true; try { this.zone.requestPointerLock()?.catch?.(() => { this.voulue = false; }); } catch { this.voulue = false; }
  }
  lacher() { this.voulue = false; if (this.prise) document.exitPointerLock(); }
  /** L'élément de l'interface sous le viseur, quand la souris est capturée. */
  dessous(selecteur) { return this.prise ? document.elementsFromPoint(this.x, this.y).map((x) => x.closest(selecteur)).find(Boolean) ?? null : null; }
  placer() { this.viseur.style.transform = `translate(${this.x}px,${this.y}px) translate(-50%,-50%)`; }
}
