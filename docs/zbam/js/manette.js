// Jouer à la manette sur ordinateur. Stick gauche pour bouger, stick droit pour viser. Dans les menus, elle passe par les mêmes chemins que le clavier.
import { changerFamille, familleDe } from './boutons.js';

const ZONE = 0.24, FRANC = 0.55, racine = document.documentElement; // zone morte des sticks, et poussée franche pour les menus
const FLECHES = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
const lues = () => { try { return [...navigator.getGamepads()].filter((p) => p?.connected && p.buttons.length > 3); } catch { return []; } }; // refusé dans certaines pages intégrées
const appuye = (b) => b.pressed || b.value > 0.4; // les gâchettes ne disent pas toujours « appuyé »

export class Manette {
  /** o : change(active) quand on prend ou lâche la manette, appui(code) à chaque bouton, fleche(code, repete) dans les menus, enJeu(), branchee(pad), perdue(enMain), geste() au moindre appui. */
  constructor(o) {
    Object.assign(this, o); this.active = false; this.pad = null; this.etats = new Map(); this.bas = new Set(); this.vue = -1e9; this.sens = null; this.tSens = 0;
    // Toucher le clavier ou la souris rend la main tout de suite. Une souris qui tremble sur la table ne compte pas.
    const rendre = (e) => { if (!this.active || (e.type === 'mousemove' && (Math.abs(e.movementX) + Math.abs(e.movementY) < 4 || performance.now() - this.vue < 400))) return; this.basculer(false); };
    for (const t of ['keydown', 'mousedown', 'mousemove', 'wheel']) addEventListener(t, (e) => { if (e.isTrusted) rendre(e); }, { capture: true, passive: true });
    addEventListener('gamepadconnected', (e) => this.branchee(e.gamepad));
    addEventListener('gamepaddisconnected', (e) => { this.etats.delete(e.gamepad.index); if (this.pad?.index !== e.gamepad.index) return; const enMain = this.active; this.pad = null; this.bas.clear(); this.basculer(false); this.perdue(enMain); });
  }
  basculer(v) { if (v === this.active) return; this.active = v; this.bas.clear(); this.sens = null; racine.classList.toggle('manette', v); this.change(v); }
  /** À appeler à chaque image, même dans les menus. */
  lire(maintenant = performance.now()) {
    if (!document.hasFocus()) { this.bas.clear(); return; } // on joue ailleurs avec la même manette
    for (const p of lues()) {
      const avant = this.etats.get(p.index), etat = p.buttons.map(appuye); this.etats.set(p.index, etat); if (!avant) continue; // un bouton déjà enfoncé quand elle apparaît ne lance rien
      const neufs = etat.flatMap((v, i) => (v && !avant[i] ? [i] : [])), pousse = Math.max(...p.axes.slice(0, 4).map(Math.abs)) > FRANC;
      if (neufs.length || pousse) { this.vue = maintenant; if (this.pad?.index !== p.index || !this.active) { this.pad = p; changerFamille(familleDe(p.id)); this.basculer(true); } }
      if (this.pad?.index !== p.index) continue; this.pad = p; if (!this.active) continue;
      this.bas = new Set(etat.flatMap((v, i) => (v ? ['Pad' + i] : []))); if (neufs.length) this.geste();
      for (const i of neufs) if (this.enJeu() || i < 12 || i > 15) this.appui('Pad' + i); else if (this.capte?.()) this.appui('Pad' + i);
      if (!this.enJeu()) this.naviguer(p, etat, maintenant); else this.sens = 'jeu'; // le stick encore poussé quand un écran s'ouvre ne bouge pas la sélection
    }
  }
  /** Dans les menus : le stick ou la croix, avec répétition si on reste appuyé. */
  naviguer(p, etat, t) {
    const [x, y] = p.axes; let i = [12, 13, 14, 15].findIndex((b) => etat[b]);
    if (i < 0 && Math.max(Math.abs(x), Math.abs(y)) > FRANC) i = Math.abs(x) > Math.abs(y) ? (x < 0 ? 2 : 3) : y < 0 ? 0 : 1;
    if (i < 0) { this.sens = null; return; } if (this.sens === 'jeu') return;
    if (this.sens !== i) { this.sens = i; this.tSens = t + 380; this.fleche(FLECHES[i], false); } else if (t > this.tSens) { this.tSens = t + 110; this.fleche(FLECHES[i], true); }
  }
  stick(i) { const a = this.pad?.axes ?? [], x = a[i] ?? 0, z = a[i + 1] ?? 0, l = Math.hypot(x, z); return l < ZONE ? null : { x: x / l, z: z / l, force: Math.min(1, (l - ZONE) / (0.95 - ZONE)) }; }
  /** Le déplacement voulu, comme au clavier : on avance ou on est arrêté. */
  direction() { const s = this.active && this.stick(0); return s ? { x: s.x, z: s.z } : { x: 0, z: 0 }; }
  /** Là où pointe le stick droit, ou rien s'il est au repos. */
  vise() { return this.active ? this.stick(2) : null; }
  tenu(code) { return this.active && this.bas.has(code); }
  vibrer(fort, faible, duree) { if (!this.active || !this.vibre()) return; try { this.pad?.vibrationActuator?.playEffect?.('dual-rumble', { duration: duree, strongMagnitude: fort, weakMagnitude: faible })?.catch?.(() => {}); } catch { /* pas de moteur */ } }
  /** Fait sentir les coups reçus et les K.-O. dans les mains. */
  ressentir(f) {
    const a = this.senti; this.senti = { f, vie: f.vie, kos: f.kos, vivant: f.vivant, action: f.action }; if (!a || a.f !== f) return;
    if (a.vivant && !f.vivant) this.vibrer(1, 1, 500); else if (f.kos > a.kos) this.vibrer(0.7, 0.9, 240); else if (f.vie < a.vie - 1) this.vibrer(Math.min(1, 0.25 + (a.vie - f.vie) / 45), 0.4, 150); else if (f.action === 'ulti' && a.action !== 'ulti') this.vibrer(0.6, 0.8, 260);
  }
}
