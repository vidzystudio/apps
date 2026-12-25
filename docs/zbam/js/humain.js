// Les héros humanoïdes : une peau peinte posée sur un squelette, avec bras et jambes articulés.
import * as THREE from './lib/three.module.js';
import { forme, G, matiereHeros, RECUL, tenueEnCours, toon } from './toon.js';

import { anneau as ruban, basket, foulard } from './tenue.js';
import { FICHES as PREMIERS, serre } from './heros.js';
import { SUITE } from './heros-suite.js';
import { recolorer } from './couleurs.js';
import { chargerDessine, VisageDessine } from './bap.js';
import { Chaine } from './tissu.js';
import { gestes, outil } from './outils.js';
import { nappe } from './nappe.js';
import { teindre, teindrePeau } from './teinture.js';
import { bandeauFront, Visage } from './visage.js';

const FICHES = { ...PREMIERS, ...SUITE };
const V = (x, y, z) => new THREE.Vector3(x, y, z), { sin, cos, PI, min, max, abs } = Math;
const TAILLE = 1.02, LARGE = 1.1, EPAULE = 1.68; // l'épaule des anciens héros est à 1.05 : les gestes sont remontés d'autant
const doux = (t) => { t = min(1, max(0, t)); return t * t * (3 - 2 * t); };

function lisere(m) { // le trait foncé autour du héros
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normal * .021;').replace('#include <project_vertex>', RECUL('.05')); };
  m.customProgramCacheKey = () => 'lisere'; return m;
}
const BOULE = new THREE.SphereGeometry(1, 12, 8);
const TRAIT = lisere(new THREE.MeshBasicMaterial({ color: 0x09060b, side: THREE.BackSide }));
const peinture = (o) => { const m = toon(o); m.onBeforeCompile = matiereHeros.onBeforeCompile; m.customProgramCacheKey = () => 'heros'; return m; };

const DESSINES = new Set(['renard', 'robot', 'sorciere', 'citrouille', 'chouette', 'crabe', 'pingouin', 'cactus', 'etoile', 'scarabee', 'raton', 'axolotl']);
async function charger(id) {
  if (DESSINES.has(id)) return chargerDessine(id, peinture);
  const lire = (u) => fetch(new URL(u, import.meta.url));
  const [d, b, t, zones] = await Promise.all([lire(`../modeles/${id}.json`).then((r) => r.json()), lire(`../modeles/${id}.bin`).then((r) => r.arrayBuffer()), new THREE.TextureLoader().loadAsync(new URL(`../images/${id}-peau.webp`, import.meta.url).href), new THREE.ImageLoader().loadAsync(new URL(`../images/${id}-zones.png`, import.meta.url).href)]);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const g = new THREE.BufferGeometry(); let o = 0;
  const suite = (C, n) => { const a = new C(b.slice(o, o + n * C.BYTES_PER_ELEMENT)); o += n * C.BYTES_PER_ELEMENT; return a; };
  for (const [nom, C, k] of [['position', Float32Array, 3], ['normal', Float32Array, 3], ['uv', Float32Array, 2], ['skinWeight', Float32Array, 4], ['skinIndex', Uint8Array, 4]]) g.setAttribute(nom, new THREE.BufferAttribute(suite(C, d.n * k), k));
  g.setIndex(new THREE.BufferAttribute(suite(Uint32Array, d.t * 3), 1));
  const r = { ...d, id, zones, g, matiere: peinture({ map: t }), pos0: g.attributes.position.array.slice(), joints0: d.joints }; if (FICHES[id]?.carrure) batir(r, FICHES[id].carrure); return r;
}
/** Donne au corps sa carrure : chaque os est étiré ou épaissi, les suivants se décalent. [largeur, longueur, épaisseur] ou [grosseur, longueur] le long d'un bras. */
function batir(d, C) {
  const J = d.joints0, n = d.os.length, S = d.os.map((nom, i) => {
    const c = C[nom.replace(/[GD]$/, '')], m = new THREE.Matrix3(); if (!c) return m; if (c.length === 3) return m.set(c[0], 0, 0, 0, c[1], 0, 0, 0, c[2]);
    const a = J[i], b = J[i + 1], u = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize().toArray(), [e, l] = c; return m.set(...[0, 1, 2].flatMap((p) => [0, 1, 2].map((q) => (p === q ? e : 0) + (l - e) * u[p] * u[q])));
  }), v = V(), w = V(), N = [];
  J.forEach((j, i) => { const p = d.parent[i]; N[i] = p < 0 ? [...j] : v.fromArray(j).sub(w.fromArray(J[p])).applyMatrix3(S[p]).add(w.fromArray(N[p])).toArray(); });
  const g = d.g, P = g.attributes.position, M = g.attributes.normal, I = g.attributes.skinIndex, W = g.attributes.skinWeight, inv = S.map((s) => s.clone().invert().transpose()), a = V(), b = V(), t = V();
  for (let i = 0; i < P.count; i++) { a.set(0, 0, 0); b.set(0, 0, 0); for (let k = 0; k < 4; k++) { const q = W.getComponent(i, k); if (!q) continue; const o = I.getComponent(i, k); a.addScaledVector(t.fromBufferAttribute(P, i).sub(w.fromArray(J[o])).applyMatrix3(S[o]).add(w.fromArray(N[o])), q); b.addScaledVector(t.fromBufferAttribute(M, i).applyMatrix3(inv[o]), q); } P.setXYZ(i, a.x, a.y, a.z); b.normalize(); M.setXYZ(i, b.x, b.y, b.z); }
  const L = (nom) => { const c = C[nom]; return c?.[1] ?? 1; }, saut = 0.7252 * (L('cuisse') - 1) + 0.6259 * (L('mollet') - 1) + 0.517 * (L('pied') - 1) + 0.18 * (L('bassin') - 1);
  for (const j of N) j[1] += saut; for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) + saut); d.joints = N; d.etire = S.map((s) => new THREE.Matrix4().setFromMatrix3(s));
  const dist = (Q, x, y) => Math.hypot(...[0, 1, 2].map((k) => Q[x][k] - Q[y][k])), bras = (Q) => dist(Q, 4, 5) + dist(Q, 5, 6); d.epaules = { y0: J[4][1], y1: N[4][1], x: N[7][0] / J[7][0], l: bras(N) / bras(J) };
}
const NOMS = ['renard', ...Object.keys(FICHES)], PEAUX = Object.fromEntries(await Promise.all(NOMS.map(async (id) => [id, await charger(id)])));
export const estHumain = (id) => id in PEAUX;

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
const pan = (long, large) => souple({ long, os: 12, anneaux: 48, tours: 18, section: (t, a) => [large * (0.45 + 0.75 * doux(t * 1.6)), t > 0.998 ? 0.004 : 0.022, t > 0.84 ? (abs(cos(a)) - 0.5) * 0.5 * ((t - 0.84) / 0.16) : 0], teinte: (t, a) => (sin(a) > 0 ? 0xde2836 : 0xb81c30) });
const _pan = (long, large) => souple({ long, os: 5, anneaux: 40, tours: 18, section: (t, a) => [large * (0.4 + 0.85 * doux(t * 1.8)) * (t > 0.995 ? 0.94 : 1), t > 0.998 ? 0.004 : 0.028 + 0.045 * sin(t * 8 + cos(a) * 4) ** 2 * (1 - 0.4 * t), t > 0.86 ? (abs(cos(a)) - 0.5) * 0.36 * ((t - 0.86) / 0.14) : 0],
  teinte: (t, a) => (t > 0.965 ? 0x4a2530 : abs(cos(a)) > 0.95 ? 0xa8152c : sin(t * 15 + cos(a) * 4) > 0.62 ? 0xbf1c31 : sin(t * 15 + cos(a) * 4) < -0.86 ? 0xff4a50 : 0xe92d38) });
const queue = (long, os, anneaux, tours) => souple({ long, os, anneaux, tours, section: (t, a) => { let r = 0.07 + 0.34 * sin(PI * min(1, t ** 0.72 * 0.98)) ** 0.9 * (1 - 0.1 * t); r *= Math.sqrt(max(0, 1 - max(0, (t - 0.5) / 0.5) ** 1.5)) || 0.004; const m = 1 + 0.05 * dent(a + t * 1.2, 7) * sin(PI * t) + 0.05 * sin(t * 26 + a * 3) * sin(PI * t); return [t > 0.998 ? 0.004 : r * m, t > 0.998 ? 0.004 : r * m * 0.94, 0]; },
    teinte: (t, a) => (t + dent(a + 0.3, 6) * 0.15 > 0.66 ? 0xf3e6d0 : 0xff7a2b) });
const SOUPLESSE = new Map();
const SOUPLES = {
  queue: queue(1.9, 7, 44, 28), petite: queue(1.75, 5, 20, 14),
  panA: pan(3.2, 0.36), panB: pan(2.75, 0.34),
};
// les matières d'un skin : les mêmes peintures, teintes une seule fois
const garde_robe = new Map(), VOILES = new Map();
function matiereDe(s, genre) { const t = tenueEnCours(); if (!t?.pixel) return s.matiere; if (s.dessin) return recolore(s, t); const m = garde_robe.get(s) ?? garde_robe.set(s, new Map()).get(s); if (!m.has(t.cle)) m.set(t.cle, peinture({ map: s.zones ? teindrePeau(s.matiere.map, s.zones, s.id, t) : teindre(s.matiere.map, t.pixel, genre) })); return m.get(t.cle); }
/** Le skin d'un héros dessiné : les mêmes aplats que son illustration de menu. */
function recolore(s, t) {
  const m = garde_robe.get(s) ?? garde_robe.set(s, new Map()).get(s);
  if (!m.has(t.cle)) { const im = s.matiere.map.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height); recolorer(d.data, c.width, c.height, s.dessin, t.niveau + 1); x.putImageData(d, 0, 0); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; m.set(t.cle, peinture({ map })); }
  return m.get(t.cle);
}
function poser(s, parent, p, genre) {
  const os = Array.from({ length: s.os }, (_, i) => { const b = new THREE.Bone(); b.position.z = i ? -s.long / s.os : 0; return b; }); os.forEach((b, i) => i && os[i - 1].add(b));
  const g = new THREE.Group(); g.position.set(...p); g.add(os[0]); const inv = os.map((_, i) => new THREE.Matrix4().makeTranslation(0, 0, (i * s.long) / s.os)), sq = new THREE.Skeleton(os, inv);
  for (const m of [matiereDe(s, genre), TRAIT]) { const o = new THREE.SkinnedMesh(s.g, m); o.bind(sq, new THREE.Matrix4()); o.frustumCulled = false; o.castShadow = m !== TRAIT; o.userData.peau = true; g.add(o); }
  parent.add(g); return { os, g };
}

// Le sabre : une lame fine à peine courbe le long de +Z, une garde ronde dorée.
function sabre(P) {
  const lame = (l0, l1, ep, bis) => { const f = new THREE.Shape(), n = 12, x = (t) => -0.09 * t * t; for (let i = 0; i <= n; i++) f[i ? 'lineTo' : 'moveTo'](x(i / n) + l0, (i / n) * 1.95); for (let i = n; i >= 0; i--) f.lineTo(x((i / n) * 0.88) + l1, (i / n) * 1.72); return new THREE.ExtrudeGeometry(f, { depth: ep, bevelThickness: bis, bevelSize: bis, bevelSegments: 1 }); };
  P.add(lame(-0.075, 0.075, 0.02, 0.012), 0xf4f5ff, { p: [0, 0.01, 0.28], r: [PI / 2, 0, 0] }); for (const y of [0.026, -0.008]) P.add(lame(0.02, 0.078, 0.006, 0.002), 0xb9bbe0, { p: [0, y, 0.28], r: [PI / 2, 0, 0], s: [1, 0.88, 1], contour: false });
  P.add(G.tube, 0xffc22e, { p: [0, 0, 0.25], r: [PI / 2, 0, 0], s: [0.19, 0.06, 0.17] }); P.add(G.tube, 0xffe27a, { p: [0, 0, 0.29], r: [PI / 2, 0, 0], s: [0.1, 0.05, 0.09], contour: false });
  P.add(G.tube, 0x8d2436, { p: [0, 0, -0.04], r: [PI / 2, 0, 0], s: [0.056, 0.56, 0.056] }); P.add(BOULE, 0xffc22e, { p: [0, 0, -0.34], s: [0.075, 0.075, 0.05] });
}
/** Une mitaine rouge, avec son gros revers. */
function mitaine(P) { P.add(BOULE, 0xe92b3a, { p: [0, 0.02, 0], s: [0.165, 0.155, 0.185] }); for (let i = 0; i < 4; i++) P.add(BOULE, 0xd42338, { p: [-0.1, 0.0, -0.125 + i * 0.083], s: [0.075, 0.1, 0.048] }); P.add(BOULE, 0xe92b3a, { p: [0.02, -0.1, 0.11], r: [0, 0.7, 0], s: [0.065, 0.06, 0.11] }); P.add(G.boule, 0xc41f35, { p: [0.15, 0.02, 0], s: [0.06, 0.13, 0.135] }); }

const HANCHE = 0.85; // le bassin ne tourne jamais à plus de 49 degrés du buste
const lgPied = (h) => h.L.pied / 0.517;
const Q = () => new THREE.Quaternion(), q1 = Q(), q2 = Q(), q3 = Q(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), MAIN = new THREE.Matrix4();

// les poings refermés sur le manche des outils, taille t. Le robot, le crabe et le pingouin gardent leurs gants : ils serrent déjà
const MAINS = { cactus: { peau: 0x92bc25, gant: 0xfcecd2, t: 1.05 }, etoile: { peau: 0x1920fc, gant: 0x1014a8, t: 1 }, renard: { peau: 0x74483c, gant: 0x37323a, t: 1.15 }, scarabee: { peau: 0x02ccbb, gant: 0x03706d, t: 1.25 }, raton: { peau: 0x685851, gant: 0x4a3e3a, t: 1 }, chouette: { peau: 0x5b3f95, gant: 0x3d2a68, t: 1.1 }, sorciere: { peau: 0xa6f02e, gant: 0x9ae02a, t: 1.1 }, citrouille: { peau: 0xded6cc, gant: 0xc9c0b6, t: 1.3 }, axolotl: { peau: 0xfec7cc, gant: 0xe78699, t: 0.95 } };
const t1 = V(), t2 = V(), t3 = V(), t4 = V(), t5 = V(), t6 = V(), qa = Q(), qb = Q(), AU_BOUT = 0.1;

export class Humain {
  constructor(id, sorts) {
    const d = PEAUX[id]; this.sorts = sorts; this.id = id; Object.assign(this, { racine: new THREE.Group(), corps: new THREE.Group(), ecrase: 0, pas: 0, marche: 0, pieds: [], haut: 4.8 }); this.racine.add(this.corps);
    this.fig = new THREE.Group(); this.fig.scale.set(TAILLE * LARGE, TAILLE, TAILLE * LARGE); this.corps.add(this.fig);
    const J = d.joints, o = this.o = {}; const os = d.os.map((n, i) => { const b = o[n] = new THREE.Bone(), p = d.parent[i]; b.position.fromArray(J[i]); if (p >= 0) b.position.sub(v1.fromArray(J[p])); return b; }); os.forEach((b, i) => (d.parent[i] >= 0 ? os[d.parent[i]] : this.fig).add(b));
    this.bassinY = J[0][1]; const sq = new THREE.Skeleton(os, J.map((p) => new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2])));
    if (d.dessine) this.visage = new VisageDessine(d, peinture, matiereDe(d.humeurs ??= { matiere: { map: d.visages }, dessin: d.dessin }, 'dessin').map);
    for (const m of [d.dessine ? [matiereDe(d, 'dessin'), this.visage.matiere] : matiereDe(d, 'peau'), TRAIT]) { const s = new THREE.SkinnedMesh(m === TRAIT && d.trait ? d.trait : d.g, m); s.bind(sq, new THREE.Matrix4()); s.frustumCulled = false; s.castShadow = m !== TRAIT; s.userData.peau = true; this.fig.add(s); }
    const dir = (a, b) => V().fromArray(J[b]).sub(v1.fromArray(J[a]));
    this.membres = [['brasG', 'avantG', 4, V(-0.5, -0.7, -0.5)], ['brasD', 'avantD', 7, V(0.5, -0.7, -0.5)]].map(([a, b, i, coude]) => { const h = dir(i, i + 1), f = dir(i + 1, i + 2); return { a: o[a], b: o[b], h: h.clone().normalize(), f: f.clone().normalize(), lh: h.length(), lf: f.length(), coude }; });
    const F = this.F = FICHES[id], lg = (nom) => F?.carrure?.[nom]?.[1] ?? 1; this.L = { cuisse: 0.7252 * lg('cuisse'), mollet: 0.6259 * lg('mollet'), pied: 0.517 * lg('pied'), talon: 0.24 * lg('pied'), bout: 0.46 * (F?.carrure?.pied?.[2] ?? 1), hanche: 0.18 * lg('bassin') }; if (d.L) this.L = d.L; this.epaules = d.epaules; const L = this.L; this.allure = F?.posture ?? {}; this.echelleJambe = (L.cuisse + L.mollet) / 1.3511;
    // cibles des mains, compatibles avec les gestes déjà écrits
    this.epaule = new THREE.Group(); this.epaule.position.y = EPAULE; this.droite = new THREE.Group(); this.epaule.add(this.droite); this.gauche = new THREE.Group(); this.leve = new THREE.Group(); this.leve.position.y = EPAULE - 1.05; this.leve.add(this.gauche); this.corps.add(this.epaule, this.leve);
    if (d.dessine && F) { this.haut = d.haut; this.allure = F.bap.posture ?? {}; this.epaules = { y0: 2.7176, y1: J[7][1], b: J[7][0], l: (this.membres[1].lh + this.membres[1].lf) / 0.6412 }; } // les gestes sont écrits pour le corps d'origine : ils suivent la largeur des épaules et la longueur des bras
    else if (d.dessine) { this.monte = J[7][1] - 2.855; this.haut = d.haut; this.epaule.position.y += this.monte; this.leve.position.y += this.monte; }
    if (F && d.dessine) this.armer(id, d, F); else if (F) this.habiller(id, d, F); else this.renard(id, d);
    const maj = this.racine.updateMatrixWorld; this.racine.updateMatrixWorld = (f) => { this.tendre(); this.outiller(); maj.call(this.racine, f); };
    this.animer(0, { allure: 0, action: null, tAction: 0, cote: 0, penche: { x: 0, z: 0 }, t: 0 });
  }

  renard(id, d) {
    const o = this.o;
    this.arme = new THREE.Group(); this.arme.add(forme(id + '-poing', serre(1, { peau: 0x74483c, gant: 0x37323a }), 0.02), forme(id + '-epee', sabre, 0.02)); this.arme.scale.setScalar(1.1); this.poing = new THREE.Group(); this.fig.add(this.arme, this.poing); this.sacs = [];
    this.visage.g.position.set(0, 0.42, 0.02); o.tete.add(this.visage.g);
    this.queue = poser(SOUPLES.queue, o.bassin, [0, -0.1, -0.26], 'poil'); this.pans = [poser(SOUPLES.panA, o.torse, [0.15, 0.42, -0.36]), poser(SOUPLES.panB, o.torse, [-0.15, 0.4, -0.36])];
    this.tissus = [...this.pans.map((p, i) => new Chaine(p.os, p.g, SOUPLES[i ? 'panB' : 'panA'].long / p.os.length, { rayon: 0.62, phase: i * 2.1, poids: 8 + i, air: 4.6 })), new Chaine(this.queue.os, this.queue.g, SOUPLES.queue.long / this.queue.os.length, { raide: [420, 46], poids: 0, air: 1.7, flotte: 0.3, phase: 1 })];
    const skin = tenueEnCours(); this.eventail = Array.from({ length: skin?.queues ?? 0 }, (_, i) => { const a = (i % 2 ? 1 : -1) * (0.38 + 0.36 * (i >> 1)), q = poser(SOUPLES.petite, o.bassin, [sin(a) * 0.1, -0.08 + (i >> 1) * 0.02, -0.26], 'poil'); q.g.rotation.set(0, -a, 0, 'YXZ'); q.a = a; return q; });
  }

  /** Un héros dessiné a déjà ses habits et ses mains : il ne prend que ses armes. */
  armer(id, d, F) {
    const o = this.o; this.sacs = []; this.libre = (n, f) => { const g = forme(id + '-' + n, f, 0.02); this.fig.add(g); (this.armesLibres ??= []).push(g); return g; };
    this.arme = new THREE.Group(); this.poing = new THREE.Group(); this.arme.taille = this.poing.taille = F.bap.taille ?? 1; this.fig.add(this.arme, this.poing);
    this.visage.g.position.set(...(F.bap.tete ?? [0, 0.4, 0])); o.tete.add(this.visage.g); this.poignets = [o.mainD.position.clone(), o.mainG.position.clone()];
    F.bap.armer?.(this); if (F.deux) { this.epaule.position.y = EPAULE - 1.05; this[F.deux] = [this.gauche, this.droite]; this.bras = [-1, 1].map((k) => { const b = new THREE.Object3D(); b.position.set(k * 1.08, 1.45, 0); return b; }); }
  }

  /** Prépare les outils de couture, puis laisse la fiche du héros habiller le corps. */
  habiller(id, d, F) {
    const o = this.o, nom = Object.fromEntries(d.os.map((n, i) => [n, d.joints0[i]])), attaches = {}; // chaque os porte ses pièces, étirées comme lui
    const sur = (n) => attaches[n] ??= (() => { const g = new THREE.Group(), i = d.os.indexOf(n); if (d.etire) { g.matrixAutoUpdate = false; g.matrix.copy(d.etire[i]); } o[n].add(g); return g; })();
    this.J = nom; this.haut = F.haut; const pos = d.pos0;
    this.Z = (x, y, s = 1) => { const X = (x - 512) / 262, Y = (1000 - y) / 262; let z = null; for (const e of [0.035, 0.06, 0.1]) { for (let i = 0; i < pos.length; i += 3) if (abs(pos[i] - X) < e && abs(pos[i + 1] - Y) < e && (z === null || pos[i + 2] * s > z)) z = pos[i + 2] * s; if (z !== null) return z * s; } return 0.2 * s; };
    this.B = (y) => { const Y = (1000 - y) / 262, q = { x: 0, a: 0, b: 0 }; for (let i = 0; i < pos.length; i += 3) if (abs(pos[i + 1] - Y) < 0.045 && abs(pos[i]) < 0.36) { q.x = max(q.x, abs(pos[i])); if (abs(pos[i]) < 0.12) { q.a = max(q.a, pos[i + 2]); q.b = min(q.b, pos[i + 2]); } } return q; };
    this.libre = (n, f) => { const g = forme(id + '-' + n, f, 0.02); this.fig.add(g); (this.armesLibres ??= []).push(g); return g; };
    // une pièce dessinée dans le repère du corps debout, accrochée à un os ; propre : déjà dans le repère de l'os
    this.coudre = (n, f, os, propre) => { const g = forme(id + '-' + n, f, 0.019); g.children[0].userData.petit = true; if (!propre) g.position.fromArray(nom[os]).negate(); sur(os).add(g); return g; };
    this.pied = (n, f) => { const g = forme(id + '-pied' + n, f, 0.019); sur('pied' + n).add(g); return g; };
    this.arme = new THREE.Group(); this.poing = new THREE.Group(); this.fig.add(this.arme, this.poing); this.main = (n, f, e) => { const g = n === 'D' ? this.arme : this.poing; const o = forme(id + '-main' + n, f, 0.02); o.userData.main = true; g.add(o); g.taille = e; g.scale.setScalar(e); };
    let rang = 0; this.voile = (spec, os) => { const cle = id + '-voile' + rang++, s = VOILES.get(cle) ?? VOILES.set(cle, (() => { const v = nappe(spec); return { ...v, matiere: peinture({ map: v.map }) }; })()).get(cle), pas = s.long / s.os, J = nom[os], os_ = Array.from({ length: s.os }, (_, i) => { const b = new THREE.Bone(); b.position.y = i ? -pas : 0; return b; }); os_.forEach((b, i) => i && os_[i - 1].add(b));
      const g = new THREE.Group(); g.position.set(-J[0], s.haut - J[1], -J[2]); g.add(os_[0]); const sq = new THREE.Skeleton(os_, os_.map((_, i) => new THREE.Matrix4().makeTranslation(0, i * pas - s.haut, 0))); for (const m of [matiereDe(s, 'tissu'), TRAIT]) { const q = new THREE.SkinnedMesh(s.g, m); q.bind(sq, new THREE.Matrix4()); q.frustumCulled = false; q.castShadow = m !== TRAIT; q.userData.peau = true; g.add(q); } sur(os).add(g); return { os: os_, g }; };
    this.souple = (n, spec, os, p) => poser(SOUPLESSE.get(id + n) ?? SOUPLESSE.set(id + n, souple(spec)).get(id + n), sur(os), p, 'poil');
    this.visage = new Visage(peinture, TRAIT, F.tete); this.visage.g.position.set(...F.tetePos); this.visage.g.scale.setScalar(F.teteTaille); o.tete.add(this.visage.g); const p = forme(id + '-tete', F.tete.pieces, 0.021); p.scale.set(...(F.tete.piecesTaille ?? [1, 1, 1])); p.position.y = F.tete.piecesHaut ?? 0; this.visage.g.add(p);
    this.sacs = []; F.habiller(this); if (F.deux) { this.epaule.position.y = EPAULE - 1.05; this[F.deux] = [this.gauche, this.droite]; this.bras = [-1, 1].map((k) => { const b = new THREE.Object3D(); b.position.set(k * 1.08, 1.45, 0); return b; }); }
  }

  /** Un tissu : il pend, se soulève dans la course et suit les jambes. devant : un pan accroché devant. */
  onde(n, c, repos, course, vent, devant) {
    const l = this.jambes, v = min(1, c.m + (c.dash ? 1 : 0)), pousse = devant ? min(0, min(l[0], l[1])) * 0.75 : max(0, l[0], l[1]) * (n.pousse ?? 0.35); const N = n.os.length;
    n.os.forEach((b, i) => { b.rotation.set((i ? 0 : pousse) + (repos + (course - repos) * v) * (i ? 0.45 : 1) * (i && devant ? -0.6 : 1) + sin(c.t * (2 + v * 8) - i * 0.9) * vent * (0.35 + v * 0.8) * (i / N + 0.3), 0, sin(c.t * (1.6 + v * 5) - i * 0.8) * vent * 0.4 - c.vrille * 0.05); });
    n.os[0].rotation.x -= (this.o.bassin.rotation.x + (devant ? 0 : this.o.ventre.rotation.x)) * 0.8;
  }

  /** Oriente une main selon le héros : dans l'axe de l'avant-bras, paume au ciel, ou sur la cible. f : direction de l'avant-bras. */
  orienter(g, f, k, cible) {
    const mode = this.metier ? 'cible' : this.F.orientation; if (mode === 'cible' || (mode === 'marteau' && k > 0)) { g.quaternion.copy(cible); return; }
    if (mode === 'marteau') { g.quaternion.copy(cible); return; }
    const z = v1, y = v3; if (mode === 'paume') { z.copy(f); z.y *= 0.15; z.z += 0.5; z.x += k * 0.25; z.normalize(); y.set(0, 1, 0); } else { z.copy(f); y.set(0, 0.5, -1); }
    v4.crossVectors(y, z).normalize(); y.crossVectors(z, v4); g.quaternion.setFromRotationMatrix(MAIN.makeBasis(v4, y, z));
  }

  /** Place les deux mains au bout des bras. */
  placer(m, g, cible, base, k, voulu) {
    this.plier(m, cible, base); const av = q2.copy(base).multiply(m.a.quaternion), p = g.position.copy(m.a.position).applyQuaternion(base).add(this.origine).add(v1.copy(m.h).multiplyScalar(m.lh).applyQuaternion(av)); av.multiply(m.b.quaternion); const f = v2.copy(m.f).applyQuaternion(av); p.addScaledVector(f, m.lf + (this.F.orientation === 'avant' ? 0.2 : 0.06) + (this.F.bap?.prise ?? 0) * !!this.poignets);
    this.orienter(g, f, k, voulu); g.scale.setScalar(g.taille);
    if (this.poignets) { // les gants dessinés grossissent et partent au bout du bras
      const b = k > 0 ? this.o.mainD : this.o.mainG, l = this.allonge && this.enCoup ? max(0, v1.copy(cible).sub(p).length() - 0.3) : 0, t = (k > 0 ? this.droite : this.gauche).scale.x; b.position.copy(this.poignets[k > 0 ? 0 : 1]).addScaledVector(m.f, l); b.scale.setScalar(t); p.addScaledVector(f, l);
    }
    if (this.pistons) { const t = this.pistons[k > 0 ? 1 : 0], d = v1.copy(cible).sub(p), l = d.length(); t.visible = !!this.allonge && l > 0.45 && !!this.enCoup; if (t.visible) { t.position.copy(p); d.normalize(); v3.set(0, 1, 0); v4.crossVectors(v3, d).normalize(); v3.crossVectors(d, v4); t.quaternion.setFromRotationMatrix(MAIN.makeBasis(v4, v3, d)); t.scale.z = l; p.copy(cible); g.quaternion.copy(t.quaternion); } }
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
    const o = this.o, base = q3.copy(o.bassin.quaternion).multiply(o.ventre.quaternion).multiply(o.torse.quaternion); (this.base ??= Q()).copy(base);
    this.origine = (this.origine ?? V()).copy(o.torse.position).applyQuaternion(q1.copy(o.bassin.quaternion).multiply(o.ventre.quaternion)).add(v1.copy(o.ventre.position).applyQuaternion(o.bassin.quaternion)).add(o.bassin.position);
    if (this.F) { const Z_ = this.epaules, mise = (c, k) => { if (!Z_) return; c.x = Z_.b ? k * Z_.b + (c.x - k * 0.2863) * Z_.l : c.x * Z_.x; c.y = Z_.y1 + (c.y - Z_.y0) * Z_.l; if (!this.allonge) c.z *= Z_.l; }; const c = this._d ??= V(), E = this.epaule; this.droite.updateMatrix(); E.updateMatrix(); q1.copy(E.quaternion).multiply(this.droite.quaternion); const qd = this._q ??= Q(); qd.copy(q1); c.copy(this.droite.position).applyQuaternion(E.quaternion).add(E.position).divide(this.fig.scale); mise(c, 1); this.placer(this.membres[1], this.arme, c, base, 1, qd); this.arme.scale.multiply(this.droite.scale); c.copy(this.gauche.position); c.y += EPAULE - 1.05; c.divide(this.fig.scale); mise(c, -1); this.placer(this.membres[0], this.poing, c, base, -1, this.gauche.quaternion); this.poing.scale.multiply(this.gauche.scale); this.F.apres?.(this); return; }
    const E = this.epaule, cible = this._d ??= V(); this.droite.updateMatrix(); E.updateMatrix();
    cible.copy(this.droite.position).applyQuaternion(E.quaternion).add(E.position).divide(this.fig.scale); this.plier(this.membres[1], cible, base);
    // la main ne quitte jamais le poignet, même si la cible est trop loin
    const m = this.membres[1], av = q2.copy(base).multiply(m.a.quaternion), p = v1.copy(m.a.position).applyQuaternion(base).add(this.origine).add(v2.copy(m.h).multiplyScalar(m.lh).applyQuaternion(av)); av.multiply(m.b.quaternion); p.add(v2.copy(m.f).multiplyScalar(m.lf + 0.17).applyQuaternion(av));
    this.arme.position.copy(p); this.arme.quaternion.copy(E.quaternion).multiply(this.droite.quaternion);
    cible.copy(this.gauche.position); cible.y += this.leve.position.y; cible.divide(this.fig.scale); this.plier(this.membres[0], cible, base);
    const g = this.membres[0], ag = q2.copy(base).multiply(g.a.quaternion), w = this.poing.position.copy(g.a.position).applyQuaternion(base).add(this.origine).add(v2.copy(g.h).multiplyScalar(g.lh).applyQuaternion(ag)); ag.multiply(g.b.quaternion); const f = v2.copy(g.f).applyQuaternion(ag); w.addScaledVector(f, g.lf + 0.15);
    v1.copy(f).negate(); v3.set(-1, 0.25, 0.1); v4.crossVectors(v1, v3).normalize(); v3.crossVectors(v4, v1); this.poing.quaternion.setFromRotationMatrix(MAIN.makeBasis(v1, v3, v4));
  }

  /** La démarche selon la direction du pas par rapport à la visée : z = vers la souris, x = vers la gauche du héros.
   *  Le bassin se tourne vers le pas (à l'envers quand il recule), le buste reste sur la souris, et ce qui manque se fait en pas de côté. */
  demarche(dt, e) {
    const D = this.dir ??= { x: 0, z: 1, hanche: 0, recule: false }, P = e.penche, l = Math.hypot(P.x, P.z), net = l > 0.15 && !this.F?.flotte, k = min(1, dt * 13);
    D.x += ((net ? P.x / l : 0) - D.x) * k; D.z += ((net ? P.z / l : 1) - D.z) * k; const cap = Math.atan2(D.x, D.z);
    D.recule = abs(cap) > (D.recule ? 1.75 : 2.0); const vers = D.recule ? cap - Math.sign(cap) * PI : cap; // deux seuils : pas de tremblement entre côté et arrière
    D.hanche += (min(HANCHE, max(-HANCHE, vers)) * min(1, this.marche) - D.hanche) * min(1, dt * 11); if (!dt) D.hanche = 0;
    const h = D.hanche, long = 1 - 0.22 * max(0, -D.z) - 0.12 * abs(D.x);
    return { cap, h, long, av: (D.z * cos(h) + D.x * sin(h)) * long, co: (D.x * cos(h) - D.z * sin(h)) * long, face: max(0, D.z), dos: max(0, -D.z), cote: D.x };
  }

  /** La hauteur du point le plus bas des deux semelles sous le bassin : le héros est posé dessus, il ne flotte pas et ne s'enfonce pas. */
  semelle() {
    const o = this.o, L = this.L; let bas = 9;
    for (const n of ['G', 'D']) {
      const c = o['cuisse' + n], g = o['mollet' + n], p = o['pied' + n]; q1.copy(o.bassin.quaternion); v1.copy(c.position).applyQuaternion(q1); q1.multiply(c.quaternion); v1.add(v2.copy(g.position).applyQuaternion(q1)); q1.multiply(g.quaternion); v1.add(v2.copy(p.position).applyQuaternion(q1)); q1.multiply(p.quaternion);
      for (const z of [-L.talon, L.bout]) bas = min(bas, v1.y + v2.set(0, -L.pied, z).applyQuaternion(q1).y);
    }
    return bas;
  }

  animer(dt, e) {
    this.marche += (e.allure - this.marche) * min(1, dt * 12); const W = this.demarche(dt, e); this.pas += dt * 12.5 * this.marche * (1 + 0.24 * W.dos + 0.12 * abs(W.cote)); this.ecrase *= Math.exp(-dt * 9);
    const m = min(1.1, this.marche), c = this.corps, o = this.o, dash = e.action === 'dash', s = e.action && !dash ? this.sorts[e.action] : null, E = this.epaule, r = this.pas, t = e.t, repos = 1 - min(1, m);
    c.position.y = dash ? 0.22 : 0; c.rotation.set(e.penche.z * 0.12, 0, -e.penche.x * 0.13); c.scale.set(1 + this.ecrase * 0.18, 1 - this.ecrase * 0.25, 1 + this.ecrase * 0.18);

    // k monte jusqu'à 1 à l'impact ; q suit le balayage de l'épée
    const im = s?.impact || 0.1, k = s ? (e.tAction < im ? e.tAction / im : max(0, 1 - (e.tAction - im) / max(0.05, s.duree - im))) : 0, sens = e.cote ? 1 : -1, q = s ? doux(e.tAction / (s.duree * 0.6)) : 0, fente = s && !s.tourne ? sin(PI * min(1, e.tAction / s.duree)) : 0;
    const vrille = s && !s.tourne ? sens * (0.75 - 1.5 * q) * (this.F?.vrille ?? 1) : 0; this.enCoup = !!s;

    // jambes : la semelle la plus basse touche toujours le sol
    let appui = 0;
    // foulée en course, garde fléchie à l'arrêt, fente pendant le coup
    const garde = repos * (1 - fente), souffle = sin(t * 2.6) * 0.5 + 0.5;
    [['G', 0], ['D', PI]].forEach(([n, d], i) => {
      const L = this.L, f = sin(r + d), leve = max(0, cos(r + d)), K = i ? 1 : -1;
      const fa = f * W.av, larg = dash ? 0 : f * W.co * 0.72 * m; // la foulée se partage entre l'axe du bassin et le côté
      let a = -fa * 0.95 * m - (0.18 - 0.1 * W.dos) * m, g = (0.3 + 1.35 * leve * (1 - 0.35 * W.dos - 0.2 * abs(W.co))) * m, p = (fa > 0 ? -0.25 : 0.45) * abs(fa) * m;
      a += garde * (i ? 0.2 : -0.5) + fente * repos * (i ? 0.55 : -0.85); g += garde * (i ? 0.32 : 0.62) + fente * repos * (i ? 0.3 : 0.8); p += garde * (i ? -0.5 : -0.12) + fente * repos * (i ? -0.45 : 0.05);
      const A = this.allure; if (!dash) { a -= (A.flex ?? 0) * 0.5; g += A.flex ?? 0; p -= (A.flex ?? 0) * 0.5; }
      if (dash) { a = i ? 0.95 : -1.25; g = i ? 0.55 : 1.5; p = 0.5; }
      if (this.F?.flotte && !e.assis) { a = (i ? 0.1 : -0.42) + 0.35 * m + sin(t * 1.7 + i * 2) * 0.05; g = (i ? 0.45 : 0.7) + 0.2 * m; p = 0.22; }
      if (e.assis) { const w = e.assis; a += (-1.42 - a) * w; g += ((i ? 0.75 : 0.3) - g) * w; p += (0.1 - p) * w; }
      const f3 = a + g + p; appui = max(appui, (L.cuisse * cos(a) + L.mollet * cos(a + g)) * cos(larg) + L.pied * cos(f3) + max(-L.talon * sin(f3), L.bout * sin(f3)));
      o['cuisse' + n].rotation.set(a, 0, K * (0.05 + 0.07 * abs(W.co) * m + garde * 0.16 + fente * 0.08 + (A.ecart ?? 0) * (1 - 0.5 * m)) + larg); o['mollet' + n].rotation.x = g; o['pied' + n].rotation.set(p, K * 0.12, -K * (garde * 0.1 + (A.ecart ?? 0) * (1 - 0.5 * m)) - larg);
    });
    this.jambes = [o.cuisseG.rotation.x, o.cuisseD.rotation.x]; if (this.F?.flotte && !e.assis) appui = 1.52 * this.echelleJambe + this.F.flotte + sin(t * 2.2) * 0.07;
    if (e.assis) appui += (0.52 * lgPied(this) - appui) * e.assis;
    const P_ = this.allure; o.bassin.position.set(0, this.L.hanche + appui * 0.985 + 0.01 - souffle * garde * 0.008 + abs(sin(r)) * 0.07 * m, fente * repos * 0.12); const pl = m * (1 - 0.35 * abs(W.cote) - 1.15 * W.dos); // en reculant, il se redresse
    o.bassin.rotation.set(0.1 * pl + (dash ? 0.6 : 0), W.h + sin(r) * 0.16 * W.av * m + vrille * 0.3 + garde * 0.3, cos(r) * 0.05 * m);
    o.ventre.rotation.set((P_.dos ?? 0) + 0.1 * pl + garde * 0.1 + fente * 0.16, -W.h * 0.45 - sin(r) * 0.14 * W.av * m + vrille * 0.35, 0); o.torse.rotation.set(0.14 * pl + garde * 0.04 - souffle * 0.04 * garde, -W.h * 0.55 - sin(r) * 0.18 * W.av * m + vrille * 0.35, 0);
    o.tete.rotation.set((P_.nuque ?? -(P_.dos ?? 0)) - 0.3 * pl - garde * 0.1 - fente * 0.1 - (dash ? 0.5 : 0) - 0.05, -vrille * 0.75 + sin(r) * 0.13 * W.av * m - garde * 0.28 + sin(t * 0.9) * 0.08 * garde, sin(t * 1.3) * 0.03 * garde);

    if (!e.assis && !this.F?.flotte) o.bassin.position.y = 0.01 - this.semelle() - souffle * garde * 0.008 + abs(sin(r)) * 0.11 * m;

    // les bras ne pompent que face à la marche ; de côté et en reculant, l'arme reste en garde vers la souris
    const mb = m * doux(W.face * 1.25), rb = 1 - min(1, mb); if (this.metier) gestes(this, e, { m: mb, r, t, souffle, dash }); else if (this.F) this.mainsDe(e, { m: mb, r, t, k, s, dash, repos: rb, souffle, vrille, avant: s && e.tAction < im }); else this.epee(e, { m: mb, r, t, repos: rb, souffle, s, dash, sens, q });

    // visage : l'humeur suit ce qu'il fait
    const T = this.temps ??= { mal: 0, rage: 0, vie: this.ecrase }; if (this.ecrase > T.vie + 0.12 && !s) T.mal = 0.45; T.vie = this.ecrase; T.mal -= dt; T.rage = s ? 0.55 : T.rage - dt;
    this.visage.animer(dt, e.humeur ?? (T.mal > 0 ? 'aie' : T.rage > 0 ? 'colere' : dash ? 'fonce' : 'calme'), -o.tete.rotation.y * 1.2, t); this.sacs.forEach((g, i) => { g.rotation.x = -max(0, sin(r * 2 + i)) * 0.16 * m; });

    const vent = m * min(1, max(0, 0.7 + 0.7 * cos(W.cap))), fuite = min(1.1, max(-1.1, W.cap)) * vent; // les tissus partent à l'opposé du pas
    if (o.queue0) this.balancer(dt, t, vent, dash);
    if (this.poignets) return; if (this.F) { this.F.suivre?.(this, { m: vent, r, t, dash, vrille }); return; }
    // queue et foulard : une onde qui descend, plus tendue quand il court
    const v = min(1, vent + (dash ? 1 : 0)); this.queue.os.forEach((b, i) => b.rotation.set((i === 0 ? 0.35 - v * 0.3 : i < 3 ? 0.3 - v * 0.33 : i < 5 ? 0.22 - v * 0.1 : -0.42 + v * 0.36) + sin(t * (2.2 + v * 3) - i * 0.6) * 0.05, (i === 0 ? 0.35 * garde + (fuite - W.h * vent) * 0.8 : 0) + sin(t * (1.7 + v * 3.2) - i * 0.6) * (0.13 + v * 0.03) - vrille * 0.12, 0));
    this.eventail.forEach(({ os }, n) => os.forEach((b, i) => b.rotation.set((i === 0 ? 0.45 - v * 0.25 : i < 3 ? 0.34 - v * 0.3 : -0.3 + v * 0.3) + sin(t * (2.2 + v * 4) - i * 0.8 + n * 1.3) * 0.07, sin(t * 1.8 - i * 0.7 + n) * 0.08, 0)));
    if (!this.tissus[0].pret) this.pans.forEach(({ os }, n) => os.forEach((b, i) => b.rotation.set(i ? 0.02 : -1.05, i ? 0 : n ? 0.4 : -0.35, 0)));
    this.racine.getWorldPosition(v4); for (const c of this.tissus) c.maj(dt, v4);
  }

  /** Le héros range son arme et sort son outil. metier : { genre, c, d } ou null pour reprendre l'arme. */
  outiller() {
    const m = this.metier, cle = m ? m.genre + m.c : '', o = this.o, M = MAINS[this.id];
    if (cle !== (this.cleOutil ?? '')) {
      this.cleOutil = cle; this.outil?.removeFromParent(); this.outil = m ? outil(m) : null; if (this.outil) this.fig.add(this.outil);
      if (m && M) this.poings = [1, -1].map((k) => { const g = forme(this.id + '-tient' + k, serre(k, M), 0.02); g.scale.setScalar(M.t); this.outil.add(g); return g; }); // ils sont fixés au manche : ils ne peuvent pas le lâcher
    }
    if (!m) { if (this.ranges) { for (const [g, v] of this.ranges) g.visible = v; this.ranges = null; if (M) for (const n of ['mainD', 'mainG']) o[n]?.scale.setScalar(1); } return; }
    this.ranges ??= this.armes(M).map((g) => [g, g.visible]); for (const [g] of this.ranges) g.visible = false;
    const [G_, D] = this.membres, g = this.outil, frappe = this.enRecolte, but = t5.copy(this.arme.position); g.quaternion.copy(this.arme.quaternion);
    if (frappe) { // pendant le coup, les deux bras tendus décrivent un arc devant lui, à la hauteur de ses épaules
      const e = t1.copy(D.a.position).applyQuaternion(this.base), w = t2.copy(G_.a.position).applyQuaternion(this.base), l = e.distanceTo(w) / 2, R = (D.lh + D.lf + AU_BOUT) * 0.93, r = Math.sqrt(max(R * R - l * l, R * R * 0.3)); but.copy(e).add(w).multiplyScalar(0.5).add(this.origine); but.x += l * 0.9 * this.coteCoup; but.y += sin(this.arcCoup) * r; but.z += cos(this.arcCoup) * r;
    }
    g.position.copy(this.tenir(D, but)); this.arme.position.copy(g.position);
    const axe = t6.set(0, 0, 1).applyQuaternion(g.quaternion), deux = frappe && this.saisir(G_, g.position, axe); if (M) { this.poings[1].visible = true; this.poings[1].position.set(0, 0, 0); }
    if (deux) { this.poing.position.copy(this.tenir(G_, but.copy(g.position).addScaledVector(axe, deux))); if (M) this.poings[1].position.z = deux; }
    else if (M) { this.poings[1].position.copy(this.bout(G_, t1)).sub(g.position).applyQuaternion(qb.copy(g.quaternion).invert()); } // l'autre main reste libre, le poing fermé
    if (M) for (const n of ['mainD', 'mainG']) o[n]?.scale.setScalar(0.02);
  }
  /** Où finit un bras, le milieu de la paume, dans le repère du corps. */
  bout(m, r) { const av = qa.copy(this.base).multiply(m.a.quaternion); r.copy(m.a.position).applyQuaternion(this.base).add(this.origine).add(t2.copy(m.h).multiplyScalar(m.lh).applyQuaternion(av)); return r.add(t2.copy(m.f).multiplyScalar(m.lf + AU_BOUT).applyQuaternion(av.multiply(m.b.quaternion))); }
  /** Plie un bras jusqu'à ce que sa paume soit sur la cible. Rend l'endroit atteint. */
  tenir(m, cible) { const vise = t3.copy(cible); for (let i = 0; i < 4; i++) { this.plier(m, vise, this.base); this.bout(m, t1); vise.add(t4.copy(cible).sub(t1)); } return t1; }
  /** À quelle hauteur du manche l'autre main peut serrer, 0 si elle n'y arrive pas. */
  saisir(m, p, axe) { const e = t1.copy(m.a.position).applyQuaternion(this.base).add(this.origine), L = m.lh + m.lf + AU_BOUT; for (const z of [0.42, 0.34, 0.5, 0.27, 0.6, -0.27, 0.7, -0.34]) if (t2.copy(p).addScaledVector(axe, z).distanceTo(e) < L * 0.98) return z; return 0; }
  /** Tout ce que le héros tient. mains : avec ses mains, que les poings refermés remplacent. */
  armes(mains) { return [...this.arme.children, ...this.poing.children].filter((g) => mains || !g.userData.main).concat(this.armesLibres ?? [], this.lampe ?? [], this.eaux ?? []); }

  /** La queue d'un héros dessiné : elle ondule, s'allonge derrière lui en course et prend du retard quand il tourne. */
  balancer(dt, t, vent, dash) {
    const Q_ = this.F.bap.queue, m = this.racine.matrixWorld.elements, cap = Math.atan2(m[8], m[10]), R = this.traine ??= { cap, retard: 0, v: 0 }; let d = cap - R.cap; d = Math.atan2(sin(d), cos(d)); R.cap = cap;
    R.retard = min(1.3, max(-1.3, (R.retard - d) * Math.exp(-dt * 7))); R.v += (min(1, vent + (dash ? 1 : 0)) - R.v) * min(1, dt * 7); const v = R.v;
    for (let i = 0; this.o['queue' + i]; i++) { const b = this.o['queue' + i], [a, c] = i ? Q_.suite : Q_.racine, onde = t * (1.9 + v * 5.5) - i * 0.75, k = i ? 0.09 + 0.02 * i : 0.05; b.rotation.set(a[0] + (c[0] - a[0]) * v + sin(onde * 0.8 + 1) * k * 0.5, a[1] + (c[1] - a[1]) * v + sin(onde) * k + R.retard * (i ? 0.22 : 0.3), a[2] + (c[2] - a[2]) * v + sin(onde + 0.6) * k * 0.6); }
  }

  mainsDe(e, c) { this.epaule.rotation.set(0, 0, 0); this.gauche.scale.setScalar(1); this.droite.scale.setScalar(1); this.F.mains(this, e, c); if (this.poignets) this.F.bap.ajuster?.(this, e, c); }

  epee(e, { m, r, t, repos, souffle, s, dash, sens, q }) {
    const E = this.epaule, c = this.corps;
    // mains : l'épée est tenue prête, traîne derrière en course et balaie devant pendant le coup
    let x = 0.75, y = -0.12 + souffle * 0.05 - 0.1 * m, z = 0.5 * repos - (0.12 + sin(r) * 0.22) * m; E.rotation.set(0, 0, 0); this.droite.rotation.set(0.44 * repos + 0.3 * m, 0.7 * repos + (PI - 0.55) * m, 0.95 * repos, 'YXZ');
    let gx = -0.62, gy = 1.0 - 0.02 * souffle + 0.12 * m, gz = 0.35 * repos + (0.18 - sin(r) * 0.5) * m;
    if (s) {
      x = 0.12; z = 0.98; y = 0.12; this.droite.rotation.set(0, 0, 0); gx = -0.72; gy = 1.15; gz = -0.2;
      if (s.tourne) { c.rotation.y = e.tAction * 17; x = 0.6; z = 0.6; this.droite.rotation.y = 0.8; gx = -0.95; gy = 1.3; gz = 0; } else { E.rotation.y = sens * (1.75 - 3.4 * q); E.rotation.z = -sens * 0.22 * (1 - 2 * q); y += 0.25 * (1 - 2 * q); }
    } else if (dash) { x = 0.55; y = 0; z = -0.65; this.droite.rotation.set(-0.1, PI - 0.2, 0, 'YXZ'); gx = -0.55; gy = 1.1; gz = -0.6; }
    this.droite.position.set(x, y, z); this.gauche.position.set(gx, gy, gz); this.gauche.rotation.set(0, 0, 0);
  }
}
