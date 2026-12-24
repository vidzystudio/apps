// Clavier et souris. On lit la position physique des touches : ZQSD sur un clavier français, WASD ailleurs.
import { Souris } from './souris.js';
import { actionDe, permise } from './touches.js';

const DEPLACEMENTS = { haut: [0, -1], bas: [0, 1], gauche: [-1, 0], droite: [1, 0] };

export class Entrees {
  /** action(nom, code) renvoie vrai si la touche a servi. enJeu() dit si un combat est en cours. menus(e) reçoit les touches hors combat, autre(code) celles du combat qui ne servent à rien. */
  constructor(zone, enJeu, action, viseur, menus, autre) {
    this.libre = new Souris(zone, viseur, enJeu, () => action('pause', 'Escape'));
    this.tenues = new Set(); this.souris = { x: 0, y: 0.3 }; this.ecoute = null;
    const perdu = () => { this.vider(); action('perdu'); };
    addEventListener('keydown', (e) => {
      if (this.ecoute) { e.preventDefault(); if (e.repeat) return; if (e.code === 'Escape') this.repondre(null); else if (permise(e.code)) this.repondre(e.code, e.key); return; }
      if (!enJeu() && menus(e)) { e.preventDefault(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target.closest?.('input') && e.key !== 'Escape')) return; let a = actionDe(e.code);
      if (enJeu()) { if (!a && !e.repeat && autre(e.code)) a = actionDe(e.code); if (!a) return; this.tenues.add(e.code); e.preventDefault(); if (!e.repeat) action(a, e.code); } else if (!e.repeat && action(a, e.code)) e.preventDefault();
    });
    addEventListener('keyup', (e) => this.tenues.delete(e.code));
    addEventListener('blur', perdu); document.addEventListener('visibilitychange', () => { if (document.hidden) perdu(); });
    // Au-dessus des boutons de l'interface, la visée reste où elle était
    addEventListener('mousemove', (e) => { const l = this.libre; if (!this.clic && (l.prise ? l.dessous('#jeu .bouton') : e.target.closest?.('#jeu .bouton'))) return; this.souris.x = (l.x / innerWidth) * 2 - 1; this.souris.y = 1 - (l.y / innerHeight) * 2; });
    addEventListener('mousedown', (e) => {
      const code = 'Souris' + e.button;
      if (this.ecoute) { const b = e.target.closest('button'); if (e.button || b === this.ecoute.bouton) { e.preventDefault(); this.avaler = !e.button; this.repondre(code); } else this.repondre(null); return; }
      const tuile = e.button || !e.isTrusted ? null : this.libre.dessous('#jeu .bouton'); if (tuile) { tuile.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true })); return; }
      if (e.target !== zone || !enJeu()) return; const a = actionDe(code); if (!a) return; e.preventDefault(); this.tenues.add(code); action(a, code);
    });
    addEventListener('mouseup', (e) => { this.tenues.delete('Souris' + e.button); if (e.button > 2) e.preventDefault(); });
    // Le clic qui vient de servir de touche ne doit pas aussi appuyer sur le bouton
    addEventListener('click', (e) => { if (this.avaler) { this.avaler = false; e.stopPropagation(); e.preventDefault(); } }, true);
    addEventListener('contextmenu', (e) => { if (!e.target.closest?.('input, .code')) e.preventDefault(); });
  }
  /** Attend la prochaine touche ou le prochain bouton de souris. */
  ecouter(bouton, suite) { this.ecoute = { bouton, suite }; }
  repondre(code, cle) { const { suite } = this.ecoute; this.ecoute = null; suite(code, cle); }
  vider() { this.tenues.clear(); }
  /** Vrai tant que la touche pour taper est enfoncée. */
  get clic() { for (const c of this.tenues) if (actionDe(c) === 'direct') return true; return false; }
  direction() {
    let x = 0, z = 0; for (const c of this.tenues) { const d = DEPLACEMENTS[actionDe(c)]; if (d) { x += d[0]; z += d[1]; } }
    x = Math.sign(x); z = Math.sign(z); const l = Math.hypot(x, z) || 1; return { x: x / l, z: z / l };
  }
}
