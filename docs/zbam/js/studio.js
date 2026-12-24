// Le studio photo : montre un héros en 3D dans les menus, et fabrique les vignettes des skins.
import * as THREE from './lib/three.module.js';
import { creerModele } from './modele.js';
import { tenueDe } from './skins.js';

const toile = document.createElement('canvas'), CALME = { allure: 0, action: null, tAction: 0, cote: 0, penche: { x: 0, z: 0 } }, vignettes = new Map(), modeles = new Map();
let rendu = null, scene, camera, socle, file = [], vue = null, t = 0, angle = 0, tenu = null;
toile.className = 'studio'; toile.setAttribute('aria-hidden', 'true');

function ouvrir() {
  rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: true, alpha: true, preserveDrawingBuffer: true }); scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(26, 1, 1, 60); rendu.shadowMap.enabled = false;
  const s = new THREE.DirectionalLight(0xfff0d8, 2.5); s.position.set(-5, 10, 8); scene.add(s, new THREE.HemisphereLight(0xffffff, 0xd9a0e0, 1.35));
  socle = new THREE.Mesh(new THREE.CircleGeometry(1.5, 48), new THREE.MeshBasicMaterial({ color: 0x0c1c30, transparent: true, opacity: 0.45 })); socle.rotation.x = -Math.PI / 2; scene.add(socle);
  toile.addEventListener('pointerdown', (e) => { tenu = { x: e.clientX, a: angle }; toile.setPointerCapture(e.pointerId); });
  toile.addEventListener('pointermove', (e) => { if (tenu) angle = tenu.a + (e.clientX - tenu.x) * 0.012; }); toile.addEventListener('pointerup', () => { tenu = null; });
}
function modele(id, n) { const k = id + n; if (!modeles.has(k)) { if (modeles.size > 6) modeles.delete(modeles.keys().next().value); modeles.set(k, creerModele(id, tenueDe(id, n))); } return modeles.get(k); }
function photo(m, l, h, a, ouvert = 7.8, y = 1.72) {
  rendu.setPixelRatio(1); rendu.setSize(l, h, false); camera.aspect = l / h; camera.updateProjectionMatrix(); const r = ouvert / Math.min(1, camera.aspect); camera.position.set(0, y + 1.5 * (r / 9), r); camera.lookAt(0, y, 0);
  if (m.haut) { camera.position.multiplyScalar(m.haut / 3.9); y *= 1.24; camera.lookAt(0, y, 0); } // les héros à corps humain sont plus grands
  m.racine.rotation.y = a; m.animer(0.016, { ...CALME, t }); scene.add(m.racine); rendu.render(scene, camera); m.racine.removeFromParent();
}

export const studio = {
  /** Installe la vue 3D et remplit les vignettes d'un écran qui vient d'être dessiné. */
  installer(ecran) {
    const place = ecran.querySelector('[data-studio]'); file = [...ecran.querySelectorAll('canvas[data-vignette]')]; if (!place && !file.length) { vue = null; toile.remove(); return; } if (!rendu) ouvrir();
    file = file.filter((c) => !this.copier(c)); if (!place) { vue = null; toile.remove(); return; }
    const [id, n] = place.dataset.studio.split(':'), nouvelle = `${id}:${n}`; if (vue?.cle !== nouvelle) angle = 0.3; vue = { cle: nouvelle, id, n: +n, l: +place.dataset.l, h: +place.dataset.h }; place.append(toile); this.maj(0);
  },
  copier(c) { const v = vignettes.get(c.dataset.vignette); if (v) c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); return !!v; },
  /** À chaque image : une vignette de plus si besoin, puis le héros affiché en grand. */
  maj(dt) {
    t += dt; if (!rendu) return;
    const c = file.shift(); if (c?.isConnected && !this.copier(c)) { const [id, n] = c.dataset.vignette.split(':'), v = document.createElement('canvas'), avant = t; v.width = v.height = 300; t = 1; socle.visible = false; photo(modele(id, +n), 300, 300, 0.3, 8.6, 1.78); t = avant; v.getContext('2d').drawImage(toile, 0, 0); vignettes.set(c.dataset.vignette, v); this.copier(c); }
    if (!vue) return; if (!tenu) angle += dt * 0.45; socle.visible = true; photo(modele(vue.id, vue.n), vue.l, vue.h, angle, 9.4);
  },
  get occupe() { return !!vue || file.length > 0; },
};
