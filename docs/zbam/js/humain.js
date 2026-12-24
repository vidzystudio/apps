// Les héros humanoïdes : une peau peinte posée sur un squelette, avec bras et jambes articulés.
import * as THREE from './lib/three.module.js';
import { forme, G, matiereHeros, tenueEnCours, toon } from './toon.js';

import { basket, ceinture, epaulette, foulard, sacoche, sangleCuisse, veste } from './tenue.js';
import { teindre } from './teinture.js';
import { bandeauFront, Visage } from './visage.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), { sin, cos, PI, min, max, abs } = Math;
const TAILLE = 1.02, LARGE = 1.1, EPAULE = 1.68; // l'épaule des anciens héros est à 1.05 : les gestes sont remontés d'autant
const doux = (t) => { t = min(1, max(0, t)); return t * t * (3 - 2 * t); };

function lisere(m) { // le trait foncé autour du héros
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normal * .021;'); };
  m.customProgramCacheKey = () => 'lisere'; return m;
}
const BOULE = new THREE.SphereGeometry(1, 12, 8);
const TRAIT = lisere(new THREE.MeshBasicMaterial({ color: 0x1c0f1c, side: THREE.BackSide }));
const peinture = (o) => { const m = toon(o); m.onBeforeCompile = matiereHeros.onBeforeCompile; m.customProgramCacheKey = () => 'heros'; return m; };

async function charger(id) {
  const lire = (u) => fetch(new URL(u, import.meta.url));
  const [d, b, t] = await Promise.all([lire(`../modeles/${id}.json`).then((r) => r.json()), lire(`../modeles/${id}.bin`).then((r) => r.arrayBuffer()), new THREE.TextureLoader().loadAsync(new URL(`../images/${id}-peau.webp`, import.meta.url).href)]);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const g = new THREE.BufferGeometry(); let o = 0;
  const suite = (C, n) => { const a = new C(b.slice(o, o + n * C.BYTES_PER_ELEMENT)); o += n * C.BYTES_PER_ELEMENT; return a; };
  for (const [nom, C, k] of [['position', Float32Array, 3], ['normal', Float32Array, 3], ['uv', Float32Array, 2], ['skinWeight', Float32Array, 4], ['skinIndex', Uint8Array, 4]]) g.setAttribute(nom, new THREE.BufferAttribute(suite(C, d.n * k), k));
  g.setIndex(new THREE.BufferAttribute(suite(Uint32Array, d.t * 3), 1));
  return { ...d, g, matiere: peinture({ map: t }) };
}
const PEAUX = { renard: await charger('renard') };

/** Un volume souple le long d'une ligne d'os : queue ou pan de foulard. section(t, a) rend [largeur, épaisseur], teinte(t, a) une couleur. */
function souple({ long, os, anneaux, tours, section, teinte }) {
  const pos = [], uv = [], si = [], sw = [], idx = [], c = new THREE.Color(), L = 512, H = 1024, px = new Uint8Array(L * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) { c.setHex(teinte(y / (H - 1), (x / L) * PI * 2), ''); px.set([c.r * 255, c.g * 255, c.b * 255, 255], (y * L + x) * 4); }
  const map = new THREE.DataTexture(px, L, H); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = THREE.RepeatWrapping; map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 4; map.needsUpdate = true;
  for (let i = 0; i <= anneaux; i++) for (let j = 0; j <= tours; j++) {
    const t = i / anneaux, a = (j / tours) * PI * 2, [l, e, av = 0] = section(t, a), q = min(os - 1.001, max(0, t * os - 0.5)), k = Math.floor(q);
    pos.push(cos(a) * l, sin(a) * e, -t * long - av); uv.push(j / tours, t); si.push(k, k + 1, 0, 0); sw.push(1 - (q - k), q - k, 0, 0);
    if (i < anneaux && j < tours) { const p = i * (tours + 1) + j, s = p + tours + 1; idx.push(p, s, p + 1, s, s + 1, p + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal; for (let i = 0; i <= anneaux; i++) { const p = i * (tours + 1), q = p + tours, v = V(n.getX(p) + n.getX(q), n.getY(p) + n.getY(q), n.getZ(p) + n.getZ(q)).normalize(); n.setXYZ(p, v.x, v.y, v.z); n.setXYZ(q, v.x, v.y, v.z); }
  return { g, long, os, matiere: peinture({ map }) };
}
const dent = (a, n) => abs(((a / (PI * 2)) * n % 1 + 1) % 1 - 0.5) * 2;
const pan = (long, large) => souple({ long, os: 5, anneaux: 40, tours: 18, section: (t, a) => [large * (0.4 + 0.85 * doux(t * 1.8)) * (t > 0.995 ? 0.94 : 1), t > 0.998 ? 0.004 : 0.028 + 0.045 * sin(t * 8 + cos(a) * 4) ** 2 * (1 - 0.4 * t), t > 0.86 ? (abs(cos(a)) - 0.5) * 0.36 * ((t - 0.86) / 0.14) : 0],
  teinte: (t, a) => (t > 0.965 ? 0x4a2530 : abs(cos(a)) > 0.95 ? 0xa8152c : sin(t * 15 + cos(a) * 4) > 0.62 ? 0xbf1c31 : sin(t * 15 + cos(a) * 4) < -0.86 ? 0xff4a50 : 0xe92d38) });
const queue = (long, os, anneaux, tours) => souple({ long, os, anneaux, tours, section: (t, a) => { let r = 0.08 + 0.29 * sin(PI * min(1, t ** 0.72 * 0.98)) ** 0.9 * (1 - 0.1 * t); r *= Math.sqrt(max(0, 1 - max(0, (t - 0.84) / 0.16) ** 1.7)) || 0.004; const m = 1 + 0.1 * dent(a + t * 1.2, 7) * sin(PI * t) + 0.05 * sin(t * 26 + a * 3) * sin(PI * t); return [t > 0.998 ? 0.004 : r * m, t > 0.998 ? 0.004 : r * m * 0.94, 0]; },
    teinte: (t, a) => { const z = t + dent(a, 7) * 0.09; return z > 0.7 ? (dent(a + t * 2, 9) > 0.8 ? 0xe9cdb6 : 0xfff0dc) : z > 0.655 ? 0x5c2f2e : t < 0.1 ? 0xd9641f : dent(a + t * 1.2, 7) < 0.2 ? 0xdf6a24 : sin(a) < -0.55 ? 0xffa45c : 0xf8863a; } });
const SOUPLES = {
  queue: queue(1.9, 7, 44, 28), petite: queue(1.75, 5, 20, 14),
  panA: pan(2.15, 0.25), panB: pan(1.65, 0.2),
};
// les matières d'un skin : les mêmes peintures, teintes une seule fois
const garde_robe = new Map();
function matiereDe(s, genre) { const t = tenueEnCours(); if (!t?.pixel) return s.matiere; const m = garde_robe.get(s) ?? garde_robe.set(s, new Map()).get(s); if (!m.has(t.cle)) m.set(t.cle, peinture({ map: teindre(s.matiere.map, t.pixel, genre) })); return m.get(t.cle); }
function poser(s, parent, p, genre) {
  const os = Array.from({ length: s.os }, (_, i) => { const b = new THREE.Bone(); b.position.z = i ? -s.long / s.os : 0; return b; }); os.forEach((b, i) => i && os[i - 1].add(b));
  const g = new THREE.Group(); g.position.set(...p); g.add(os[0]); const inv = os.map((_, i) => new THREE.Matrix4().makeTranslation(0, 0, (i * s.long) / s.os)), sq = new THREE.Skeleton(os, inv);
  for (const m of [matiereDe(s, genre), TRAIT]) { const o = new THREE.SkinnedMesh(s.g, m); o.bind(sq, new THREE.Matrix4()); o.frustumCulled = false; o.castShadow = m !== TRAIT; o.userData.peau = true; g.add(o); }
  parent.add(g); return { os, g };
}

// Le poing gauche fermé sur la poignée, et l'épée : lame le long de +Z.
function lameEpee(P) { // comme sur le dessin : longue lame droite et large, coupée en biseau, garde dorée massive
  const plaque = (pts, ep, bis) => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))), { depth: ep, bevelThickness: bis, bevelSize: bis, bevelSegments: 1 });
  P.add(plaque([[-0.115, 0], [-0.115, 1.78], [0.115, 2.08], [0.115, 0]], 0.03, 0.02), 0xc3c3dc, { p: [0, 0.015, 0.3], r: [PI / 2, 0, 0], flat: true });
  for (const y of [0.041, -0.024]) { P.add(plaque([[0.03, 0], [0.03, 1.93], [0.125, 2.06], [0.125, 0]], 0.008, 0.004), 0xf3f5ff, { p: [0, y, 0.3], r: [PI / 2, 0, 0], contour: false, flat: true }); P.add(plaque([[-0.085, 0.06], [-0.085, 1.38], [-0.05, 1.5], [-0.05, 0.06]], 0.008, 0.003), 0x8e8db4, { p: [0, y + Math.sign(y) * 0.006, 0.3], r: [PI / 2, 0, 0], contour: false, flat: true }); }
  const bl = (l, h, p, c, z, o = {}) => P.add(new THREE.BoxGeometry(l, h, p, 1, 1, 1), c, { p: [0, 0, z], ...o });
  bl(0.44, 0.17, 0.13, 0xf0b428, 0.24); for (const k of [-1, 1]) { P.add(BOULE, 0xffc93c, { p: [k * 0.24, 0, 0.24], s: [0.075, 0.1, 0.09] }); P.add(G.petite, 0xc98312, { p: [k * 0.13, 0.09, 0.24], s: 0.026, contour: false }); } bl(0.29, 0.2, 0.06, 0xffd964, 0.24, { contour: false }); bl(0.25, 0.12, 0.09, 0xc98312, 0.33, { contour: false });
  P.add(G.tube, 0x5a2430, { p: [0, 0, 0], r: [PI / 2, 0, 0], s: [0.056, 0.5, 0.056] }); for (let i = 0; i < 6; i++) P.add(G.anneau, 0x8d2436, { p: [0, 0, -0.22 + i * 0.075], r: [0.3, 0, 0], s: [0.054, 0.054, 0.05], contour: false });
  P.add(G.tube, 0xf0b428, { p: [0, 0, -0.3], r: [PI / 2, 0, 0], s: [0.085, 0.1, 0.085] }); P.add(BOULE, 0xffc93c, { p: [0, 0, -0.36], s: [0.07, 0.07, 0.045] });
}
function poing(P) {
  P.add(BOULE, 0x4a3644, { p: [0.03, 0.04, 0], s: [0.17, 0.15, 0.19] });
  P.add(G.cube, 0xee2e38, { p: [0.075, 0.165, 0], r: [0, 0, -0.35], s: [0.2, 0.05, 0.25] }); for (let i = 0; i < 5; i++) P.add(G.cone, 0xfff4e2, { p: [0.08 + sin((i * PI * 2) / 5) * 0.035, 0.196, cos((i * PI * 2) / 5) * 0.035], r: [PI / 2, 0, -(i * PI * 2) / 5, 'YXZ'].slice(0, 3), s: [0.028, 0.06, 0.02], contour: false });
  for (let i = 0; i < 4; i++) { const z = -0.135 + i * 0.09; P.add(BOULE, 0x3a2936, { p: [-0.09, 0.045, z], s: [0.08, 0.075, 0.05] }); P.add(BOULE, 0xf9964c, { p: [-0.1, -0.045, z], s: [0.06, 0.075, 0.044] }); }
  P.add(BOULE, 0xf9964c, { p: [0.0, -0.1, 0.12], r: [0, 0.7, 0], s: [0.06, 0.055, 0.11] });
}
// Les petites pièces accrochées au dos de la ceinture et aux oreilles.
function affaires(P) {
  P.add(G.cube, 0x7a4430, { p: [0, 0, 0], s: [0.42, 0.26, 0.2] }); P.add(G.cube, 0x9c5a3a, { p: [0, 0.08, -0.03], s: [0.46, 0.13, 0.22] }); P.add(G.cube, 0xffc22e, { p: [0, 0.015, -0.13], s: [0.075, 0.09, 0.04] });
  P.add(G.tube, 0xf0dcc0, { p: [0, 0.2, -0.02], r: [0, 0, PI / 2], s: [0.115, 0.62, 0.115] }); for (const x of [-0.2, 0.2]) P.add(G.tube, 0xee2e38, { p: [x, 0.2, -0.02], r: [0, 0, PI / 2], s: [0.125, 0.07, 0.125], contour: false }); for (const x of [-0.313, 0.313]) P.add(G.anneau, 0xc9a583, { p: [x, 0.2, -0.02], r: [0, PI / 2, 0], s: [0.055, 0.055, 0.03], contour: false });
}
const fiole = (P) => { P.add(BOULE, 0x46d8b8, { s: [0.085, 0.095, 0.085] }); P.add(G.tube, 0xdff8ff, { p: [0, 0.11, 0], s: [0.035, 0.07, 0.035] }); P.add(G.tube, 0xa8693f, { p: [0, 0.155, 0], s: [0.042, 0.045, 0.042] }); P.add(G.petite, 0xffffff, { p: [-0.035, 0.03, 0.07], s: 0.02, contour: false }); };

const Q = () => new THREE.Quaternion(), q1 = Q(), q2 = Q(), q3 = Q(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), MAIN = new THREE.Matrix4();

export class Humain {
  constructor(id, sorts) {
    const d = PEAUX[id]; this.sorts = sorts; Object.assign(this, { racine: new THREE.Group(), corps: new THREE.Group(), ecrase: 0, pas: 0, marche: 0, pieds: [], haut: 4.8 }); this.racine.add(this.corps);
    this.fig = new THREE.Group(); this.fig.scale.set(TAILLE * LARGE, TAILLE, TAILLE * LARGE); this.corps.add(this.fig);
    const J = d.joints, o = this.o = {}; const os = d.os.map((n, i) => { const b = o[n] = new THREE.Bone(), p = d.parent[i]; b.position.fromArray(J[i]); if (p >= 0) b.position.sub(v1.fromArray(J[p])); return b; }); os.forEach((b, i) => (d.parent[i] >= 0 ? os[d.parent[i]] : this.fig).add(b));
    this.bassinY = J[0][1]; const sq = new THREE.Skeleton(os, J.map((p) => new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2])));
    for (const m of [matiereDe(d, 'peau'), TRAIT]) { const s = new THREE.SkinnedMesh(d.g, m); s.bind(sq, new THREE.Matrix4()); s.frustumCulled = false; s.castShadow = m !== TRAIT; s.userData.peau = true; this.fig.add(s); }
    const dir = (a, b) => V().fromArray(J[b]).sub(v1.fromArray(J[a]));
    this.membres = [['brasG', 'avantG', 4, V(-0.5, -0.7, -0.5)], ['brasD', 'avantD', 7, V(0.5, -0.7, -0.5)]].map(([a, b, i, coude]) => { const h = dir(i, i + 1), f = dir(i + 1, i + 2); return { a: o[a], b: o[b], h: h.clone().normalize(), f: f.clone().normalize(), lh: h.length(), lf: f.length(), coude }; });
    // cibles des mains, compatibles avec les gestes déjà écrits
    this.epaule = new THREE.Group(); this.epaule.position.y = EPAULE; this.droite = new THREE.Group(); this.epaule.add(this.droite); this.gauche = new THREE.Group(); this.corps.add(this.epaule, this.gauche);
    this.arme = new THREE.Group(); this.arme.add(forme(id + '-poing', poing, 0.02), forme(id + '-epee', lameEpee, 0.024)); this.arme.scale.setScalar(1.12); this.poing = new THREE.Group(); this.poing.add(forme(id + '-poing', poing, 0.02)); this.poing.scale.setScalar(1.05); this.fig.add(this.arme, this.poing);
    const sac = forme(id + '-affaires', affaires, 0.022); sac.position.set(0, 0.06, -0.42); o.bassin.add(sac); this.fiole = forme(id + '-fiole', fiole, 0.018); this.fiole.children[0].userData.petit = sac.children[0].userData.petit = true; this.fiole.position.set(0.36, -0.1, -0.34); o.bassin.add(this.fiole);
    this.visage = new Visage(peinture, TRAIT); this.visage.g.position.set(0, 0.36, 0.05); this.visage.g.scale.setScalar(0.93); o.tete.add(this.visage.g);
    for (const [n, k] of [['G', -1], ['D', 1]]) { const b = forme(id + '-basket' + n, basket(k), 0.019); b.scale.set(1.08, 1.04, 1.08); b.position.y = -0.028; b.rotation.y = k * 0.12; o['pied' + n].add(b); }
    const coudre = (nom, f, os, p, r) => { const g = forme(id + '-' + nom, f, 0.019); g.children[0].userData.petit = true; g.position.set(...p); g.rotation.set(...r); o[os].add(g); return g; };
    coudre('ceinture', ceinture, 'bassin', [0, 0, 0], [0, 0, 0]); coudre('foulard', foulard, 'torse', [0, 0, -0.02], [0, 0, 0]); coudre('veste', veste(d.ancres), 'torse', [0, 0, 0], [0, 0, 0]); coudre('sangle', sangleCuisse, 'cuisseD', [0.055, -0.245, 0.0], [0, 0.25, 0.04]);
    for (const [n, k] of [['G', -1], ['D', 1]]) coudre('epaule' + n, epaulette(k), 'bras' + n, [k * 0.03, -0.08, 0], [0, 0, k * 0.42]);
    this.sacs = [coudre('sacocheG', sacoche(0.27, 0.32, 0.17, 0x8a4c32, 0x6b3a2a), 'bassin', [-0.41, -0.13, 0.1], [0, -1.0, 0.1]), coudre('sacocheD', sacoche(0.23, 0.3, 0.16, 0xd9303a, 0xb21a30), 'bassin', [0.41, -0.14, 0.04], [0, 1.2, -0.1])];
    coudre('pocheG', sacoche(0.27, 0.34, 0.12, 0x5f4a58, 0x4a3644), 'cuisseG', [-0.25, -0.24, 0.05], [0, -1.25, 0.12]); coudre('pocheD', sacoche(0.23, 0.32, 0.13, 0xd9303a, 0x7a1626), 'cuisseD', [0.25, -0.24, 0.06], [0, 1.25, -0.12]);
    this.queue = poser(SOUPLES.queue, o.bassin, [0, -0.08, -0.3], 'poil'); this.pans = [poser(SOUPLES.panA, o.torse, [0.13, 0.4, -0.27]), poser(SOUPLES.panB, o.torse, [-0.1, 0.38, -0.27])];
    const skin = tenueEnCours(); if (skin?.front) { const b = forme(id + '-front', bandeauFront(skin.front), 0.02); this.visage.g.add(b); }
    this.eventail = Array.from({ length: skin?.queues ?? 0 }, (_, i, l) => { const a = (i % 2 ? 1 : -1) * (0.38 + 0.36 * (i >> 1)), q = poser(SOUPLES.petite, o.bassin, [sin(a) * 0.1, -0.08 + (i >> 1) * 0.02, -0.3], 'poil'); q.g.rotation.set(0, -a, 0, 'YXZ'); q.a = a; return q; });
    const maj = this.racine.updateMatrixWorld; this.racine.updateMatrixWorld = (f) => { this.tendre(); maj.call(this.racine, f); };
    this.animer(0, { allure: 0, action: null, tAction: 0, cote: 0, penche: { x: 0, z: 0 }, t: 0 });
  }

  /** Plie le bras pour que la main atteigne p, donné dans le repère du corps dessiné. */
  plier(m, p, base) {
    const { a, b } = m, tor = this.o.torse; q1.copy(base).invert(); v1.copy(p).sub(this.origine).applyQuaternion(q1).sub(a.position); // repère du torse
    const L = min(v1.length(), (m.lh + m.lf) * 0.995), D = max(L, 0.12), u = v2.copy(v1).normalize(), ca = min(1, max(-1, (m.lh * m.lh + D * D - m.lf * m.lf) / (2 * m.lh * D))), sa = Math.sqrt(1 - ca * ca);
    v3.copy(m.coude).addScaledVector(u, -m.coude.dot(u)).normalize(); const coude = v4.copy(u).multiplyScalar(ca * m.lh).addScaledVector(v3, sa * m.lh);
    a.quaternion.setFromUnitVectors(m.h, v3.copy(coude).normalize()); v3.copy(u).multiplyScalar(D).sub(coude).normalize(); q2.copy(a.quaternion).invert(); b.quaternion.setFromUnitVectors(m.f, v3.applyQuaternion(q2));
    return tor;
  }

  tendre() {
    const o = this.o, base = q3.copy(o.bassin.quaternion).multiply(o.ventre.quaternion).multiply(o.torse.quaternion);
    this.origine = (this.origine ?? V()).copy(o.torse.position).applyQuaternion(q1.copy(o.bassin.quaternion).multiply(o.ventre.quaternion)).add(v1.copy(o.ventre.position).applyQuaternion(o.bassin.quaternion)).add(o.bassin.position);
    const E = this.epaule, cible = this._d ??= V(); this.droite.updateMatrix(); E.updateMatrix();
    cible.copy(this.droite.position).applyQuaternion(E.quaternion).add(E.position).divide(this.fig.scale); this.plier(this.membres[1], cible, base);
    // la main ne quitte jamais le poignet, même si la cible est trop loin
    const m = this.membres[1], av = q2.copy(base).multiply(m.a.quaternion), p = v1.copy(m.a.position).applyQuaternion(base).add(this.origine).add(v2.copy(m.h).multiplyScalar(m.lh).applyQuaternion(av)); av.multiply(m.b.quaternion); p.add(v2.copy(m.f).multiplyScalar(m.lf + 0.17).applyQuaternion(av));
    this.arme.position.copy(p); this.arme.quaternion.copy(E.quaternion).multiply(this.droite.quaternion);
    cible.copy(this.gauche.position); cible.y += EPAULE - 1.05; cible.divide(this.fig.scale); this.plier(this.membres[0], cible, base);
    const g = this.membres[0], ag = q2.copy(base).multiply(g.a.quaternion), w = this.poing.position.copy(g.a.position).applyQuaternion(base).add(this.origine).add(v2.copy(g.h).multiplyScalar(g.lh).applyQuaternion(ag)); ag.multiply(g.b.quaternion); const f = v2.copy(g.f).applyQuaternion(ag); w.addScaledVector(f, g.lf + 0.15);
    v1.copy(f).negate(); v3.set(-1, 0.25, 0.1); v4.crossVectors(v1, v3).normalize(); v3.crossVectors(v4, v1); this.poing.quaternion.setFromRotationMatrix(MAIN.makeBasis(v1, v3, v4));
  }

  animer(dt, e) {
    this.marche += (e.allure - this.marche) * min(1, dt * 12); this.pas += dt * 12.5 * this.marche; this.ecrase *= Math.exp(-dt * 9);
    const m = min(1.1, this.marche), c = this.corps, o = this.o, dash = e.action === 'dash', s = e.action && !dash ? this.sorts[e.action] : null, E = this.epaule, r = this.pas, t = e.t, repos = 1 - min(1, m);
    c.position.y = dash ? 0.22 : 0; c.rotation.set(e.penche.z * 0.12, 0, -e.penche.x * 0.13); c.scale.set(1 + this.ecrase * 0.18, 1 - this.ecrase * 0.25, 1 + this.ecrase * 0.18);

    // k monte jusqu'à 1 à l'impact ; q suit le balayage de l'épée
    const im = s?.impact || 0.1, k = s ? (e.tAction < im ? e.tAction / im : max(0, 1 - (e.tAction - im) / max(0.05, s.duree - im))) : 0, sens = e.cote ? 1 : -1, q = s ? doux(e.tAction / (s.duree * 0.6)) : 0, fente = s && !s.tourne ? sin(PI * min(1, e.tAction / s.duree)) : 0;
    const vrille = s && !s.tourne ? sens * (0.75 - 1.5 * q) : 0;

    // jambes : la semelle la plus basse touche toujours le sol
    let appui = 0;
    // foulée en course, garde fléchie à l'arrêt, fente pendant le coup
    const garde = repos * (1 - fente), souffle = sin(t * 2.6) * 0.5 + 0.5;
    [['G', 0], ['D', PI]].forEach(([n, d], i) => {
      const f = sin(r + d), leve = max(0, cos(r + d)), K = i ? 1 : -1;
      let a = -f * 0.95 * m - 0.18 * m, g = (0.3 + 1.35 * leve) * m, p = (f > 0 ? -0.25 : 0.45) * abs(f) * m;
      a += garde * (i ? 0.2 : -0.5) + fente * repos * (i ? 0.55 : -0.85); g += garde * (i ? 0.32 : 0.62) + fente * repos * (i ? 0.3 : 0.8); p += garde * (i ? -0.5 : -0.12) + fente * repos * (i ? -0.45 : 0.05);
      if (dash) { a = i ? 0.95 : -1.25; g = i ? 0.55 : 1.5; p = 0.5; }
      if (e.assis) { const w = e.assis; a += (-1.42 - a) * w; g += ((i ? 0.75 : 0.3) - g) * w; p += (0.1 - p) * w; }
      const f3 = a + g + p; appui = max(appui, 0.7252 * cos(a) + 0.6259 * cos(a + g) + 0.517 * cos(f3) + max(-0.24 * sin(f3), 0.46 * sin(f3)));
      o['cuisse' + n].rotation.set(a, 0, K * (0.05 + garde * 0.16 + fente * 0.08)); o['mollet' + n].rotation.x = g; o['pied' + n].rotation.set(p, K * 0.12, -K * garde * 0.1);
    });
    if (e.assis) appui += (0.52 - appui) * e.assis;
    o.bassin.position.set(0, 0.18 + appui * 0.985 + 0.01 - souffle * garde * 0.008 + abs(sin(r)) * 0.07 * m, fente * repos * 0.12); o.bassin.rotation.set(0.1 * m + (dash ? 0.6 : 0), sin(r) * 0.16 * m + vrille * 0.3 + garde * 0.3, cos(r) * 0.05 * m);
    o.ventre.rotation.set(0.1 * m + garde * 0.1 + fente * 0.16, -sin(r) * 0.14 * m + vrille * 0.35, 0); o.torse.rotation.set(0.14 * m + garde * 0.04 - souffle * 0.04 * garde, -sin(r) * 0.18 * m + vrille * 0.35, 0);
    o.tete.rotation.set(-0.3 * m - garde * 0.1 - fente * 0.1 - (dash ? 0.5 : 0) - 0.05, -vrille * 0.75 + sin(r) * 0.13 * m - garde * 0.28 + sin(t * 0.9) * 0.08 * garde, sin(t * 1.3) * 0.03 * garde);

    // mains : l'épée est tenue prête, traîne derrière en course et balaie devant pendant le coup
    let x = 0.75, y = -0.12 + souffle * 0.05 - 0.1 * m, z = 0.5 * repos - (0.12 + sin(r) * 0.22) * m; E.rotation.set(0, 0, 0); this.droite.rotation.set(0.44 * repos + 0.3 * m, 0.7 * repos + (PI - 0.55) * m, 0.95 * repos, 'YXZ');
    let gx = -0.62, gy = 1.0 - 0.02 * souffle + 0.12 * m, gz = 0.35 * repos + (0.18 - sin(r) * 0.5) * m;
    if (s) {
      x = 0.12; z = 0.98; y = 0.12; this.droite.rotation.set(0, 0, 0); gx = -0.72; gy = 1.15; gz = -0.2;
      if (s.tourne) { c.rotation.y = e.tAction * 17; x = 0.6; z = 0.6; this.droite.rotation.y = 0.8; gx = -0.95; gy = 1.3; gz = 0; } else { E.rotation.y = sens * (1.75 - 3.4 * q); E.rotation.z = -sens * 0.22 * (1 - 2 * q); y += 0.25 * (1 - 2 * q); }
    } else if (dash) { x = 0.55; y = 0; z = -0.65; this.droite.rotation.set(-0.1, PI - 0.2, 0, 'YXZ'); gx = -0.55; gy = 1.1; gz = -0.6; }
    this.droite.position.set(x, y, z); this.gauche.position.set(gx, gy, gz); this.gauche.rotation.set(0, 0, 0);

    // visage : l'humeur suit ce qu'il fait
    const T = this.temps ??= { mal: 0, rage: 0, vie: this.ecrase }; if (this.ecrase > T.vie + 0.12 && !s) T.mal = 0.45; T.vie = this.ecrase; T.mal -= dt; T.rage = s ? 0.55 : T.rage - dt;
    this.visage.animer(dt, e.humeur ?? (T.mal > 0 ? 'aie' : T.rage > 0 ? 'colere' : dash ? 'fonce' : 'calme'), -o.tete.rotation.y * 1.2, t); this.sacs.forEach((g, i) => { g.rotation.x = -max(0, sin(r * 2 + i)) * 0.16 * m; });

    // queue et foulard : une onde qui descend, plus tendue quand il court
    const v = min(1, m + (dash ? 1 : 0)); this.queue.os.forEach((b, i) => b.rotation.set((i === 0 ? 0.35 - v * 0.3 : i < 3 ? 0.3 - v * 0.33 : i < 5 ? 0.22 - v * 0.1 : -0.42 + v * 0.36) + sin(t * (2.4 + v * 5) - i * 0.7) * (0.05 + v * 0.05), (i === 0 ? 0.35 * garde : 0) + sin(t * (1.9 + v * 5.5) - i * 0.75) * (0.12 + v * 0.05) - vrille * 0.12, 0));
    this.eventail.forEach(({ os }, n) => os.forEach((b, i) => b.rotation.set((i === 0 ? 0.45 - v * 0.25 : i < 3 ? 0.34 - v * 0.3 : -0.3 + v * 0.3) + sin(t * (2.2 + v * 4) - i * 0.8 + n * 1.3) * 0.07, sin(t * 1.8 - i * 0.7 + n) * 0.08, 0)));
    this.pans.forEach(({ os }, n) => os.forEach((b, i) => b.rotation.set(-(i === 0 ? 1.05 - v * 0.95 : 0.1 - v * 0.12) + sin(t * (3 + v * 9) - i * 1.1 + n * 1.7) * (0.07 + v * 0.17), (i === 0 ? (n ? 0.4 : -0.35) : 0) + sin(t * (2.2 + v * 6) - i * 0.9 + n) * 0.09 - vrille * 0.15, sin(t * 3 + i + n) * 0.06)));
    this.fiole.rotation.set(sin(r * 2) * 0.4 * m, 0, sin(t * 3) * 0.12);
  }
}
