// Le compte du joueur : la progression reste dans le navigateur, et part aussi sur le serveur quand on est connecté.
const CLES = ['zbam-tirelire', 'zbam-bilan', 'zbam-options', 'zbam-touches', 'zbam-choix', 'zbam-hero'], MARQUE = 'zbam-compte', INVITE = 'zbam-invite';
// Sur apps.vidzy.fr, le jeu et les comptes ne sont pas sur le même serveur
const API = location.hostname === 'apps.vidzy.fr' ? 'https://comptes.vidzy.fr/zbam/compte.php' : 'api/compte.php';
const lire = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' && !Array.isArray(v) ? v : null; } catch { return null; } };
const ecrire = (k, v) => { try { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch { /* stockage refusé */ } };
const local = () => Object.fromEntries(CLES.map((k) => [k, lire(k)]).filter(([, v]) => v)), poser = (s) => { for (const k of CLES) ecrire(k, s?.[k]); };

/** Réunit deux progressions : on ne perd jamais un achat ni un point. */
function fusionner(a, b) {
  const r = { ...b, ...a }, [ta, tb] = [a['zbam-tirelire'], b['zbam-tirelire']], [ba, bb] = [a['zbam-bilan'], b['zbam-bilan']], union = (k) => [...new Set([...(ta[k] ?? []), ...(tb[k] ?? [])])];
  if (ta && tb) { const recent = (tb.jour ?? 0) > (ta.jour ?? 0) ? tb : ta; r['zbam-tirelire'] = { ...ta, zblings: Math.max(ta.zblings ?? 0, tb.zblings ?? 0), skins: union('skins'), trainee: union('trainee'), ko: union('ko'), jour: recent.jour, defis: recent.defis, cadeau: Math.max(ta.cadeau ?? 0, tb.cadeau ?? 0) }; }
  if (ba && bb) { r['zbam-bilan'] = { ...ba }; for (const k of ['parties', 'victoires', 'points', 'record', 'infini']) r['zbam-bilan'][k] = Math.max(ba[k] ?? 0, bb[k] ?? 0); r['zbam-bilan'].place = Math.min(ba.place ?? 20, bb.place ?? 20); }
  return r;
}

async function demander(action, donnees = {}, options = {}) {
  let r, d; try { r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Zbam': '1' }, body: JSON.stringify({ action, ...donnees }), credentials: 'include', signal: options.keepalive ? undefined : AbortSignal.timeout(options.delai ?? 12000), ...(options.keepalive && { keepalive: true }) }); d = await r.json(); } catch { throw new Error('Pas de connexion au serveur. Réessaie.'); }
  if (d.conflit) throw Object.assign(new Error('Ta progression a changé ailleurs.'), { statut: 409, joueur: d.joueur });
  if (d.erreur) throw Object.assign(new Error(d.erreur), { statut: r.status }); return d;
}

let version = 0, envoye = '', enCours = false;
export const compte = {
  dispo: false, pseudo: '', depuis: 0, perdu: '', code: '',
  /** À appeler avant de charger le jeu : met en place la bonne progression. */
  async demarrer() {
    let d; try { d = await demander('etat', {}, { delai: 4000 }); } catch { return; } if (!d.pret) return; this.dispo = true; const marque = lire(MARQUE), j = d.joueur;
    if (!j) { this.perdu = marque?.pseudo ?? ''; return; } this.pseudo = j.pseudo; this.depuis = j.depuis; version = j.version; const serveur = j.sauvegarde ?? {};
    if (marque?.pseudo !== j.pseudo) { if (!marque) ecrire(INVITE, local()); poser(serveur); envoye = JSON.stringify(local()); } // première connexion ici : le compte remplace la partie d'invité, mise de côté
    else if (marque.version !== j.version) poser(fusionner(local(), serveur)); // on a joué ailleurs entre-temps
    ecrire(MARQUE, { pseudo: j.pseudo, version }); await this.sauver(false, true);
  },
  /** Envoie la progression si elle a changé. fin : la page se ferme. */
  async sauver(fin = false, debut = false) {
    if (!this.pseudo || enCours) return; const s = local(), t = JSON.stringify(s); if (t === envoye) return; enCours = true;
    try { const d = await demander('sauver', { version, sauvegarde: s }, { keepalive: fin }); version = d.version; envoye = t; ecrire(MARQUE, { pseudo: this.pseudo, version }); }
    catch (e) { if (e.statut === 409 && debut) { poser(fusionner(s, e.joueur.sauvegarde ?? {})); version = e.joueur.version; ecrire(MARQUE, { pseudo: this.pseudo, version }); } // le jeu n'est pas encore chargé : il partira de la bonne progression
      else if (e.statut === 409 && !fin) { poser(fusionner(s, e.joueur.sauvegarde ?? {})); ecrire(MARQUE, { pseudo: this.pseudo, version: e.joueur.version }); this.pseudo = ''; location.reload(); } else if (e.statut === 401) { this.perdu = this.pseudo; this.pseudo = ''; } } finally { enCours = false; }
  },
  async inscrire(pseudo, passe) { const d = await demander('inscrire', { pseudo, passe, sauvegarde: local() }); this.adopter(d); },
  async connecter(pseudo, passe) { await demander('connecter', { pseudo, passe }); location.reload(); },
  async secourir(pseudo, code, passe) { const d = await demander('secourir', { pseudo, code, passe }); this.code = d.code; this.suite = () => location.reload(); },
  adopter(d) { const j = d.joueur; this.pseudo = j.pseudo; this.depuis = j.depuis; this.perdu = ''; version = j.version; envoye = JSON.stringify(local()); this.code = d.code; this.suite = null; ecrire(MARQUE, { pseudo: j.pseudo, version }); },
  async deconnecter() { await this.sauver(); await demander('deconnecter'); this.oublier(); },
  async supprimer(passe) { await demander('supprimer', { passe }); this.oublier(); },
  /** Rend au navigateur la partie d'invité d'avant, ou une partie neuve. */
  oublier() { this.pseudo = ''; poser(lire(INVITE)); ecrire(INVITE, null); ecrire(MARQUE, null); location.reload(); },
};
addEventListener('pagehide', () => compte.sauver(true));
