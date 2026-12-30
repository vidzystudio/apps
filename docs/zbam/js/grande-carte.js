// La carte en grand : le vrai dessin du sol vu d'en haut, avec tout ce qui compte dessus. Marche dans tous les modes, et met le jeu en pause.
import { aide } from './boutons.js';
import { TERRAIN } from './reglages.js';
import { MONDES, NO, RESSOURCES, nomArchipel } from './archipel-plan.js';
import { touche } from './touches.js';

const S = TERRAIN.hex, N = '#0c1c30', L0 = 1210, H0 = 960, tout = (c) => Object.values(c).reduce((s, n) => s + n, 0);
/** Les signes de la carte, dessinés dans un carré de -10 à 10. */
const SIGNES = {
  forge: ['#ffd21f', 'M-8 -5H9V-1H3C3 2 5 4 7 5V8H-6V5C-3 4-2 2-2 0C-5 0-8-2-8-5Z'], cabane: ['#fff6ea', 'M-9 0L0-9L9 0H6V8H-6V0Z'], coffre: ['#ffd21f', 'M-8-2C-8-7 8-7 8-2V7H-8ZM-8-1H8M-2-3H2V2H-2Z'],
  monstres: ['#ff5a6e', 'M-8-8L-3-5H3L8-8L7 3L3 8H-3L-7 3ZM-4-1L-1 1M4-1L1 1'], arene: ['#ff5a6e', 'M-9 6L-9-6L-4 0L0-8L4 0L9-6L9 6Z'], porte: ['#5cc8ff', 'M-7 8V-2C-7-10 7-10 7-2V8H3V-1C3-5-3-5-3-1V8Z'], depart: ['#2ee6a0', 'M-6 9V-9L8-4L-3 1V9Z'],
};
const LEGENDE = [['depart', 'Chez toi'], ['forge', 'La forge'], ['cabane', 'Cabane'], ['coffre', 'Trésor'], ['monstres', 'Monstres'], ['arene', 'Gardien'], ['porte', 'Vers un monde']];
const chemins = {}, chemin = (k) => (chemins[k] ??= new Path2D(SIGNES[k][1]));
const signeSvg = (k) => `<svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="${SIGNES[k][1]}" fill="${SIGNES[k][0]}" stroke="${N}" stroke-width="2" stroke-linejoin="round"/></svg>`;

/** L'écran. o : les petits outils de ecrans.js. */
export function ecranGrandeCarte(e, { L }) {
  const j = e.jeu, monde = j.mode.monde; let cote;
  if (monde) cote = `<div class="g-mondes">${MONDES.map((m) => { const p = j.ouvertes(m.i), vu = p > 0, battu = j.d.boss.length > m.i; return `<div style="--c:${vu ? m.map.c : '#9fb2cc'}"><b>${vu ? m.nom : 'À DÉCOUVRIR'}</b><i><u style="width:${p}%"></u></i><span>${vu ? `${p} %` : ''}${vu && battu ? ', gardien battu' : ''}</span></div>`; }).join('')}</div><div class="g-legende">${LEGENDE.map(([k, t]) => `<span>${signeSvg(k)}${t}</span>`).join('')}</div>`;
  else cote = `<div class="g-legende seule"><span><i style="background:#ff1f3d"></i>Ennemi</span>${j.mode.equipe ? '<span><i style="background:#39a9ff"></i>Allié</span>' : ''}<span><i style="background:#ffd21f"></i>Coffre doré</span><span><i style="background:#ff4d6d;border-radius:0"></i>Sol qui va tomber</span></div>`;
  return `<canvas id="grandecarte" class="a" width="${L0}" height="${H0}" style="left:50px;top:60px"></canvas><div class="a g-cote"><div class="entre">${L(monde ? nomArchipel(NO) : j.map.nom, 0, monde ? 31 : 46, 'jaune', -3)}</div>${cote}<div style="display:flex;gap:34px;align-items:center">${L('REPRENDRE', 'data-reprendre', 44)}${aide(`<span data-nom="carte">${touche('carte')}</span>`, 'Pad1')}</div></div>`;
}

const hexa = (x, c, r) => { for (let i = 0; i < 6; i++) x[i ? 'lineTo' : 'moveTo'](c.x + Math.sin((i / 3) * Math.PI) * r, c.z + Math.cos((i / 3) * Math.PI) * r); x.closePath(); };

export function dessinerGrandeCarte(toile, j) {
  const x = toile.getContext('2d'), T = j.terrain, monde = j.mode.monde, sol = T.cases.filter((c) => c.etat === 'sol' || c.etat === 'alerte'), bord = monde ? T.frontiere() : [], f = j.joueur;
  // On cadre sur ce qui est découvert : la carte grandit avec le monde.
  const l = [...sol, ...bord.flatMap((p) => p.cases), f.p], x0 = Math.min(...l.map((c) => c.x)) - 4, x1 = Math.max(...l.map((c) => c.x)) + 4, z0 = Math.min(...l.map((c) => c.z)) - 4, z1 = Math.max(...l.map((c) => c.z)) + 4, k = Math.min(L0 / (x1 - x0), H0 / (z1 - z0), 26);
  x.setTransform(k, 0, 0, k, L0 / 2 - ((x0 + x1) / 2) * k, H0 / 2 - ((z0 + z1) / 2) * k); const px = 1 / k, contour = (cases, r) => { x.beginPath(); for (const c of cases) hexa(x, c, r); };
  // L'épaisseur de l'île, un bord blanc, puis le vrai sol
  x.lineJoin = 'round'; x.save(); x.translate(0, 13 * px); contour(sol, S); x.fillStyle = x.strokeStyle = '#04101f'; x.lineWidth = 14 * px; x.stroke(); x.fill(); x.restore(); contour(sol, S); x.strokeStyle = '#fff'; x.lineWidth = 12 * px; x.stroke();
  const image = T.dessus.material.map?.image, E = TERRAIN.taille; x.save(); contour(sol, S * 1.01); x.clip(); if (image) x.drawImage(image, -E / 2, -E / 2, E, E); else { x.fillStyle = '#a5d86a'; x.fill(); } x.restore();
  const danger = sol.filter((c) => c.etat === 'alerte' || c.condamnee); if (danger.length) { contour(danger, S); x.fillStyle = '#ff4d6d99'; x.fill(); }
  if (monde) for (const o of T.filons) if (o.p.ouverte && !o.coupe) { x.fillStyle = RESSOURCES[o.r].c; x.strokeStyle = N; x.lineWidth = 1.5 * px; x.beginPath(); x.arc(o.x, o.z, o.r === 'bois' ? 0.85 : 0.62, 0, 7); x.fill(); x.stroke(); }
  if (T.passages) for (const q of T.passages) if (q.actif) { x.fillStyle = q.portail ? '#5ce0f0' : '#ff3d7d'; x.strokeStyle = N; x.lineWidth = 3 * px; x.beginPath(); x.arc(q.x, q.z, 9 * px, 0, 7); x.fill(); x.stroke(); }
  const signe = (g, a, b, t = 1.75) => { x.save(); x.translate(a, b); x.scale(t * px, t * px); x.fillStyle = SIGNES[g][0]; x.strokeStyle = N; x.lineWidth = 5; x.stroke(chemin(g)); x.fill(chemin(g)); x.lineWidth = 1.6; x.stroke(chemin(g)); x.restore(); };
  const texte = (t, a, b, h, c = '#fff') => { x.save(); x.translate(a, b); x.scale(px, px); x.font = `900 ${h}px Archivo,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.strokeStyle = N; x.lineWidth = h * 0.34; x.strokeText(t, 0, 0); x.fillStyle = c; x.fillText(t, 0, 0); x.restore(); };
  // Ce qu'on peut ouvrir : en jaune si on a de quoi, en rouge si c'est fermé
  const n = Math.max(15, Math.min(22, k * 1.15));
  for (const p of bord) {
    const ferme = j.verrou(p); if (ferme && p.genre !== 'porte') continue; const pret = !ferme && Object.entries(p.reste).every(([r, v]) => (j.d.res[r] ?? 0) >= v);
    contour(p.cases, S * 0.98); x.fillStyle = pret ? '#ffd21f38' : '#ffffff1c'; x.fill(); x.setLineDash([9 * px, 8 * px]); x.beginPath(); // le tour seulement, sans les traits du milieu
    for (const c of p.cases) for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 3) * Math.PI, v = T.caseEn(c.x + Math.sin(a) * S * 1.73, c.z + Math.cos(a) * S * 1.73); if (v?.parcelle === p) continue; for (const [s, q] of [['moveTo', i], ['lineTo', i + 1]]) x[s](c.x + Math.sin((q / 3) * Math.PI) * S * 0.94, c.z + Math.cos((q / 3) * Math.PI) * S * 0.94); }
    x.strokeStyle = ferme ? '#ff5a6e' : pret ? '#ffd21f' : '#ffffff8c'; x.lineWidth = 3.5 * px; x.stroke(); x.setLineDash([]); const haut = SIGNES[p.genre] ? 15 * px : 0; if (haut) signe(p.genre, p.x, p.z - haut); texte(p.nom, p.x, p.z + haut, n * 0.86, ferme ? '#ff9aa8' : pret ? '#ffd21f' : '#fff');
  }
  if (monde) for (const p of T.parcelles) if (p.ouverte && SIGNES[p.genre] && p.genre !== 'porte' && !(p.genre === 'arene' && j.d.boss.length > p.monde) && !(p.genre === 'coffre' && j.d.coffres.includes(p.id))) signe(p.genre, p.x, p.z, 1.9);
  for (const b of j.butins) if (b.type === 'dore' && !b.pris && !b.parcelle) signe('coffre', b.x, b.z, 1.9);
  if (!monde) for (const c of j.combattants) if (c.vivant && !c.estJoueur && c.mode !== 'chute' && !(c.invisible > 0)) { x.fillStyle = c.allie ? '#39a9ff' : '#ff1f3d'; x.strokeStyle = '#fff'; x.lineWidth = 3 * px; x.beginPath(); x.arc(c.p.x, c.p.z, (c.boss ? 17 : 10) * px, 0, 7); x.fill(); x.stroke(); }
  // Le prochain but, puis toi
  const but = monde && j.objectif().p; if (but) { x.strokeStyle = N; x.lineWidth = 11 * px; x.beginPath(); x.arc(but.x, but.z, 27 * px, 0, 7); x.stroke(); x.strokeStyle = '#ffd21f'; x.lineWidth = 6 * px; x.stroke(); }
  x.save(); x.translate(f.p.x, f.p.z); x.rotate(Math.PI - f.angle); x.scale(px, px); x.beginPath(); x.moveTo(0, -25); x.lineTo(18, 18); x.lineTo(0, 9); x.lineTo(-18, 18); x.closePath(); x.strokeStyle = N; x.lineWidth = 13; x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 6; x.stroke(); x.fillStyle = '#ff3d5e'; x.fill(); x.restore(); texte('TOI', f.p.x, f.p.z + 36 * px, 20);
}
