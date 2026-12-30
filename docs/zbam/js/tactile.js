// Jouer au doigt : un joystick sous le pouce gauche, les spells sous le pouce droit. Un appui lance le spell sur l'ennemi le plus proche, un appui glissé choisit la direction.
import * as THREE from './lib/three.module.js';

const $ = (i) => document.getElementById(i), DIRECTS = ['dash', 'potion'], RAYON = 46, SEUIL = 14, COURSE = 64; // en pixels : rayon du joystick, glissé qui compte comme une visée, glissé pour viser au plus loin
const portees = new WeakMap();
/** Jusqu'où va un spell, d'après ce que les bots savent de lui. */
export function portee(f, a) {
  if (a === 'bombe') return 10; const s = f.sorts[a]; if (!s?.ia) return 9;
  if (!portees.has(s)) { let m = 3; for (let d = 1; d <= 16; d += 0.5) if (s.ia(d)) m = d; portees.set(s, m); } return portees.get(s);
}

/** La visée, dessinée au sol : une bande jusqu'à la portée du spell et un rond là où il tombe. */
export function traitAuSol(scene) {
  const peau = (opacity) => new THREE.MeshBasicMaterial({ color: 0xffe45c, transparent: true, opacity, depthWrite: false, depthTest: false, fog: false, side: THREE.DoubleSide }), plat = (g) => g.rotateX(-Math.PI / 2);
  const trait = new THREE.Group(), bande = new THREE.Mesh(plat(new THREE.PlaneGeometry(1, 1)).translate(0, 0, 0.5), peau(0.34)), rond = new THREE.Mesh(plat(new THREE.RingGeometry(0.72, 1, 40)), peau(0.9)); trait.add(bande, rond); trait.visible = false; for (const x of trait.children) { x.renderOrder = 6; x.frustumCulled = false; } scene.add(trait); return { trait, bande, rond };
}

export class Tactile {
  /** o : enJeu() dit si un combat est en cours, lancer(a) lance un spell ou un objet, ouvrir(a) ouvre la pause, la carte ou les cartes. */
  constructor(scene, o) {
    Object.assign(this, o); this.doigts = new Map(); this.garde = null; this.pris = -1e9;
    const m = this.manche = document.createElement('div'); m.id = 'manche'; m.innerHTML = '<i></i>'; $('jeu').append(m);
    const p = document.createElement('div'); p.id = 't-pause'; p.className = 'bouton'; p.dataset.t = 'pause'; p.setAttribute('role', 'button'); p.setAttribute('aria-label', 'Pause'); p.innerHTML = '<div class="tuile"><svg viewBox="0 0 64 64"><path d="M16 10h12v44H16zM36 10h12v44H36z" fill="#fff"/></svg></div>'; $('jeu').append(p);
    Object.assign(this, traitAuSol(scene));
    // En combat, on garde les doigts pour nous : pas de clic imité, pas de défilement, pas de loupe
    document.addEventListener('touchstart', (e) => { if (this.enJeu() || performance.now() - this.pris < 120) e.preventDefault(); }, { passive: false }); /* pris : l'heure du dernier appui en combat. S'il vient d'ouvrir un écran, il ne doit pas cliquer dedans */ document.addEventListener('touchmove', (e) => { if (this.enJeu()) e.preventDefault(); }, { passive: false });
    addEventListener('pointerdown', (e) => this.poser(e)); addEventListener('pointermove', (e) => this.bouger(e)); addEventListener('pointerup', (e) => this.lever(e, true)); addEventListener('pointercancel', (e) => this.lever(e, false));
  }
  poser(e) {
    if (!this.enJeu() || e.pointerType === 'mouse') return; this.pris = performance.now(); const b = e.target.closest?.('#jeu .bouton'), a = b?.dataset.a, d = { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, b, a, loin: false }; if (e.target.releasePointerCapture && e.target.hasPointerCapture?.(e.pointerId)) e.target.releasePointerCapture(e.pointerId);
    if (b) { b.classList.remove('appui'); void b.offsetWidth; b.classList.add('appui'); if (b.dataset.t || a === 'cartes' || a === 'carte') return this.ouvrir(b.dataset.t ?? a); if (DIRECTS.includes(a)) return this.lancer(a); d.genre = 'sort'; b.classList.add('tenu'); }
    else if (e.clientX < innerWidth * 0.46) { if ([...this.doigts.values()].some((x) => x.genre === 'manche')) return; d.genre = 'manche'; this.montrer(d); }
    else { if ([...this.doigts.values()].some((x) => x.a === 'direct')) return; d.genre = 'sort'; d.a = 'direct'; d.libre = true; } // à droite, à côté des boutons : on vise ses coups, comme sur le gros bouton
    this.doigts.set(e.pointerId, d);
  }
  bouger(e) {
    const d = this.doigts.get(e.pointerId); if (!d) return; d.x = e.clientX; d.y = e.clientY; const dx = d.x - d.x0, dy = d.y - d.y0, l = Math.hypot(dx, dy);
    if (d.genre === 'manche') { if (l > RAYON * 1.25) { const k = 1 - (RAYON * 1.25) / l; d.x0 += dx * k; d.y0 += dy * k; } this.montrer(d); } else if (l > SEUIL) d.loin = true; // le joystick suit le pouce s'il va trop loin
  }
  lever(e, vrai) {
    const d = this.doigts.get(e.pointerId); if (!d) return; this.doigts.delete(e.pointerId); d.b?.classList.remove('tenu', 'annule'); if (d.genre === 'manche') return this.montrer(null);
    if (!vrai || d.a === 'direct' || !this.enJeu()) return; const v = this.vise(d); if (d.loin && !v) return; // ramené au centre : on annule
    this.garde = v && { ...v, a: d.a, t: 0.7 }; this.lancer(d.a);
  }
  /** Lâche tout : le combat s'arrête ou un écran s'ouvre. */
  vider() { for (const d of this.doigts.values()) d.b?.classList.remove('tenu', 'annule'); this.doigts.clear(); this.garde = null; this.trait.visible = false; this.montrer(null); }
  montrer(d) { const m = this.manche, i = m.firstChild; m.classList.toggle('actif', !!d); if (!d) { m.style.left = m.style.top = i.style.transform = ''; return; } m.style.left = d.x0 + 'px'; m.style.top = d.y0 + 'px'; const dx = d.x - d.x0, dy = d.y - d.y0, k = Math.min(1, RAYON / (Math.hypot(dx, dy) || 1)); i.style.transform = `translate(${dx * k}px,${dy * k}px)`; }

  /** La direction du joystick, ou rien si personne n'y touche. */
  direction() { for (const d of this.doigts.values()) if (d.genre === 'manche') { const x = d.x - d.x0, z = d.y - d.y0, l = Math.hypot(x, z); return l < RAYON * 0.2 ? { x: 0, z: 0 } : { x: x / l, z: z / l }; } return null; }
  vise(d) { const x = d.x - d.x0, z = d.y - d.y0, l = Math.hypot(x, z); return d.loin && l > SEUIL ? { angle: Math.atan2(x, z), force: Math.min(1, (l - SEUIL) / COURSE) } : null; }
  get coup() { for (const d of this.doigts.values()) if (d.a === 'direct') return d; return null; }
  /** Vrai si le joueur demande lui-même un coup. À côté du bouton, il faut glisser : un appui perdu ne fait rien. */
  get tape() { const d = this.coup; return !!d && (!d.libre || d.loin); }
  /** Tourne le héros là où le pouce vise : le coup en cours, ou le spell qui vient d'être lâché. Renvoie vrai si on vise soi-même. */
  orienter(f, dt, viseur) {
    if (this.garde && (this.garde.t -= dt) <= 0) this.garde = null; const c = this.coup, v = this.garde ?? (c && this.vise(c)); if (!v) return false;
    const l = portee(f, v.a ?? 'direct') * (v.a ? 0.25 + 0.75 * v.force : 1); f.entree.angle = v.angle; f.point.x = f.p.x + Math.sin(v.angle) * l; f.point.z = f.p.z + Math.cos(v.angle) * l; viseur.set(f.point.x, 1, f.point.z); return true;
  }
  /** Montre au sol où partira le spell tenu. */
  dessiner(f) {
    let d = null, v = null; for (const x of this.doigts.values()) if (x.genre === 'sort' && (v = this.vise(x))) { d = x; break; } const t = this.trait; t.visible = !!d && f.vivant && f.mode === 'sol'; for (const x of this.doigts.values()) x.b?.classList.toggle('annule', x.loin && !this.vise(x));
    if (!t.visible) return; const l = portee(f, d.a); t.position.set(f.p.x, 0.16, f.p.z); t.rotation.y = v.angle; this.bande.scale.set(d.a === 'direct' ? 0.9 : 1.3, 1, l); this.rond.visible = d.a !== 'direct'; this.rond.position.z = l * (0.25 + 0.75 * v.force); this.rond.scale.setScalar(1.25);
  }
}
