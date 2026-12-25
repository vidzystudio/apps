// Les outils de récolte de Mon archipel : la hache et la pioche, et la façon de les tenir.
import * as THREE from './lib/three.module.js';
import { forme, G } from './toon.js';

const { sin, max, min } = Math, garder = (a, b, k) => a + (b - a) * k, doux = (t) => { t = min(1, max(0, t)); return t * t * (3 - 2 * t); };
/** Le métal des outils change tous les deux niveaux de forge. c : la tête, d : le tranchant, e : la virole. */
export const METAUX = [
  { nom: 'EN PIERRE', c: 0x8d8698, d: 0xc9c2d2, e: 0x5f5870 }, { nom: 'EN CUIVRE', c: 0xd9773c, d: 0xffc08a, e: 0x8a4526 }, { nom: 'EN FER', c: 0xaebccb, d: 0xf4fbff, e: 0x55657a },
  { nom: 'EN OR', c: 0xffc21f, d: 0xfff2a0, e: 0xc97a12 }, { nom: 'EN GIVRE', c: 0x4cc3ff, d: 0xe6fbff, e: 0x2a62b8 }, { nom: "D'ÉTOILE", c: 0xa06bff, d: 0xffe98a, e: 0x5a2fb8 },
];
export const metal = (niveau) => Math.min(METAUX.length - 1, niveau >> 1);

const plaque = (l, ep) => { const s = new THREE.Shape(l.map((p) => new THREE.Vector2(...p))); const g = new THREE.ExtrudeGeometry(s, { depth: ep, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 1 }); g.translate(0, 0, -ep / 2); g.rotateY(-Math.PI / 2); return g; }; // le dessin est à plat dans le plan de la frappe
/** L'outil pointe vers +Z, son tranchant vers -Y. */
export function outil({ genre, c }) {
  const M = METAUX[c]; return forme(`outil-${genre}-${c}`, (P) => {
    P.add(G.tube, 0x8a5230, { p: [0, 0, 0.42], r: [Math.PI / 2, 0, 0], s: [0.062, 1.75, 0.062] }).add(G.tube, M.e, { p: [0, 0, -0.42], r: [Math.PI / 2, 0, 0], s: [0.085, 0.14, 0.085] }); for (const z of [-0.14, 0.0, 0.14]) P.add(G.tube, 0x3b2a3a, { p: [0, 0, z], r: [Math.PI / 2, 0, 0], s: [0.075, 0.07, 0.075], contour: false });
    if (genre === 'hache') {
      P.add(plaque([[0.98, 0.14], [1.32, 0.14], [1.36, -0.2], [1.6, -0.62], [1.18, -0.78], [0.78, -0.62], [0.96, -0.2]], 0.13), M.c).add(plaque([[1.62, -0.6], [1.18, -0.77], [0.76, -0.6], [0.72, -0.72], [1.18, -0.92], [1.66, -0.72]], 0.05), M.d);
      P.add(G.cube, M.e, { p: [0, 0, 1.15], s: [0.24, 0.24, 0.34] }).add(G.cube, M.c, { p: [0, 0.24, 1.15], s: [0.17, 0.22, 0.26] });
    } else {
      P.add(plaque([[1.3, 0.1], [1.34, -0.1], [1.28, -0.5], [1.06, -0.96], [1.05, -0.5], [1.04, -0.1], [1.04, 0.1], [1.05, 0.5], [1.06, 0.96], [1.28, 0.5]], 0.14), M.c); for (const s of [-1, 1]) P.add(plaque([[1.17, s * 0.74], [1.03, s * 1.06], [1.05, s * 0.66]], 0.17), M.d);
      P.add(G.cube, M.e, { p: [0, 0, 1.17], s: [0.26, 0.28, 0.36] });
    }
  }, 0.03);
}

/** Les deux mains sur le manche : l'outil repose sur l'épaule en marchant, monte puis s'abat pendant un coup. */
export function gestes(h, e, { m, r, t, souffle, dash }) {
  const E = h.epaule, y0 = E.position.y, g0 = h.leve.position.y; E.rotation.set(0, 0, 0); h.allonge = false; h.droite.scale.setScalar(1); h.gauche.scale.setScalar(1);
  // au repos : la main droite tient le bas du manche, l'outil part derrière l'épaule
  let x = 0.62, y = 1.42 + souffle * 0.03 + sin(r * 2) * 0.05 * m, z = 0.52 + sin(r) * 0.08 * m, a = -2.25 + sin(r) * 0.06 * m, b = 0.22, gx = -0.66, gy = 1.3 + 0.12 * m, gz = 0.3 - sin(r) * 0.5 * m;
  h.enRecolte = e.action === 'recolte'; if (h.enRecolte) {
    const s = h.sorts.recolte, u = e.tAction / s.impact, v = (e.tAction - s.impact) / (s.duree - s.impact), leve = u < 1 ? doux(u / 0.5) : 0, bas = u < 1 ? min(1, max(0, (u - 0.5) / 0.5)) ** 2 : 1 - doux(v), haut = leve * (1 - (u < 1 ? bas : 0));
b = 0; a = garder(garder(-1.7, -2.2, haut), 0.32, bas); h.arcCoup = garder(garder(-0.35, 0.5, haut), -0.5, bas); h.coteCoup = haut * (1 - bas); h.corps.rotation.x += 0.16 * bas - 0.12 * haut;
  } else if (dash) { x = 0.55; y = 1.4; z = -0.2; a = -2.7; gz = -0.5; }
  h.droite.position.set(x, y - y0, z); h.droite.rotation.set(a, b, 0, 'XYZ'); h.gauche.position.set(gx, gy - g0, gz); h.gauche.rotation.set(0, 0, 0);
}
