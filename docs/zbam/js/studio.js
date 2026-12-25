// Les portraits des menus : uniquement des illustrations, jamais de 3D (règle de Yanis). Un skin recolore le dessin, sauf s'il a le sien.
import { tenueDe } from './skins.js';
import { recolorer } from './couleurs.js';

const prets = new Map(), dessins = new Map();
const lire = (u) => { if (!dessins.has(u)) dessins.set(u, new Promise((ok, non) => { const i = new Image(); i.onload = () => ok(i); i.onerror = non; i.src = u; })); return dessins.get(u); };

/** Le dessin d'un héros avec les couleurs de sa tenue. genre : 'pied' ou 'tete'. */
function portrait(id, n, genre) {
  const cle = `${genre}:${id}:${n}`; if (prets.has(cle)) return prets.get(cle);
  const p = lire(genre === 'tete' ? `images/tetes/${id}.webp` : `images/menus/${id}.webp`).then((im) => {
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = im.naturalWidth; c.height = im.naturalHeight; x.drawImage(im, 0, 0); if (!n) return c;
    const d = x.getImageData(0, 0, c.width, c.height), px = d.data; if (recolorer(px, c.width, c.height, id, n)) { x.putImageData(d, 0, 0); return c; }
    const f = tenueDe(id, n).pixel, vus = new Map(); // une même nuance n'est calculée qu'une fois
    for (let i = 0; i < px.length; i += 4) {
      if (!px[i + 3]) continue; const k = ((px[i] >> 2) << 12) | ((px[i + 1] >> 2) << 6) | (px[i + 2] >> 2); let q = vus.get(k);
      if (q === undefined) { q = f(px[i] / 255, px[i + 1] / 255, px[i + 2] / 255, 'dessin'); vus.set(k, q ??= null); } if (q) { px[i] = q[0] * 255; px[i + 1] = q[1] * 255; px[i + 2] = q[2] * 255; }
    }
    x.putImageData(d, 0, 0); return c;
  });
  prets.set(cle, p); if (prets.size > 60) prets.delete(prets.keys().next().value); return p;
}
/** Pose le dessin entier dans une toile, sans le déformer. */
function poser(toile, dessin, couvrir) {
  const { width: l, height: h } = toile, k = (couvrir ? Math.max : Math.min)(l / dessin.width, h / dessin.height), x = toile.getContext('2d'); x.imageSmoothingQuality = 'high'; x.clearRect(0, 0, l, h); x.drawImage(dessin, (l - dessin.width * k) / 2, couvrir ? 0 : (h - dessin.height * k) * (dessin.width > dessin.height * 0.9 ? 0.3 : 1), dessin.width * k, dessin.height * k);
}

export const studio = {
  /** Remplit les portraits d'un écran qui vient d'être dessiné. */
  installer(ecran) {
    for (const place of ecran.querySelectorAll('[data-studio]')) {
      const [id, n] = place.dataset.studio.split(':'), c = document.createElement('canvas'); c.className = 'studio'; c.setAttribute('aria-hidden', 'true'); c.width = place.dataset.l * 1.5; c.height = place.dataset.h * 1.5; place.append(c);
      portrait(id, +n, 'pied').then((d) => poser(c, d), console.warn);
    }
    for (const c of ecran.querySelectorAll('canvas[data-vignette]')) { const [id, n] = c.dataset.vignette.split(':'); portrait(id, +n, 'tete').then((d) => poser(c, d, true), console.warn); }
  },
};
