// Interface « Penchée » pendant le combat, en HTML par-dessus la 3D.
import * as THREE from './lib/three.module.js';
import { ICONES } from './icones.js';
import { EMPLACEMENTS } from './sorts.js';
import { seul, touche } from './touches.js';
import { RARETES, parId } from './cartes.js';
import { TERRAIN } from './reglages.js';
import { sons } from './sons.js';
import { points } from './ecrans-ligne.js';

const N = '#0c1c30', $ = (i) => document.getElementById(i);
const eti = (t, c = '') => `<span class="eti ${c}">${t}</span>`;

export class Interface {
  constructor(camera, options) { Object.assign(this, { camera, o: options, v: new THREE.Vector3(), mots: [], vies: new Map(), coffres: new Map(), totaux: new Map(), tCarte: 0, pinceau: $('carte').getContext('2d') }); }

  debut(j) {
    this.j = j; const f = j.joueur, h = f.hero, s = f.sorts; document.documentElement.style.setProperty('--h', h.c);
    this.mots = []; this.vies.clear(); this.coffres.clear(); this.totaux.clear(); this.presents = false; this.file = []; clearTimeout(this.tAnnonce); this.tAnnonce = 0; for (const i of ['monde', 'journal', 'annonce', 'exploit']) $(i).innerHTML = '';
    $('spells').innerHTML = EMPLACEMENTS.map((k) => `<div class="spell bouton" data-a="${k}"><div class="tuile ${k === 'ulti' ? 'ulti' : ''}">${ICONES[s[k].icone](k === 'ulti' ? N : h.c, k === 'ulti' ? '#fff' : h.d)}<i></i><b></b></div><span class="touche"></span></div>`).join('');
    this.tuiles = [...$('spells').querySelectorAll('.tuile')].map((e, i) => ({ k: EMPLACEMENTS[i], e, voile: e.querySelector('i'), sec: e.querySelector('b'), pret: true }));
    $('objets').innerHTML = ['potion', 'bombe'].map((o) => `<div class="spell bouton" data-a="${o}"><div class="tuile" data-o="${o}">${ICONES[o]()}<b></b></div><span class="touche"></span></div>`).join('');
    this.objets = [...$('objets').querySelectorAll('.tuile')]; this.compteur(); this.cartes(); this.touches(); this.boss(null); this.dernierSolde = -1; $('retour').hidden = true; this.potes = null; this.manche = this.ditRegard = ''; $('regarde').hidden = true; $('score').innerHTML = $('potes').innerHTML = ''; $('jeu').classList.remove('duel', 'enligne'); if (f.skin?.ton) document.documentElement.style.setProperty('--h', f.skin.ton);
  }
  /** En ligne : le score du Duel, ou la liste des potes. vs : ce qui a été annoncé avant la partie. */
  ligne(vs) {
    const j = this.j, duel = j.mode.duel, tete = (f, l) => `<div class="T" style="background:${f.skin?.ton ?? f.hero.c};${f === j.joueur ? 'border-color:#ffd21f' : ''}"><img src="images/tetes/${f.hero.id}.webp" alt=""></div>`; $('jeu').classList.toggle('duel', !!duel); $('jeu').classList.add('enligne');
    const moi = j.joueur, lui = duel && j.combattants.find((f) => f !== moi), [a, b] = duel ? [vs.score[vs.rang], vs.score[1 - vs.rang]] : []; $('score').innerHTML = duel ? `${tete(moi)}${points(a, '#ffd21f')}<b>${a} - ${b}</b>${points(b, '#5cc8ff', true)}${tete(lui)}` : ''; this.manche = duel ? `MANCHE ${vs.manche} : ` : '';
    this.potes = duel ? [] : j.combattants.filter((f) => f.humain && f !== moi); $('potes').innerHTML = this.potes.map((f) => `<div>${tete(f)}<span><b></b><small></small></span></div>`).join(''); this.potes.forEach((f, i) => { f.ligneUi = $('potes').children[i]; f.ligneUi.querySelector('b').textContent = f.nom; });
  }
  majPotes() { for (const f of this.potes) { const t = f.vivant || f.retour > 0 ? `${f.kos} K.-O.` : 'K.-O. !'; if (f.ligneUi.dit !== t) { f.ligneUi.dit = t; f.ligneUi.querySelector('small').textContent = t; f.ligneUi.classList.toggle('hors', t === 'K.-O. !'); } } const r = this.j.regard, t = r !== this.j.joueur && !this.j.joueur.retour ? `TU REGARDES ${r.nom.toUpperCase()}` : ''; if (t !== this.ditRegard) { this.ditRegard = $('regarde').textContent = t; $('regarde').hidden = !t; } }
  /** Remet à jour les touches affichées, après un changement dans les réglages. */
  touches() { for (const e of document.querySelectorAll('#jeu [data-a]')) e.querySelector('.touche').innerHTML = e.dataset.a === 'direct' && seul() ? 'AUTO' : touche(e.dataset.a); }
  ecran(p, h = 0) { this.v.set(p.x, p.y + h, p.z).project(this.camera); return { x: (this.v.x * 0.5 + 0.5) * (this.large ?? innerWidth), y: (0.5 - this.v.y * 0.5) * (this.haut ?? innerHeight) }; }
  /** La plaque en haut à gauche : combattants, équipes ou boss, selon le mode. */
  compteur() { const { mode, vivants } = this.j; $('vivants').textContent = mode.boss ? `BOSS ${Math.min(mode.boss, this.j.bossBattus + 1)} SUR ${mode.boss}` : mode.equipe ? `${this.j.equipes().size} ÉQUIPES` : `${this.j.tournoi ? `MANCHE ${this.j.tournoi.manche} : ` : ''}${vivants} EN VIE`; $('kos').textContent = this.j.joueur.kos; }
  cartes() {
    const n = {}; for (const c of this.j.joueur.cartes) n[c] = (n[c] ?? 0) + 1;
    $('mescartes').hidden = !this.j.joueur.cartes.length; $('mestuiles').innerHTML = Object.entries(n).map(([id, k]) => `<div class="tuile mini" style="background:${RARETES[parId[id].rarete].couleur}">${ICONES[parId[id].icone](N, '#fff')}${k > 1 ? `<b>${k}</b>` : ''}</div>`).join('');
  }
  journal(par, c, chute) {
    const e = document.createElement('div'), m = document.createElement('em'); e.className = 'eti' + (par?.estJoueur || c.estJoueur ? ' jaune' : ''); m.textContent = chute ? 'OUPS' : 'ZBAM'; e.append(par ? par.nom : 'Le vide', m, c.nom);
    $('journal').prepend(e); while ($('journal').children.length > 4) $('journal').lastChild.remove(); setTimeout(() => e.remove(), 6000);
  }
  /** Grande annonce en haut au centre. Elles passent l'une après l'autre ; une nouvelle du même genre remplace celle qui attend. */
  /** Sous l'annonce du haut : qui le joueur vient de mettre K.-O., et l'exploit s'il y en a un. */
  exploit(c, titre, n) {
    const e = $('exploit'); clearTimeout(this.tExploit); e.innerHTML = `${titre ? `<div>${eti(titre, n > 2 ? 'rouge' : 'jaune')}</div>` : ''}<div class="qui"><img src="images/tetes/${c.hero.id}.webp" alt="" style="background:${c.skin?.ton ?? c.hero.c}"><span class="eti"></span></div>`; e.querySelector('.qui .eti').textContent = `${c.nom} est K.-O. !`; e.style.setProperty('--gros', 1 + Math.min(4, n - 1) * 0.14);
    this.tExploit = setTimeout(() => { e.innerHTML = ''; }, titre ? 2600 : 1700);
  }
  boss(f) { this.leBoss = f; $('boss').hidden = !f; $('jeu').classList.toggle('avecboss', !!f); if (f) { $('nomboss').textContent = this.j.mode.monde ? 'GARDIEN : ' + f.nom.toUpperCase() : f.nom.toUpperCase() + ' GÉANT'; this.compteur(); } }
  annonce(t, c = '', genre = t) { this.afficher(`<div>${eti(t, c)}</div>`, genre); }
  logo() { this.afficher('<img src="images/banniere/logo-zbam.svg" alt="Zbam">', 'logo'); }
  afficher(html, genre) { this.file = this.file.filter((a) => a.genre !== genre); this.file.push({ html, genre }); if (!this.tAnnonce) this.suivante(); }
  suivante() { const a = this.file.shift(); $('annonce').innerHTML = a?.html ?? ''; this.tAnnonce = a ? setTimeout(() => this.suivante(), 2300) : 0; }
  blesse() { $('blesse').animate([{ opacity: 0.55 }, { opacity: 0 }], 320); }
  /** Les dégâts qui s'enchaînent sur une même cible s'additionnent dans un seul gros chiffre. */
  nombre(n, p, subi) {
    if (!this.o.nombres || n < 1) return; const a = this.totaux.get(p);
    if (!subi && a && a.t < a.duree * 0.7 && a.e.isConnected) { a.total += n; a.e.textContent = Math.round(a.total); a.t = 0; a.p = { x: p.x, y: 0, z: p.z }; a.e.style.fontSize = `calc(var(--u) * ${36 + Math.min(34, a.total / 3)})`; return; }
    this.mot(Math.round(n), { x: p.x + (subi ? Math.random() - 0.5 : 0.9), y: 0, z: p.z }, { h: 2.9, taille: subi ? 1.1 : 1.25, duree: 0.95, chiffre: subi ? 'subi' : 'fait' }); if (!subi) { const m = this.mots.at(-1); m.total = n; this.totaux.set(p, m); }
  }
  /** Mot autocollant qui surgit dans le monde : BIM, ZBAM, K.-O. */
  mot(texte, p, { h = 2.4, taille = 1, classe = 'heros', duree = 0.6, chiffre = '' } = {}) {
    if (this.mots.length > 26) return; const e = document.createElement('div'); e.className = 'mot ' + chiffre; e.innerHTML = chiffre ? texte : eti(texte, classe); e.style.fontSize = `calc(var(--u) * ${30 * taille})`; $('monde').append(e);
    this.mots.push({ e, p: { x: p.x, y: p.y ?? 0, z: p.z }, h, t: 0, duree, monte: chiffre ? 1.5 : 0.7, r: chiffre ? 0 : (Math.random() - 0.65) * 16 });
  }

  majVie(f) {
    if (f.boss) return; let b = this.vies.get(f); const c = this.camera.position, vu = f.vivant && f.mode !== 'chute' && !(f.invisible > 0 && !f.estJoueur) && Math.abs(f.p.x - c.x) < 38 && f.p.z < c.z && f.p.z > c.z - 60 && !(f.bete && f.vie >= f.vieMax); // un petit monstre intact n'encombre pas l'écran
    if (!vu) { if (b && !b.cache) { b.cache = true; b.e.style.display = 'none'; } return; }
    if (!b) { const e = document.createElement('div'); e.className = 'vie' + (f.estJoueur ? ' moi' : f.allie ? ' ami' : f.humain ? ' pote' : ''); e.innerHTML = '<span></span><em></em><div></div>'; if (f.estJoueur || f.allie || f.humain || this.o.noms) e.firstChild.textContent = f.nom; $('monde').append(e); b = { e, barre: e.lastChild, badge: e.children[1], cartes: -1, n: -1, max: 0 }; this.vies.set(f, b); }
    if (b.cache) { b.cache = false; b.e.style.display = ''; }
    const s = this.ecran(f.p, (f.modele.haut ?? 3.5) * f.taille + (f.saut ? 4 : 0)), max = Math.max(5, Math.round(f.vieMax / 15)); b.e.style.transform = `translate(${s.x}px,${s.y}px) translate(-50%,-100%)`;
    const k = f.cartes.length; if (k !== b.cartes) { b.cartes = k; b.badge.textContent = k || ''; b.badge.className = k > 11 ? 'k3' : k > 5 ? 'k2' : ''; if (k) b.badge.animate([{ scale: 1.8 }, { scale: 1 }], 260); }
    if (max !== b.max) { b.max = max; b.barre.innerHTML = '<u></u>' + '<i></i>'.repeat(max) + '<s></s>'; b.n = -1; }
    const n = Math.ceil((f.vie / f.vieMax) * max); if (n !== b.n) { b.n = n; for (let i = 0; i < max; i++) b.barre.children[i + 1].className = i >= n ? 'vide' : ''; } b.barre.firstChild.style.width = (f.vie / f.vieMax) * 100 + '%'; b.barre.lastChild.style.width = (f.bouclier / 60) * 100 + '%';
  }
  /** Une barre sur chaque coffre proche, pour montrer qu'il faut taper dessus. */
  majCoffres(j, f) {
    const vus = new Set(); let proche = null, d0 = 1e9;
    for (const b of j.butins) {
      if ((b.type !== 'coffre' && b.type !== 'dore') || b.pris || b.chute > 0 || Math.hypot(b.x - f.p.x, b.z - f.p.z) > (b.vie < b.vieMax ? 20 : 9)) continue; vus.add(b); const d = Math.hypot(b.x - f.p.x, b.z - f.p.z); if (d < d0) { d0 = d; proche = b; } let e = this.coffres.get(b);
      if (!e) { e = document.createElement('div'); e.className = 'vie coffre'; e.innerHTML = `${eti(b.type === 'dore' ? 'TAPE LE COFFRE DORÉ !' : 'TAPE DESSUS !', 'jaune')}<div><u></u><b></b></div>`; $('monde').append(e); this.coffres.set(b, e); }
      const s = this.ecran(b.m.position, 2.1), k = (Math.max(0, b.vie) / b.vieMax) * 100 + '%'; e.style.transform = `translate(${s.x}px,${s.y}px) translate(-50%,-100%)`; e.lastChild.firstChild.style.width = e.lastChild.lastChild.style.width = k;
    }
    // La consigne s'affiche sur le coffre le plus proche, jusqu'à ce que le joueur en ait ouvert trois
    for (const [b, e] of this.coffres) { if (!vus.has(b)) { e.remove(); this.coffres.delete(b); } else e.classList.toggle('muet', b !== proche || (b.type === 'coffre' && j.ouverts >= 3)); }
  }
  /** Un spell vient de finir de recharger : son, éclat sur la tuile et icône au-dessus de la tête. */
  pret(t, f) {
    if (this.j.paisible) return; sons.pret(t.k); const c = t.e.parentNode; c.classList.remove('charge'); void c.offsetWidth; c.classList.add('charge');
    if (t.k === 'dash') return; const h = f.hero; this.mot(t.k === 'ulti' ? 'ULTI PRÊT' : `<div class="tuile">${ICONES[f.sorts[t.k].icone](h.c, h.d)}</div>`, f.p, { h: 4.6, taille: 1, classe: 'jaune', duree: 0.9, chiffre: t.k === 'ulti' ? '' : 'pret' });
  }
  majTuiles(f) {
    for (const t of this.tuiles) {
      const dash = t.k === 'dash', total = f.sorts[t.k].recharge * (t.k === 'direct' ? f.m.cadence : f.m.recharge * this.j.mode.recharge), reste = dash && f.dashs > 0 ? 0 : Math.max(0, f.recharge[t.k]);
      t.voile.style.height = Math.min(100, (reste / total) * 100) + '%'; t.sec.textContent = dash && f.m.dashes > 1 && f.dashs > 0 ? f.dashs : total > 1 && reste > 0 ? Math.ceil(reste) : '';
      if (!t.pret && !reste && total > 1) this.pret(t, f); t.pret = !reste; if (t.k === 'ulti') t.e.classList.toggle('pret', t.pret);
    }
    for (const e of this.objets) { const n = String(f.objets[e.dataset.o]); if (e.lastChild.textContent !== n) { e.lastChild.textContent = n; e.classList.toggle('zero', n === '0'); } }
  }
  maj(dt) {
    this.large = innerWidth; this.haut = innerHeight; // lues une fois par image : les relire après chaque barre de vie coûte cher
    const j = this.j, f = j.joueur, z = j.zone; for (const c of j.combattants) this.majVie(c); for (const [c, b] of this.vies) if (!j.combattants.includes(c)) { b.e.remove(); this.vies.delete(c); } /* parti pour de bon : sa barre aussi */ this.majTuiles(f); this.majCoffres(j, f);
    if (j.pieces !== this.dernierSolde) { this.dernierSolde = j.pieces; $('pieces').textContent = j.pieces * 5; }
    if (this.leBoss) $('vieboss').style.width = Math.max(0, (this.leBoss.vie / this.leBoss.vieMax) * 100) + '%';
    const attend = !f.vivant && f.retour > 0; $('retour').hidden = !attend; if (attend) $('compte').textContent = Math.ceil(f.retour);
    if (this.potes) this.majPotes(); const tz = z.fini ? 'DERNIER CARRÉ' : `${this.manche}LE SOL TOMBE ${Math.floor(z.temps / 60)}:${String(Math.floor(z.temps % 60)).padStart(2, '0')}`; if (tz !== this.tz) $('zone').textContent = this.tz = tz;
    const c = j.terrain.caseEn(f.p.x, f.p.z), fuir = f.mode === 'sol' && c && (c.etat === 'alerte' || (c.condamnee && z.temps < 25)); $('fuir').hidden = !fuir;
    if (fuir) { const r = j.refuge(f.p); $('fleche').style.transform = `rotate(${Math.atan2(r.x - f.p.x, -(r.z - f.p.z))}rad)`; }
    j.afficher?.(dt); if ((this.tCarte -= dt) <= 0) { this.tCarte = 0.1; this.dessinerCarte(); }
    this.mots = this.mots.filter((m) => {
      m.t += dt; const k = m.t / m.duree; if (k >= 1) { m.e.remove(); return false; }
      const s = this.ecran(m.p, m.h + k * m.monte), g = k < 0.18 ? 0.4 + (k / 0.18) * 0.8 : k < 0.32 ? 1.2 - ((k - 0.18) / 0.14) * 0.2 : 1;
      m.e.style.transform = `translate(${s.x}px,${s.y}px) translate(-50%,-50%) rotate(${m.r}deg) scale(${g})`; m.e.style.opacity = k > 0.75 ? (1 - k) * 4 : 1; return true;
    });
  }
  dessinerCarte() {
    const x = this.pinceau, T = 220, j = this.j, monde = j.mode.monde, k = (T / (TERRAIN.taille - 14)) * (monde ? 2.3 : 1), m = (v) => v * k + T / 2, f = j.joueur, P = Math.tan(14 * Math.PI / 180); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 536, 440);
    x.setTransform(2, 0, 2 * P, 2, 268 - T - T * P, 0); // le cadre est penché, pas la map : on la redresse dedans
    if (monde) x.translate(-f.p.x * k, -f.p.z * k); // l'archipel est grand : la carte suit le joueur
    x.strokeStyle = N; x.lineWidth = 3;
    for (const c of j.terrain.cases) { if (c.etat !== 'sol' && c.etat !== 'alerte') continue; x.fillStyle = c.etat === 'alerte' ? '#ff4d6d' : c.condamnee ? '#c9707f' : c.pont ? j.map.chemin[1] : j.terrain.iles[c.ile].amb.sol[0]; x.beginPath(); x.arc(m(c.x), m(c.z), 2.6 * k, 0, 7); x.fill(); }
    for (const b of j.butins) if (b.type === 'dore' && !b.pris) { x.fillStyle = '#ffd21f'; x.beginPath(); x.arc(m(b.x), m(b.z), 7, 0, 7); x.fill(); x.stroke(); }
    if (j.terrain.passages.length) for (const q of j.terrain.passages) if (q.actif) { x.fillStyle = q.portail ? '#5ce0f0' : '#ff3d7d'; x.beginPath(); x.arc(m(q.x), m(q.z), 5, 0, 7); x.fill(); x.stroke(); }
    // Un point rouge par ennemi, bleu par allié. Ceux qui se rendent invisibles n'apparaissent pas.
    x.strokeStyle = '#fff'; x.lineWidth = 2; for (const c of j.combattants) if (c.vivant && !c.estJoueur && c.mode !== 'chute' && !(c.invisible > 0)) { x.fillStyle = c.allie ? '#39a9ff' : c.humain ? '#ffb52a' : '#ff1f3d'; x.beginPath(); x.arc(m(c.p.x), m(c.p.z), c.boss ? 12 : 6.2, 0, 7); x.fill(); x.stroke(); }
    x.strokeStyle = N; x.lineWidth = 3; x.save(); x.translate(m(f.p.x), m(f.p.z)); x.rotate(Math.PI - f.angle); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, -11); x.lineTo(8, 8); x.lineTo(0, 4); x.lineTo(-8, 8); x.closePath(); x.fill(); x.stroke(); x.restore();
  }
}
