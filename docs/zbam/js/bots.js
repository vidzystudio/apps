// Le cerveau des bots : fuir le sol qui tombe, se battre, ramasser du butin, se balader.
import { SORTS } from './sorts.js';
import { TREVE } from './reglages.js';

const alea = (a, b) => a + Math.random() * (b - a);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export class Cerveau {
  constructor() {
    Object.assign(this, { t: Math.random() * 0.4, mode: 'balade', cible: null, but: null, etape: null, pour: null, recalcul: 0, sens: Math.random() < 0.5 ? 1 : -1, erreur: 0, courage: alea(0.12, 0.32), pause: 0, detour: { x: 0, z: 0 }, tBloque: 0, ancien: { x: 0, z: 0 }, vue: 0 });
  }

  /** Remplit f.entree, comme le clavier et la souris le font pour le joueur. */
  agir(j, f, dt) {
    if ((this.t -= dt) <= 0) { this.t = j.niveau.reaction * alea(0.7, 1.3); this.penser(j, f); }
    const e = f.entree, c = this.cible; let vx = 0, vz = 0; e.dx = e.dz = 0; e.veut = null;
    if (this.mode === 'combat' && c?.vivant && !(c.invisible > 0)) {
      const dx = c.p.x - f.p.x, dz = c.p.z - f.p.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, ideal = f.hero.distance + (c.boss ? 1.6 : 0) + (f.boss ? 0.8 : 0), tourne = this.sens * (ideal > 4 ? 0.85 : 0.45);
      this.vue += dt;
      if (d > ideal + 1.2) { const v = this.vers(j, f, c.p); vx = v.x; vz = v.z; } else if (d < ideal - 1.2) { vx = -ux; vz = -uz; }
      vx -= uz * tourne; vz += ux * tourne;
      const avance = f.hero.proche ? 0 : (d / 28) * 0.7; // vise un peu devant une cible qui bouge
      f.point.x = c.p.x + c.v.x * avance; f.point.z = c.p.z + c.v.z * avance; e.angle = Math.atan2(f.point.x - f.p.x, f.point.z - f.p.z) + this.erreur;
      if (this.vue > j.niveau.reaction && c.mode === 'sol' && !c.invul) this.attaquer(j, f, d);
    } else if (this.but) {
      const v = this.vers(j, f, this.but), d = dist(f.p, this.but); vx = v.x; vz = v.z; e.angle = Math.atan2(vx, vz);
      if (this.mode !== 'zone' && d < 1.1) { vx = vz = 0; if (this.mode === 'balade') this.but = null; }
      if (this.mode === 'caisse' && d < Math.min(4.5, f.hero.distance + 1)) { f.point.x = this.but.x; f.point.z = this.but.z; e.angle = Math.atan2(this.but.x - f.p.x, this.but.z - f.p.z); e.veut = 'direct'; if (f.hero.distance > 4) vx = vz = 0; else if (d < 2.6) vx = vz = 0; }
    }
    // Sortir des cercles d'attaque, sans toujours réagir à temps
    for (const z of j.dangers) {
      if (z.par === f || (z.par && j.allies(f, z.par)) || f.boss || Math.hypot(z.x - f.p.x, z.z - f.p.z) > z.r + 0.5) continue;
      if (!z.vu.has(f)) z.vu.set(f, Math.random() < 0.75 - j.niveau.erreur); if (!z.vu.get(f)) continue;
      const a = Math.atan2(f.p.x - z.x, f.p.z - z.z); vx = Math.sin(a); vz = Math.cos(a); if (f.dashs > 0 && Math.random() < dt * 3) e.veut = 'dash';
    }
    if (this.pause > 0) { this.pause -= dt; vx = this.detour.x; vz = this.detour.z; }
    const l = Math.hypot(vx, vz); if (l < 0.05) return; vx /= l; vz /= l;
    // Ne jamais marcher vers le vide : on essaie des directions voisines
    for (const k of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4]) {
      const x = vx * Math.cos(k) - vz * Math.sin(k), z = vx * Math.sin(k) + vz * Math.cos(k);
      if (j.terrain.solide(f.p.x + x * 1.5, f.p.z + z * 1.5)) { e.dx = x; e.dz = z; break; }
    }
    const dash = f.sorts.dash, portee = dash.vitesse * dash.duree + 1; if ((e.veut === 'dash' || e.bond) && !j.terrain.sur(f.p.x + e.dx * portee, f.p.z + e.dz * portee, 0.5)) { if (e.veut === 'dash') e.veut = null; e.bond = false; }
    if ((this.tBloque += dt) > 0.7) {
      if (dist(f.p, this.ancien) < 0.5) { const a = alea(0, 6.28); this.detour = { x: Math.sin(a), z: Math.cos(a) }; this.pause = 0.45; this.sens *= -1; }
      this.ancien = { x: f.p.x, z: f.p.z }; this.tBloque = 0;
    }
  }

  vers(j, f, b) {
    if (!this.etape || this.recalcul <= 0 || this.pour !== b || dist(f.p, this.etape) < 1) { this.etape = j.terrain.libre(f.p, b) ? b : j.terrain.chemin(f.p, b); this.recalcul = 3; this.pour = b; }
    const dx = this.etape.x - f.p.x, dz = this.etape.z - f.p.z, l = Math.hypot(dx, dz) || 1; return { x: dx / l, z: dz / l };
  }

  penser(j, f) {
    this.recalcul--; this.erreur = (Math.random() - 0.5) * 2 * j.niveau.erreur * (f.hero.proche ? 1.6 : 1); if (Math.random() < 0.12) this.sens *= -1;
    const part = f.vie / f.vieMax, ici = j.terrain.caseEn(f.p.x, f.p.z), z = j.zone;
    if (part < 0.5 && f.potion <= 0) f.boire();
    if (ici && (ici.etat === 'alerte' || (ici.condamnee && z.temps < 13 + (Math.hypot(f.p.x - z.x, f.p.z - z.z) - z.r) / 6))) { if (this.mode !== 'zone' || !this.but || j.terrain.caseEn(this.but.x, this.but.z)?.etat !== 'sol') this.but = j.refuge(f.p); this.mode = 'zone'; this.cible = null; return; }

    let mieux = null, note = 1e9;
    for (const o of j.combattants) {
      if (j.allies(f, o)) continue; if (f.boss || o.boss) { if (!o.vivant || o === f || o.mode !== 'sol' || o.invisible > 0) continue; const n = dist(f.p, o.p) * 0.5 - (o === this.cible ? 4 : 0) + (o.humain && j.niveau.surJoueur < 2 ? 6 : 0); if (n < note) { note = n; mieux = o; } continue; }
      if (o === f || !o.vivant || o.mode !== 'sol' || o.invisible > 0 || (o.humain && j.t < TREVE * j.mode.tempo && f.agresseur !== o)) continue; const d = dist(f.p, o.p); if (d > (j.t < 45 * j.mode.tempo && f.agresseur !== o ? 6 : 14.5)) continue; // au début, tout le monde préfère le butin
      let n = d + (o.vie / o.vieMax) * 5 - (o === this.cible ? 3 : 0);
      if (o.humain && !j.mode.duel && o !== this.cible && j.viseurs(o) >= (j.t < 110 ? 1 : j.niveau.surJoueur + (j.vivants < 8 ? 1 : 0))) n += 60;
      if (n < note) { note = n; mieux = o; }
    }
    if (note > 50) mieux = null;
    if (mieux && !f.boss && part < this.courage && mieux.vie >= f.vie) { // Fuite
      const a = Math.atan2(f.p.x - mieux.p.x, f.p.z - mieux.p.z) + alea(-0.7, 0.7), b = { x: f.p.x + Math.sin(a) * 8, z: f.p.z + Math.cos(a) * 8 };
      this.cible = null; this.mode = 'fuite'; this.but = j.terrain.solide(b.x, b.z) ? b : j.refuge(f.p); if (dist(f.p, mieux.p) < 4 && f.dashs > 0) f.entree.bond = true; return;
    }
    const butin = this.butin(j, f);
    if (mieux && !(butin && dist(f.p, butin) < 5 && dist(f.p, mieux.p) > 8)) { if (this.cible !== mieux) { this.vue = 0; this.etape = null; } this.cible = mieux; this.mode = 'combat'; return; }
    this.cible = null; if (butin) { this.mode = ['caisse', 'coffre', 'dore'].includes(butin.type) ? 'caisse' : 'butin'; this.but = butin; return; }
    if (this.mode !== 'balade' || !this.but) { // Une balade vers un coin sûr, et de plus en plus souvent vers la bagarre
      const sures = j.terrain.cases.filter((c) => c.etat === 'sol' && !c.condamnee), proie = j.vivants < 7 && j.combattants.filter((o) => o !== f && o.vivant && !j.allies(f, o) && (!o.humain || j.viseurs(o) < j.niveau.surJoueur)).sort((a, b) => dist(a.p, f.p) - dist(b.p, f.p))[0];
      const chef = f.equipe !== null && !f.boss && j.combattants.find((o) => o.vivant && o !== f && j.allies(f, o)); // en équipe, on reste groupé
      if (chef && dist(chef.p, f.p) > 9 && j.terrain.solide(chef.p.x, chef.p.z)) { this.mode = 'balade'; this.but = { x: chef.p.x, z: chef.p.z }; return; }
      this.mode = 'balade'; this.but = proie && Math.random() < 0.6 ? { x: proie.p.x, z: proie.p.z } : sures[Math.floor(Math.random() * sures.length)] ?? null;
    }
  }

  butin(j, f) {
    let m = null, d0 = 34;
    if (f.boss) return null; for (const b of j.butins) {
      if (b.pris || b.type === 'piece' || (b.type in f.objets && f.objets[b.type] >= 3)) continue; const c = j.terrain.caseEn(b.x, b.z); if (!c || c.etat !== 'sol' || c.condamnee) continue;
      const d = dist(b, f.p) * (b.type === 'coffre' || b.type === 'dore' ? 0.7 : 1) + (b.type === 'caisse' ? 7 : 0); if (d < d0) { d0 = d; m = b; }
    }
    return m;
  }

  attaquer(j, f, d) {
    const s = SORTS[f.hero.id], e = f.entree;
    if (f.objets.bombe && d > 4 && d < 9 && Math.random() < 0.006) f.jeterBombe(j);
    for (const k of ['ulti', 'a', 'e']) if (f.recharge[k] <= 0 && s[k].ia(d) && Math.random() < (k === 'ulti' ? 0.02 : 0.035)) { e.veut = k; return; }
    if (s.direct.ia(d)) e.veut = 'direct';
    if (f.dashs > 0 && (f.hero.proche ? d > 4 && d < 8 : d < 3.5) && Math.random() < 0.015) e.veut = 'dash';
  }
}
