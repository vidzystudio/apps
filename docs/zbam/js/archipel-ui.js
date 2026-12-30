// Mode Mon archipel : ce qui s'affiche par-dessus la 3D, et l'écran d'accueil du mode.
import { AMELIORATIONS, MONDES, NIVEAU_MAX, NO, RES, RESSOURCES, nomArchipel } from './archipel-plan.js';
import { aide } from './boutons.js';
import { sauvegarde } from './archipel-sauvegarde.js';

const s = (b) => `<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#0c1c30" stroke-width="4" stroke-linejoin="round">${b}</g></svg>`;
const DESSINS = {
  bois: (c, d) => s(`<path d="M12 22L44 8c8 2 14 12 12 20L24 44z" fill="${c}"/><path d="M10 40l30-12c8 2 12 12 9 19L20 59z" fill="${c}"/><ellipse cx="17" cy="33" rx="9" ry="12" transform="rotate(-22 17 33)" fill="${d}"/><ellipse cx="15" cy="49" rx="8" ry="10" transform="rotate(-22 15 49)" fill="${d}"/>`),
  pierre: (c, d) => s(`<path d="M6 44L14 20 34 8l20 12 5 24-14 13H16z" fill="${c}"/><path d="M14 20L34 8l20 12-18 10z" fill="${d}"/>`),
  givre: (c, d) => s(`<path d="M32 3l14 18-6 38H24l-6-38z" fill="${c}"/><path d="M32 3L26 24l6 35h-8l-6-38z" fill="${d}"/><path d="M48 34l9 6-4 19H42zM16 34l-9 6 4 19h11z" fill="${c}"/>`),
  braise: (c, d) => s(`<path d="M8 42L18 16 38 6l18 20 2 22-16 11H18z" fill="${c}"/><path d="M22 44l4-16 12-8 8 14-4 14-12 4z" fill="${d}"/>`),
  sucre: (c, d) => s(`<path d="M20 32L3 18v28zM44 32l17-14v28z" fill="${d}"/><circle cx="32" cy="32" r="16" fill="${c}"/><path d="M22 28c8-8 14-4 20 0" fill="none" stroke="${d}" stroke-width="5"/>`),
  etoile: (c, d) => s(`<path d="M32 3l8 19 21 2-16 14 5 21-18-11-18 11 5-21L3 24l21-2z" fill="${d}"/><path d="M32 20l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="${c}"/>`),
  spore: (c, d) => s(`<path d="M25 34h14l3 26H22z" fill="${d}"/><path d="M4 36C6 14 20 5 32 5s26 9 28 31z" fill="${c}"/><circle cx="22" cy="22" r="5" fill="${d}"/><circle cx="41" cy="26" r="6" fill="${d}"/>`),
  ambre: (c, d) => s(`<path d="M10 40C6 22 20 5 34 5s24 14 20 32-14 22-24 22-18-8-20-19z" fill="${c}"/><path d="M20 30c0-9 6-15 14-16" fill="none" stroke="${d}" stroke-width="7" stroke-linecap="round"/>`),
  jade: (c, d) => s(`<path d="M32 5a27 27 0 100 54 27 27 0 000-54zm0 17a10 10 0 110 20 10 10 0 010-20z" fill="${c}" fill-rule="evenodd"/><path d="M15 27c2-7 7-11 13-12" fill="none" stroke="${d}" stroke-width="5" stroke-linecap="round"/>`),
  rouage: (c, d) => s(`<path d="M27 4h10l2 8 6 3 8-4 6 8-5 7v7l5 7-6 8-8-4-6 3-2 8H27l-2-8-6-3-8 4-6-8 5-7v-7l-5-7 6-8 8 4 6-3z" fill="${c}"/><circle cx="32" cy="29" r="9" fill="${d}"/>`),
};
export const icone = (r) => DESSINS[r](RESSOURCES[r].c, RESSOURCES[r].d);
const court = (n) => (n < 1000 ? String(n) : (n / 1000).toFixed(n < 10000 ? 1 : 0).replace('.', ',') + 'k'), $ = (i) => document.getElementById(i);

export class Panneau {
  constructor(ui) {
    this.ui = ui; const d = this.d = document.createElement('div'); d.id = 'archipel'; d.innerHTML = '<div id="a-monde"></div><div class="a-haut"><div class="eti" style="--t:-4deg"><span id="a-titre"></span></div><div id="a-rang"><b></b><i><u></u></i></div><div id="a-res"></div></div><div id="a-but"><span class="eti"></span></div>'; $('jeu').prepend(d); this.but = d.querySelector('#a-but .eti');
    this.puces = {}; this.prix = new Map(); this.gains = {}; this.but.dataset.t = '';
  }
  titre(t) { if (t !== this.t) $('a-titre').textContent = this.t = t; }
  /** Le niveau du héros et la jauge qui mène à la prochaine trouvaille. */
  rang(n, k) { const e = $('a-rang'); if (n !== this.n) { if (this.n !== undefined) e.animate([{ scale: 1.25 }, { scale: 1 }], 350); this.n = n; e.firstChild.textContent = `HÉROS NIV. ${n + 1}`; } e.querySelector('u').style.width = Math.min(1, k) * 100 + '%'; }
  /** Les spells et les objets ne sont là que pendant un combat. */
  combat(oui) { $('jeu').classList.toggle('paisible', !oui); }
  /** Un vrai gros titre au milieu de l'écran, pour les grands moments. */
  grandTitre(haut, bas, c) { this.titres = (this.titres ?? 0) + 1; const e = document.createElement('div'); e.className = 'grandtitre'; e.style.setProperty('--c', c); e.style.animationDelay = `${Math.max(0, (this.libreA ?? 0) - performance.now())}ms`; this.libreA = Math.max(this.libreA ?? 0, performance.now()) + 3000; e.innerHTML = `<i></i><small>${haut}</small><b>${bas}</b>`; $('jeu').append(e); e.addEventListener('animationend', (x) => { if (x.target === e) e.remove(); }); }
  objectif(t) { if (this.but.dataset.t === t) return; this.but.dataset.t = t; this.but.textContent = t; this.but.parentNode.hidden = !t; this.but.animate([{ scale: 0.7 }, { scale: 1.06 }, { scale: 1 }], 260); }
  ressources(res) {
    for (const r of RES) { const n = res[r]; if (n === undefined) continue; let e = this.puces[r]; if (!e) { e = this.puces[r] = document.createElement('div'); e.className = 'puce'; e.innerHTML = `${icone(r)}<b></b>`; const apres = RES.slice(RES.indexOf(r) + 1).map((x) => this.puces[x]).find(Boolean); $('a-res').insertBefore(e, apres ?? null); }
      if (e.n !== n) { if (n > (e.n ?? 0)) e.firstChild.animate([{ scale: 1.35 }, { scale: 1 }], 180); e.n = n; e.lastChild.textContent = court(n); } }
  }
  /** Les ressources qui arrivent ensemble s'additionnent au-dessus du héros. */
  gain(r, n) { const g = this.gains[r]; if (g && g.t < 0.7) { g.n += n; g.t = 0; g.e.lastChild.textContent = '+' + g.n; g.e.animate([{ scale: 1.2 }, { scale: 1 }], 120); return; } g?.e.remove(); const e = document.createElement('div'); e.className = 'gain'; e.innerHTML = `${icone(r)}<b>+${n}</b>`; $('a-monde').append(e); this.gains[r] = { e, n, t: 0 }; }
  /** Une étiquette de prix. l : [{ cle, x, z, h, nom, reste, sous, c }]. Seules les plus proches s'affichent. */
  etiquettes(l, res) {
    const vus = new Set(); for (const o of l) {
      vus.add(o.cle); let e = this.prix.get(o.cle); if (!e) { e = document.createElement('div'); e.className = 'prix'; $('a-monde').append(e); this.prix.set(o.cle, e); }
      const html = `<b style="${o.c ? `background:${o.c};color:#0c1c30` : ''}">${o.nom}</b>${o.sous ? `<em>${o.sous}</em>` : ''}${Object.entries(o.reste ?? {}).filter(([, n]) => n > 0).map(([r, n]) => `<span class="${(res[r] ?? 0) >= n ? 'ok' : ''}">${icone(r)}${n}</span>`).join('')}`; if (e.h !== html) { e.h = html; e.innerHTML = html; }
      const p = this.ui.ecran({ x: o.x, y: 0, z: o.z }, o.h ?? 0.6); e.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-50%) scale(${o.gros ? 1.12 : 0.9})`; e.style.opacity = o.gros ? 1 : 0.86; e.style.zIndex = o.gros ? 2 : 1;
    }
    for (const [k, e] of this.prix) if (!vus.has(k)) { e.remove(); this.prix.delete(k); }
  }
  maj(dt, f) { let i = 0; for (const [r, g] of Object.entries(this.gains)) { if ((g.t += dt) > 1.1) { g.e.remove(); delete this.gains[r]; continue; } const p = this.ui.ecran(f.p, 4.6); g.e.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-50%) translateY(${-i++ * 115}%)`; g.e.style.opacity = g.t > 0.8 ? (1.1 - g.t) / 0.3 : 1; } }
  retirer() { this.d.remove(); for (const e of document.querySelectorAll('.grandtitre')) e.remove(); $('jeu').classList.remove('paisible'); }
}

/** L'écran d'accueil du mode. o : les petits outils de ecrans.js. */
export function ecranArchipel(e, { L, va, retour, aplat, solde, tuile }) {
  const d = sauvegarde.lire(), neuf = !d, fait = sauvegarde.avancee(d), sur = (m) => fait.mondes[m.i];
  const suite = !neuf && !sauvegarde.permis(d, NO + 1), fleche = (n, t, nom) => `<button class="eti" data-archipel="${n}" aria-label="${nom}" style="font-size:44px;--t:0deg">${t}</button>`;
  const voyage = neuf ? '' : `<div class="a rangee voyage" style="top:330px;gap:34px;align-items:center">${NO ? fleche(NO - 1, '◀', "L'archipel d'avant") : ''}<div class="entre"><small>ARCHIPEL ${NO + 1}</small><b>${nomArchipel(NO)}</b></div>${suite ? '' : fleche(NO + 1, '▶', "L'archipel suivant")}</div>`;
  return `<div class="points"></div>${aplat('polygon(0 0,58% 0,49% 17%,0 22%)', '#2ee6a0')}<div class="a entre" style="left:80px;top:50px">${L('MON ARCHIPEL', 0, 76, '', -3)}</div><div class="a" style="right:80px;top:56px">${solde()}</div>
    <p class="a" style="left:90px;top:${neuf ? 262 : 222}px;width:1300px;font-size:33px">${neuf ? "Tu commences sur un petit bout d'île. Coupe, casse, ramasse, et fais sortir ton monde des nuages, morceau par morceau. Rien ne presse, et tout est gardé." : d.ouvertes.length === 1 && NO ? 'Cinq nouveaux mondes t\'attendent. Tu gardes tes cartes et tes niveaux, et la forge monte encore plus haut.' : d.fini ? `Archipel complet, bravo ! ${NO === d.a && !suite ? 'Le suivant est ouvert : passe par la flèche.' : ''}` : `Tu as découvert ${fait.total} % de cet archipel. Termine-le pour ouvrir le suivant.`}</p>
    ${voyage}<div class="a rangee" style="top:${neuf ? 430 : 470}px;gap:40px">${MONDES.map((m) => { const o = sur(m), ouvert = !m.i || o > 0; return `<div class="tuilemap mondes ${ouvert ? 'choisi' : ''}"><div class="T">${ouvert ? `<img src="images/maps/${m.map.id}.webp" alt="">` : '<b>?</b>'}</div><span>${ouvert ? m.nom : 'À DÉCOUVRIR'}</span><em style="background:${ouvert ? m.map.c : '#4a6484'}">${ouvert ? o + ' %' : `GARDIEN : ${d && d.boss.length >= m.i ? 'BATTU' : 'EN VIE'}`}</em></div>`; }).join('')}</div>
    <div class="a niveaux" style="left:110px;top:${neuf ? 752 : 790}px">${AMELIORATIONS.map((x) => `<div style="--c:${x.c}"><span>${x.nom}</span><b>${x.valeur(d?.niv[x.id] ?? 0)}</b><small>NIV. ${d?.niv[x.id] ?? 0} / ${NIVEAU_MAX}</small></div>`).join('')}</div>
    <button class="a nu" style="right:90px;top:${neuf ? 716 : 744}px;text-align:center" ${va('heros')} aria-label="Changer de héros">${tuile(e.hero, 150, 160)}<span style="display:block;font-size:22px;margin-top:22px">CHANGER</span></button>
    ${retour('menu')}${neuf ? '' : `<div class="a" style="left:430px;bottom:62px">${L(e.effacer ? 'SÛR ? TOUT SERA PERDU' : 'TOUT RECOMMENCER', 'data-effacer', 28, e.effacer ? 'rouge' : '', 1)}</div>`}<div class="a" style="right:300px;bottom:56px">${L(neuf || d.ouvertes.length === 1 ? "C'EST PARTI" : 'CONTINUER', 'data-aventure', 74, 'jaune', -3)}</div>`;
}

const heures = (t) => { const m = Math.max(1, Math.round(t / 60)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; };
/** L'écran de victoire d'un archipel. e.finale : { phase, no, temps, parcelles, abattus, betes, rang }. */
export function ecranFinArchipel(e, { L, stats, pan }) {
  const r = e.finale, suivant = nomArchipel(r.no + 1);
  if (r.phase === 'titre') return `<div class="titrefinal bas premier"><small>${nomArchipel(r.no)}</small><b>ARCHIPEL</b><b class="or">TERMINÉ !</b></div><div class="a" style="right:84px;bottom:48px;display:flex;gap:30px;align-items:center">${L('PASSER', 'data-passer', 44, '', -2)}${aide('ESPACE', 'Pad0')}</div>`;
  if (r.phase === 'portail') return `<div class="bande haute"></div><div class="bande basse"></div><div class="titrefinal bas"><small>UN PASSAGE S'OUVRE VERS</small><b class="or" style="font-size:96px">${suivant}</b></div>`;
  return `<div class="tard finarchipel" style="animation-delay:.05s;--retard:0s">${pan('polygon(0 0,46% 0,31% 100%,0 100%)')}<div class="a" style="left:84px;top:44px">${L('ARCHIPEL', 0, 76, '', -4)}</div><div class="a" style="left:118px;top:146px">${L('TERMINÉ !', 0, 76, 'jaune', -4)}</div><p class="a" style="left:130px;top:302px;width:620px;font-size:30px">${nomArchipel(r.no)}, à 100 %</p>
    <div class="a" style="left:130px;top:478px;display:grid;gap:15px;zoom:.74">${stats([['Temps', heures(r.temps)], ['Parcelles', r.parcelles], ...(r.abattus ? [['Récoltés', r.abattus]] : []), ['Monstres', r.betes], ['Gardiens', '5 / 5'], ['Zblings', '+500']])}</div>
    <div class="a mondesfinis" style="left:84px;bottom:206px">${MONDES.map((m) => `<img src="images/maps/${m.map.id}.webp" alt="${m.nom}" style="border-color:${m.map.c}">`).join('')}</div>
    <div class="a" style="left:84px;bottom:58px;display:flex;gap:46px;align-items:center">${L('PRENDRE LE PORTAIL', 'data-portail', 56, 'jaune', -3)}${L('RESTER ICI', 'data-rester', 38, '', 2)}</div>
    <div class="a dessin fier" data-studio="${e.joueur.hero.id}:${e.joueur.skin ? e.joueur.skin.i + 1 : 0}" data-l="620" data-h="760"></div><div class="a prochain"><small>ARCHIPEL ${r.no + 2}</small><b>${suivant}</b></div></div>`;
}

// ---------- Les mêmes, pour le téléphone (1440 x 720) ----------
export function ecranArchipelTel(e, { L, va, page, solde, tuile }) {
  const d = sauvegarde.lire(), neuf = !d, fait = sauvegarde.avancee(d), suite = !neuf && !sauvegarde.permis(d, NO + 1), fleche = (n, t, nom) => `<button class="eti" data-archipel="${n}" aria-label="${nom}" style="font-size:36px;--t:0deg">${t}</button>`;
  return page('MON ARCHIPEL', va('menu'), solde(), `<p class="texte">${neuf ? "Tu commences sur un petit bout d'île. Coupe, casse, ramasse, et fais sortir ton monde des nuages, morceau par morceau. Tout est gardé." : d.ouvertes.length === 1 && NO ? 'Cinq nouveaux mondes t\'attendent. Tu gardes tes cartes et tes niveaux.' : d.fini ? `Archipel complet, bravo ! ${NO === d.a && !suite ? 'Le suivant est ouvert : passe par la flèche.' : ''}` : `Tu as découvert ${fait.total} % de cet archipel. Termine-le pour ouvrir le suivant.`}</p>
    ${neuf ? '' : `<div class="voyage">${NO ? fleche(NO - 1, '◀', "L'archipel d'avant") : ''}<div class="entre"><small>ARCHIPEL ${NO + 1}</small><b>${nomArchipel(NO)}</b></div>${suite ? '' : fleche(NO + 1, '▶', "L'archipel suivant")}</div>`}
    <div class="file maps">${MONDES.map((m) => { const o = fait.mondes[m.i], ouvert = !m.i || o > 0; return `<div class="tuilemap ${ouvert ? 'choisi' : ''}"><div class="T">${ouvert ? `<img src="images/maps/${m.map.id}.webp" alt="">` : '<b>?</b>'}</div><span>${ouvert ? m.nom : 'À DÉCOUVRIR'}</span><em style="background:${ouvert ? m.map.c : '#4a6484'}">${ouvert ? o + ' %' : `GARDIEN : ${d && d.boss.length >= m.i ? 'BATTU' : 'EN VIE'}`}</em></div>`; }).join('')}</div>
    <div class="piedarchipel"><button class="nu" ${va('heros')} aria-label="Changer de héros">${tuile(e.hero, 104, 104)}<span>CHANGER</span></button><div class="niveaux">${AMELIORATIONS.map((x) => `<div style="--c:${x.c}"><span>${x.nom}</span><b>${x.valeur(d?.niv[x.id] ?? 0)}</b></div>`).join('')}</div><div class="actions">${L(neuf || d.ouvertes.length === 1 ? "C'EST PARTI" : 'CONTINUER', 'data-aventure', 50, 'jaune', -3)}${neuf ? '' : L(e.effacer ? 'SÛR ? TOUT SERA PERDU' : 'TOUT RECOMMENCER', 'data-effacer', 22, e.effacer ? 'rouge' : '', 1)}</div></div>`, '#2ee6a0');
}
export function ecranFinArchipelTel(e, { L, stats, pan }) {
  const r = e.finale;
  return `<div class="tard finarchipel" style="animation-delay:.05s;--retard:0s">${pan('polygon(0 0,50% 0,35% 100%,0 100%)')}<div class="a dessin fier" data-studio="${e.joueur.hero.id}:${e.joueur.skin ? e.joueur.skin.i + 1 : 0}" data-l="440" data-h="520"></div><div class="a prochain"><small>ARCHIPEL ${r.no + 2}</small><b>${nomArchipel(r.no + 1)}</b></div>
    <div class="page fin"><div class="colonne">${L('ARCHIPEL', 0, 50, '', -4)}${L('TERMINÉ !', 0, 50, 'jaune', -4)}<div class="chiffres">${stats([['Temps', heures(r.temps)], ['Parcelles', r.parcelles], ['Monstres', r.betes], ['Zblings', '+500']])}</div><div class="mondesfinis">${MONDES.map((m) => `<img src="images/maps/${m.map.id}.webp" alt="${m.nom}" style="border-color:${m.map.c}">`).join('')}</div></div><div class="suite">${L('PRENDRE LE PORTAIL', 'data-portail', 42, 'jaune', -3)}${L('RESTER ICI', 'data-rester', 34, '', 2)}</div></div></div>`;
}
