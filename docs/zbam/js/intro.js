// Chargement du site : la bannière s'anime pendant que les fichiers arrivent, puis le menu prend le relais.
import './appareil.js';
import { animer } from './banniere.js';
const $ = (i) => document.getElementById(i), jauge = $('jauge'), CRANS = 16;
const FICHIERS = ['js/lib/three.core.js', 'js/lib/three.module.js', 'modeles/renard.bin', 'images/renard-peau.webp', 'modeles/robot.bin', 'images/maps/iles.webp', 'js/partie.js', 'js/terrain.js'];
jauge.innerHTML = '<i></i>'.repeat(CRANS); $('banniere').classList.add('choc');
const attendre = (t) => new Promise((r) => setTimeout(r, t));
addEventListener('pointermove', (e) => { if (!/e-(intro|menu)/.test(document.body.className)) return; const b = $('banniere').style; b.setProperty('--mx', (e.clientX / innerWidth - 0.5).toFixed(3)); b.setProperty('--my', (e.clientY / innerHeight - 0.5).toFixed(3)); }); // la profondeur suit la souris

const vivre = () => { try { window.banniere = animer(); } catch (e) { console.warn(e); } }; // en cas de souci, les images fixes restent
let pret = 0, montre = 0, debut = Infinity; const MINIMUM = 2200; // assez long pour voir l'animation

/** D'abord le logo, qui se remplit pendant que la bannière arrive. Ensuite il éclate, et la bannière s'anime d'un coup, au complet. */
async function logo() {
  const boite = $('chargeur'), images = [...document.querySelectorAll('#banniere img')], t0 = performance.now(); let faites = 0, n = 0;
  for (const i of images) i.decode().catch(() => {}).then(() => { faites++; });
  while (n < 1) { const passe = performance.now() - t0; n = Math.min(1, passe > 12000 ? 1 : faites / images.length, passe / 1300, n + 0.06); boite.style.setProperty('--plein', n.toFixed(3)); await attendre(40); } // au bout de 12 s, on avance quand même
  await attendre(220); boite.classList.add('fini'); await attendre(200); document.body.className = 'e-intro'; vivre(); setTimeout(() => boite.remove(), 900);
}
const suivi = setInterval(() => { // la jauge suit les vrais fichiers, sans aller plus vite que l'animation
  montre = Math.max(0, Math.min(pret, (performance.now() - debut) / MINIMUM, montre + 0.05)); [...jauge.children].forEach((e, i) => e.classList.toggle('on', i < Math.round(montre * CRANS))); jauge.setAttribute('aria-valuenow', Math.round(montre * 100));
}, 50);

if (location.hash === '#test') { $('chargeur').remove(); document.body.className = 'e-intro'; await Promise.all([...document.querySelectorAll('#banniere img')].map((i) => i.decode().catch(() => {}))); vivre(); } else logo().then(() => { debut = performance.now(); });

try {
  await Promise.all(FICHIERS.map(async (f) => { const r = await fetch(f.startsWith('js/') ? import.meta.resolve('.' + f.slice(2)) : f, { priority: 'low' }); if (!r.ok) throw new Error(f); await r.arrayBuffer(); pret += 0.9 / FICHIERS.length; }));
  await (await import('./compte.js')).compte.demarrer(); // la bonne progression doit être en place avant de charger le jeu
  const { demarrer } = await import('./principal.js'); pret = 1;
  while (montre < 0.999 && location.hash !== '#test') await attendre(50);
  clearInterval(suivi); $('etape').textContent = "C'EST PARTI"; $('intro').classList.add('fini'); await attendre(300); $('intro').remove(); demarrer();
} catch (e) {
  clearInterval(suivi); console.error(e); $('etape').textContent = 'RECHARGE LA PAGE'; $('etape').classList.add('rouge');
}
