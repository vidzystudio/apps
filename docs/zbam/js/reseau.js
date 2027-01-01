// Relie les navigateurs entre eux. Un petit fichier PHP les met en contact grâce au code du salon, puis tout passe en direct, sans serveur de jeu.
// Deux canaux : « sur » n'oublie rien (sorts, K.-O., cartes), « vif » peut perdre un message (positions, envoyées sans arrêt).
const API = location.hostname === 'apps.vidzy.fr' ? 'https://comptes.vidzy.fr/zbam/salon.php' : 'api/salon.php';
const GLACE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] };
/** Une liaison neuve. Son certificat est préparé avant : sinon, certains navigateurs répondent parfois trop tôt et la connexion rate. */
let papiers = null;
const liaison = async () => { papiers ??= RTCPeerConnection.generateCertificate({ name: 'ECDSA', namedCurve: 'P-256' }).catch(() => null); const c = await papiers; return new RTCPeerConnection({ ...GLACE, ...(c && { certificates: [c] }) }); };
const pause = (t) => new Promise((r) => setTimeout(r, t));

async function demander(action, donnees = {}) {
  let d; try { const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Zbam': '1' }, body: JSON.stringify({ action, ...donnees }), signal: AbortSignal.timeout(10000) }); d = await r.json(); } catch { throw new Error('Pas de connexion au serveur. Réessaie.'); }
  if (d.erreur) throw Object.assign(new Error(d.erreur), { dit: true }); return d;
}
/** Attend que le navigateur ait trouvé ses adresses, sans y passer la journée. */
const adresses = (pc) => new Promise((r) => { const fin = () => { clearTimeout(t); r(pc.localDescription.sdp); }, t = setTimeout(fin, 2500); if (pc.iceGatheringState === 'complete') fin(); else pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && fin()); });

/** Un joueur à l'autre bout. recu(message), perdu() quand il n'est plus là. */
class Lien {
  constructor(pc) { Object.assign(this, { pc, canaux: {}, mort: false, recu: () => {}, perdu: () => {}, tCoupe: 0 }); pc.addEventListener('connectionstatechange', () => { clearTimeout(this.tCoupe); if (['failed', 'closed'].includes(pc.connectionState)) this.couper(); else if (pc.connectionState === 'disconnected') this.tCoupe = setTimeout(() => this.couper(), 7000); }); }
  brancher(c) { this.canaux[c.label] = c; c.onmessage = (e) => { if (typeof e.data !== 'string' || e.data.length > 200000) return; let m; try { m = JSON.parse(e.data); } catch { return; } if (m && typeof m === 'object') this.recu(m); }; c.onclose = () => this.couper(); }
  ouvert() { const l = ['sur', 'vif'].map((n) => this.canaux[n]); return new Promise((oui) => { const voir = () => l.every((c) => c.readyState === 'open') && oui(); for (const c of l) c.addEventListener('open', voir); voir(); }); }
  envoyer(m, vif = false) { const c = this.canaux[vif ? 'vif' : 'sur']; if (c?.readyState !== 'open' || (vif && c.bufferedAmount > 60000)) return; try { c.send(typeof m === 'string' ? m : JSON.stringify(m)); } catch { /* le canal vient de se fermer */ } }
  couper() { if (this.mort) return; this.mort = true; clearTimeout(this.tCoupe); this.pc.close(); this.perdu(); }
}

/** Ouvre un salon. arrive(lien) pour chaque joueur qui se connecte. */
export async function ouvrirSalon(arrive) {
  let { code, cle } = await demander('creer'), ouvert = true;
  const accueillir = async ({ id, offre }) => {
    const pc = await liaison(), lien = new Lien(pc), deux = new Promise((r) => pc.addEventListener('datachannel', (e) => { lien.brancher(e.channel); if (lien.canaux.sur && lien.canaux.vif) r(); }));
    await pc.setRemoteDescription({ type: 'offer', sdp: offre }); await pc.setLocalDescription(await pc.createAnswer()); await demander('repondre', { code, cle, id, reponse: await adresses(pc) });
    const ok = await Promise.race([deux.then(() => lien.ouvert()).then(() => true), pause(25000)]); if (!ok || !ouvert) return lien.couper(); arrive(lien);
  };
  const salon = { code, calme: false, fermer() { if (!ouvert) return; ouvert = false; demander('fermer', { code, cle }).catch(() => {}); } };
  (async () => { while (ouvert) { try { for (const a of (await demander('ecouter', { code, cle })).appels) accueillir(a).catch((e) => console.warn(e)); } catch (e) { if (e.dit) { ouvert = false; salon.perdu?.(); } } await pause(salon.calme ? 5000 : 1200); } })();
  return salon;
}

/** Rejoint un salon avec son code. Si la première tentative se perd en route, on en fait une deuxième. */
export const rejoindreSalon = (code) => essayer(code).catch((e) => { if (e.dit) throw e; return essayer(code); });
async function essayer(code) {
  const pc = await liaison(), lien = new Lien(pc); lien.brancher(pc.createDataChannel('sur')); lien.brancher(pc.createDataChannel('vif', { ordered: false, maxRetransmits: 0 }));
  try {
    await pc.setLocalDescription(await pc.createOffer()); const { id, cle } = await demander('appeler', { code, offre: await adresses(pc) }); let reponse = null;
    for (let n = 0; n < 16 && !reponse; n++) { await pause(700); ({ reponse } = await demander('attendre', { id, cle })); } if (!reponse) throw new Error('Ton pote ne répond pas. Il a peut-être fermé le jeu.');
    await pc.setRemoteDescription({ type: 'answer', sdp: reponse }); if (!await Promise.race([lien.ouvert().then(() => true), pause(12000)])) throw new Error('Vos deux réseaux refusent de se parler. Essayez avec un autre Wi-Fi ou un partage de connexion.');
    return lien;
  } catch (e) { lien.couper(); throw e; }
}
