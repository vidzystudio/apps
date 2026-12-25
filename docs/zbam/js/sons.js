// Tout ce qu'on entend : les bruitages choisis par Yanis (studios TibaSFX et GameChestAudio, sur Envato), plus les deux musiques.
// Les fichiers audio arrivent en arrière-plan : le jeu démarre sans les attendre.
const paquets = import('./sons-bruitages.js').catch(() => null), disques = import('./sons-musiques.js').catch(() => null);
const niveaux = { effets: 0.8, musique: 0.5 }, tampons = {}, enCours = {}, derniers = {}, dernier = {};
let ctx, effets, musique, voile, ambiance = null, morceaux = null, lecteur = null, voix = 0;

// Volume, écart minimal entre deux lectures et nombre de voix en même temps. Sans ligne ici : 1, 0.04 s et 4 voix.
const MIX = {
  coup: [1, 0.035, 5], lourd: [1, 0.06, 3], vent: [0.6, 0.06, 3], dash: [0.6, 0.05, 3], lame: [0.7, 0.05, 3], onde: [0.95, 0.07, 3], tir: [0.6, 0.05, 4], gland: [0.7, 0.05, 3], fleche: [0.7, 0.05, 3], neige: [0.7, 0.06, 3],
  glace: [0.7, 0.1, 2], feu: [0.7, 0.06, 3], magie: [0.75, 0.08, 2], foudre: [0.6, 0.06, 3], fantome: [0.65, 0.08, 3], bulle: [0.7, 0.05, 3], eau: [0.7, 0.07, 3], bois: [0.85, 0.05, 3], tape: [0.7, 0.05, 2], pose: [0.6, 0.06, 3],
  eboule: [0.55, 0.28, 2], chute: [0.55, 0.5, 1], ko: [0.8, 0.25, 2], reste: [0.9, 0.5, 1], alarme: [0.8, 1, 1], pret: [0.7, 0.05, 3], clic: [0.8, 0.03, 2], ramasse: [0.8, 0.05, 2],
};
// Les sons qui jouent une note gardent leur hauteur ; les autres varient à peine à chaque fois.
const JUSTES = new Set(['victoire', 'defaite', 'alarme', 'pret', 'ulti', 'coffre', 'potion', 'ko', 'reste']);

const octets = (b) => { const s = atob(b), t = new Uint8Array(s.length); for (let i = 0; i < t.length; i++) t[i] = s.charCodeAt(i); return t.buffer; };
async function charger() {
  const p = await paquets; if (p) await Promise.all(Object.entries(p.BRUITAGES).map(async ([nom, l]) => { tampons[nom] = (await Promise.all(l.map((b) => ctx.decodeAudioData(octets(b)).catch(() => null)))).filter(Boolean); }));
  const m = await disques; if (!m) return; morceaux = {};
  for (const [nom, x] of Object.entries(m.MUSIQUES)) { try { morceaux[nom] = { ...x, d: null, son: await ctx.decodeAudioData(octets(x.d)) }; } catch { continue; } if (nom === ambiance) lancer(); }
}

/** v : volume de 0 à 1. pan : de -1 (gauche) à 1 (droite). n : version précise, sinon au hasard sans répéter la dernière. */
function jouer(nom, v = 1, pan = 0, n = -1) {
  const l = tampons[nom]; if (!l?.length || ctx.state !== 'running' || v < 0.03 || !niveaux.effets) return; const [volume, ecart, max] = MIX[nom] ?? [1, 0.04, 4], t = ctx.currentTime;
  if (t - (dernier[nom] ?? -9) < ecart || (enCours[nom] ?? 0) >= max || (voix > 22 && v < 0.5)) return; dernier[nom] = t;
  if (n < 0) { n = Math.floor(Math.random() * l.length); if (l.length > 1 && n === derniers[nom]) n = (n + 1) % l.length; } derniers[nom] = n;
  const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = l[Math.min(n, l.length - 1)]; if (!JUSTES.has(nom)) s.playbackRate.value = 0.98 + Math.random() * 0.04;
  g.gain.value = volume * v * (JUSTES.has(nom) ? 1 : 0.88 + Math.random() * 0.12); p.pan.value = Math.max(-0.7, Math.min(0.7, pan));
  // Au loin, les aigus disparaissent : on sent la bataille sans qu'elle prenne la tête.
  if (v < 0.6) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900 + v * 9000; s.connect(f).connect(g); } else s.connect(g);
  g.connect(p).connect(effets); voix++; enCours[nom] = (enCours[nom] ?? 0) + 1; s.onended = () => { voix--; enCours[nom]--; }; s.start();
}

function lancer() {
  if (lecteur?.nom === ambiance) return; const t = ctx.currentTime;
  if (lecteur) { lecteur.g.gain.setTargetAtTime(0, t, 0.25); lecteur.s.stop(t + 1.5); lecteur = null; }
  const m = morceaux?.[ambiance]; if (!m) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = m.son; s.loop = true; s.loopStart = m.debut; s.loopEnd = m.debut + m.duree;
  g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(1, t, 0.35); s.connect(g).connect(voile); s.start(t, m.debut); lecteur = { nom: ambiance, s, g };
}

export const sons = {
  /** À appeler depuis un clic ou une touche : les navigateurs bloquent le son avant. */
  demarrer() {
    try {
      if (!ctx) {
        ctx = new AudioContext(); const c = ctx.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 5; c.attack.value = 0.004; c.release.value = 0.16; c.connect(ctx.destination);
        effets = ctx.createGain(); effets.connect(c); musique = ctx.createGain(); musique.connect(c); voile = ctx.createBiquadFilter(); voile.type = 'lowpass'; voile.frequency.value = 18000; voile.connect(musique);
        this.regler(niveaux); charger(); document.addEventListener('visibilitychange', () => (document.hidden ? ctx.suspend() : ctx.resume()));
      }
      if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume(); // interrupted : un appel ou une autre appli sur iPhone
    } catch { ctx = null; }
  },
  regler(n) { Object.assign(niveaux, n); if (ctx) { effets.gain.value = niveaux.effets * 0.95; musique.gain.value = niveaux.musique * 0.62; } },
  /** nom : menu, combat ou null. etouffe : la musique passe derrière un mur, pendant une pause ou une célébration. */
  musique(nom, etouffe = false) { ambiance = nom; if (!ctx) return; voile.frequency.setTargetAtTime(etouffe ? 420 : 18000, ctx.currentTime, 0.12); lancer(); },
  pret(k) { if (ctx) if (k === 'ulti') jouer('ulti'); else jouer('pret', 1, 0, { dash: 0, a: 1, e: 2 }[k]); },
};
for (const nom of ['coup', 'lourd', 'vent', 'dash', 'lame', 'onde', 'tir', 'gland', 'fleche', 'neige', 'glace', 'feu', 'magie', 'foudre', 'fantome', 'bulle', 'eau', 'bois', 'tape', 'pose', 'eboule', 'chute', 'ko', 'coffre', 'carte', 'potion', 'alarme', 'victoire', 'defaite', 'clic', 'ramasse', 'reste'])
  sons[nom] = (v = 1, pan = 0) => { if (!['victoire', 'defaite', 'clic', 'carte'].includes(nom)) sons.temoin?.(nom, v, pan); if (ctx) jouer(nom, v, pan); };
