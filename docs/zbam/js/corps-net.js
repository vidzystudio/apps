// Le corps dessiné : des volumes simples et lisses (chemise, pantalon bouffant, avant-bras) enroulés autour des os.
import * as THREE from './lib/three.module.js';
const { sin, cos, PI, min, max } = Math, V = (p) => new THREE.Vector3(...p), melange = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);

/** Une manche de tissu : étapes [point, demi-largeur, demi-profondeur, { os: poids }] reliées en douceur, aux plis donnés par pli(t, a). */
function gaine(S, os, etapes, couleur, { tours = 20, pas = 6, pli = () => 0, bouts = true } = {}) {
  const C = new THREE.CatmullRomCurve3(etapes.map((e) => V(e[0])), false, 'centripetal'), n = (etapes.length - 1) * pas, base = S.pos.length / 3, X = new THREE.Vector3(), Z = new THREE.Vector3(), T = new THREE.Vector3(), p = new THREE.Vector3();
  const lisse = (i, f, k) => { const g = (j) => etapes[min(etapes.length - 1, max(0, j))][k], a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3); };
  const anneau = (t, serre = 1) => {
    const i = min(etapes.length - 2, Math.floor(t * (etapes.length - 1))), f = t * (etapes.length - 1) - i; C.getPoint(t, p); C.getTangent(t, T); X.set(1, 0, 0).addScaledVector(T, -T.x).normalize(); Z.crossVectors(X, T).normalize();
    const rx = lisse(i, f, 1) * serre, rz = lisse(i, f, 2) * serre, P = {}; for (const [e, k] of [[etapes[i], 1 - f], [etapes[i + 1], f]]) for (const o in e[3]) P[o] = (P[o] ?? 0) + e[3][o] * k;
    const l = Object.entries(P).sort((a, b) => b[1] - a[1]).slice(0, 4), s = l.reduce((a, b) => a + b[1], 0);
    for (let j = 0; j <= tours; j++) { const a = (j / tours) * 2 * PI, q = 1 + pli(t, a); S.pos.push(p.x + X.x * cos(a) * rx * q + Z.x * sin(a) * rz * q, p.y + X.y * cos(a) * rx * q + Z.y * sin(a) * rz * q, p.z + X.z * cos(a) * rx * q + Z.z * sin(a) * rz * q); S.col.push(...couleur); for (let k = 0; k < 4; k++) { S.si.push(l[k] ? os.indexOf(l[k][0]) : 0); S.sw.push(l[k] ? l[k][1] / s : 0); } }
  };
  const ts = [...(bouts ? [[0, 0.02], [0, 0.8]] : []), ...Array.from({ length: n + 1 }, (_, i) => [i / n, 1]), ...(bouts ? [[1, 0.8], [1, 0.02]] : [])]; for (const [t, s] of ts) anneau(t, s);
  for (let i = 0; i < ts.length - 1; i++) for (let j = 0; j < tours; j++) { const a = base + i * (tours + 1) + j, b = a + tours + 1; S.idx.push(a, b, a + 1, b, b + 1, a + 1); }
}

/** Le corps du renard : chemise blanche aux manches roulées, pantalon gris bouffant serré à la cheville. */
export function corpsRenard(d, teintes) {
  const J = Object.fromEntries(d.os.map((n, i) => [n, d.joints0[i]])), S = { pos: [], col: [], si: [], sw: [], idx: [] }, c = Object.fromEntries(Object.entries(teintes).map(([k, h]) => [k, new THREE.Color(h).toArray()])), os = d.os;
  gaine(S, os, [[[0, 2.2, 0], 0.235, 0.19, { bassin: 1 }], [[0, 2.27, 0.005], 0.3, 0.25, { bassin: 0.6, ventre: 0.4 }], [[0, 2.38, 0.01], 0.335, 0.275, { ventre: 0.8, bassin: 0.2 }], [[0, 2.55, 0.015], 0.325, 0.265, { ventre: 0.4, torse: 0.6 }], [[0, 2.74, 0.01], 0.335, 0.26, { torse: 1 }], [[0, 2.88, 0], 0.29, 0.22, { torse: 1 }], [[0, 2.99, 0], 0.17, 0.16, { torse: 1 }], [[0, 3.12, 0.01], 0.12, 0.12, { torse: 0.5, tete: 0.5 }]], c.chemise, { tours: 30, pli: (t, a) => (0.035 * sin(a * 5 + 1) + 0.03 * sin(a * 3 + t * 5)) * max(0, 1 - t * 1.9) + 0.018 * sin(a * 4 + t * 9) * sin(PI * t) });
  gaine(S, os, [[[0, 2.3, 0], 0.255, 0.205, { bassin: 1 }], [[0, 2.18, 0], 0.285, 0.235, { bassin: 1 }], [[0, 2.04, -0.005], 0.33, 0.27, { bassin: 1 }], [[0, 1.93, 0], 0.32, 0.255, { bassin: 0.8, cuisseG: 0.1, cuisseD: 0.1 }], [[0, 1.82, 0], 0.17, 0.17, { bassin: 0.6, cuisseG: 0.2, cuisseD: 0.2 }]], c.pantalon, { tours: 28 });
  for (const [n, k] of [['G', -1], ['D', 1]]) {
    const [E, C, M] = [J['bras' + n], J['avant' + n], J['main' + n]], [H, G, P] = [J['cuisse' + n], J['mollet' + n], J['pied' + n]], b = 'bras' + n, a = 'avant' + n, cu = 'cuisse' + n, mo = 'mollet' + n, pi = 'pied' + n, B = (f) => melange(E, C, f), A = (f) => melange(C, M, f), L = (f) => melange(H, G, f), R = (f) => melange(G, P, f);
    const pliM = (t, q) => 0.05 * sin(q * 2 + t * 11) * t + 0.03 * sin(q * 5 + t * 4) * t;
    gaine(S, os, [[[E[0] - k * 0.13, E[1] + 0.02, 0], 0.13, 0.14, { torse: 1 }], [[E[0] - k * 0.02, E[1] + 0.02, 0], 0.15, 0.165, { torse: 0.5, [b]: 0.5 }], [B(0.25), 0.158, 0.17, { [b]: 0.9, torse: 0.1 }], [B(0.55), 0.172, 0.18, { [b]: 1 }], [B(0.8), 0.185, 0.195, { [b]: 1 }], [B(0.92), 0.165, 0.175, { [b]: 1 }]], c.chemise, { pli: pliM });
    gaine(S, os, [[B(0.8), 0.17, 0.18, { [b]: 1 }], [B(0.83), 0.215, 0.222, { [b]: 1 }], [B(0.98), 0.205, 0.212, { [b]: 1 }], [B(1.0), 0.16, 0.165, { [b]: 1 }]], c.chemise, { pas: 4 }); // le revers roulé
    gaine(S, os, [[B(0.85), 0.09, 0.09, { [b]: 1 }], [A(0), 0.093, 0.093, { [b]: 0.5, [a]: 0.5 }], [A(0.35), 0.1, 0.1, { [a]: 1 }], [A(1), 0.075, 0.08, { [a]: 1 }], [A(1.3), 0.07, 0.075, { [a]: 1 }]], c.poil, { tours: 16 });
    const pliJ = (t, q) => 0.035 * sin(q * 3 + t * 8 + k) * sin(PI * t) + (t > 0.72 ? 0.05 * sin(q * 7) * sin((PI * (t - 0.72)) / 0.28) : 0);
    gaine(S, os, [[[H[0] - k * 0.01, 2.06, 0], 0.17, 0.2, { bassin: 1 }], [[H[0] + k * 0.015, 1.9, 0], 0.2, 0.235, { bassin: 0.45, [cu]: 0.55 }], [L(0.3), 0.23, 0.255, { [cu]: 1 }], [L(0.65), 0.228, 0.24, { [cu]: 1 }], [L(0.9), 0.205, 0.215, { [cu]: 0.75, [mo]: 0.25 }], [R(0.1), 0.208, 0.218, { [cu]: 0.25, [mo]: 0.75 }], [R(0.36), 0.24, 0.25, { [mo]: 1 }], [R(0.58), 0.258, 0.265, { [mo]: 1 }], [R(0.71), 0.19, 0.195, { [mo]: 1 }], [R(0.75), 0.125, 0.13, { [mo]: 1 }]], c.pantalon, { tours: 24, pli: pliJ });
    gaine(S, os, [[R(0.72), 0.135, 0.14, { [mo]: 1 }], [R(0.75), 0.15, 0.155, { [mo]: 1 }], [R(0.82), 0.145, 0.15, { [mo]: 1 }], [R(0.84), 0.11, 0.115, { [mo]: 1 }]], c.revers, { pas: 3 });
    gaine(S, os, [[R(0.7), 0.08, 0.085, { [mo]: 1 }], [R(0.9), 0.078, 0.085, { [mo]: 1 }], [R(1.1), 0.08, 0.09, { [mo]: 0.3, [pi]: 0.7 }]], c.patte, { tours: 14 });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(S.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(S.col, 3)); g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(S.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(S.sw, 4)); g.setIndex(S.idx); g.computeVertexNormals();
  // la couture de chaque anneau : même normale des deux côtés
  const vus = new Map(), N = g.attributes.normal, P = S.pos; for (let i = 0; i < N.count; i++) { const k = `${(P[i * 3] * 1e4) | 0},${(P[i * 3 + 1] * 1e4) | 0},${(P[i * 3 + 2] * 1e4) | 0}`, j = vus.get(k); if (j == null) vus.set(k, i); else { const v = new THREE.Vector3(N.getX(i) + N.getX(j), N.getY(i) + N.getY(j), N.getZ(i) + N.getZ(j)).normalize(); N.setXYZ(i, v.x, v.y, v.z); N.setXYZ(j, v.x, v.y, v.z); } }
  return g;
}
