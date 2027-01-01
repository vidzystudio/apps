# Les comptes de Zbam

Le dossier `zbam` est installé sur Hostinger, à l'adresse `comptes.vidzy.fr/zbam`. Le jeu, lui, est dans `docs/zbam`.

Ne jamais mettre ici de vrai mot de passe : `config.php` se remplit seulement sur Hostinger.

## Jouer entre potes

`zbam/salon.php` met en contact les navigateurs des joueurs grâce au code du salon (4 caractères). Ensuite, la partie passe directement d'un navigateur à l'autre (WebRTC) : aucun serveur de jeu. Les salons sont gardés quelques minutes dans `donnees/.ht-salons.sqlite`, puis effacés.

Côté jeu : `js/reseau.js` (connexion), `js/salon.js` (salon, manches, revanche), `js/ligne.js` (partie à plusieurs, l'ordinateur de celui qui invite décide), `js/ecrans-ligne.js` (écrans).
