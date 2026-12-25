// Rendu cartoon : ombres en aplats et contours, avec des pièces fusionnées pour garder peu d'appels de dessin.
import * as THREE from './lib/three.module.js';
import { TEL } from './appareil.js';

export const NUIT = 0x0c1c30;

// Trois tons fondus l'un dans l'autre, comme au pinceau.
const paliers = new THREE.DataTexture(Uint8Array.from({ length: 64 }, (_, i) => { const k = i / 63, f = (a, b) => { const t = Math.max(0, Math.min(1, (k - a) / (b - a))); return t * t * (3 - 2 * t); }; return 96 + 78 * f(0.3, 0.52) + 81 * f(0.66, 0.84); }), 64, 1, THREE.RedFormat);
paliers.minFilter = paliers.magFilter = THREE.LinearFilter;
paliers.needsUpdate = true;

const DOUX = paliers.image.data.slice(), DROIT = Uint8Array.from({ length: 64 }, (_, i) => Math.round((i / 63) * 255));
/** Passe tout le jeu en dessin net, ou revient au rendu peint. */
export function dessinNet(oui) { AMBIANCE.uNet.value = oui ? 1 : 0; paliers.image.data.set(oui ? DROIT : DOUX); paliers.needsUpdate = true; ENCRE.color.set(oui ? 0x2a1836 : NOIR); TRAIT_ENCRE.value = oui ? 0.0021 : 0.0055; for (const m of fins.values()) m.color.set(oui ? 0x2a1836 : NOIR); }
const TRAIT_ENCRE = { value: 0.0055 };
/** Les réglages de l'ambiance, partagés par toutes les matières. */
export const AMBIANCE = { uSol: { value: new THREE.Color(1, 1, 1) }, uDecor: { value: new THREE.Color(1, 1, 1) }, uFond: { value: new THREE.Color(0x3a2a5c) }, uNuage: { value: new THREE.Color(0x7259b4) }, uBord: { value: new THREE.Color(0xffc890) }, uFade: { value: 1 }, uNet: { value: 0 }, uOmbre: { value: new THREE.Color(0.55, 0.45, 0.78) }, uMi: { value: new THREE.Color(0.9, 0.84, 0.95) }, uFonce: { value: 0.5 }, uClair: { value: 0.1 } };
/** Le dessin d'anime : la couleur pure à la lumière, un demi-ton, puis une ombre violette aux bords nets. */
const NET_DEF = 'uniform float uNet; uniform vec3 uOmbre, uMi;\n';
const VIOLET = 'om = mix(om, vec3(.19, .13, .42), .62); mi = dd;';
const NET = (plus = '') => `if (uNet > .5) { vec3 dd = diffuseColor.rgb; float kl = dot(reflectedLight.directDiffuse, vec3(1.)) / max(dot(dd, vec3(1.)), 1e-3), lg = dot(dd, vec3(.3, .59, .11));
  vec3 om = mix(dd, vec3(lg), .3) * uOmbre + uOmbre * .025, mi = dd * uMi; ${plus} outgoingLight = mix(om, mix(mi, dd, smoothstep(.76, .79, kl)), smoothstep(.5, .53, kl)); outgoingLight += dd * .5 * clamp(kl - 1.05, 0., 1.5); }\n#include <opaque_fragment>`;
const BRUIT = NET_DEF + `varying vec3 vMonde; uniform vec3 uSol, uDecor, uFond, uBord, uNuage; uniform float uFade, uFonce;
float alea2(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float bruit(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(alea2(i), alea2(i + vec2(1, 0)), f.x), mix(alea2(i + vec2(0, 1)), alea2(i + vec2(1, 1)), f.x), f.y); }
float pinceau(vec2 p) { p = mat2(.8, .6, -.6, .8) * p; return bruit(p * vec2(.55, 2.6)) * .6 + bruit(p * vec2(1.7, 6.5) + 9.) * .4; }
`;
const GENRES = {
  sol: 'float pi = pinceau(vMonde.xz * .8), gr = bruit(vMonde.xz * .13 + 4.); diffuseColor.rgb *= uSol * (.86 + .2 * smoothstep(.3, .7, pi) + .14 * (gr - .3));',
  decor: 'float pi = pinceau(vec2(vMonde.x + vMonde.z, vMonde.y * 1.4) * 1.5); diffuseColor.rgb *= uDecor * (.88 + .22 * smoothstep(.35, .65, pi)) * mix(vec3(uFonce) + uFond * .5, vec3(1.08), smoothstep(-.2, 2.6, vMonde.y));',
  falaise: 'float pi = pinceau(vec2((vMonde.x + vMonde.z) * 1.1, vMonde.y * .5)); diffuseColor.rgb *= uDecor * (.8 + .34 * smoothstep(.35, .65, pi)); diffuseColor.rgb = mix(diffuseColor.rgb, uFond, uFade * smoothstep(-.6, -9., vMonde.y));',
  fond: 'diffuseColor.rgb = mix(diffuseColor.rgb * uNuage, uNuage * uNuage, .55) * (.88 + .22 * pinceau(vMonde.xz * .12)); diffuseColor.rgb = mix(uFond, diffuseColor.rgb, smoothstep(-34., -20., vMonde.y));',
};
const NETS = {
  falaise: 'float st = bruit(vec2((vMonde.x - vMonde.z) * 1.6, vMonde.y * .22)); diffuseColor.rgb *= st > .62 ? .9 : 1.; diffuseColor.rgb = mix(diffuseColor.rgb, uFond, smoothstep(-2.5, -9.5, vMonde.y));',
  fond: 'diffuseColor.rgb = mix(uFond, uNuage, step(.5, bruit(vMonde.xz * .05)) * .35);',
};
/** Donne à une matière des coups de pinceau, un dégradé et la teinte de l'ambiance. */
export function peinte(m, genre, plus) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, AMBIANCE); plus?.(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMonde;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 mo = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nmo = instanceMatrix * mo;\n#endif\nvMonde = (modelMatrix * mo).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + BRUIT).replace('#include <color_fragment>', '#include <color_fragment>\n' + `if (uNet < .5) { ${GENRES[genre]} } else { ${NETS[genre] ?? ''} }`);
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', NET(genre === 'sol' ? VIOLET : ''));
    if (genre === 'decor') s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'if (max(vColor.r, vColor.b) > 1.5) outgoingLight = vColor.rgb;\n#include <opaque_fragment>'); // une couleur plus claire que blanc éclaire toute seule
  };
  m.customProgramCacheKey = () => genre; return m;
}

export const toon = (options) => new THREE.MeshToonMaterial({ gradientMap: paliers, ...options });
export const matierePieces = peinte(toon({ vertexColors: true }), 'decor');
// Les héros : plus clairs que le décor, avec une lumière sur le bord pour bien se détacher.
export const matiereHeros = toon({ vertexColors: true });
matiereHeros.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, AMBIANCE);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uBord; uniform float uClair;\n' + NET_DEF).replace('#include <opaque_fragment>', `float bd = 1. - max(0., dot(normal, normalize(vViewPosition))); outgoingLight += diffuseColor.rgb * uClair + uBord * (diffuseColor.rgb * .9 + .05) * smoothstep(.52, .68, bd) * smoothstep(-.1, .5, dot(normal, normalize(vec3(-.5, .8, .1)))) * .75;
outgoingLight += (diffuseColor.rgb * 0.3 + 0.1) * smoothstep(0.962, 0.972, dot(normal, normalize(vec3(-0.42, 0.62, 0.66))));
outgoingLight = min(outgoingLight, vec3(1.08)); // un héros blanc ne doit pas éblouir
` + NET());
};
matiereHeros.customProgramCacheKey = () => 'heros';

// Les traits fins passent un cheveu derrière la matière : ils ne traversent plus les coutures ni les plis.
export const RECUL = (d) => `#include <project_vertex>
vec4 recule = projectionMatrix * vec4(mvPosition.xyz * (1. + ${d} / max(1., length(mvPosition.xyz))), 1.); gl_Position.z = recule.z / recule.w * gl_Position.w;`;
const contours = new Map();
export function matiereContour(epaisseur, loin = 0) { // loin : ne garde que la silhouette, sans traits à l'intérieur
  const cle = epaisseur + '/' + loin; if (!contours.has(cle)) {
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }) /* le trait prend la couleur foncée de la pièce */;
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <begin_vertex>',
        `#include <begin_vertex>\ntransformed += normal * ${epaisseur.toFixed(4)};`).replace('#include <project_vertex>', loin ? RECUL(loin.toFixed(2)) : s.recul ? RECUL('.05') : '#include <project_vertex>');
    };
    m.customProgramCacheKey = () => 'contour' + cle;
    contours.set(cle, m);
  }
  return contours.get(cle);
}

// L'encre des héros, façon bande dessinée : un gros trait noir autour de la silhouette, sous tous les angles, et des traits fins à l'intérieur.
// Le gros trait garde la même épaisseur à l'écran, de près comme de loin. Il est repoussé un peu derrière le corps, pour ne pas noyer les détails.
const NOIR = 0x09060b, fins = new Map();
const ENCRE = new THREE.MeshBasicMaterial({ color: NOIR, side: THREE.BackSide, fog: false });
ENCRE.onBeforeCompile = (s) => { s.uniforms.uTrait = TRAIT_ENCRE; s.vertexShader = 'uniform float uTrait;\n' + s.vertexShader;
  s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
float loin = -(modelViewMatrix * vec4(position, 1.)).z; vec3 nM = (modelMatrix * vec4(normal, 0.)).xyz;
transformed += normal * clamp(uTrait * loin / projectionMatrix[1][1] * 2., .012, .15) / max(.05, length(nM));`)
    .replace('#include <project_vertex>', `#include <project_vertex>
vec4 recul = projectionMatrix * vec4(mvPosition.xyz * (1. + .13 / max(1., length(mvPosition.xyz))), 1.); gl_Position.z = recul.z / recul.w * gl_Position.w;`);
};
ENCRE.customProgramCacheKey = () => 'encre';
function traitFin(m) { if (!fins.has(m)) { const n = m.clone(); n.vertexColors = false; n.color.set(NOIR); n.onBeforeCompile = (s) => { s.recul = true; m.onBeforeCompile(s); }; n.customProgramCacheKey = () => m.customProgramCacheKey() + '-noir'; fins.set(m, n); } return fins.get(m); }
/** Passe un héros à l'encre. */
export function encrer(racine) {
  const l = []; racine.traverse((o) => { if (o.isMesh && o.material.side === THREE.BackSide) l.push(o); });
  for (const o of l) {
    if (TEL) { o.material = ENCRE; o.userData.peau = true; continue; } // téléphone : le gros trait seulement, un passage de dessin en moins par héros
    if (o.material.vertexColors) o.material = traitFin(o.material);
    let g; if (o.isSkinnedMesh) { g = new THREE.SkinnedMesh(o.geometry, ENCRE); g.bind(o.skeleton, o.bindMatrix); } else g = new THREE.Mesh(o.geometry, ENCRE);
    if (o.morphTargetInfluences) g.morphTargetInfluences = o.morphTargetInfluences; g.frustumCulled = o.frustumCulled; g.userData.peau = true; o.add(g);
  }
}

// Normales moyennées par position : le contour reste fermé même sur les volumes à facettes.
function normalesLisses(pos) {
  const cumul = new Map(), cles = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < pos.length; i += 9) {
    a.fromArray(pos, i); b.fromArray(pos, i + 3); c.fromArray(pos, i + 6);
    b.sub(a); c.sub(a); b.cross(c);
    for (let k = 0; k < 3; k++) {
      const p = i + k * 3, cle = ((Math.round(pos[p] * 500) + 65536) * 131072 + Math.round(pos[p + 1] * 500) + 65536) * 131072 + Math.round(pos[p + 2] * 500) + 65536;
      cles.push(cle);
      if (!cumul.has(cle)) cumul.set(cle, new THREE.Vector3());
      cumul.get(cle).add(b);
    }
  }
  for (const n of cumul.values()) n.normalize();
  return cles.flatMap((cle) => cumul.get(cle).toArray());
}

/** La tenue en cours : tant que f s'exécute, toutes les formes fabriquées prennent ses couleurs. */
let tenue = null;
export const tenueEnCours = () => tenue;
export function vetir(skin, f) { const avant = tenue; tenue = skin ?? null; try { return f(); } finally { tenue = avant; } }

export class Pieces {
  constructor() { this.teinte = tenue?.teinte; this.pos = []; this.nor = []; this.col = []; this.cPos = []; this.cNor = []; this.cCol = []; }

  /** Ajoute un volume. o : { p, r, s, flat, contour } pour position, rotation, échelle, facettes, contour. */
  add(geo, couleur, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    const s = o.s ?? 1;
    g.applyMatrix4(new THREE.Matrix4().compose(
      new THREE.Vector3(...(o.p ?? [0, 0, 0])),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r ?? [0, 0, 0]))),
      Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s)));
    if (o.flat) g.computeVertexNormals();
    const pos = Array.from(g.attributes.position.array);
    const propre = couleur === null && g.attributes.color, c = new THREE.Color(couleur ?? 0xffffff); // null : la géométrie a ses propres couleurs
    for (const v of pos) this.pos.push(v);
    for (const v of g.attributes.normal.array) this.nor.push(v);
    const mettre = (r, v, b) => { const n = this.teinte?.(r, v, b); if (n) this.col.push(n.r, n.g, n.b); else this.col.push(r, v, b); };
    if (propre) for (let i = 0; i < propre.array.length; i += 3) mettre(propre.array[i], propre.array[i + 1], propre.array[i + 2]); else { const n = this.teinte?.(c.r, c.g, c.b) ?? c; for (let i = 0; i < pos.length; i += 3) this.col.push(n.r, n.g, n.b); }
    if (o.contour !== false) {
      for (let i = this.col.length - pos.length; i < this.col.length; i += 3) this.cCol.push(this.col[i] * 0.16 + 0.006, this.col[i + 1] * 0.13 + 0.006, this.col[i + 2] * 0.2 + 0.022);
      for (const v of pos) this.cPos.push(v);
      for (const v of normalesLisses(pos)) this.cNor.push(v);
    }
    g.dispose();
    return this;
  }

  fin(epaisseur = 0.045) {
    const groupe = new THREE.Group();
    const geo = (p, n, c) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
      if (c) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      return g;
    };
    const corps = new THREE.Mesh(geo(this.pos, this.nor, this.col), matierePieces);
    corps.castShadow = corps.receiveShadow = true;
    groupe.add(corps);
    if (this.cPos.length) groupe.add(new THREE.Mesh(geo(this.cPos, this.cNor, this.cCol), matiereContour(epaisseur, this.loin)));
    return groupe;
  }
}

/** Fabrique une forme une seule fois, puis la recopie en partageant sa géométrie. */
const formes = new Map();
export function forme(cle, fabrique, epaisseur) {
  if (tenue) cle += '@' + tenue.cle;
  if (!formes.has(cle)) { const P = new Pieces(); fabrique(P); formes.set(cle, P.fin(epaisseur)); }
  return formes.get(cle).clone();
}

export const G = {
  boule: new THREE.SphereGeometry(1, 20, 14),
  tete: new THREE.SphereGeometry(1, 32, 22),
  calotte: new THREE.SphereGeometry(1, 30, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
  pointe: new THREE.ConeGeometry(1, 1, 14),
  feuillage: new THREE.SphereGeometry(1, 13, 9),
  mini: new THREE.SphereGeometry(1, 6, 4),
  petite: new THREE.SphereGeometry(1, 10, 7),
  galet: new THREE.IcosahedronGeometry(1, 1),
  caillou: new THREE.DodecahedronGeometry(1, 0),
  cube: new THREE.BoxGeometry(1, 1, 1),
  tube: new THREE.CylinderGeometry(1, 1, 1, 14),
  tronc: new THREE.CylinderGeometry(0.7, 1, 1, 7),
  cone: new THREE.ConeGeometry(1, 1, 5),
  anneau: new THREE.TorusGeometry(1, 0.28, 10, 24),
};

/** Hasard reproductible, pour que l'île soit la même à chaque partie. */
export function hasard(graine) {
  return () => {
    graine = (graine + 0x6d2b79f5) | 0;
    let t = Math.imul(graine ^ (graine >>> 15), 1 | graine);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
