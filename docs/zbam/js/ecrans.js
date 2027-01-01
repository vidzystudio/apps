// Tous les écrans hors combat, dans le style « Penchée ». Ils sont dessinés pour 1920 x 1080 puis mis à l'échelle.
import { ICONES } from './icones.js';
import { EMPLACEMENTS, HEROS, SORTS } from './sorts.js';
import { NIVEAU, RANGS, ecusson, rangDe } from './rangs.js';
import { COMMANDES, COMMANDES_PAD, nomTouche, touche } from './touches.js';
import { aide, glyphe } from './boutons.js';
import { CARTES, RARETES, parId, passage } from './cartes.js';
import { NIVEAUX } from './reglages.js';
import { MAPS } from './maps.js';
import { COMBATS, modeDe } from './modes.js';
import { ecranGrandeCarte } from './grande-carte.js';
import { apercu } from './apercu.js';
import { ecranArchipel, ecranFinArchipel } from './archipel-ui.js';
import { NIVEAUX_SKIN, tenueDe } from './skins.js';
import { EFFETS_KO, TRAINEES, tirelire } from './tirelire.js';

const N = '#0c1c30', W = '#fff';
/** Étiquette autocollant. attr en fait un bouton : attr = 'data-va="menu"'. */
const L = (t, attr, taille = 50, classe = '', angle = -2) => `<${attr ? `button ${attr}` : 'div'} class="eti ${classe}" style="font-size:${taille}px;--t:${angle}deg">${t}</${attr ? 'button' : 'div'}>`;
const va = (e) => `data-va="${e}"`;
export const barre = (f, t, c, w, h = 22) => `<div class="jauge" style="--c:${c};width:${w}px;height:${h}px">${Array.from({ length: t }, (_, i) => `<i class="${i < f ? '' : 'o'}"></i>`).join('')}</div>`;
const AIDE = '<kbd><svg viewBox="0 0 20 20" aria-label="flèche gauche"><path d="M15 2v16L3 10z" fill="currentColor"/></svg></kbd><kbd><svg viewBox="0 0 20 20" aria-label="flèche droite"><path d="M5 2v16l12-8z" fill="currentColor"/></svg></kbd><span>puis</span>' + aide('ESPACE', 'Pad0');
const plein = () => !!document.fullscreenElement;
const face = (h, w, ht, o = '') => `<div class="T" style="width:${w}px;height:${ht}px;background:${HEROS[h].c};${o}"><img src="images/tetes/${HEROS[h].id}.webp" alt="" style="position:absolute;inset:0 -14px;width:calc(100% + 28px);height:100%;object-fit:cover"></div>`;
const titre = (t, s = 88, c = 'heros') => `<div class="a entre" style="left:80px;top:62px">${L(t, 0, s, c, -3)}</div>`;
const retour = (e) => `<div class="a" style="left:84px;bottom:58px">${L('RETOUR', va(e), 40)}</div>`;
const pan = (clip) => `<div class="points" style="clip-path:${clip}"></div>`;
const aplat = (clip, c = 'var(--h)') => `<div class="aplat" style="background:${c};clip-path:${clip}"></div>`;
const sur = (v) => String(v).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const stats = (l) => l.map(([n, v], i) => `<div class="stat" style="margin-left:${-i * 18}px"><span>${n}</span><b>${v}</b></div>`).join('');
const duree = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const carte = (c, touche, angle, zoom = 1, plus = null) => { const b = touche ? 'button' : 'div'; return `<${b} ${touche ? `data-carte="${c.id}"` : ''} class="carte" style="--c:${RARETES[c.rarete].couleur};--t:${angle}deg;zoom:${zoom}"><div class="hautcarte">${ICONES[c.icone](N, W)}</div><div style="margin-top:-24px">${L(RARETES[c.rarete].nom, 0, 21, '', -4)}</div><h3>${c.nom}</h3><p>${c.texte}</p>${plus ? `<div class="deja">${L('TU EN AS DÉJÀ ' + plus.n, 0, 25, 'jaune', 5)}</div><div class="passe"><span>${plus.nom}</span><div><s>${plus.avant}</s><svg viewBox="0 0 40 30" aria-label="passe à"><path d="M2 10h20V2l16 13-16 13v-8H2z" fill="currentColor"/></svg><b>${plus.apres}</b></div></div>` : ''}${touche ? `<kbd>${touche}</kbd>` : ''}</${b}>`; };

/** L'écusson, le nom du rang et la jauge de points. Avec un résultat de partie, la jauge avance depuis l'ancien total. */
function rang(points, res) {
  const r = rangDe(points), a = res ? rangDe(res.avant) : r, part = (x) => (x.dernier ? 100 : x.avance), depart = a.titre === r.titre ? part(a) : res?.gain > 0 ? 0 : 100;
  const annonce = res?.monte === 'rang' ? L('NOUVEAU RANG !', 0, 25, 'jaune', -3) : res?.monte ? L('NIVEAU GAGNÉ !', 0, 25, 'jaune', -3) : res?.baisse ? L('NIVEAU PERDU', 0, 26, 'rouge', -3) : '';
  return `${annonce ? `<div class="annonce">${annonce}</div>` : ''}<div class="${res ? 'surgit' : ''}">${ecusson(r.i, r.niveau, 272)}</div><div class="titre">${r.titre}</div><div class="avance" style="--c:${r.c};--de:${depart}%;--a:${part(r)}%"><i></i></div><div class="points-rang">${res ? `<b style="color:var(${res.gain < 0 ? '--r' : '--j'})">${res.gain < 0 ? '-' : '+'}${Math.abs(res.gain)} PTS</b>` : ''}<span>${r.dernier ? r.avance + ' PTS' : `${r.avance} / ${NIVEAU}`}</span></div>`;
}

// ---------- Monnaie et boutique ----------
export const PIECE = '<span class="piece" aria-hidden="true"></span>';
const fr = (n) => n.toLocaleString('fr-FR'), solde = () => `<div class="solde" aria-label="${tirelire.solde} zblings">${PIECE}<b>${fr(tirelire.solde)}</b></div>`;
const cout = (n, avant) => `<span class="cout">${PIECE}${avant ? `<s>${fr(avant)}</s>` : ''}${fr(n)}</span>`;
const vignette = (id, n) => `<canvas data-vignette="${id}:${n}" width="300" height="300"></canvas>`;
/** Le bouton d'achat : acheter, mettre, ou ce qu'il manque. */
function bouton(genre, id, prix, mis) {
  if (tirelire.a(genre, id) || id.endsWith?.(':-1')) return L(mis ? (genre === 'skin' ? 'PORTÉ' : 'ENLEVER') : genre === 'skin' ? 'PORTER' : 'METTRE', `data-equiper="${genre}|${id}"`, 48, mis ? 'vert' : '', -3);
  return tirelire.solde >= prix ? L(`ACHETER ${cout(prix)}`, `data-acheter="${genre}|${id}"`, 48, 'jaune', -3) : L(`IL TE MANQUE ${cout(prix - tirelire.solde)}`, 0, 36, 'gris', -2);
}
/** La page d'accueil de la boutique : cinq skins du jour, le cadeau et les défis. */
function une() {
  const c = tirelire.cadeau;
  return `<div class="a rangee" style="top:236px;gap:44px">${tirelire.vitrine().map((s, i) => { const p = tirelire.prix(s), v = NIVEAUX_SKIN[s.niveau]; return `<button class="article" data-essayer="${s.cle}" style="--c:${v.c}">${vignette(s.id, s.i + 1)}${i ? '' : `<div class="promo">${L('-30 %', 0, 30, 'rouge', 7)}</div>`}<em>${v.nom}</em><b>${s.n}</b>${tirelire.a('skin', s.cle) ? '<span class="cout">À TOI</span>' : cout(p, i ? 0 : s.prix)}</button>`; }).join('')}</div>
    <div class="a defis" style="left:520px;top:738px;width:1010px"><h2>DÉFIS DU JOUR</h2>${tirelire.defis().map((d) => `<div class="${d.fini ? 'fini' : ''}"><span>${d.texte}</span><i><u style="width:${(d.fait / d.n) * 100}%"></u></i><small>${d.fini ? 'FAIT !' : `${fr(d.fait)} / ${fr(d.n)}`}</small>${cout(d.prix)}</div>`).join('')}</div>
    <div class="a cadeau" style="left:90px;top:738px;width:370px"><h2>${c ? c.n : 'CADEAU OUVERT'}</h2>${c ? L(`OUVRIR ${cout(c.zblings)}`, 'data-cadeau', 36, 'jaune', -3) : '<p>Reviens demain pour le prochain.</p>'}</div>`;
}
/** Les skins d'un héros, à essayer en 3D avant d'acheter. */
function rayonSkins(e) {
  const o = HEROS[e.essai.h], n = e.essai.n, s = tenueDe(o.id, n), v = s && NIVEAUX_SKIN[s.niveau];
  return `<div class="a persos">${HEROS.map((x, i) => `<button data-essai="${i}|0" class="nu" aria-label="${x.n}">${face(i, 104, 100, i === e.essai.h ? 'border-color:#ffd21f;outline-color:#ffd21f' : 'filter:brightness(.72)')}</button>`).join('')}</div>
    ${aplat('polygon(38% 0,62% 0,50% 100%,26% 100%)', s?.ton ?? o.c)}<div class="a scene3d" data-studio="${o.id}:${n}" data-l="860" data-h="800" style="left:420px;top:170px;width:860px;height:800px"></div>
    <div class="a" style="right:80px;top:236px;width:600px"><div style="display:grid;gap:30px">${L(s ? s.n : o.n, 0, 50, '', -2)}${s ? `<div style="display:flex;gap:24px">${`<div class="eti" style="font-size:28px;background:${v.c};--t:-2deg">${v.nom}</div>`}${s.aura ? L('AVEC AURA', 0, 28, '', 1) : ''}</div>` : L("TENUE D'ORIGINE", 0, 28, '', -2)}</div>
      <div class="tenues" style="margin-top:56px">${[0, 1, 2, 3].map((i) => tuileSkin(o.id, i, i === n, `data-essai="${e.essai.h}|${i}"`)).join('')}</div><div style="margin-top:92px">${bouton('skin', `${o.id}:${n - 1}`, s ? tirelire.prix(s) : 0, tirelire.tenue(o.id) === n)}</div><p style="margin-top:44px;font-size:26px;opacity:.8">Un skin change le look, jamais la force.</p></div>`;
}
const tuileSkin = (id, i, choisi, attr) => { const s = tenueDe(id, i), eu = !i || tirelire.a('skin', s.cle); return `<button class="T skin ${choisi ? 'choisi' : ''} ${eu ? '' : 'ferme'}" ${attr} aria-label="${s ? s.n : 'Tenue d\'origine'}" style="background:${s ? NIVEAUX_SKIN[s.niveau].c : '#fff'}">${vignette(id, i)}${eu ? '' : `<small>${cout(tirelire.prix(s))}</small>`}</button>`; };
function rayonObjets(genre, e) {
  const l = genre === 'trainee' ? TRAINEES : EFFETS_KO;
  return `<p class="a" style="left:0;right:0;top:232px;text-align:center">${genre === 'trainee' ? 'Ce que tu laisses derrière toi quand tu cours.' : 'Ce qui se passe quand tu mets quelqu\'un K.-O.'}</p><div class="a rangee" style="top:${genre === 'trainee' ? 300 : 310}px;gap:${genre === 'trainee' ? 26 : 40}px 60px;flex-wrap:wrap;padding:0 180px">${l.map((o) => `<div class="objet ${genre}"><div class="T">${genre === 'trainee' ? `<div class="filet"><canvas data-trainee="${o.id}"></canvas><span>${vignette(HEROS[e.hero].id, tirelire.tenue(HEROS[e.hero].id))}</span></div>` : `<div class="eclats">${Array.from({ length: 16 }, (_, i) => `<i style="background:${o.c[i % o.c.length]};--a:${i * 22.5}deg;--i:${i % 4}"></i>`).join('')}<b>${L(o.mot, 0, 34, 'jaune', -5)}</b></div>`}</div><div class="nom">${o.n}</div>${bouton(genre, o.id, o.prix, tirelire.equipe(genre) === o.id).replace(/font-size:\d+px/, 'font-size:27px')}</div>`).join('')}</div>`;
}
/** La grande illustration d'un écran de fin, dans sa case de BD. genre : gagne, perdu, ou perdu seul. */
const affiche = (f, genre) => `<div class="affiche ${genre}" style="--c:${f.skin?.ton ?? f.hero.c}"><i class="fond"></i><i class="rayons"></i><svg viewBox="0 0 1100 1080" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M60 980C420 960 900 760 1090 250"/><path pathLength="1" d="M10 760C300 820 860 640 1100 60"/></svg><div class="dessin" data-studio="${f.hero.id}:${f.skin ? f.skin.i + 1 : 0}" data-l="900" data-h="1010"></div></div>`;
/** Le détail des zblings gagnés à la fin d'une partie. */
const gains = (g) => `<div class="gains"><div class="total">${PIECE}+${fr(g.total)}</div>${g.lignes.map(([t, v]) => `<div class="${t.startsWith('Défi') ? 'defi' : ''}"><span>${t}</span><b>+${fr(v)}</b></div>`).join('')}</div>`;
const finPartie = (e) => `<div class="a finpartie">${gains(e.res.gains)}${e.res.rang ? `<div class="rang">${rang(e.bilan.points, e.res.rang)}</div>` : ''}</div>`;
/** La flamme des victoires d'affilée. */
const serie = (n, taille = 34) => L(`${ICONES.flamme('#ff5a1f', '#ffd21f')} SÉRIE x${n}`, 0, taille, 'flamme', -3);
const place = (n, total) => `${n}${n === 1 ? (total === 6 ? 're' : 'er') : 'e'} sur ${total}`;

const manches = (n) => `${n} manche${n > 1 ? 's' : ''} gagnée${n > 1 ? 's' : ''}`;
export const REGLAGES = [['auto', 'Je joue avec'], ['plein', 'Plein écran'], ['beau', 'Graphismes'], ['musique', 'Musique'], ['effets', 'Effets'], ['secousses', 'Tremblement caméra'], ['taille', 'Taille interface'], ['sensi', 'Sensibilité souris'], ['curseur', 'Taille du curseur'], ['recul', 'Recul de la caméra'], ['niveau', 'Niveau des bots'], ['nombres', 'Chiffres de dégâts'], ['noms', 'Noms des ennemis'], ['killcam', 'Kill cam']];
/** À la manette, ce qui parle de la souris laisse la place à ce qui parle de la manette. */
export const REGLAGES_PAD = [['vibre', 'Vibrations'], ['assiste', 'Aide à la visée']];
const lignes = (e) => (e.pad ? REGLAGES.map((r) => ({ sensi: REGLAGES_PAD[0], curseur: REGLAGES_PAD[1] })[r[0]] ?? r) : REGLAGES);
export const nomReglage = (k) => [...REGLAGES, ...REGLAGES_PAD].find((r) => r[0] === k)[1];
/** Le total de tous les effets des cartes d'un combattant. Seuls ceux qui servent sont listés, la vie et les dégâts toujours. */
function totaux(f) {
  const m = f.m, pc = (v) => `${v < 0 ? '-' : '+'}${Math.round(Math.abs(v) * 100)} %`, ko = m.festin ? f.kos : 0;
  const farm = [["Force de l'outil", pc(m.outil - 1), m.outil !== 1], ["Temps entre coups d'outil", pc(m.rythme - 1), m.rythme !== 1], ['Récolte', pc(m.recolte - 1), m.recolte !== 1], ['Temps de repousse', pc(m.pousse - 1), m.pousse !== 1], ['Vitesse des cabanes', pc(m.cabane - 1), m.cabane !== 1], ['Portée du coup', `+${m.large} m`, m.large], ['Coup de veine', pc(m.veine).slice(1), m.veine], ['Prix des parcelles', pc(m.prix - 1), m.prix !== 1], ['Pièce cachée', pc(m.piece).slice(1), m.piece], ['Pioches volantes', m.volante, m.volante], ['Effet domino', 'OUI', m.domino]];
  return [...farm, ['Vie max', Math.round(f.vieMax), 1], ['Dégâts', pc(m.degats * (1 + ko * 0.06) - 1), 1], ['Vitesse', pc(m.vitesse - 1), m.vitesse !== 1], ['Recharge des spells', pc(m.recharge - 1), m.recharge !== 1], ["Temps entre deux attaques", pc(m.cadence - 1), m.cadence !== 1],
    ['Taille des spells', pc(m.zone - 1), m.zone !== 1], ['Force qui repousse', pc(m.recul - 1), m.recul !== 1], ['Recul que tu prends', pc(m.stable - 1), m.stable !== 1], ['Dégâts rendus en vie', pc(m.vol).slice(1), m.vol], ['Charges de dash', m.dashes, m.dashes > 1],
    ['Brûlure par seconde', m.feu, m.feu], ['Ralentit la cible', pc(-m.glace), m.glace], ['Bouclier par spell', '+' + m.coquille, m.coquille], ['Explosion au dash', m.fusee, m.fusee], ['Éclair, 1 coup sur 3', m.etincelle, m.etincelle], ['Presque K.-O., dégâts', pc(m.colere), m.colere],
    ['Attaque double', '1 sur 3', m.echo], ['Coups de ton ulti', 1 + m.final, m.final], ['Seconde chance', f.relevee ? 'UTILISÉE' : 'PRÊTE', f.cartes.includes('chance')], ['Festin, K.-O. avalés', f.kos, m.festin]].filter((l) => l[2]);
}

export const VUES = {
  menu: ({ bilan: b, compte }) => `<div class="a entre" style="left:0;top:33%;bottom:0;width:650px">${pan('polygon(0 0,100% 8%,84% 100%,0 100%)')}</div>
    <div class="a entre" style="left:76px;top:calc(36% + 50px);display:grid;gap:25px;zoom:.9">${L('JOUER', va('modes'), 74, 'jaune', -4)}<div style="margin-top:14px">${L('AVEC DES POTES', va('potes'), 52, 'rouge', -3)}</div><div>${L('MON ARCHIPEL', va('archipel'), 45, 'vert', -2)}</div><div style="position:relative">${L('BOUTIQUE', va('boutique'), 44, '', 1.5)}${tirelire.cadeau ? `<div class="a" style="left:322px;top:-20px">${L('CADEAU !', 0, 25, 'rouge', 7)}</div>` : ''}</div>${L('CARTES', va('cartes'), 44, '', -1.5)}${L('RÉGLAGES', va('reglages'), 44, '', 1.5)}${L(plein() ? 'QUITTER LE PLEIN ÉCRAN' : 'PLEIN ÉCRAN', 'data-plein', 32, '', -1)}</div>
    <div class="a" style="right:60px;top:44px;display:flex;gap:44px;align-items:center">${L(compte.pseudo ? sur(compte.pseudo) : compte.perdu ? 'RECONNECTE-TOI' : 'MON COMPTE', va('compte'), 32, compte.perdu ? 'rouge' : '', -2)}${solde()}</div>${b.serie ? `<div class="a" style="right:70px;top:150px">${serie(b.serie)}</div>` : ''}
    <button class="a rang" ${va('rangs')} style="right:60px;bottom:50px;zoom:.72" aria-label="Mon rang : ${rangDe(b.points).titre}">${rang(b.points)}</button>`,

  compte: ({ compte: c, formulaire: g, bilan: b }) => {
    const cadre = (t, dedans) => `<div class="points"></div>${aplat('polygon(0 0,58% 0,49% 17%,0 22%)', '#ffd21f')}<div class="a entre" style="left:80px;top:54px">${L(t, 0, 74, '', -3)}</div>${dedans}`;
    const champ = (nom, titre, plus) => `<label><span>${titre}</span><input name="${nom}" required ${plus}></label>`, PSEUDO = champ('pseudo', 'Pseudo', `minlength="3" maxlength="14" autocomplete="username" autocapitalize="off" spellcheck="false" ${c.perdu ? `value="${sur(c.perdu)}"` : ''}`), PASSE = (neuf, titre = 'Mot de passe') => champ('passe', titre, `type="password" ${neuf ? 'minlength="8" ' : ''}maxlength="72" autocomplete="${neuf ? 'new' : 'current'}-password"`);
    const form = (champs, bouton, classe = 'jaune') => `<form data-genre="${g}">${champs}<p id="erreur" role="alert"></p><button type="submit" class="eti ${classe}" style="font-size:52px;--t:-3deg">${bouton}</button></form>`, onglet = (k, t) => L(t, `data-formulaire="${k}"`, 36, k === g ? 'jaune' : '', k === g ? -3 : 0);
    if (!c.dispo) return cadre('MON COMPTE', `<p class="a" style="left:130px;top:330px;width:1100px;font-size:38px">Les comptes s'activent quand le jeu est installé sur son site. Ici, ta progression est gardée dans ce navigateur.</p>${retour('menu')}`);
    if (c.code) return cadre('TON CODE DE SECOURS', `<div class="a" style="left:130px;top:300px;width:1300px"><p style="font-size:36px">Note ce code et garde-le bien. Si tu oublies ton mot de passe, c'est le seul moyen de retrouver ton compte.</p><div class="code">${c.code}</div><div style="display:flex;gap:50px;align-items:center">${L("C'EST NOTÉ", 'data-code', 56, 'jaune', -3)}${L('COPIER', 'data-copier', 38, '', 2)}</div></div>`);
    if (c.pseudo) return cadre(sur(c.pseudo), `<div class="a" style="left:130px;top:300px;display:grid;gap:28px">${stats([['Parties', b.parties], ['Victoires', b.victoires], ['Meilleure série', b.record], ['Skins', tirelire.nombre]])}</div>
      <div class="a formulaire" style="left:920px;top:300px;width:840px"><p>Ta progression est sauvegardée. Tu la retrouves sur n'importe quel ordinateur avec ton pseudo et ton mot de passe.</p>${g === 'supprimer' ? `<p style="margin-top:34px">Supprimer ton compte efface tout pour de bon : skins, zblings et rang.</p>${form(PASSE(false, 'Ton mot de passe'), 'SUPPRIMER', 'rouge')}` : `<p id="erreur" role="alert"></p><div style="display:grid;gap:44px">${L('SE DÉCONNECTER', 'data-deconnecter', 44, '', -2)}${L('SUPPRIMER MON COMPTE', 'data-formulaire="supprimer"', 28, '', 1)}</div>`}</div>${retour('menu')}`);
    if (g === 'supprimer') g = 'creer';
    return cadre('MON COMPTE', `<div class="a" style="left:130px;top:268px;display:flex;gap:44px">${onglet('creer', 'CRÉER UN COMPTE')}${onglet('entrer', 'SE CONNECTER')}${g === 'secours' ? onglet('secours', 'CODE DE SECOURS') : ''}</div>
      <div class="a formulaire ${g}" style="left:130px;top:390px;width:760px">${g === 'creer' ? form(PSEUDO + PASSE(true, 'Mot de passe (8 caractères ou plus)'), 'CRÉER') : g === 'entrer' ? form(PSEUDO + PASSE(false), 'JOUER') : form(PSEUDO + champ('code', 'Code de secours', 'maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false"') + PASSE(true, 'Nouveau mot de passe'), 'VALIDER')}</div>
      <div class="a" style="left:1060px;top:400px;width:680px"><p>${g === 'creer' ? 'Tu gardes tout ce que tu as déjà gagné ici, et tu le retrouves sur tous tes ordinateurs.' : g === 'entrer' ? 'La progression de ton compte remplace celle de ce navigateur, qui reviendra si tu te déconnectes.' : 'Tape le code reçu quand tu as créé ton compte. Tu en recevras un nouveau.'}</p><p style="margin-top:26px;font-size:25px;opacity:.8">On ne demande ni mail ni vrai nom. On garde seulement ton pseudo, une empreinte illisible de ton mot de passe et ta progression.</p>${g === 'entrer' ? `<div style="margin-top:50px">${L('MOT DE PASSE OUBLIÉ', 'data-formulaire="secours"', 30, '', -2)}</div>` : ''}</div>${retour('menu')}`);
  },

  archipel: (e) => ecranArchipel(e, { L, va, retour, aplat, solde, tuile: face }),

  modes: (e) => { const m = modeDe(e.mode); return `<div class="points"></div>${aplat('polygon(0 0,58% 0,49% 17%,0 22%)', m.c)}<div class="a entre" style="left:80px;top:50px">${L('À QUOI ON JOUE ?', 0, 72, '', -3)}</div><div class="a" style="right:80px;top:56px">${solde()}</div>
    <div class="a rangee" style="top:262px;gap:26px">${COMBATS.map((x) => `<button class="T tuilemode ${x.id === m.id ? 'choisi' : ''}" data-mode="${x.id}" style="--c:${x.c}" aria-pressed="${x.id === m.id}"><div>${ICONES[x.icone](x.id === m.id ? N : x.c, W)}<b>${x.nom}</b><span>${x.court}</span></div></button>`).join('')}</div>
    <p class="a" style="left:0;right:0;top:584px;text-align:center;font-size:32px">${m.texte}${m.infini && e.bilan.infini ? ` Ton record : ${manches(e.bilan.infini)}.` : ''}</p>
    <div class="a rangee" style="top:668px;gap:34px">${[...MAPS, { id: 'hasard', nom: 'AU HASARD', piege: 'SURPRISE', c: '#ffd21f' }].map((x) => `<button class="nu tuilemap ${x.id === e.map ? 'choisi' : ''}" data-map="${x.id}" aria-pressed="${x.id === e.map}"><div class="T">${x.ciel ? `<img src="images/maps/${x.id}.webp" alt="">` : '<b>?</b>'}</div><span>${x.nom}</span><em style="background:${x.c}">${x.piege}</em></button>`).join('')}</div>
    ${retour('menu')}<div class="a" style="right:84px;bottom:50px">${L('SUIVANT', va('heros'), 64, 'jaune', -3)}</div>`; },

  boutique: (e) => { const r = e.rayon; return `<div class="points"></div>${aplat('polygon(0 0,40% 0,33% 17%,0 21%)', '#ffd21f')}<div class="a entre" style="left:80px;top:54px">${L('BOUTIQUE', 0, 66, '', -3)}</div><div class="a" style="right:80px;top:56px">${solde()}</div>
    ${r === 'une' ? une() : r === 'skins' ? rayonSkins(e) : rayonObjets(r, e)}
    <div class="a" style="left:660px;top:66px;display:flex;gap:30px">${[['une', 'À LA UNE'], ['skins', 'SKINS'], ['trainee', 'TRAÎNÉES'], ['ko', 'K.-O.']].map(([k, t]) => L(t, `data-rayon="${k}"`, 28, k === r ? 'jaune' : '', k === r ? -3 : 0)).join('')}</div>
    ${retour('menu')}`; },

  rangs: ({ bilan: b }) => { const r = rangDe(b.points); return `<div class="points"></div>${aplat('polygon(0 0,58% 0,49% 17%,0 22%)', r.c)}<div class="a entre" style="left:80px;top:50px">${L('LES RANGS', 0, 80, '', -3)}</div>
    <div class="a" style="right:80px;top:70px">${L(`${b.parties} PARTIE${b.parties > 1 ? 'S' : ''}, ${b.victoires} VICTOIRE${b.victoires > 1 ? 'S' : ''}`, 0, 34, '', 2)}</div>
    <div class="a echelle">${RANGS.map((x, i) => `<div class="${i === r.i ? 'ici' : i > r.i ? 'loin' : ''}">${ecusson(i, i === r.i ? r.niveau : i === RANGS.length - 1 ? 0 : 3, 300)}<div class="titre">${x.nom}</div>${i === r.i ? L('TU ES ICI', 0, 24, 'jaune', -3) : ''}</div>`).join('')}</div>
    <div class="a" style="left:84px;top:650px;width:1090px"><p>Chaque partie te fait gagner ou perdre des points selon ta place, avec 3 points de plus par K.-O. (8 au maximum). Dans les 12 premiers, tu ne perds jamais rien.</p><p style="margin-top:18px">${NIVEAU} points font monter d'un niveau, et 3 niveaux font un rang. Seul le mode Classique compte. Un rang atteint est gagné pour toujours. Chaque victoire d'affilée ajoute 10 points de plus, jusqu'à 50. Les bots durs rapportent 40 % de plus, les faciles 40 % de moins. Quitter une partie en cours compte comme un K.-O.</p></div>
    <div class="a rang" style="right:90px;bottom:60px">${rang(b.points)}</div>${retour('menu')}`; },

  heros: (e) => {
    const o = HEROS[e.hero], porte = tirelire.tenue(o.id), t = tenueDe(o.id, porte), s = SORTS[o.id], q = s[e.sort], icone = (k, actif) => ICONES[s[k].icone](actif ? N : k === 'ulti' ? W : o.c, actif ? W : o.d);
    return `<div class="points"></div><div class="geant">${o.s.toUpperCase()}</div>${aplat('polygon(47% 0,76% 0,60% 100%,31% 100%)', t?.ton)}<div class="a scene3d" data-studio="${o.id}:${porte}" data-l="760" data-h="860" style="left:calc(50% - 430px);top:176px;width:760px;height:860px"></div>
    ${titre(o.n, 66)}<div class="a" style="left:96px;top:212px">${L(o.r, 0, 32, '', -3)}</div>
    <div class="a" style="left:96px;top:326px;display:grid;gap:26px;font-size:28px">${['Vie', 'Vitesse', 'Dégâts'].map((n, i) => `<div>${n}${barre(o.v[i], 10, o.c, 400, 34)}</div>`).join('')}</div>
    <div class="a" style="right:80px;top:120px;width:560px"><div style="display:flex;gap:15px;justify-content:flex-end">${EMPLACEMENTS.map((k) => `<button class="T" data-sort="${k}" aria-label="${s[k].nom}" style="width:94px;height:88px;${k === e.sort ? `background:${o.c}` : ''}">${icone(k, k === e.sort)}</button>`).join('')}</div>
      <div style="margin-top:52px;display:flex;gap:28px;align-items:center">${L(q.nom, 0, 44, 'heros')}<kbd data-nom="${e.sort}">${touche(e.sort)}</kbd></div><p style="margin-top:32px;font-size:32px">${q.texte}</p></div>
    <div class="a" style="right:76px;top:566px;width:600px"><div style="display:flex;justify-content:flex-end;margin-bottom:30px">${L(t ? t.n : 'SKINS', 0, 30, '', -2)}</div><div class="tenues">${[0, 1, 2, 3].map((i) => tuileSkin(o.id, i, i === porte, `data-porter="${o.id}|${i}"`)).join('')}</div></div>
    <div class="a choixheros">${HEROS.map((x, i) => `<button data-hero="${i}" class="nu" aria-label="${x.n}">${face(i, 118, 112, i === e.hero ? 'border-color:#ffd21f;outline-color:#ffd21f' : 'filter:brightness(.72)')}</button>`).join('')}</div>
    ${retour(e.aventure ? 'archipel' : 'modes')}<div class="a" style="right:84px;bottom:50px">${L('GO !', 'data-partir', 92, 'jaune', -4)}</div>`;
  },

  chargement: (e) => {
    const { mode, map } = e.partie, l = e.noms, n = l.length, col = n > 4 ? Math.ceil(n / 2) : Math.min(n, 4), EQUIPES = ['#ffd21f', '#ff4d6d', '#39a9ff', '#2ee6a0', '#c07bff', '#ff8a2a'], bord = (x, i) => (mode.equipe ? EQUIPES[x.equipe] : i ? '' : '#ffd21f'), large = n > 4 ? 132 : 210;
    const tete = (x, i) => { const b = bord(x, i) ? `border-color:${bord(x, i)}` : ''; return x.skin ? `<div class="T" style="width:${large}px;height:${large * 1.2}px;background:${tenueDe(HEROS[x.h].id, x.skin).ton};${b}"><canvas data-vignette="${HEROS[x.h].id}:${x.skin}" width="300" height="300" style="position:absolute;left:-32%;top:-8%;width:164%"></canvas></div>` : face(x.h, large, large * 1.2, b); };
    return `<img class="fond" alt="" src="images/${`maps/${map.id}.webp`}" style="filter:blur(6px) brightness(.4);transform:scale(1.03)">${titre(map.nom, 80)}<div class="a" style="left:100px;top:214px">${L(e.tournoi ? `${mode.nom} : MANCHE ${e.tournoi.manche}` : mode.monde ? mode.court.toUpperCase() : mode.nom + ' : ' + mode.court.toUpperCase(), 0, 32, '', -3)}</div><img src="images/banniere/logo-zbam.svg" alt="" class="a" style="right:90px;top:46px;width:330px">
    <div class="a" style="left:0;right:0;top:${n > 4 ? 340 : 440}px;display:grid;justify-content:center;grid-template-columns:repeat(${col},${large + 4}px);gap:34px ${n > 4 ? 28 : 70}px">${l.map((x, i) => `<div style="text-align:center;font-size:18px;translate:${i >= col ? -23 : 23}px;${mode.equipe === 3 ? `margin-left:${(i % 3) * -10}px` : ''}">${tete(x, i)}<div style="margin-top:18px;color:${i ? W : '#ffd21f'}">${sur(x.nom)}</div></div>`).join('')}</div>
    <div class="a" style="left:100px;bottom:70px"><p style="margin-bottom:20px">${e.astuce}</p><div id="charge">${barre(0, 24, '#ffd21f', 1230, 46)}</div></div>`;
  },

  choix: (e) => `<div class="a entre" style="inset:56px 0 auto;text-align:center">${L(typeof e.dore === 'string' ? e.dore : e.dore ? 'COFFRE DORÉ' : 'CHOISIS TA CARTE', 0, 78, 'jaune')}</div>
    <div class="a offre" style="left:0;right:0;top:248px;display:flex;justify-content:center;gap:105px">${e.choix.map((c, i) => carte(c, i + 1, [-4, 1.5, 4][i], 1, passage(c.id, e.joueur.cartes))).join('')}</div><div class="a aide" style="bottom:56px">${AIDE}</div>`,

  /** Mode Sans fin : une manche de gagnée. On prend une carte et la suivante démarre. */
  manche: (e) => { const t = e.tournoi, n = t.manche; return `<div class="a entre" style="left:80px;top:54px">${L(`MANCHE ${n} GAGNÉE !`, 0, 84, 'jaune', -3)}</div>
    <div class="a" style="right:80px;top:62px;display:grid;gap:26px;justify-items:end">${L(`${t.kos} K.-O.`, 0, 34, '', 2)}${t.nouveau && n > 1 ? L('NOUVEAU RECORD !', 0, 30, 'rouge', -3) : ''}</div>
    <p class="a" style="left:0;right:0;top:226px;text-align:center;font-size:32px">Choisis une carte et tu repars. Les prochains ont tous gagné ${n > 1 ? `${n} manches d'affilée` : 'leur partie'}, eux aussi.</p>
    <div class="a offre" style="left:0;right:0;top:318px;display:flex;justify-content:center;gap:105px">${e.choix.map((c, i) => carte(c, i + 1, [-4, 1.5, 4][i], 0.94, passage(c.id, e.joueur.cartes))).join('')}</div>
    <div class="a aide" style="bottom:44px">${AIDE}</div><div class="a" style="left:84px;bottom:50px">${L("M'ARRÊTER LÀ", va('menu'), 32, '', -2)}</div>`; },

  pause: (e) => `<div class="a" style="left:0;top:0;bottom:0;width:900px">${pan('polygon(0 0,100% 0,70% 100%,0 100%)')}</div>${titre('PAUSE', 130, 'jaune')}<img src="images/banniere/logo-zbam.svg" alt="" class="a" style="right:90px;top:46px;width:330px">
    <div class="a entre" style="left:96px;top:380px;display:grid;gap:52px">${L('REPRENDRE', 'data-reprendre', 66, '', -3)}${L(plein() ? 'QUITTER LE PLEIN ÉCRAN' : 'PLEIN ÉCRAN', 'data-plein', plein() ? 36 : 50, '', 1)}${L('RÉGLAGES', va('reglages'), 56, '', 1.5)}${L('QUITTER', va('menu'), 56, '', -1.5)}</div><div class="a scene3d" data-studio="${HEROS[e.hero].id}:${tirelire.tenue(HEROS[e.hero].id)}" data-l="800" data-h="760" style="right:120px;top:210px;width:800px;height:760px"></div>`,

  killcam: ({ clip, joueur: f }) => {
    const o = clip.kos.at(-1), mort = clip.genre === 'mort', qui = mort ? o.par ?? f : f, tete = `<div class="T" style="width:140px;height:140px;background:${qui.skin?.ton ?? qui.hero.c}">${qui.skin ? vignette(qui.hero.id, qui.skin.i + 1) : `<img src="images/tetes/${qui.hero.id}.webp" alt="">`}</div>`, noms = [...new Set(clip.kos.map((k) => k.c.nom))].map(sur);
    const titre = mort ? (o.par ? `PAR ${sur(o.par.nom.toUpperCase())}` : 'TOMBÉ TOUT SEUL') : clip.titre, phrase = mort ? (o.par ? `Il lui restait ${o.vie} % de vie${o.par.cartes.length ? `, avec ${o.par.cartes.length} carte${o.par.cartes.length > 1 ? 's' : ''}` : ''}.` : 'Le vide ne pardonne pas.') : noms.length ? `${noms.length > 1 ? noms.slice(0, -1).join(', ') + ' et ' + noms.at(-1) : noms[0]} au tapis. Il te restait ${o.vie} % de vie.` : `${clip.degats} dégâts d'affilée.`;
    return `<div class="bande haute"></div><div class="bande basse"></div><div class="a" style="left:80px;top:40px;display:flex;gap:44px;align-items:center">${L(mort ? 'COMMENT TU ES MORT' : 'TA MEILLEURE ACTION', 0, 56, mort ? 'rouge' : 'jaune', -2)}${L('<i class="rec"></i>KILL CAM', 0, 28, '', -2)}</div>
    <div class="a repere moi" id="kc-moi" hidden><b>TOI</b></div><div class="a repere" id="kc-lui" hidden><b></b></div><div class="a coup" id="kc-coup"></div>
    <div class="a tueur">${tete}<div>${L(titre, 0, 44, mort ? 'rouge' : 'jaune', -2)}<p>${phrase}</p></div></div>
    <div class="a" style="right:84px;bottom:44px;display:flex;gap:30px;align-items:center">${L('PASSER', 'data-passer', 44, '', -2)}${aide('ESPACE', 'Pad0')}</div>`;
  },

  ko: (e) => `${affiche(e.res.par ?? e.joueur, e.res.par ? 'perdu' : 'perdu seul')}<div class="tard">${pan('polygon(0 0,38% 0,20% 100%,0 100%)')}<div class="a" style="left:80px;top:80px">${L('K.-O. !', 0, 150, 'rouge', -4)}</div><div class="a" style="left:120px;top:345px">${L(e.res.par ? 'PAR ' + sur(e.res.par.nom.toUpperCase()) : 'TOMBÉ TOUT SEUL', 0, 50, '', -4)}</div>${e.res.perdue > 1 ? `<div class="a" style="left:150px;top:448px">${L(`SÉRIE DE ${e.res.perdue} TERMINÉE`, 0, 28, '', -3)}</div>` : ''}
    <div class="a" style="left:150px;top:520px;display:grid;gap:28px">${stats([e.res.manche ? ['Manche', e.res.manche] : e.res.mode.boss ? ['Boss battus', `${e.res.boss} sur 3`] : ['Ta place', place(e.res.place, e.res.total)], ['K.-O.', e.res.kos], e.res.manche ? ['Record', `${e.bilan.infini ?? 0} gagnée${(e.bilan.infini ?? 0) > 1 ? 's' : ''}`] : ['Dégâts', e.res.degats]])}</div>
    <div class="a" style="left:80px;bottom:56px;display:flex;gap:56px;align-items:center">${L('REJOUER', 'data-partir', 72, 'jaune', -3)}${L('MENU', va('menu'), 46, '', 2)}</div>${finPartie(e)}</div>`,

  victoire: (e) => `${affiche(e.joueur, 'gagne')}<div class="tard">${pan('polygon(0 0,38% 0,20% 100%,0 100%)')}
    <div class="a" style="left:80px;top:70px">${L(e.res.mode.boss ? '3 BOSS' : e.res.mode.equipe ? 'VICTOIRE' : 'DERNIER', 0, 112, '', -4)}</div><div class="a" style="left:130px;top:225px">${L(e.res.mode.boss ? 'K.-O. !' : e.res.mode.equipe ? "D'ÉQUIPE !" : 'DEBOUT !', 0, 112, 'jaune', -4)}</div><div class="a" style="left:150px;top:425px">${L(e.res.mode.boss ? 'CHASSE RÉUSSIE' : place(1, e.res.total).toUpperCase(), 0, 54, 'rouge', -4)}${e.res.serie > 1 ? `<div style="position:absolute;left:460px;top:6px">${serie(e.res.serie, 46)}</div>` : ''}</div>
    <div class="a" style="left:150px;top:555px;display:grid;gap:28px">${stats([['K.-O.', e.res.kos], ['Dégâts', e.res.degats], ['Durée', duree(e.res.duree)]])}</div>
    <div class="a" style="left:80px;bottom:56px;display:flex;gap:56px;align-items:center">${L('REJOUER', 'data-partir', 72, 'jaune', -3)}${L('MENU', va('menu'), 46, '', 2)}</div>${finPartie(e)}</div>`,

  cartes: () => `<div class="points"></div>${aplat('polygon(0 0,58% 0,49% 17%,0 22%)', '#ffd21f')}<div class="a entre" style="left:80px;top:50px">${L('LES CARTES', 0, 80, '', -3)}</div>
    <div class="a galerie">${CARTES.map((c, i) => carte(c, 0, [-2, 1.5, -1, 2][i % 4], 0.41)).join('')}</div>${retour('menu')}`,

  reglages: (e) => `<div class="points"></div>${aplat('polygon(78% 0,100% 0,100% 100%,60% 100%)')}<div class="a apercu" id="apercu">${apercu(e, e.reglage ?? 'taille', nomReglage(e.reglage ?? 'taille'))}</div>${titre('RÉGLAGES', 76, 'jaune')}
    <div class="a" style="left:164px;top:254px;display:grid;gap:5px;grid-auto-rows:55px;zoom:.86">${lignes(e).map(([k, n], i) => {
      const v = e.options[k], bouton = (d, t) => `<button data-regle="${k}|${d}" aria-label="${n}, ${t}" class="T petit"><span>${d > 0 ? '+' : '-'}</span></button>`;
      const reglage = k === 'auto' && e.pad ? `${L('MANETTE', 0, 32, 'jaune')}<span style="font:800 24px/1.1 Nunito,sans-serif">Branchée et prête</span>` : k === 'auto' ? `${L(v ? 'CLAVIER SEUL' : 'SOURIS', 'data-bascule="auto"', 32, 'jaune')}<span style="font:800 24px/1.1 Nunito,sans-serif">${v ? 'Il vise et tape seul' : 'Tu vises toi-même'}</span>` : k === 'plein' ? L(plein() ? 'OUI' : 'NON', 'data-plein', 32, plein() ? 'jaune' : '') : k === 'niveau' ? L(NIVEAUX[v].nom, 'data-bascule="niveau"', 32, 'jaune') : typeof v === 'boolean' ? L(k === 'beau' ? (v ? 'BEAUX' : 'LÉGERS') : v ? 'OUI' : 'NON', `data-bascule="${k}"`, 32, v ? 'jaune' : '') : `${bouton(-1, 'moins')}${barre(v, 10, '#ffd21f', 400, 44)}${bouton(1, 'plus')}`;
      return `<div data-ligne="${k}" class="${k === (e.reglage ?? 'taille') ? 'vu' : ''}" style="display:flex;align-items:center;gap:30px;margin-left:${-i * 8}px"><span style="width:520px;font-size:31px">${n}</span>${reglage}</div>`;
    }).join('')}</div>
    <div class="a" style="left:440px;bottom:58px">${L('CHANGER LES TOUCHES', va('touches'), 40, 'jaune', 1)}</div>${retour(e.avant)}`,

  touches: (e) => { const pad = e.profil === 'manette', p = pad ? 'manette' : e.options.auto ? 'clavier' : 'souris'; return `<div class="points"></div>${aplat('polygon(91% 0,100% 0,100% 100%,73% 100%)')}${titre('LES TOUCHES', 64, 'jaune')}<div class="a" style="left:810px;top:88px;display:flex;gap:30px">${[['souris', 'AVEC LA SOURIS'], ['clavier', 'CLAVIER SEUL'], ['manette', 'MANETTE']].map(([k, t]) => L(t, `data-profil="${k}" aria-pressed="${k === p}"`, 29, k === p ? 'jaune' : '', k === p ? -3 : 0)).join('')}</div>
    <div class="a" style="left:120px;top:262px;display:grid;grid-template-columns:repeat(2,auto);grid-template-rows:repeat(${pad ? 6 : 8},64px);grid-auto-flow:column;gap:18px 90px">${pad ? `<div class="commande fixe"><span>Bouger</span><b>STICK GAUCHE</b></div><div class="commande fixe"><span>Viser</span><b>STICK DROIT</b></div>` : ''}${(pad ? COMMANDES_PAD : COMMANDES).map((c) => `<div class="commande"><span>${c.texte}</span>${L(e.ecoute === c.action ? 'APPUIE...' : touche(c.action, p), `data-touche="${c.action}" aria-label="${c.texte}, ${nomTouche(c.action, p)}"`, 32, e.ecoute === c.action ? 'jaune' : '')}</div>`).join('')}${pad ? `<div class="commande fixe"><span>Pause</span><b>${glyphe('Pad9')}</b></div>` : ''}</div>
    <p class="a" style="${pad ? 'left:120px;top:778px;width:1230px' : 'left:750px;top:778px;width:630px'}">${pad ? (e.ecoute ? 'Appuie sur le bouton de la manette que tu veux.' : 'Choisis une action pour changer son bouton. Si tu laisses le stick droit au repos, ton héros vise tout seul l\'ennemi le plus proche.') : e.ecoute ? e.options.auto ? 'Appuie sur la touche que tu veux. Échap pour annuler.' : 'Appuie sur la touche ou le bouton de souris que tu veux. Pour le clic gauche, reclique sur le même bouton. Échap pour annuler.' : `Choisis une touche pour la changer. Si elle sert déjà, les deux actions échangent. ${e.options.auto ? 'Ton héros tape aussi tout seul. Flèches pour bouger, Échap pour la pause.' : 'La molette règle le zoom, Échap met toujours en pause.'}`}</p>
    ${retour('reglages')}<div class="a" style="left:440px;bottom:58px">${L('TOUT REMETTRE PAR DÉFAUT', 'data-defaut', 40, '', 1)}</div>`; },

  grandecarte: (e) => ecranGrandeCarte(e, { L }),
  finarchipel: (e) => ecranFinArchipel(e, { L, stats, pan }),
  mescartes: (e) => {
    const f = e.joueur, n = {}; for (const c of f.cartes) n[c] = (n[c] ?? 0) + 1; const l = Object.entries(n).sort((a, b) => parId[b[0]].rarete - parId[a[0]].rarete), zoom = l.length > 12 ? 0.34 : l.length > 8 ? 0.4 : 0.53, colonnes = l.length > 12 ? 7 : l.length > 8 ? 6 : 4, effets = totaux(f);
    return `<div class="a" style="right:0;top:0;bottom:0;width:760px">${pan('polygon(14% 0,100% 0,100% 100%,0 100%)')}</div>${titre('MES CARTES', 84, 'jaune')}
    ${l.length ? `<div class="a galerie miennes" style="grid-template-columns:repeat(${colonnes},auto);column-gap:${colonnes > 4 ? 28 : 44}px">${l.map(([id, k], i) => `<div class="pile">${carte(parId[id], 0, [-2, 1.5, -1, 2][i % 4], zoom)}${k > 1 ? L('x' + k, 0, 34, 'jaune', 6) : ''}</div>`).join('')}</div>` : '<p class="a" style="left:96px;top:300px;width:900px;font-size:40px">Tu n\'as pas encore de carte. Casse des coffres pour en gagner !</p>'}
    <div class="a" style="right:70px;top:72px;width:560px"><div class="entre">${L('CE QUE ÇA TE FAIT', 0, 44, '', -2)}</div><div class="effets" style="font-size:${effets.length > 15 ? 18 : effets.length > 11 ? 21 : 25}px">${effets.map(([t, v]) => `<div><span>${t}</span><b>${v}</b></div>`).join('')}</div></div>
    <div class="a" style="left:84px;bottom:58px;display:flex;gap:44px;align-items:center">${L('REPRENDRE', 'data-reprendre', 48)}${aide(`<span data-nom="cartes">${touche('cartes')}</span>`, 'Pad1')}</div>`;
  },
};

/** Les petits outils partagés avec les écrans du téléphone (ecrans-tel.js). */
export const outils = { L, va, face, pan, aplat, sur, stats, duree, carte, rang, solde, cout, vignette, bouton, tuileSkin, affiche, gains, serie, place, manches, totaux };
