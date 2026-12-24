// Chargement du site : la bannière s'anime pendant que les fichiers arrivent, puis le menu prend le relais.
const $ = (i) => document.getElementById(i), jauge = $('jauge'), CRANS = 16;
const FICHIERS = ['js/lib/three.core.js', 'js/lib/three.module.js', 'modeles/renard.bin', 'images/renard-peau.webp', 'modeles/robot.bin', 'images/maps/iles.webp', 'js/partie.js', 'js/terrain.js'];
jauge.innerHTML = '<i></i>'.repeat(CRANS); $('banniere').classList.add('choc');
addEventListener('pointermove', (e) => { if (!/e-(intro|menu)/.test(document.body.className)) return; const b = $('banniere').style; b.setProperty('--mx', (e.clientX / innerWidth - 0.5).toFixed(3)); b.setProperty('--my', (e.clientY / innerHeight - 0.5).toFixed(3)); }); // la profondeur suit la souris

let pret = 0, montre = 0; const debut = performance.now(), MINIMUM = 3000; // assez long pour voir l'animation
const attendre = (t) => new Promise((r) => setTimeout(r, t));
const suivi = setInterval(() => { // la jauge suit les vrais fichiers, sans aller plus vite que l'animation
  montre = Math.min(pret, (performance.now() - debut) / MINIMUM, montre + 0.05); [...jauge.children].forEach((e, i) => e.classList.toggle('on', i < Math.round(montre * CRANS))); jauge.setAttribute('aria-valuenow', Math.round(montre * 100));
}, 50);

try {
  await Promise.all(FICHIERS.map(async (f) => { const r = await fetch(f.startsWith('js/') ? import.meta.resolve('.' + f.slice(2)) : f); if (!r.ok) throw new Error(f); await r.arrayBuffer(); pret += 0.9 / FICHIERS.length; }));
  await (await import('./compte.js')).compte.demarrer(); // la bonne progression doit être en place avant de charger le jeu
  const { demarrer } = await import('./principal.js'); pret = 1;
  while (montre < 0.999 && location.hash !== '#test') await attendre(50);
  clearInterval(suivi); $('etape').textContent = "C'EST PARTI"; $('intro').classList.add('fini'); await attendre(300); $('intro').remove(); demarrer();
} catch (e) {
  clearInterval(suivi); console.error(e); $('etape').textContent = 'RECHARGE LA PAGE'; $('etape').classList.add('rouge');
}
