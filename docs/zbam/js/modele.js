// Fabrique le modèle d'un héros, dans sa tenue d'origine ou avec un skin.
import { Robot } from './robot.js';
import { Cactus } from './cactus.js';
import { Etoile } from './etoile.js';
import { Perso } from './persos.js';
import { Humain } from './humain.js';
import { SORTS } from './sorts.js';
import { forme, matiereHeros, vetir } from './toon.js';

const MODELES = { robot: Robot, cactus: Cactus, etoile: Etoile };

export function creerModele(id, skin = null) {
  return vetir(skin, () => {
    const m = id === 'renard' ? new Humain(id, SORTS[id]) : MODELES[id] ? new MODELES[id]() : new Perso(id);
    if (skin?.acc) m.corps.add(forme(id + '-accessoires', (P) => { P.teinte = null; for (const f of skin.acc) f(P); }));
    m.racine.traverse((o) => { if (o.isMesh && o.castShadow && !o.userData.peau) { o.material = matiereHeros; o.receiveShadow = false; if (o.userData.petit) o.castShadow = false; } }); // sans ombre portée sur eux-mêmes : couleurs franches, comme les illustrations
    return m;
  });
}
