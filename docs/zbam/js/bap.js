// Les héros dessinés puis passés en 3D : un corps anguleux en aplats, posé sur les mêmes os, et un visage qui change de dessin selon l'humeur.
import * as THREE from './lib/three.module.js';

const lire = (u) => fetch(new URL(u, import.meta.url)), image = async (u) => { const t = await new THREE.TextureLoader().loadAsync(new URL(u, import.meta.url).href); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

export async function chargerDessine(id, peinture) {
  const [d, b, peau, visages] = await Promise.all([lire(`../modeles/${id}-bap.json`).then((r) => r.json()), lire(`../modeles/${id}-bap.bin`).then((r) => r.arrayBuffer()), image(`../images/${id}-bap.webp`), image(`../images/${id}-visages.webp`)]);
  const g = new THREE.BufferGeometry(), trait = new THREE.BufferGeometry(); let o = 0;
  const suite = (C, n) => { const a = new C(b.slice(o, o + n * C.BYTES_PER_ELEMENT)); o += n * C.BYTES_PER_ELEMENT; return a; };
  for (const [nom, C, k] of [['position', Float32Array, 3], ['normal', Float32Array, 3], ['uv', Float32Array, 2], ['skinWeight', Float32Array, 4], ['skinIndex', Uint8Array, 4], ['lisse', Float32Array, 3]]) {
    const a = new THREE.BufferAttribute(suite(C, d.n * k), k); if (nom !== 'lisse' && nom !== 'normal') trait.setAttribute(nom, a); if (nom === 'lisse') trait.setAttribute('normal', a); else g.setAttribute(nom, a); }
  const i = new THREE.BufferAttribute(suite(Uint32Array, d.t * 3), 1); g.setIndex(i); trait.setIndex(i); g.addGroup(0, d.tv * 3, 0); g.addGroup(d.tv * 3, (d.t - d.tv) * 3, 1);
  const J = d.joints, L = (a, c) => Math.hypot(...[0, 1, 2].map((k) => J[a][k] - J[c][k])), sol = J[12][1];
  return { ...d, id, g, trait, visages, matiere: peinture({ map: peau }), dessine: true, dessin: id === 'renard' ? null : id, L: { cuisse: L(10, 11), mollet: L(11, 12), pied: sol, talon: d.talon, bout: d.bout, hanche: J[0][1] - J[10][1] } };
}

const CASES = { calme: 0, fonce: 0, surprise: 0, colere: 2, sourire: 3, joie: 4, aie: 5, triste: 5 };
export class VisageDessine {
  constructor(d, peinture, visages = d.visages) { this.g = new THREE.Group(); this.carte = visages.clone(); this.carte.needsUpdate = true; this.matiere = peinture({ map: this.carte }); this.attente = 1 + Math.random() * 3; this.clin = 0; }
  animer(dt, nom) {
    const h = this.humeur ?? nom; this.attente -= dt; if (this.attente < 0) { this.clin = 0.13; this.attente = Math.random() < 0.2 ? 0.3 : 1.8 + Math.random() * 2.8; } this.clin -= dt;
    const c = CASES[h] ?? 0, n = this.clin > 0 && c !== 4 && c !== 5 ? 1 : c; this.carte.offset.set((n % 3) / 3, n > 2 ? -0.5 : 0);
  }
}
