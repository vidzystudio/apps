// Les écrans du téléphone. Même style que ecrans.js, mais dessinés pour 1440 x 720 : tout est plus gros sous le doigt, rien ne parle de touches, et ce qui est long défile.
import { ICONES } from './icones.js';
import { EMPLACEMENTS, HEROS, SORTS } from './sorts.js';
import { NIVEAU, RANGS, ecusson, rangDe } from './rangs.js';
import { CARTES, parId, passage } from './cartes.js';
import { NIVEAUX } from './reglages.js';
import { MAPS } from './maps.js';
import { COMBATS, modeDe } from './modes.js';
import { NIVEAUX_SKIN, tenueDe } from './skins.js';
import { EFFETS_KO, TRAINEES, tirelire } from './tirelire.js';
import { REGLAGES, VUES, barre, outils } from './ecrans.js';
import { ecranArchipelTel, ecranFinArchipelTel } from './archipel-ui.js';
import { INSTALLE, PLEIN } from './appareil.js';

const { L, va, face, pan, aplat, sur, stats, duree, carte, rang, solde, cout, vignette, bouton, tuileSkin, affiche, gains, serie, place, manches, totaux } = outils;
const N = '#0c1c30', W = '#fff';
/** Une page de menu : une barre en haut avec la flèche de retour, puis le contenu. */
const page = (titre, avant, droite, dedans, c = '#ffd21f') => `<div class="points"></div>${aplat('polygon(0 0,52% 0,46% 98px,0 118px)', c)}<div class="page"><header>${avant ? `<button class="eti revenir" ${avant} aria-label="Retour"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M26 5v30L7 20z" fill="currentColor"/></svg></button>` : ''}<div class="entre">${L(titre, 0, 40, '', -3)}</div><div class="bout">${droite}</div></header>${dedans}</div>`;
const heros = (id, n, l, h, style) => `<div class="a scene3d" data-studio="${id}:${n}" data-l="${l}" data-h="${h}" style="width:${l}px;height:${h}px;${style}"></div>`;
const tete = (x, l, h, b = '') => (x.skin ? `<div class="T" style="width:${l}px;height:${h}px;background:${tenueDe(HEROS[x.h].id, x.skin).ton};${b}"><canvas data-vignette="${HEROS[x.h].id}:${x.skin}" width="300" height="300" style="position:absolute;left:-32%;top:-8%;width:164%"></canvas></div>` : face(x.h, l, h, b));
const offre = (e, zoom) => `<div class="offre">${e.choix.map((c, i) => carte(c, 1, [-3, 1, 3][i], zoom, passage(c.id, e.joueur.cartes))).join('')}</div>`;

/** Les réglages qui ont un sens au doigt : ni souris, ni touches. */
const LIGNES = [['tir', 'Tir automatique'], ...REGLAGES.filter(([k]) => !['auto', 'plein', 'sensi', 'curseur'].includes(k)), ...(PLEIN && !INSTALLE ? [['plein', 'Plein écran']] : [])];

const fin = (e, haut) => `<div class="tard page fin"><div class="colonne">${haut}</div><div class="suite">${L('REJOUER', 'data-partir', 52, 'jaune', -3)}${L('MENU', va('menu'), 40, '', 2)}</div><div class="recompenses">${gains(e.res.gains)}${e.res.rang ? `<div class="rang">${rang(e.bilan.points, e.res.rang)}</div>` : ''}</div></div>`;

export const VUES_TEL = {
  menu: ({ bilan: b, compte }) => `<div class="a entre" style="left:0;top:33%;bottom:0;width:560px">${pan('polygon(0 0,100% 8%,84% 100%,0 100%)')}</div>
    <div class="page accueil"><div class="colonne entre" style="gap:22px">${L('JOUER', va('modes'), 68, 'jaune', -4)}${L('AVEC DES POTES', va('potes'), 42, 'rouge', -3)}${L('MON ARCHIPEL', va('archipel'), 36, 'vert', -2)}<div style="position:relative">${L('BOUTIQUE', va('boutique'), 36, '', 1)}${tirelire.cadeau ? `<div class="a" style="left:290px;top:-14px">${L('CADEAU !', 0, 22, 'rouge', 7)}</div>` : ''}</div><div style="display:flex;gap:30px">${L('CARTES', va('cartes'), 35, '', -1)}${L('RÉGLAGES', va('reglages'), 35, '', 1)}</div></div>
    <div class="coin">${b.serie ? serie(b.serie, 28) : ''}${L(compte.pseudo ? sur(compte.pseudo) : compte.perdu ? 'RECONNECTE-TOI' : 'COMPTE', va('compte'), 32, compte.perdu ? 'rouge' : '', -2)}${solde()}</div>
    <button class="rang monrang" ${va('rangs')} aria-label="Mon rang : ${rangDe(b.points).titre}">${rang(b.points)}</button>${!PLEIN && !INSTALLE ? '<p class="bulle">En plein écran : Partager, puis « Sur l\'écran d\'accueil »</p>' : ''}</div>`,

  compte: (e) => {
    const { compte: c, bilan: b } = e, g = e.formulaire === 'supprimer' && !c.pseudo ? 'creer' : e.formulaire;
    const champ = (nom, titre, plus) => `<label><span>${titre}</span><input name="${nom}" required ${plus}></label>`, PSEUDO = champ('pseudo', 'Pseudo', `minlength="3" maxlength="14" autocomplete="username" autocapitalize="off" spellcheck="false" ${c.perdu ? `value="${sur(c.perdu)}"` : ''}`), PASSE = (neuf, titre = 'Mot de passe') => champ('passe', titre, `type="password" ${neuf ? 'minlength="8" ' : ''}maxlength="72" autocomplete="${neuf ? 'new' : 'current'}-password"`);
    const form = (champs, texte, classe = 'jaune') => `<form data-genre="${g}">${champs}<p id="erreur" role="alert"></p><button type="submit" class="eti ${classe}" style="font-size:44px;--t:-2deg">${texte}</button></form>`, onglet = (k, t) => L(t, `data-formulaire="${k}"`, 27, k === g ? 'jaune' : '', 0), cadre = (t, droite, gauche, cote) => page(t, va('menu'), droite, `<div class="defile compte"><div class="formulaire">${gauche}</div><div class="cote">${cote}</div></div>`);
    if (!c.dispo) return cadre('MON COMPTE', '', '<p>Les comptes s\'activent quand le jeu est installé sur son site. Ici, ta progression est gardée dans ce navigateur.</p>', '');
    if (c.code) return page('TON CODE DE SECOURS', '', '', `<div class="defile"><p>Note ce code et garde-le bien. Si tu oublies ton mot de passe, c'est le seul moyen de retrouver ton compte.</p><div class="code">${c.code}</div><div style="display:flex;gap:50px;align-items:center">${L("C'EST NOTÉ", 'data-code', 50, 'jaune', -3)}${L('COPIER', 'data-copier', 36, '', 2)}</div></div>`);
    if (c.pseudo) return cadre(sur(c.pseudo), '', `<p>Ta progression est sauvegardée. Tu la retrouves sur ton téléphone et ton ordinateur avec ton pseudo et ton mot de passe.</p>${g === 'supprimer' ? `<p style="margin-top:24px">Supprimer ton compte efface tout pour de bon : skins, zblings et rang.</p>${form(PASSE(false, 'Ton mot de passe'), 'SUPPRIMER', 'rouge')}` : `<p id="erreur" role="alert"></p><div style="display:grid;gap:36px">${L('SE DÉCONNECTER', 'data-deconnecter', 40, '', -2)}${L('SUPPRIMER MON COMPTE', 'data-formulaire="supprimer"', 28, '', 1)}</div>`}`, `<div class="chiffres">${stats([['Parties', b.parties], ['Victoires', b.victoires], ['Meilleure série', b.record], ['Skins', tirelire.nombre]])}</div>`);
    return cadre('MON COMPTE', `${onglet('creer', 'CRÉER')}${onglet('entrer', 'SE CONNECTER')}`, g === 'creer' ? form(PSEUDO + PASSE(true, 'Mot de passe (8 caractères ou plus)'), 'CRÉER') : g === 'entrer' ? form(PSEUDO + PASSE(false), 'JOUER') : form(PSEUDO + champ('code', 'Code de secours', 'maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false"') + PASSE(true, 'Nouveau mot de passe'), 'VALIDER'),
      `<p>${g === 'creer' ? 'Tu gardes tout ce que tu as déjà gagné ici, et tu le retrouves sur ton ordinateur.' : g === 'entrer' ? 'La progression de ton compte remplace celle de ce navigateur, qui reviendra si tu te déconnectes.' : 'Tape le code reçu quand tu as créé ton compte. Tu en recevras un nouveau.'}</p><p style="margin-top:20px;font-size:23px;opacity:.8">On ne demande ni mail ni vrai nom. On garde seulement ton pseudo, une empreinte illisible de ton mot de passe et ta progression.</p>${g === 'entrer' ? `<div style="margin-top:36px">${L('MOT DE PASSE OUBLIÉ', 'data-formulaire="secours"', 28, '', -2)}</div>` : ''}`);
  },
  archipel: (e) => ecranArchipelTel(e, { L, va, page, solde, tuile: face }),

  modes: (e) => { const m = modeDe(e.mode); return page('À QUOI ON JOUE ?', va('menu'), solde(), `<div class="file">${COMBATS.map((x) => `<button class="T tuilemode ${x.id === m.id ? 'choisi' : ''}" data-mode="${x.id}" style="--c:${x.c}" aria-pressed="${x.id === m.id}"><div>${ICONES[x.icone](x.id === m.id ? N : x.c, W)}<b>${x.nom}</b></div></button>`).join('')}</div>
    <p class="texte">${m.texte}${m.infini && e.bilan.infini ? ` Ton record : ${manches(e.bilan.infini)}.` : ''}</p>
    <div class="file maps">${[...MAPS, { id: 'hasard', nom: 'AU HASARD', piege: 'SURPRISE', c: '#ffd21f' }].map((x) => `<button class="nu tuilemap ${x.id === e.map ? 'choisi' : ''}" data-map="${x.id}" aria-pressed="${x.id === e.map}"><div class="T">${x.ciel ? `<img src="images/maps/${x.id}.webp" alt="">` : '<b>?</b>'}</div><span>${x.nom}</span></button>`).join('')}</div>
    <div class="valider">${L('SUIVANT', va('heros'), 56, 'jaune', -3)}</div>`, m.c); },

  heros: (e) => {
    const o = HEROS[e.hero], porte = tirelire.tenue(o.id), t = tenueDe(o.id, porte), s = SORTS[o.id], q = s[e.sort], icone = (k, actif) => ICONES[s[k].icone](actif ? N : k === 'ulti' ? W : o.c, actif ? W : o.d);
    return `<div class="points"></div>${aplat('polygon(37% 0,65% 0,51% 100%,23% 100%)', t?.ton)}${heros(o.id, porte, 520, 560, 'left:calc(45% - 260px);top:34px')}
    <div class="page choisir"><header><button class="eti revenir" ${va(e.aventure ? 'archipel' : 'modes')} aria-label="Retour"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M26 5v30L7 20z" fill="currentColor"/></svg></button><div class="entre">${L(o.n, 0, 42, 'heros', -3)}</div></header>
    <div class="fiche">${L(o.r, 0, 25, '', -2)}${['Vie', 'Vitesse', 'Dégâts'].map((n, i) => `<div>${n}${barre(o.v[i], 10, o.c, 270, 28)}</div>`).join('')}</div>
    <div class="sorts"><div class="choixsorts">${EMPLACEMENTS.map((k) => `<button class="T" data-sort="${k}" aria-label="${s[k].nom}" style="${k === e.sort ? `background:${o.c}` : ''}">${icone(k, k === e.sort)}</button>`).join('')}</div><div style="margin-top:26px">${L(q.nom, 0, 32, 'heros')}</div><p>${q.texte}</p><div class="tenues">${[0, 1, 2, 3].map((i) => tuileSkin(o.id, i, i === porte, `data-porter="${o.id}|${i}"`)).join('')}</div></div>
    <div class="rangbas"><div class="file tetes">${HEROS.map((x, i) => `<button data-hero="${i}" class="nu" aria-label="${x.n}">${face(i, 88, 84, i === e.hero ? 'border-color:#ffd21f;outline-color:#ffd21f' : 'filter:brightness(.72)')}</button>`).join('')}</div>${L('GO !', 'data-partir', 66, 'jaune', -4)}</div></div>`;
  },

  boutique: (e) => {
    const r = e.rayon, onglets = `<div class="onglets">${[['une', 'À LA UNE'], ['skins', 'SKINS'], ['trainee', 'TRAÎNÉES'], ['ko', 'K.-O.']].map(([k, t]) => L(t, `data-rayon="${k}"`, 26, k === r ? 'jaune' : '', 0)).join('')}</div>${solde()}`; let dedans;
    if (r === 'une') {
      const c = tirelire.cadeau; dedans = `<div class="file articles">${tirelire.vitrine().map((s, i) => { const p = tirelire.prix(s), v = NIVEAUX_SKIN[s.niveau]; return `<button class="article" data-essayer="${s.cle}" style="--c:${v.c}">${vignette(s.id, s.i + 1)}${i ? '' : `<div class="promo">${L('-30 %', 0, 30, 'rouge', 7)}</div>`}<em>${v.nom}</em><b>${s.n}</b>${tirelire.a('skin', s.cle) ? '<span class="cout">À TOI</span>' : cout(p, i ? 0 : s.prix)}</button>`; }).join('')}</div>
      <div class="bas"><div class="cadeau"><h2>${c ? c.n : 'CADEAU OUVERT'}</h2>${c ? L(`OUVRIR ${cout(c.zblings)}`, 'data-cadeau', 34, 'jaune', -3) : '<p>Reviens demain pour le prochain.</p>'}</div><div class="defis"><h2>DÉFIS DU JOUR</h2>${tirelire.defis().map((d) => `<div class="${d.fini ? 'fini' : ''}"><span>${d.texte}</span><i><u style="width:${(d.fait / d.n) * 100}%"></u></i><small>${d.fini ? 'FAIT !' : `${d.fait.toLocaleString('fr-FR')} / ${d.n.toLocaleString('fr-FR')}`}</small>${cout(d.prix)}</div>`).join('')}</div></div>`;
    } else if (r === 'skins') {
      const o = HEROS[e.essai.h], n = e.essai.n, s = tenueDe(o.id, n), v = s && NIVEAUX_SKIN[s.niveau];
      return page('BOUTIQUE', va('menu'), onglets, `<div class="rayon"><div class="defile grilletetes">${HEROS.map((x, i) => `<button data-essai="${i}|0" class="nu" aria-label="${x.n}">${face(i, 92, 88, i === e.essai.h ? 'border-color:#ffd21f;outline-color:#ffd21f' : 'filter:brightness(.72)')}</button>`).join('')}</div><div class="centre"></div>
      <div class="essai">${L(s ? s.n : o.n, 0, 38, '', -2)}<div style="display:flex;gap:20px;margin:26px 0 30px">${s ? `<div class="eti" style="font-size:24px;background:${v.c}">${v.nom}</div>${s.aura ? L('AVEC AURA', 0, 24, '', 1) : ''}` : L("TENUE D'ORIGINE", 0, 24, '', -2)}</div><div class="tenues">${[0, 1, 2, 3].map((i) => tuileSkin(o.id, i, i === n, `data-essai="${e.essai.h}|${i}"`)).join('')}</div><div style="margin-top:74px">${bouton('skin', `${o.id}:${n - 1}`, s ? tirelire.prix(s) : 0, tirelire.tenue(o.id) === n).replace(/font-size:\d+px/, 'font-size:38px')}</div><p style="margin-top:28px;opacity:.8">Un skin change le look, jamais la force.</p></div></div>`).replace('<div class="page">', `${aplat('polygon(36% 0,64% 0,52% 100%,24% 100%)', s?.ton ?? o.c)}${heros(o.id, n, 540, 580, 'left:calc(44% - 270px);bottom:0')}<div class="page">`);
    } else {
      const trace = r === 'trainee'; dedans = `<div class="defile objets">${(trace ? TRAINEES : EFFETS_KO).map((o) => `<div class="objet ${r}"><div class="T">${trace ? `<div class="filet"><canvas data-trainee="${o.id}"></canvas><span>${vignette(HEROS[e.hero].id, tirelire.tenue(HEROS[e.hero].id))}</span></div>` : `<div class="eclats">${Array.from({ length: 16 }, (_, i) => `<i style="background:${o.c[i % o.c.length]};--a:${i * 22.5}deg;--i:${i % 4}"></i>`).join('')}<b>${L(o.mot, 0, 34, 'jaune', -5)}</b></div>`}</div><div class="nom">${o.n}</div>${bouton(r, o.id, o.prix, tirelire.equipe(r) === o.id).replace(/font-size:\d+px/, 'font-size:32px')}</div>`).join('')}</div>`;
    }
    return page('BOUTIQUE', va('menu'), onglets, dedans);
  },

  rangs: ({ bilan: b }) => { const r = rangDe(b.points); return page('LES RANGS', va('menu'), L(`${b.parties} PARTIE${b.parties > 1 ? 'S' : ''}, ${b.victoires} VICTOIRE${b.victoires > 1 ? 'S' : ''}`, 0, 28, '', 2), `<div class="defile"><div class="echelle">${RANGS.map((x, i) => `<div class="${i === r.i ? 'ici' : i > r.i ? 'loin' : ''}">${ecusson(i, i === r.i ? r.niveau : i === RANGS.length - 1 ? 0 : 3, 210)}<div class="titre">${x.nom}</div>${i === r.i ? L('TU ES ICI', 0, 22, 'jaune', -3) : ''}</div>`).join('')}</div>
    <div class="regles"><div><p>Chaque partie te fait gagner ou perdre des points selon ta place, avec 3 points de plus par K.-O. (8 au maximum). Dans les 12 premiers, tu ne perds jamais rien.</p><p>${NIVEAU} points font monter d'un niveau, et 3 niveaux font un rang. Seul le mode Classique compte. Un rang atteint est gagné pour toujours. Chaque victoire d'affilée ajoute 10 points de plus, jusqu'à 50. Les bots durs rapportent 40 % de plus, les faciles 40 % de moins. Quitter une partie en cours compte comme un K.-O.</p></div><div class="rang">${rang(b.points)}</div></div></div>`, r.c); },

  chargement: (e) => {
    const { mode, map } = e.partie, l = e.noms, n = l.length, col = n > 7 ? Math.ceil(n / 2) : n, EQUIPES = ['#ffd21f', '#ff4d6d', '#39a9ff', '#2ee6a0', '#c07bff', '#ff8a2a'], large = n > 7 ? 92 : n > 1 ? 130 : 210;
    return `<img class="fond" alt="" src="images/maps/${map.id}.webp" style="filter:brightness(.4)"><div class="page attente"><header><div class="entre">${L(map.nom, 0, 56, 'heros', -3)}</div>${L(e.tournoi ? `${mode.nom} : MANCHE ${e.tournoi.manche}` : mode.monde ? mode.court.toUpperCase() : mode.nom, 0, 27, '', -2)}<div class="bout"><img src="images/banniere/logo-zbam.svg" alt="" style="width:170px"></div></header>
    <div class="joueurs" style="grid-template-columns:repeat(${col},${large + 8}px)">${l.map((x, i) => { const c = mode.equipe ? EQUIPES[x.equipe] : i ? '' : '#ffd21f'; return `<div>${tete(x, large, large, c ? `border-color:${c}` : '')}<span style="${i ? '' : 'color:#ffd21f'}">${sur(x.nom)}</span></div>`; }).join('')}</div>
    <div><p>${e.astuce}</p><div id="charge">${barre(0, 24, '#ffd21f', 1000, 38)}</div></div></div>`;
  },

  choix: (e) => `<div class="page cartes3"><div class="entre">${L(typeof e.dore === 'string' ? e.dore : e.dore ? 'COFFRE DORÉ' : 'CHOISIS TA CARTE', 0, 50, 'jaune')}</div>${offre(e, 0.86)}</div>`,
  manche: (e) => { const t = e.tournoi, n = t.manche; return `<div class="page cartes3"><header><div class="entre">${L(`MANCHE ${n} GAGNÉE !`, 0, 46, 'jaune', -3)}</div>${t.nouveau && n > 1 ? L('RECORD !', 0, 28, 'rouge', -3) : ''}<div class="bout">${L(`${t.kos} K.-O.`, 0, 28, '', 2)}${L("M'ARRÊTER LÀ", va('menu'), 28, '', -1)}</div></header>${offre(e, 0.86)}</div>`; },

  pause: (e) => { const o = HEROS[e.hero]; return `<div class="a" style="left:0;top:0;bottom:0;width:660px">${pan('polygon(0 0,100% 0,72% 100%,0 100%)')}</div>${heros(o.id, tirelire.tenue(o.id), 600, 640, 'right:120px;bottom:0')}<div class="page accueil"><div class="entre">${L('PAUSE', 0, 78, 'jaune', -3)}</div><div class="colonne">${L('REPRENDRE', 'data-reprendre', 58, '', -3)}${L('RÉGLAGES', va('reglages'), 46, '', 1.5)}${L('QUITTER', va('menu'), 46, '', -1.5)}</div></div>`; },

  killcam: (e) => VUES.killcam(e),
  ko: (e) => `${affiche(e.res.par ?? e.joueur, e.res.par ? 'perdu' : 'perdu seul')}${`<div class="tard">${pan('polygon(0 0,40% 0,24% 100%,0 100%)')}</div>`}${fin(e, `${L('K.-O. !', 0, 96, 'rouge', -4)}<div>${L(e.res.par ? 'PAR ' + sur(e.res.par.nom.toUpperCase()) : 'TOMBÉ TOUT SEUL', 0, 34, '', -3)}</div>${e.res.perdue > 1 ? L(`SÉRIE DE ${e.res.perdue} TERMINÉE`, 0, 24, '', -2) : ''}
    <div class="chiffres">${stats([e.res.manche ? ['Manche', e.res.manche] : e.res.mode.boss ? ['Boss battus', `${e.res.boss} sur 3`] : ['Ta place', place(e.res.place, e.res.total)], ['K.-O.', e.res.kos], e.res.manche ? ['Record', `${e.bilan.infini ?? 0} gagnée${(e.bilan.infini ?? 0) > 1 ? 's' : ''}`] : ['Dégâts', e.res.degats]])}</div>`)}`,
  victoire: (e) => `${affiche(e.joueur, 'gagne')}<div class="tard">${pan('polygon(0 0,40% 0,24% 100%,0 100%)')}</div>${fin(e, `${L(e.res.mode.boss ? '3 BOSS' : e.res.mode.equipe ? 'VICTOIRE' : 'DERNIER', 0, 62, '', -4)}${L(e.res.mode.boss ? 'K.-O. !' : e.res.mode.equipe ? "D'ÉQUIPE !" : 'DEBOUT !', 0, 62, 'jaune', -4)}<div style="display:flex;gap:30px">${L(e.res.mode.boss ? 'CHASSE RÉUSSIE' : place(1, e.res.total).toUpperCase(), 0, 32, 'rouge', -3)}${e.res.serie > 1 ? serie(e.res.serie, 30) : ''}</div>
    <div class="chiffres">${stats([['K.-O.', e.res.kos], ['Dégâts', e.res.degats], ['Durée', duree(e.res.duree)]])}</div>`)}`,

  cartes: () => page('LES CARTES', va('menu'), '', `<div class="defile galerietel">${CARTES.map((c, i) => carte(c, 0, [-1.5, 1, -1, 1.5][i % 4], 0.56)).join('')}</div>`),

  reglages: (e) => page('RÉGLAGES', va(e.avant), '', `<div class="defile regles2">${LIGNES.map(([k, n]) => {
    const v = e.options[k], b = (d, t) => `<button data-regle="${k}|${d}" aria-label="${n}, ${t}" class="T petit"><span>${d > 0 ? '+' : '-'}</span></button>`;
    return `<div><span>${n}</span>${k === 'plein' ? L(document.fullscreenElement ? 'OUI' : 'NON', 'data-plein', 32, document.fullscreenElement ? 'jaune' : '', -1) : k === 'niveau' ? L(NIVEAUX[v].nom, 'data-bascule="niveau"', 32, 'jaune', -1) : typeof v === 'number' ? `${b(-1, 'moins')}${barre(v, 10, '#ffd21f', 190, 36)}${b(1, 'plus')}` : L(k === 'beau' ? (v ? 'BEAUX' : 'LÉGERS') : v ? 'OUI' : 'NON', `data-bascule="${k}"`, 32, v ? 'jaune' : '', -1)}</div>`;
  }).join('')}<p>${e.options.tir === false ? 'Tu tapes toi-même : garde le doigt sur le gros bouton, et glisse pour viser.' : 'Ton héros tape tout seul l\'ennemi le plus proche. Tu peux aussi glisser le gros bouton pour viser.'} Les graphismes beaux demandent un téléphone récent.</p></div>`),

  grandecarte: (e) => VUES.grandecarte(e),
  finarchipel: (e) => (e.finale.phase === 'bilan' ? ecranFinArchipelTel(e, { L, stats, pan }) : `<div class="ancien">${VUES.finarchipel(e)}</div>`),
  mescartes: (e) => {
    const f = e.joueur, n = {}; for (const c of f.cartes) n[c] = (n[c] ?? 0) + 1; const l = Object.entries(n).sort((a, b) => parId[b[0]].rarete - parId[a[0]].rarete);
    return `<div class="page"><header><button class="eti revenir" data-reprendre aria-label="Reprendre"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M26 5v30L7 20z" fill="currentColor"/></svg></button><div class="entre">${L('MES CARTES', 0, 44, 'jaune', -3)}</div><div class="bout">${L('REPRENDRE', 'data-reprendre', 36, '', -2)}</div></header><div class="deux"><div class="defile galerietel">${l.length ? l.map(([id, k], i) => `<div class="pile">${carte(parId[id], 0, [-1.5, 1, -1, 1.5][i % 4], 0.56)}${k > 1 ? L('x' + k, 0, 32, 'jaune', 6) : ''}</div>`).join('') : '<p>Tu n\'as pas encore de carte. Casse des coffres pour en gagner !</p>'}</div><div class="defile effets">${totaux(f).map(([t, v]) => `<div><span>${t}</span><b>${v}</b></div>`).join('')}</div></div></div>`;
  },
};
VUES_TEL.touches = VUES_TEL.reglages;
