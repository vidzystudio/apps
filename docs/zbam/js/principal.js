// Point d'entrée : rendu, caméra, écrans et boucle de jeu.
import * as THREE from './lib/three.module.js';
import { CAMERA, NIVEAUX } from './reglages.js';
import { Partie } from './partie.js';
import { Effets } from './effets.js';
import { Entrees } from './entrees.js';
import { Interface } from './interface.js';
import { EMPLACEMENTS, HEROS } from './sorts.js';
import { VUES, barre, nomReglage } from './ecrans.js';
import { VUES_TEL } from './ecrans-tel.js';
import { TEL, grandEcran } from './appareil.js';
import { Tactile, portee, traitAuSol } from './tactile.js';
import { sons } from './sons.js';
import { resultat } from './rangs.js';
import { actionDe, associer, boutonsDe, jouerAvec, mainDroite, permisePad, reinitialiser, touche } from './touches.js';
import { Manette } from './manette.js';
import { Clavier } from './clavier.js';
import { curseurs } from './curseur.js';
import { animer, apercu } from './apercu.js';
import { Finale } from './archipel-fin.js';
import { Celebration } from './celebration.js';
import { Image } from './image.js';
import { AMBIANCE, dessinNet } from './toon.js';
import { compte } from './compte.js';
import { Film, KillCam } from './replay.js';
import { MAPS, mapDe, peindreCiel , LUMIERES } from './maps.js';
import { modeDe } from './modes.js';
import { tirer } from './cartes.js';
import { studio } from './studio.js';
import { tirelire } from './tirelire.js';
import { exposer } from './trainees.js';
import { dessinerGrandeCarte } from './grande-carte.js';
import { Exploration } from './archipel.js';
import { ARCHIPEL } from './archipel-plan.js';
import { VUES_LIGNE, VUES_LIGNE_TEL } from './ecrans-ligne.js';
import { Ligne } from './salon.js';
import { sauvegarde } from './archipel-sauvegarde.js';

const $ = (i) => document.getElementById(i), racine = document.documentElement, scenette = $('ecran');
const lire = (k, d) => { try { return { ...d, ...JSON.parse(localStorage.getItem(k) || '{}') }; } catch { return d; } };
const ecrire = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage refusé */ } };
const ASTUCES = ['Si le sol devient rouge sous tes pieds, bouge.', 'Rien ne te touche pendant un dash.', "Un ennemi presque K.-O. s'envole beaucoup plus loin.", 'Un K.-O. te soigne et recharge ton dash.', 'Le coffre doré donne toujours une carte rare ou légendaire.', 'Tape sur les coffres pour les ouvrir. Le dernier coup rafle les cartes.', 'La molette de la souris règle le zoom.', 'Tu peux changer toutes les touches dans les réglages.', 'Les points rouges sur la carte sont tes ennemis.', 'Casse les caisses pour trouver des potions et des bombes.', 'Tomber dans le vide coûte 40 points de vie.', 'Les pièces sur la map valent 5 zblings chacune.', 'Trois nouveaux défis chaque jour dans la boutique.', 'En Trio, tu reviens tant qu\'un allié est debout.', 'Sur la glace, prévois tes virages.', 'Envie de jouer d\'une main ? Choisis CLAVIER SEUL dans les réglages.', 'Gagner plusieurs fois de suite rapporte de plus en plus de points.'];
const ASTUCES_TEL = ['Appuie sur un spell : il part vers l\'ennemi le plus proche.', 'Appuie sur un spell et glisse pour choisir où il part.', 'Tu as visé pour rien ? Ramène ton pouce au centre pour annuler.', 'Le dash part là où pointe le joystick.', 'Pose ton pouce gauche où tu veux : le joystick vient à toi.', 'Glisse le gros bouton pour taper où tu veux.', 'Touche la carte pour la voir en grand.', ...ASTUCES.filter((a) => !/molette|touches|CLAVIER/.test(a))];
const ASTUCES_PAD = ['Pousse le stick droit pour viser. Au repos, ton héros vise tout seul le plus proche.', 'Le dash part là où pointe le stick gauche.', 'Tu peux changer tous les boutons dans les réglages.', 'La manette tremble trop ? Les vibrations se coupent dans les réglages.', ...ASTUCES.filter((a) => !/molette|touches|CLAVIER/.test(a))];

// ---------- Rendu ----------
const rendu = new THREE.WebGLRenderer({ canvas: $('vue'), antialias: true, powerPreference: 'high-performance' }); rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(CAMERA.angle, 1, 1, 260); scene.background = new THREE.Color(0xe7a6dc); scene.fog = new THREE.Fog(0xf0b4dc, 60, 150);
const soleil = new THREE.DirectionalLight(0xfff0d8, 2.5); soleil.castShadow = true; soleil.shadow.mapSize.setScalar(TEL ? 1024 : 2048); soleil.shadow.radius = 1.5; soleil.shadow.normalBias = 0.32;
Object.assign(soleil.shadow.camera, { left: -38, right: 38, top: 34, bottom: -34, near: 1, far: 100 }); scene.add(soleil, soleil.target); const lueur = new THREE.HemisphereLight(0xffffff, 0xd9a0e0, 1.25); scene.add(lueur);
const fx = new Effets(scene), image = new Image(rendu);
/** Met en place la lumière, les ombres et les couleurs d'une ambiance. */
let biais = [-20, 30, 14];
function allumer(L) {
  soleil.color.set(L.soleil); soleil.intensity = L.force; lueur.color.set(L.haut); lueur.groundColor.set(L.bas); lueur.intensity = L.lueur; scene.background.set(L.ciel); scene.fog.color.set(L.brume); biais = L.angle;
  dessinNet(!!L.net); const A = AMBIANCE, F = image.fin.uniforms; A.uSol.value.set(L.sol); A.uDecor.value.set(L.decor); A.uFonce.value = L.fonce; A.uClair.value = L.heros; A.uFond.value.set(L.fond); A.uBord.value.set(L.bord); A.uNuage.value.set(L.nuages); for (const k of ['halo', 'sat', 'contraste', 'vignette']) F[k].value = L[k]; F.ombre.value.setRGB(...L.ombre); F.clair.value.setRGB(...L.clair);
}
// Le ciel peint n'entoure la scène que pendant les fins de partie : en combat, la caméra regarde le sol.
const ciel = new THREE.Mesh(new THREE.SphereGeometry(200, 64, 24, 0, Math.PI * 2, Math.PI / 6, Math.PI / 2), new THREE.MeshBasicMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, fog: false })); ciel.renderOrder = -10; ciel.frustumCulled = false; ciel.visible = false; scene.add(ciel);
new THREE.TextureLoader().load('images/ciel.jpg', (t) => { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(-2, 3); t.offset.y = -0.65; /* l'image va de 10° sous l'horizon à 20° au-dessus */ t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; ciels.iles = t; rendu.initTexture(t); });

// ---------- Météo et couleurs de la map ----------
const ciels = {}, FLOCONS = 420, VOLUME = [90, 34, 70], rondelle = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.arc(16, 16, 14, 0, 7); x.fill(); return new THREE.CanvasTexture(c); })();
const meteo = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(FLOCONS * 3).map((_, i) => Math.random() * VOLUME[i % 3]), 3)), new THREE.PointsMaterial({ map: rondelle, alphaTest: 0.4, fog: false })); meteo.frustumCulled = false; meteo.visible = false; scene.add(meteo);
const METEOS = { neige: { c: 0xffffff, taille: 0.42, vy: -5.5, vx: 2.2, y: -4 }, cendres: { c: 0xffa03a, taille: 0.3, vy: 3.4, vx: 1.4, y: -6 }, etoiles: { c: 0xe8e0ff, taille: 0.5, vy: 0, vx: 0.5, y: -48 }, spores: { c: 0x8cffd0, taille: 0.34, vy: 1.3, vx: 0.8, y: -6 }, petales: { c: 0xffb4d0, taille: 0.46, vy: -2.6, vx: 3.2, y: -4 } };
/** Donne au ciel, à la lumière et à l'air les couleurs de la map. */
function habiller(map) {
  const L = LUMIERES[map.lumiere];
  scene.background.set(map.ciel.fond); scene.fog.color.set(map.ciel.brume); soleil.color.set(map.ciel.soleil); lueur.groundColor.set(map.ciel.bas); changerMeteo(map.meteo);
  if (!ciels[map.id] && map.id !== 'iles') { const t = new THREE.CanvasTexture(peindreCiel(map)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(-2, 3); t.offset.y = -0.65; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; ciels[map.id] = t; }
  ciel.material.map = ciels[map.id] ?? null; ciel.material.needsUpdate = true; allumer(L);
}
let tempsQuIlFait = null;
function changerMeteo(nom) { tempsQuIlFait = nom; const m = METEOS[nom]; meteo.visible = !!m; if (m) { meteo.material.color.set(m.c); meteo.material.size = m.taille; } }
function souffler(dt) {
  if (j.map.meteo !== tempsQuIlFait) changerMeteo(j.map.meteo); // dans l'archipel, elle change en marchant
  j.terrain.souffler(dt, camera.position);
  const m = METEOS[j.map.meteo]; if (!m) return; const p = meteo.geometry.attributes.position, a = p.array; meteo.position.set(camera.position.x - VOLUME[0] / 2, m.y, camera.position.z - VOLUME[2] + 6);
  const dx = meteo.position.x - (meteo.userData.x ?? meteo.position.x), dz = meteo.position.z - (meteo.userData.z ?? meteo.position.z); meteo.userData = { x: meteo.position.x, z: meteo.position.z }; const tour = (v, n) => ((v % n) + n) % n;
  for (let i = 0; i < a.length; i += 3) { a[i] = tour(a[i] + m.vx * dt * (0.6 + (i % 7) * 0.12) - dx, VOLUME[0]); a[i + 1] = tour(a[i + 1] + m.vy * dt * (0.7 + (i % 5) * 0.12), VOLUME[1]); a[i + 2] = tour(a[i + 2] - dz, VOLUME[2]); } p.needsUpdate = true;
}

// ---------- État ----------
const OPTIONS = TEL ? 'zbam-options-tel' : 'zbam-options'; // le téléphone a ses propres réglages : ils ne suivent pas le compte et ne touchent pas à ceux de l'ordinateur
/** Vrai quand le héros vise tout seul : au clavier seul, et au doigt. */
const seul = () => TEL || e.options.auto;
const choixJeu = lire('zbam-choix', { mode: 'classique', map: 'iles' });
const e = {
  mode: modeDe(choixJeu.mode).id, map: MAPS.some((m) => m.id === choixJeu.map) ? choixJeu.map : 'hasard', partie: null, rayon: 'une', compte, formulaire: 'creer', essai: { h: 0, n: 1 },
  ecran: '', avant: 'menu', hero: Math.min(HEROS.length - 1, lire('zbam-hero', { h: 0 }).h), sort: 'direct', noms: [], choix: [], dore: false, res: null, astuce: '', ecoute: null,
  options: lire(OPTIONS, { musique: 5, effets: 8, secousses: 6, taille: 5, curseur: 5, sensi: 5, recul: 5, auto: false, beau: !TEL, killcam: true, niveau: 1, nombres: true, noms: true, vibre: true, assiste: true, ...(TEL && { tir: true }) }), bilan: lire('zbam-bilan', { parties: 0, victoires: 0, place: 20, points: 0, serie: 0, record: 0 }),
};
let ouvertA = 0, film = null, revoir = null, fete = null, visee = 0, tenue = null, j = null, prochain = null, fin = 0, charge = 0, crans = -1;
const offres = [], cible = new THREE.Vector3(), viseur = new THREE.Vector3(), rayon = new THREE.Raycaster(), plan = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1);
const ui = new Interface(camera, e.options); ui.choisir = (choix, dore) => { prochain = null; offres.push({ choix, dore }); if (e.ecran === 'jeu') reprendre(); };

function appliquer() { sons.regler({ musique: e.options.musique / 10, effets: e.options.effets / 10 }); racine.style.setProperty('--k', 0.75 + e.options.taille * 0.05); curseurs(e.options.curseur); mains(); ecrire(OPTIONS, e.options); j?.regler(e.options.niveau); }
/** Le jeu de touches qui va avec ce que le joueur a en main : manette, clavier seul ou souris. */
function mains() { entrees.libre.regler(e.options.auto || manette?.active ? 5 : e.options.sensi); jouerAvec(manette?.active ? 'manette' : e.options.auto ? 'clavier' : 'souris'); if (j) ui.touches(); for (const x of scenette.querySelectorAll('[data-nom]')) x.innerHTML = touche(x.dataset.nom); }
function quitter() { if (j) { if (!j.ligne && !j.fini && j.t > 1 && !j.mode.monde) compter({ gagne: false, place: j.mode.equipe ? j.equipes().size : j.vivants }); // partir en pleine partie compte comme un K.-O.
     film?.couper(); film = revoir = null; fete?.fin(); fete = null; ciel.visible = meteo.visible = false; j.liberer(); j = null; } offres.length = 0; fin = 0; prochain = null; }

// ---------- Écrans ----------
function aller(ecran) {
  if (ecran === 'reglages' && !['reglages', 'touches'].includes(e.ecran)) e.avant = e.ecran === 'pause' ? 'pause' : 'menu'; if (ecran !== e.ecran) { e.pad = !!manette?.active; if (ecran === 'touches') e.profil = e.pad ? 'manette' : ''; } if (['menu', 'archipel'].includes(ecran)) { quitter(); compte.sauver(); } if (['menu', 'modes', 'archipel'].includes(ecran)) e.aventure = ecran === 'archipel'; if (ecran !== 'archipel') e.effacer = false;
  if (ligne.actif || ligne.attend) { if (['menu', 'modes', 'archipel'].includes(ecran) || (ecran === 'potes' && ligne.actif)) { quitter(); ligne.quitter(); } } else if (ecran === 'menu') ligne.erreur = ''; e.ligne = ligne;
  scenette.classList.toggle('calme', ecran === e.ecran); const memeEcran = ecran === e.ecran && e.vuRayon === e.rayon, defile = TEL && memeEcran ? scenette.querySelector('.defile')?.scrollTop : 0; e.vuRayon = e.rayon; e.ecran = ecran; if (TEL) { ouvertA = performance.now(); scenette.classList.toggle('telle', !!(VUES_TEL[ecran] ?? VUES_LIGNE_TEL[ecran])); cadrerEcran(); } e.joueur = j?.joueur; e.jeu = j; entrees.vider(); tactile?.vider(); tenue = null; document.body.className = `e-${ecran}${j ? ' partie' : ''}${j?.mode.monde ? ' archipel' : ''}`;
  sons.musique(j && !j.mode.monde && !['chargement', 'versus', 'finduel', 'finprive', 'salon'].includes(ecran) ? 'combat' : 'menu', ['cartesduel', 'pause', 'choix', 'mescartes', 'grandecarte', 'killcam', 'ko', 'victoire', 'manche', 'finarchipel'].includes(ecran) || (!!j && ['reglages', 'touches'].includes(ecran)));
  scenette.hidden = ecran === 'jeu'; $('jeu').hidden = !j || !['jeu', 'choix', 'mescartes', 'grandecarte', 'pause'].includes(ecran); if (ecran === 'jeu') { entrees.libre.prendre(); return document.activeElement?.blur(); } entrees.libre.lacher();
  racine.style.setProperty('--h', HEROS[e.hero].c); const garde = menus.retenir(); scenette.innerHTML = ((TEL && (VUES_TEL[ecran] ?? VUES_LIGNE_TEL[ecran])) || (VUES[ecran] ?? VUES_LIGNE[ecran]))(e); if (defile) scenette.querySelector('.defile').scrollTop = defile; studio.installer(scenette); exposer(scenette.querySelectorAll('[data-trainee]')); if (ecran === 'grandecarte') dessinerGrandeCarte($('grandecarte'), j); menus.replacer(ecran, garde); if (ecran === 'reglages' && !TEL) { animer($('apercu'), e, changement); changement = false; }
}
/** Montre la prochaine offre de cartes en attente, ou relance le combat. */
function reprendre() { const o = offres.shift(); if (!o) return aller('jeu'); e.choix = o.choix; e.dore = o.dore; aller('choix'); }
function prendre(id) { if (e.ecran === 'manche') { sons.carte(); e.tournoi.cartes.push(id); return mancheSuivante(); } if (e.ecran === 'cartesduel') return ligne.choisirCarte(id); sons.carte(); if (j.ligne) return j.choisir(id); j.joueur.prendre(id); j.prise?.(id); ui.cartes(); j.joueur.invul = Math.max(j.joueur.invul, 0.8); reprendre(); }
/** Mode Mon archipel : on reprend là où on s'était arrêté. */
function explorer() { e.tournoi = null; lancer(modeDe('archipel'), ARCHIPEL); }
function partir() { if (e.aventure) return explorer(); const mode = modeDe(e.mode); e.tournoi = mode.infini ? { manche: 1, cartes: [], objets: null, kos: 0, degats: 0, gains: 0, nouveau: false } : null; lancer(mode, mapDe(e.map)); }
const ASTUCES_ARCHIPEL = ['Ton héros coupe et creuse tout seul ce qui est à portée.', 'Tes spells sortent dès qu\'un monstre approche.', 'Récolte pour gagner des niveaux : à chaque fois, tu choisis une trouvaille.', 'Un coffre doré tombe de temps en temps. Il est en jaune sur la carte.', "Reste au bord d'une zone jaune pour l'ouvrir.", 'Un arbre coupé repousse en quelques secondes.', 'Les cabanes travaillent même quand tu ne joues pas.', 'Ici, un K.-O. ne te fait rien perdre.', "Un gardien blessé ne se soigne pas d'un coup : tu peux revenir l'achever.", 'Un bon coup envoie les monstres dans le vide.'];
function lancer(mode, map) { quitter(); e.partie = { mode, map }; e.noms = Partie.composer(compte.pseudo || 'Toi', e.hero, e.partie.mode); const conseils = mode.monde ? ASTUCES_ARCHIPEL : TEL ? ASTUCES_TEL : manette.active ? ASTUCES_PAD : ASTUCES; e.astuce = conseils[Math.floor(Math.random() * conseils.length)]; ecrire('zbam-hero', { h: e.hero }); charge = 0; crans = -1; aller('chargement'); }
function creer() { j = new (e.partie.mode.monde ? Exploration : Partie)({ scene, fx, ui, niveau: e.options.niveau, noms: e.noms, tournoi: e.tournoi, ...e.partie }); habiller(j.map); film = e.options.killcam && !j.mode.monde ? new Film(j, fx) : null; cible.copy(j.joueur.p); viseur.set(cible.x, 1, cible.z + 3); ui.debut(j); e.clip = null; placerCamera(1); rendu.compile(scene, camera); }
/** Mode Sans fin : la manche est gagnée. On garde les cartes, les objets et les K.-O., puis on repart sur une autre map. */
function gagnerManche() {
  const f = j.joueur, t = e.tournoi, b = e.bilan; t.gains += gagner({ ...j.fini, serie: t.manche }).total;
  Object.assign(t, { cartes: [...f.cartes], objets: { ...f.objets }, kos: f.kos, degats: t.degats + f.degats, nouveau: t.manche > (b.infini ?? 0) }); b.infini = Math.max(b.infini ?? 0, t.manche); ecrire('zbam-bilan', b);
  offres.length = 0; e.choix = tirer(3, f.cartes, true); sons.pret('ulti'); sons.coffre(); aller('manche');
}
function mancheSuivante() { const { mode, map } = e.partie, autres = MAPS.filter((m) => m.id !== map.id); e.tournoi.manche++; lancer(mode, autres[Math.floor(Math.random() * autres.length)]); }
/** Les zblings d'une partie, ou d'une manche en mode Sans fin. */
function gagner(r) { const f = j.joueur; return tirelire.gagner({ ...r, mode: j.mode.id, kos: f.kos - (e.tournoi?.kos ?? 0), degats: f.degats, coffres: j.ouverts, pieces: j.pieces, boss: j.bossBattus, hero: f.hero.id, niveau: e.options.niveau }); }
/** Met à jour le bilan et les points de rang. */
function compter(r) {
  if (e.tournoi) { r.perdue = r.serie = 0; e.bilan.parties++; ecrire('zbam-bilan', e.bilan); return null; } // le mode Sans fin ne casse pas une série de victoires
  const b = e.bilan, classe = j.mode.rang; r.perdue = r.gagne ? 0 : b.serie; b.serie = r.gagne ? b.serie + 1 : 0; r.serie = b.serie; b.record = Math.max(b.record, b.serie); const rang = classe ? resultat(b.points, r.place, j.joueur.kos, e.options.niveau, r.serie) : null; if (rang) b.points = rang.apres; b.parties++; if (r.gagne) b.victoires++; if (classe) b.place = Math.min(b.place, r.place); ecrire('zbam-bilan', b); return rang;
}
/** Le combat est fini, ou la manche du mode Sans fin : on revoit sa meilleure action si on a gagné, sa chute sinon, puis on passe à la suite. */
function terminer() {
  const x = film?.finir(j.fini.gagne); if (!x) return suivre(); revoir = new KillCam(film, camera, x, e.options.recul); e.clip = x; aller('killcam');
}
function suivre() { film = null; if (e.tournoi && j.fini.gagne) gagnerManche(); else conclure(); }
/** L'archipel est complet : la fête, le vol de la caméra jusqu'au portail, puis l'écran de victoire. */
function finirArchipel() { offres.length = 0; const b = j.bilan(); e.finale = { ...b, phase: 'titre' }; fete = new Finale(j, fx, camera, (phase) => { e.finale.phase = phase; aller('finarchipel'); }); aller('finarchipel'); }
function resterIci() { if (e.finale?.phase !== 'bilan' || !j) return; fete.fin(); fete = null; j.finale = false; j.d.fete = true; j.sauver(); cible.copy(j.joueur.p); placerCamera(1); aller('jeu'); }
function prendrePortail() { if (!j) return; j.d.fete = true; j.sauver(); sons.pret('ulti'); voyager(); }
function voyager() { quitter(); sauvegarde.voyager((sauvegarde.lire()?.a ?? 0) + 1); aller('archipel'); }
function passer() { if (e.ecran === 'finarchipel') return fete.sauter(); if (!revoir) return; revoir.ranger(); revoir = null; suivre(); }
function conclure() {
  const f = j.joueur, r = j.fini, rang = compter(r); if (!r.gagne && e.clip?.genre === 'mort') r.par = e.clip.kos[0].par; // en équipe, c'est celui qui nous a eus, pas celui qui a fini l'équipe
  e.res = { ...r, kos: f.kos, degats: Math.round(f.degats).toLocaleString('fr-FR'), duree: j.t, rang, mode: j.mode, boss: j.bossBattus };
  e.res.gains = gagner(r); if (e.tournoi) { const t = e.tournoi; e.res.manche = t.manche; e.res.degats = Math.round(t.degats + f.degats).toLocaleString('fr-FR'); if (t.gains) { e.res.gains.lignes.push([`Manches gagnées : ${t.manche - 1}`, t.gains]); e.res.gains.total += t.gains; } }
  if (rang?.monte) setTimeout(sons.pret, 1900, 'ulti'); sons[r.gagne ? 'victoire' : 'defaite'](); fete = new Celebration(j, fx, camera, r); aller(r.gagne ? 'victoire' : 'ko');
}

scenette.addEventListener('click', (ev) => {
  const b = ev.target.closest('button'); if (!b) return; if (TEL) { if (['choix', 'manche'].includes(e.ecran) && performance.now() - ouvertA < 450) return; /* les pouces étaient encore en plein combat */ grandEcran(); } const d = b.dataset, o = e.options; sons.demarrer(); sons.clic();
  if (enSalon(d, b)) return; if (d.va) aller(d.va); else if ('partir' in d) partir(); else if ('aventure' in d) explorer(); else if ('effacer' in d) { if (e.effacer) sauvegarde.effacer(); e.effacer = !e.effacer; aller('archipel'); } else if (d.archipel) { sauvegarde.voyager(+d.archipel); e.effacer = false; sons.pret('ulti'); aller('archipel'); if (menus.actif) menus.viser(scenette.querySelector('button.eti.jaune')); } else if ('reprendre' in d) reprendre(); else if ('passer' in d) passer(); else if ('portail' in d) prendrePortail(); else if ('rester' in d) resterIci(); else if (d.carte) prendre(d.carte);
  else if (d.mode || d.map) { if (d.mode) e.mode = d.mode; else e.map = d.map; ecrire('zbam-choix', { mode: e.mode, map: e.map }); refaire(b); }
  else if (d.formulaire) { e.formulaire = d.formulaire; aller('compte'); } else if ('code' in d) { compte.code = ''; if (compte.suite) compte.suite(); else aller('menu'); }
  else if ('copier' in d) navigator.clipboard?.writeText(compte.code).then(() => { b.textContent = 'COPIÉ !'; }, () => {}); else if ('deconnecter' in d) { b.disabled = true; compte.deconnecter().catch((x) => { b.disabled = false; $('erreur').textContent = x.message; }); }
  else if (d.rayon) { e.rayon = d.rayon; if (d.rayon === 'skins') e.essai = { h: e.hero, n: tirelire.tenue(HEROS[e.hero].id) || 1 }; aller('boutique'); } else if ('cadeau' in d) { if (tirelire.ouvrirCadeau()) sons.coffre(); aller('boutique'); }
  else if (d.essayer) essayer(d.essayer); else if (d.essai) { const [h, n] = d.essai.split('|').map(Number); e.essai = { h, n: n || (h === e.essai.h ? 0 : 1) }; refaire(b); }
  else if (d.porter) { const [id, n] = d.porter.split('|'); if (tirelire.porter(id, +n)) refaire(b); else essayer(`${id}:${n - 1}`); }
  else if (d.acheter) { const [genre, id] = d.acheter.split('|'); if (tirelire.acheter(genre, id)) { sons.coffre(); sons.pret('ulti'); } aller('boutique'); }
  else if (d.equiper) { const [genre, id] = d.equiper.split('|'), k = id.split(':'); if (genre === 'skin') tirelire.porter(k[0], +k[1] + 1); else tirelire.equiper(genre, id); aller('boutique'); }
  else if (d.hero) { e.hero = +d.hero; e.sort = 'direct'; aller('heros'); } else if (d.sort) { e.sort = d.sort; aller('heros'); }
  else if ('plein' in d) pleinEcran(); else if (d.profil) { e.profil = d.profil; if (d.profil !== 'manette') o.auto = d.profil === 'clavier'; appliquer(); refaire(b); }
  else if (d.touche) ecouter(d.touche); else if ('defaut' in d) { reinitialiser(profil()); majTouches(); }
  else if (d.bascule) { e.reglage = d.bascule; o[d.bascule] = d.bascule === 'niveau' ? (o.niveau + 1) % NIVEAUX.length : !o[d.bascule]; appliquer(); aller('reglages'); scenette.querySelector(`[data-bascule="${d.bascule}"]`).focus(); }
  else if (d.regle) { const [k, v] = d.regle.split('|'); e.reglage = k; changement = true; o[k] = Math.max(0, Math.min(10, o[k] + +v)); appliquer(); aller('reglages'); scenette.querySelector(`[data-regle="${d.regle}"]`).focus(); }
});
/** Redessine l'écran en cours et rend le focus au bouton cliqué. */
function refaire(b) { const [k, v] = [...b.attributes].filter((a) => a.name.startsWith('data-')).map((a) => [a.name, a.value])[0]; aller(e.ecran); scenette.querySelector(`[${k}="${v}"]`)?.focus({ preventScroll: true }); }
function essayer(cle) { const [id, i] = cle.split(':'); e.rayon = 'skins'; e.essai = { h: HEROS.findIndex((h) => h.id === id), n: +i + 1 }; aller('boutique'); }
/** Dans les réglages, l'aperçu suit la ligne survolée ou choisie au clavier. */
let changement = false;
function montrerReglage(ev) {
  if (TEL || e.ecran !== 'reglages') return; const k = ev.target.closest?.('[data-ligne]')?.dataset.ligne; if (!k || k === e.reglage) return; e.reglage = k; for (const l of scenette.querySelectorAll('[data-ligne]')) l.classList.toggle('vu', l.dataset.ligne === k);
  $('apercu').innerHTML = apercu(e, k, nomReglage(k)); animer($('apercu'), e, false);
}
for (const t of ['pointerover', 'focusin']) scenette.addEventListener(t, montrerReglage);
scenette.addEventListener('submit', async (ev) => {
  ev.preventDefault(); if (ev.target.dataset.genre === 'salon') { sons.demarrer(); if (TEL) grandEcran(); document.activeElement?.blur(); return ligne.rejoindre(new FormData(ev.target).get('salon')); } const f = ev.target, v = Object.fromEntries(new FormData(f)), b = f.querySelector('[type=submit]'), dire = (t) => { const x = $('erreur'); if (x) x.textContent = t; }; if (b.disabled) return; b.disabled = true; dire('');
  try { await { creer: () => compte.inscrire(v.pseudo, v.passe), entrer: () => compte.connecter(v.pseudo, v.passe), secours: () => compte.secourir(v.pseudo, v.code, v.passe), supprimer: () => compte.supprimer(v.passe) }[f.dataset.genre](); if (compte.code) { sons.coffre(); aller('compte'); } } catch (x) { dire(x.message); b.disabled = false; }
});
/** En plein écran, on demande au navigateur de laisser Échap au jeu : il met en pause au lieu de quitter le plein écran. Safari ne sait pas le faire. */
function pleinEcran() { if (document.fullscreenElement) document.exitFullscreen(); else racine.requestFullscreen?.().then(() => navigator.keyboard?.lock?.(['Escape'])).catch(() => {}); }
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement && e.ecran === 'jeu' && !fin) aller('pause'); // Échap a fait sortir du plein écran : on met aussi en pause
  else if (!e.ecoute && ['menu', 'pause', 'reglages'].includes(e.ecran)) aller(e.ecran);
});
/** Le jeu de touches montré dans l'écran des touches. On peut regarder celui de la manette sans l'avoir en main. */
const profil = () => (e.profil === 'manette' ? 'manette' : e.options.auto ? 'clavier' : 'souris');
function majTouches() { if (j) ui.touches(); if (e.ecran === 'touches') aller('touches'); }
function ecouter(action) {
  e.ecoute = action; aller('touches'); const b = scenette.querySelector(`[data-touche="${action}"]`); b.focus();
  entrees.ecouter(b, (code, cle) => { e.ecoute = null; const p = profil(); if (code && code.startsWith('Pad') === (p === 'manette')) { associer(action, code, cle, p); sons.clic(); } majTouches(); scenette.querySelector(`[data-touche="${action}"]`)?.focus(); });
}
addEventListener('wheel', (ev) => { if (e.ecran !== 'jeu') return; e.options.recul = Math.max(0, Math.min(10, e.options.recul + Math.sign(ev.deltaY))); appliquer(); }, { passive: true });
/** Fait une action du combat, demandée au clavier ou en cliquant sur sa tuile. */
function agir(a) {
  const f = j.joueur; if (!f.vivant || (j.paisible && a !== 'dash')) return; /* on ne se bat pas contre un arbre */ if (a === 'potion') { if (j.ligne && !j.ligne.hote) { if (f.objets.potion && f.vie < f.vieMax) { j.boire(); sons.potion(); } } else if (f.boire()) sons.potion(); } else if (a === 'bombe') { viser(f); tactile?.orienter(f, 0, viseur); if (manette.active) viserPad(f, manette.direction(), 'bombe'); f.jeterBombe(j); } else if (EMPLACEMENTS.includes(a) && a !== 'direct') prochain = { a, t: 0.2 };
}
let sonDit = false, manette = null; // créée avant Entrees : elle doit voir passer les touches en premier
const menus = new Clavier(scenette, () => (e.options.auto || manette?.active) && !TEL);
manette = new Manette({
  enJeu: () => e.ecran === 'jeu', vibre: () => e.options.vibre, geste: () => { sons.demarrer(); if (!sonDit && navigator.userActivation?.hasBeenActive === false) { sonDit = true; informer('CLIQUE UNE FOIS POUR AVOIR LE SON'); } }, // certains navigateurs n'acceptent pas la manette pour lancer le son
  capte: () => !!entrees.ecoute,
  change: (oui) => { mains(); if (oui) { tenue = null; entrees.vider(); entrees.libre.lacher(); } },
  branchee: () => { if (!TEL) informer('MANETTE BRANCHÉE'); }, perdue: (enMain) => { informer('MANETTE DÉBRANCHÉE', 'rouge'); if (enMain && e.ecran === 'jeu' && !fin) aller('pause'); },
  fleche: (code, repeat) => { if (!entrees.ecoute) menus.touche({ code, repeat, target: document.activeElement ?? document.body }); },
  appui: appuiPad,
});
/** Un bouton de la manette. En combat il lance son action, dans les menus il fait comme Espace, Échap ou une touche. */
function appuiPad(code) {
  if (entrees.ecoute) { if (profil() !== 'manette' || !permisePad(code)) entrees.repondre(null); else entrees.repondre(code); return; }
  if (e.ecran === 'jeu') { const a = actionDe(code); if (a && a !== 'direct') faire(a, code); return; }
  const onglets = { boutique: 'rayon', heros: 'hero', touches: 'profil' }[e.ecran], pas = { Pad4: -1, Pad5: 1 }[code];
  if (onglets && pas) { const l = [...scenette.querySelectorAll(`[data-${onglets}]`)], ici = { rayon: e.rayon, hero: String(e.hero), profil: profil() }[onglets]; l[(l.findIndex((x) => x.dataset[onglets] === ici) + pas + l.length) % l.length]?.click(); return; }
  const touche = { Pad0: 'Space', Pad1: 'Escape', Pad9: ['killcam', 'finarchipel', 'pause'].includes(e.ecran) ? 'Escape' : null }[code];
  if (code === 'Pad1' && ['ko', 'victoire'].includes(e.ecran) && performance.now() - menus.ouvert < 900) return; // il jetait encore une bombe
  if (touche) { const cible = document.activeElement ?? document.body; if (code === 'Pad0' && cible.matches('input')) return informer('TAPE AVEC TON CLAVIER'); if (menus.touche({ code: touche, repeat: false, target: cible })) return; faire(code === 'Pad1' ? 'pause' : actionDe(code), touche); } else faire(actionDe(code), code);
}
/** Un petit message en bas de l'écran, partout dans le jeu. */
let tBulle = 0;
function informer(t, c = 'jaune') { const b = $('bulle'); clearTimeout(tBulle); b.innerHTML = `<span class="eti ${c}">${t}</span>`; b.animate([{ opacity: 0, translate: '0 40px' }, { opacity: 1, translate: '0 0' }], 220); tBulle = setTimeout(() => { b.innerHTML = ''; }, 2600); }
const faire = (a, code) => {
  const jeu = e.ecran === 'jeu';
  if (a === 'perdu') { if (jeu && !fin) aller('pause'); return; }
  if (e.ecran === 'killcam') { if (revoir.reel < 0.7 || !['Space', 'Enter', 'Escape'].includes(code)) return false; passer(); return true; }
  if (e.ecran === 'finarchipel') { if (e.finale.phase === 'bilan') { if (code !== 'Escape') return false; resterIci(); return true; } if (fete.t < 0.8 || !['Space', 'Enter', 'Escape'].includes(code)) return false; passer(); return true; }
  const chiffre = /^(?:Digit|Numpad)([1-3])$/.exec(code)?.[1]; if (['choix', 'manche', 'cartesduel'].includes(e.ecran)) { const c = (e.ecran === 'cartesduel' ? ligne.fin.choisie ? [] : ligne.fin.offre : e.choix)[chiffre - 1]; if (c) prendre(c.id); return !!c; }
  if (e.ecran === 'mescartes') { if (a !== 'cartes' && a !== 'pause') return false; reprendre(); return true; }
  if (e.ecran === 'grandecarte') { if (a !== 'carte' && a !== 'pause') return false; reprendre(); return true; }
  if (a === 'pause') { if (jeu && !fin) aller('pause'); else if (e.ecran === 'pause') reprendre(); return; }
  if (!jeu || fin) return; if (a === 'cartes') aller('mescartes'); else if (a === 'carte') aller('grandecarte'); else agir(a);
};
// ---------- Avec des potes ----------
const ligne = new Ligne({
  get j() { return j; }, ecran: () => e.ecran, aller, informer, pseudo: () => compte.pseudo, hero: () => e.hero, fermer: () => quitter(),
  creer(Genre, o) { quitter(); e.tournoi = null; e.partie = { mode: o.mode, map: o.map }; e.noms = o.noms; j = new Genre({ scene, fx, ui, niveau: 1, ...o }); habiller(j.map); cible.copy(j.joueur.p); viseur.set(cible.x, 1, cible.z + 3); ui.debut(j); ui.ligne(ligne.vs); placerCamera(1); rendu.compile(scene, camera); return j; },
  demarrer() { aller('jeu'); }, offrir(l, dore) { sons.coffre(); prochain = null; e.choix = l; e.dore = dore; aller('choix'); }, choisi() { if (e.ecran === 'choix') aller('jeu'); },
  compteRebours(n) { const x = $('rebours'); if (x) x.textContent = n; },
});
/** Le lien envoyé à un pote se termine par le code du salon : il arrive directement dedans. */
function invitation() { const c = /^#([A-Z0-9]{4})$/.exec(location.hash)?.[1]; if (!c) return; history.replaceState(null, '', location.pathname + location.search); ligne.rejoindre(c); }
async function partagerLien(b) {
  const url = `${location.origin}${location.pathname}#${ligne.s.code}`; if (TEL && navigator.share) { try { await navigator.share({ title: 'Zbam', text: 'Viens jouer à Zbam avec moi !', url }); } catch { /* il a changé d'avis */ } return; }
  try { await navigator.clipboard.writeText(url); informer('LIEN COPIÉ, ENVOIE-LE !', 'vert'); } catch { prompt('Copie ce lien :', url); }
}
/** Les boutons des écrans à plusieurs. Renvoie vrai si c'en était un. */
function enSalon(d, b) {
  if (d.salon) ligne.ouvrir(d.salon); else if ('lien' in d) partagerLien(b); else if ('bot' in d) ligne.lancer(true); else if ('lancer' in d) ligne.lancer(); else if ('pret' in d) ligne.pret(); else if (d.salonmode) ligne.regler('mode', d.salonmode); else if (d.salonmap) ligne.regler('map', d.salonmap);
  else if (d.salonhero) { e.hero = +d.salonhero; ecrire('zbam-hero', { h: e.hero }); ligne.changer(); aller('salonheros'); } else if ('revanche' in d) ligne.revanche(); else if ('ausalon' in d) ligne.auSalon(); else return false; return true;
}
scenette.addEventListener('change', (ev) => { if (ev.target.name === 'surnom') { ligne.nommer(ev.target.value); } });
scenette.addEventListener('input', (ev) => { if (ev.target.name === 'salon') { const x = ev.target; ligne.saisie = x.value = x.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4); } });
const entrees = new Entrees($('vue'), () => e.ecran === 'jeu', faire, $('viseur'), (ev) => menus.touche(ev), (code) => { // J, K, L ou M en plein combat : le joueur veut jouer sans souris
  if (e.options.auto || !mainDroite(code)) return false; e.options.auto = true; appliquer(); ui.annonce('CLAVIER SEUL', 'jaune'); return true;
});
const tactile = TEL ? new Tactile(scene, { enJeu: () => e.ecran === 'jeu' && !fin && !!j, lancer: agir, ouvrir: (a) => aller({ pause: 'pause', cartes: 'mescartes', carte: 'grandecarte' }[a]) }) : null;
if (TEL) matchMedia('(orientation:portrait)').addEventListener('change', (ev) => { if (ev.matches && e.ecran === 'jeu' && !fin) aller('pause'); });
// Les tuiles de l'interface se cliquent aussi. Dans ce cas on vise tout seul l'ennemi le plus proche.
$('jeu').addEventListener('mousedown', (ev) => {
  const b = ev.target.closest('.bouton'); if (!b || ev.button || e.ecran !== 'jeu' || fin) return; ev.preventDefault(); const a = b.dataset.a; if (a === 'cartes') return aller('mescartes'); if (a === 'carte') return aller('grandecarte');
  visee = 0.5; if (a === 'direct') tenue = a; else agir(a); b.classList.remove('appui'); void b.offsetWidth; b.classList.add('appui');
});
addEventListener('mouseup', () => { tenue = null; });

// ---------- Boucle ----------
/** Après un clic sur une tuile, tourne le joueur vers l'ennemi le plus proche. */
function viser(f) {
  if (visee <= 0) return; let but = null, d0 = 15; for (const c of j.combattants) { const d = Math.hypot(c.p.x - f.p.x, c.p.z - f.p.z); if (c !== f && !c.allie && c.vivant && c.mode === 'sol' && !(c.invisible > 0) && d < d0) { d0 = d; but = c; } }
  if (but) { f.point.x = but.p.x; f.point.z = but.p.z; f.entree.angle = Math.atan2(but.p.x - f.p.x, but.p.z - f.p.z); }
}
/** Au clavier seul, on joue d'une main : le héros vise et tape tout seul l'ennemi le plus proche, sinon le coffre ou la caisse à portée. Sans cible, il regarde droit devant. */
function viserSeul(f, d, taper = e.options.tir !== false) {
  let but = null, d0 = 28, tape = false; const portee = f.hero.proche ? 3 : 4.5, ici = f.sorts.direct, masque = (o) => !f.hero.proche && j.terrain.masque(f.p, o);
  for (const c of j.combattants) { const l = Math.hypot(c.p.x - f.p.x, c.p.z - f.p.z); if (c === f || c.allie || !c.vivant || c.mode !== 'sol' || c.invisible > 0 || l >= 14) continue;
    const abri = masque(c.p), n = l + (abri ? 14 : 0); if (n < d0) { d0 = n; but = c.p; tape = !abri && ici.ia(l - 0.6 * (c.taille - 1)); } // derrière un arbre, il passe après les autres et on garde ses coups
  }
  if (d0 > 5 && !(tape && f.tAgresseur > 0)) { let l0 = portee; for (const b of j.butins) { const l = Math.hypot(b.x - f.p.x, b.z - f.p.z); if (['coffre', 'dore', 'caisse'].includes(b.type) && !b.pris && b.chute <= 0 && l < l0 && !masque(b)) { l0 = l; but = b; tape = true; } } }
  if (but) f.entree.angle = Math.atan2(but.x - f.p.x, but.z - f.p.z); else if (d.x || d.z) f.entree.angle = Math.atan2(d.x, d.z);
  const a = f.entree.angle, l = but ? Math.hypot(but.x - f.p.x, but.z - f.p.z) : 5; f.point.x = f.p.x + Math.sin(a) * l; f.point.z = f.p.z + Math.cos(a) * l; viseur.set(f.point.x, 1, f.point.z);
  if (tape && !j.paisible && !(f.invisible > 0) && taper) f.entree.veut = 'direct'; // invisible, il ne se trahit pas. Dans l'archipel en paix, aider() s'occupe de tout
}
/** À la manette : le stick droit vise. Au repos, l'aide choisit l'ennemi le plus proche, sans taper à la place du joueur. a : ce qui va partir, pour savoir jusqu'où viser. */
const mire = TEL ? null : traitAuSol(scene); if (mire) mire.bande.material.opacity = 0.5; let garde = null;
function viserPad(f, d, a = prochain && prochain.a !== 'dash' ? prochain.a : 'direct') {
  const v = manette.vise(); if (v) garde = { x: v.x, z: v.z, force: v.force, t: performance.now() };
  const g = v ?? (garde && performance.now() - garde.t < 220 ? garde : null); // le pouce quitte le stick pour appuyer sur un bouton : on garde sa visée un instant
  if (!g && e.options.assiste) return viserSeul(f, d, false);
  if (g) f.entree.angle = Math.atan2(g.x, g.z); else if (d.x || d.z) f.entree.angle = Math.atan2(d.x, d.z);
  const l = g ? portee(f, a) * (a === 'direct' ? 1 : 0.25 + 0.75 * g.force) : 5, n = f.entree.angle; f.point.x = f.p.x + Math.sin(n) * l; f.point.z = f.p.z + Math.cos(n) * l; viseur.set(f.point.x, 1, f.point.z);
}
/** Le trait au sol qui remplace le viseur de la souris. */
function dessinerMire(f) {
  if (!mire) return; const v = manette.vise(), t = mire.trait; t.visible = !!v && f.vivant && f.mode === 'sol' && !j.paisible; if (!t.visible) return;
  t.position.set(f.p.x, 0.16, f.p.z); t.rotation.y = Math.atan2(v.x, v.z); mire.bande.scale.set(0.9, 1, portee(f, 'direct')); mire.rond.visible = false;
}
function piloter(dt) {
  const f = j.joueur, c = f.entree, d = tactile?.direction() ?? (manette.active ? manette.direction() : entrees.direction()); if (f.cerveau || !f.vivant) return;
  c.dx = d.x; c.dz = d.z; c.veut = entrees.clic || tenue || tactile?.tape || boutonsDe('direct').some((b) => manette.tenu(b)) ? 'direct' : null;
  if (manette.active) viserPad(f, d); else if (seul()) viserSeul(f, d); else { rayon.setFromCamera(entrees.souris, camera); rayon.ray.intersectPlane(plan, viseur); f.point.x = viseur.x; f.point.z = viseur.z; c.angle = Math.atan2(viseur.x - f.p.x, viseur.z - f.p.z); }
  if (tenue) visee = 0.5; if (!seul() && !manette.active) viser(f); visee -= dt; if (!tactile?.orienter(f, dt, viseur) || c.veut !== 'direct' || j.paisible) j.aider?.(f, d);
  if (prochain && ((prochain.t -= dt) <= 0 || (!(j.paisible && prochain.a !== 'dash') && f.lancer(j, prochain.a)))) prochain = null; // une touche pressée un peu trop tôt compte quand même
}
function placerCamera(dt) {
  const f = (j.ligne && !j.joueur.vivant && j.regard) || (!j.joueur.vivant && j.joueur.retour > 0 && j.combattants.find((c) => c.allie && c.vivant)) || j.joueur, p = f.p, borne = (v) => Math.max(-14, Math.min(14, v)), r = 1 - Math.exp(-dt * 7);
  if (f.mode !== 'chute') { cible.x += (p.x + borne(viseur.x - p.x) * CAMERA.avance - cible.x) * r; cible.z += (p.z + borne(viseur.z - p.z) * CAMERA.avance - cible.z) * r; }
  const s = fx.secousse ** 2 * 0.11 * e.options.secousses, t = j.t * 47, z = Math.max(1, 1.4 / camera.aspect) * (0.75 + e.options.recul * 0.05) * (TEL ? 0.84 : 1), sx = Math.sin(t) * s;
  camera.position.set(cible.x + sx, CAMERA.hauteur * z + Math.sin(t * 1.3) * s, cible.z + CAMERA.recul * z + Math.cos(t * 0.9) * s); camera.lookAt(cible.x + sx, 0.8, cible.z - 0.5); camera.updateMatrixWorld(); scene.fog.near = 60 * z; scene.fog.far = 150 * z;
  eclairer(cible);
}
function eclairer(p) { soleil.target.position.set(Math.round(p.x), 0, Math.round(p.z) - 3); soleil.position.copy(soleil.target.position).add({ x: biais[0], y: biais[1], z: biais[2] }); }
function charger(dt) {
  if ((charge += dt) > 0.25 && !j) creer(); const n = Math.min(24, Math.floor((charge / 3.2) * 24)); if (n !== crans) { crans = n; $('charge').innerHTML = barre(n, 24, '#ffd21f', TEL ? 1000 : 1230, TEL ? 38 : 46); }
  if (charge > 3.4) { if (e.tournoi) ui.annonce(`MANCHE ${e.tournoi.manche}`, 'jaune'); else if (!j.mode.monde) ui.logo(); aller('jeu'); }
}
function avancer(dtReel) {
  if (e.ecran === 'chargement') return charger(dtReel);
  if (e.ecran === 'killcam') { revoir.maj(dtReel); eclairer(revoir.cible); souffler(dtReel); ciel.visible = !!ciel.material.map; ciel.material.opacity = 1; ciel.position.copy(camera.position); if (revoir.fini) passer(); return; } if (e.ecran === 'victoire' || e.ecran === 'ko') { fete.maj(dtReel); souffler(dtReel); ciel.visible = !!ciel.material.map; ciel.material.opacity = Math.min(1, fete.t / 1.1); ciel.position.copy(camera.position); return; } if (e.ecran === 'finarchipel') { fete.maj(dtReel); souffler(dtReel); eclairer(fete.t > 3.6 ? camera.position : j.joueur.p); return; } if (j?.ligne) return avancerEnLigne(dtReel); if (!j || e.ecran !== 'jeu') return;
  let dt = dtReel; if (j.gel > 0) { j.gel -= dtReel; dt *= 0.05; } if (fin) dt *= 0.35; // petit arrêt sur image à chaque gros coup
  piloter(dt); j.maj(dt); if (j.voyage) return voyager(); if (j.finale) return finirArchipel(); fx.maj(dt); placerCamera(dtReel); souffler(dtReel); ui.maj(dtReel); tactile?.dessiner(j.joueur); dessinerMire(j.joueur); manette.ressentir(j.joueur); film?.prendre(); if (j.fini && (fin += dtReel) > (j.fini.gagne ? 1.5 : 0.25)) terminer();
}
/** En ligne, rien ne s'arrête : ni les gros coups, ni la pause, ni le choix d'une carte. */
const VIVANTS = ['jeu', 'choix', 'mescartes', 'grandecarte', 'pause', 'reglages', 'touches'];
function avancerEnLigne(dt) {
  if (!VIVANTS.includes(e.ecran)) return; const f = j.joueur; if (e.ecran === 'jeu') piloter(dt); else Object.assign(f.entree, { dx: 0, dz: 0, veut: null });
  if (!f.vivant) { const p = j.regard.p; viseur.set(p.x, 1, p.z); } j.gel = 0; j.maj(dt); if (!j) return; fx.maj(dt); placerCamera(dt); souffler(dt); ui.maj(dt); if (e.ecran !== 'jeu') return; tactile?.dessiner(f); dessinerMire(f); manette.ressentir(f);
}
// Un onglet caché ne dessine plus rien. Pour que les potes continuent de jouer, une petite horloge à part prend le relais.
const horloge = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'], { type: 'text/javascript' }))); let tCache = 0;
horloge.onmessage = () => { const t = performance.now(), dt = Math.min(0.5, (t - tCache) / 1000); tCache = t; if (!document.hidden || !j?.ligne) return; for (let r = dt; r > 0.001; r -= 0.033) if (j?.ligne) avancerEnLigne(Math.min(0.033, r)); };
let densite = Math.min(devicePixelRatio || 1, TEL ? 1.5 : 2);
function cadrer() {
  rendu.setPixelRatio(densite); rendu.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  cadrerEcran(); if (TEL && !scenette.contains(document.activeElement)) scrollTo(0, 0); // l'iPhone décale parfois la page en tournant
}
/** Les écrans sont dessinés pour 1920 x 1080. Ceux du téléphone le sont pour 1440 x 720 : tout y est plus gros sous le doigt. */
function cadrerEcran() {
  const [l, h] = scenette.classList.contains('telle') ? [1440, 720] : [1920, 1080], s = Math.min(innerWidth / l, innerHeight / h); racine.style.setProperty('--s', s); Object.assign(scenette.style, { width: innerWidth / s + 'px', height: innerHeight / s + 'px', transform: `scale(${s})` });
}
/** Les graphismes légers se passent des halos et des couleurs de l'image finale. */
const champ = new THREE.Frustum(), vueMonde = new THREE.Matrix4(), bulle = new THREE.Sphere(new THREE.Vector3(), 6);
let tour = 0;
function peindre() {
  if (TEL) { rendu.shadowMap.autoUpdate = false; if ((tour ^= 1)) rendu.shadowMap.needsUpdate = true; } // au téléphone, les ombres sont redessinées une image sur deux
  if (j) { camera.updateMatrixWorld(); champ.setFromProjectionMatrix(vueMonde.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); for (const c of j.combattants) if (c.modele.fig) { bulle.center.copy(c.p); bulle.center.y += 2; c.modele.fig.visible = champ.intersectsSphere(bulle); } } // les héros détaillés hors de l'écran ne coûtent rien
  if (e.options.beau) image.dessiner(scene, camera); else rendu.render(scene, camera); }
let avant = 0, lents = 0;
function boucle(t) {
  const ecart = Math.min(0.5, (t - avant) / 1000); avant = t; if (!TEL) manette.lire(); avancer(Math.min(0.033, ecart)); if (j && ['jeu', 'choix', 'mescartes', 'grandecarte', 'pause', 'killcam', 'ko', 'victoire', 'manche', 'finarchipel', 'cartesduel'].includes(e.ecran)) peindre();
  // Si l'ordinateur peine, on baisse la finesse de l'image avant de perdre en fluidité.
  if (e.ecran === 'jeu') { lents = Math.max(0, lents + (ecart > 0.022 ? 1 : -0.5)); if (lents > 70 && densite > (TEL ? 1 : 0.75)) { densite = Math.max(TEL ? 1 : 0.75, densite - 0.25); lents = 0; cadrer(); } else if (lents > 70 && e.options.beau) { e.options.beau = false; lents = 0; densite = 1; cadrer(); appliquer(); } else if (TEL && lents > 90 && soleil.castShadow) { soleil.castShadow = false; lents = 0; } else if (TEL && lents > 90 && densite > 0.75) { densite = 0.75; lents = 0; cadrer(); } }
  requestAnimationFrame(boucle);
}

addEventListener('pagehide', () => { j?.sauver?.(); ligne.quitter(); }); // l'archipel ne perd rien si on ferme la page

/** Appelé par la page quand le chargement est fini. */
export function demarrer() {
  addEventListener('resize', cadrer); if (TEL) { addEventListener('orientationchange', () => setTimeout(cadrer, 350)); visualViewport?.addEventListener('resize', cadrer); } cadrer(); appliquer(); aller('menu'); invitation(); addEventListener('hashchange', invitation);
  if (location.hash === '#test') window.zbam = { e, ligne, prendre, piloter, manette, lireManette: (t) => manette.lire(t), scene, tirelire, habiller, souffler, camera, rendu, get j() { return j; }, aller, partir, avancer: (s, pas = 1 / 60) => { for (let i = 0; i < Math.round(s / pas); i++) avancer(pas); }, dessiner: peindre, allumer, LUMIERES };
  else requestAnimationFrame((t) => { avant = t; boucle(t); });
}
