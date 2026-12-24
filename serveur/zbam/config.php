<?php
// Facultatif : sans rien changer ici, les comptes sont gardés dans un fichier fermé, donnees/.
// Pour beaucoup de joueurs, mieux vaut MySQL. À remplir alors une seule fois, avec les infos de la base MySQL créée dans hPanel (Bases de données, puis Gestion).
return [
    'jeux' => ['https://apps.vidzy.fr'], // les autres adresses où le jeu est installé
    'base' => 'mysql:host=localhost;dbname=NOM_DE_LA_BASE;charset=utf8mb4',
    'utilisateur' => 'UTILISATEUR',
    'mot_de_passe' => 'MOT_DE_PASSE',
];
