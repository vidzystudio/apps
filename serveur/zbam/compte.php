<?php
// Les comptes de Zbam : inscription, connexion et sauvegarde de la progression.
// Aucune adresse mail n'est demandée. Un code de secours, montré une seule fois, permet de changer un mot de passe oublié.
declare(strict_types=1);

const COOKIE = 'zbam_session', DUREE_SESSION = 90 * 86400, TAILLE_MAX = 30000;

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function repondre(array $donnees, int $statut = 200): never { http_response_code($statut); echo json_encode($donnees, JSON_UNESCAPED_UNICODE); exit; }
function refuser(string $erreur, int $statut = 400): never { repondre(['erreur' => $erreur], $statut); }

set_exception_handler(function (Throwable $e): void { error_log('Zbam comptes : ' . $e->getMessage()); refuser('Le serveur a un souci. Réessaie dans un moment.', 500); });

// ---------- Base de données ----------
function base(): PDO {
    static $pdo = null; if ($pdo) return $pdo;
    $c = require getenv('ZBAM_CONFIG') ?: __DIR__ . '/config.php';
    // Tant que config.php n'est pas rempli, les comptes vont dans un simple fichier, fermé aux visiteurs
    if (str_contains($c['base'], 'NOM_DE_LA_BASE')) {
        $dossier = __DIR__ . '/donnees'; if (!is_dir($dossier)) mkdir($dossier, 0700, true); if (!is_file("$dossier/.htaccess")) file_put_contents("$dossier/.htaccess", "Require all denied\n");
        $c = ['base' => "sqlite:$dossier/.ht-comptes.sqlite", 'utilisateur' => null, 'mot_de_passe' => null];
    }
    $pdo = new PDO($c['base'], $c['utilisateur'], $c['mot_de_passe'], [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, PDO::ATTR_EMULATE_PREPARES => false]);
    $mysql = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql'; if (!$mysql) $pdo->exec('PRAGMA busy_timeout = 4000; PRAGMA journal_mode = WAL'); $id = $mysql ? 'INT UNSIGNED AUTO_INCREMENT PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT'; $fin = $mysql ? ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin' : '';
    $pdo->exec("CREATE TABLE IF NOT EXISTS zbam_joueurs (id $id, pseudo VARCHAR(40) NOT NULL, cle VARCHAR(60) NOT NULL UNIQUE, passe VARCHAR(255) NOT NULL, secours CHAR(64) NOT NULL, sauvegarde MEDIUMTEXT, version INT NOT NULL DEFAULT 0, cree INT NOT NULL, vu INT NOT NULL)$fin");
    $pdo->exec("CREATE TABLE IF NOT EXISTS zbam_sessions (jeton CHAR(64) NOT NULL PRIMARY KEY, joueur INT NOT NULL, fin INT NOT NULL)$fin");
    $pdo->exec("CREATE TABLE IF NOT EXISTS zbam_essais (id $id, cle CHAR(64) NOT NULL, t INT NOT NULL)$fin");
    return $pdo;
}
function requete(string $sql, array $valeurs = []): PDOStatement { $r = base()->prepare($sql); $r->execute($valeurs); return $r; }

// ---------- Limite d'essais ----------
/** L'adresse du visiteur n'est jamais gardée en clair, et son empreinte disparaît au bout d'un jour. */
function empreinte(string $genre, string $qui): string { return hash('sha256', $genre . '|' . $qui . '|' . __DIR__); }
function limiter(string $genre, string $qui, int $max, int $duree): string {
    requete('DELETE FROM zbam_essais WHERE t < ?', [time() - 86400]); $cle = empreinte($genre, $qui);
    if ((int) requete('SELECT COUNT(*) FROM zbam_essais WHERE cle = ? AND t > ?', [$cle, time() - $duree])->fetchColumn() >= $max) refuser('Trop d\'essais. Attends quelques minutes.', 429);
    return $cle;
}
function compter(string ...$cles): void { foreach ($cles as $c) requete('INSERT INTO zbam_essais (cle, t) VALUES (?, ?)', [$c, time()]); }

// ---------- Vérifications ----------
function texte(array $d, string $nom, int $max): string { $v = $d[$nom] ?? ''; if (!is_string($v) || strlen($v) > $max || !mb_check_encoding($v, 'UTF-8')) refuser('Il y a un souci dans ce que tu as écrit.'); return $v; }
function pseudo(array $d): string {
    $p = trim(preg_replace('/\s+/u', ' ', texte($d, 'pseudo', 200)));
    if (!preg_match('/^[\p{Latin}0-9 _-]{3,14}$/u', $p)) refuser('Le pseudo fait 3 à 14 caractères : lettres, chiffres, espace ou tiret.');
    return $p;
}
/** Deux pseudos qui se ressemblent trop (accents, majuscules, espaces) sont le même. */
function cle(string $pseudo): string {
    $s = mb_strtolower($pseudo, 'UTF-8'); $s = strtr($s, ['à' => 'a', 'â' => 'a', 'ä' => 'a', 'á' => 'a', 'ã' => 'a', 'å' => 'a', 'ç' => 'c', 'é' => 'e', 'è' => 'e', 'ê' => 'e', 'ë' => 'e', 'î' => 'i', 'ï' => 'i', 'í' => 'i', 'ì' => 'i', 'ñ' => 'n', 'ô' => 'o', 'ö' => 'o', 'ó' => 'o', 'ò' => 'o', 'õ' => 'o', 'ù' => 'u', 'û' => 'u', 'ü' => 'u', 'ú' => 'u', 'ÿ' => 'y', 'œ' => 'oe', 'æ' => 'ae']);
    $s = preg_replace('/[ _-]+/', '', $s); if ($s === '') refuser('Il faut au moins une lettre dans le pseudo.'); return $s;
}
function passe(array $d, string $nom = 'passe', string $pseudo = ''): string {
    $m = texte($d, $nom, 72); if (mb_strlen($m) < 8) refuser('Le mot de passe fait au moins 8 caractères.');
    if (count(array_unique(mb_str_split($m))) < 4 || ($pseudo !== '' && mb_strtolower($m) === mb_strtolower($pseudo)) || in_array(mb_strtolower($m), ['12345678', '123456789', '1234567890', 'azertyuiop', 'motdepasse', 'password', 'password1', 'qwertyuiop'], true)) refuser('Ce mot de passe est trop facile à deviner.');
    return $m;
}
function sauvegarde(): string {
    $s = json_decode($GLOBALS['corps'], false)->sauvegarde ?? null; if (!is_object($s)) refuser('Sauvegarde illisible.'); $s = (array) $s; // en objets, pour qu'un {} vide ne devienne pas une liste
    $propre = array_intersect_key($s, array_flip(['zbam-tirelire', 'zbam-bilan', 'zbam-options', 'zbam-touches', 'zbam-choix', 'zbam-hero'])); foreach ($propre as $v) if (!is_object($v)) refuser('Sauvegarde illisible.');
    $json = json_encode((object) $propre, JSON_UNESCAPED_UNICODE); if ($json === false || strlen($json) > TAILLE_MAX) refuser('Sauvegarde trop grosse.'); return $json;
}
function nouveauCode(): string { $l = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; $c = ''; for ($i = 0; $i < 16; $i++) $c .= ($i && $i % 4 === 0 ? '-' : '') . $l[random_int(0, strlen($l) - 1)]; return $c; }
function empreinteCode(string $code): string { return hash('sha256', preg_replace('/[^A-Z0-9]/', '', strtoupper($code))); }

// ---------- Sessions ----------
function poser(string $jeton, int $fin): void { setcookie(COOKIE, $jeton, ['expires' => $fin, 'path' => rtrim(dirname($_SERVER['SCRIPT_NAME']), '/') . '/', 'httponly' => true, 'samesite' => 'Lax', 'secure' => ($_SERVER['HTTPS'] ?? '') === 'on' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https']); }
function ouvrir(int $joueur): void {
    $jeton = bin2hex(random_bytes(32)); $fin = time() + DUREE_SESSION; requete('DELETE FROM zbam_sessions WHERE fin < ?', [time()]);
    requete('INSERT INTO zbam_sessions (jeton, joueur, fin) VALUES (?, ?, ?)', [hash('sha256', $jeton), $joueur, $fin]); poser($jeton, $fin);
}
function joueur(): ?array {
    $j = $_COOKIE[COOKIE] ?? ''; if (!is_string($j) || !preg_match('/^[0-9a-f]{64}$/', $j)) return null;
    return requete('SELECT j.* FROM zbam_sessions s JOIN zbam_joueurs j ON j.id = s.joueur WHERE s.jeton = ? AND s.fin > ?', [hash('sha256', $j), time()])->fetch() ?: null;
}
function connecte(): array { return joueur() ?? refuser('Reconnecte-toi.', 401); }
function profil(array $j): array { return ['pseudo' => $j['pseudo'], 'version' => (int) $j['version'], 'sauvegarde' => $j['sauvegarde'] ? json_decode($j['sauvegarde']) : null, 'depuis' => (int) $j['cree']]; }

// ---------- Demandes ----------
// Seul le jeu peut appeler : une autre page web ne peut ni poser cet en-tête ni se faire passer pour ce site.
// Le jeu peut être sur une autre adresse du même site : elle doit alors être dans la liste de config.php.
$origine = $_SERVER['HTTP_ORIGIN'] ?? ''; $amie = in_array($origine, (require __DIR__ . '/config.php')['jeux'] ?? [], true); header('Vary: Origin');
if ($amie) {
    header("Access-Control-Allow-Origin: $origine"); header('Access-Control-Allow-Credentials: true');
    if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { header('Access-Control-Allow-Methods: POST'); header('Access-Control-Allow-Headers: Content-Type, X-Zbam'); header('Access-Control-Max-Age: 86400'); http_response_code(204); exit; }
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || ($_SERVER['HTTP_X_ZBAM'] ?? '') !== '1') refuser('Demande refusée.', 403);
if ($origine !== '' && !$amie && parse_url($origine, PHP_URL_HOST) !== explode(':', $_SERVER['HTTP_HOST'] ?? '')[0]) refuser('Demande refusée.', 403);
$corps = file_get_contents('php://input', false, null, 0, TAILLE_MAX * 2); $d = json_decode($corps ?: '', true); if (!is_array($d)) refuser('Demande illisible.');
$ip = $_SERVER['REMOTE_ADDR'] ?? '';

switch ($d['action'] ?? '') {
    case 'etat': $j = joueur(); repondre(['pret' => true, 'joueur' => $j ? profil($j) : null]);

    case 'inscrire':
        $essai = limiter('inscrire', $ip, 6, 3600); $p = pseudo($d); $cle = cle($p); $m = passe($d, 'passe', $p); $s = sauvegarde(); $code = nouveauCode();
        if (requete('SELECT 1 FROM zbam_joueurs WHERE cle = ?', [$cle])->fetch()) refuser('Ce pseudo est déjà pris.', 409);
        try { requete('INSERT INTO zbam_joueurs (pseudo, cle, passe, secours, sauvegarde, version, cree, vu) VALUES (?, ?, ?, ?, ?, 1, ?, ?)', [$p, $cle, password_hash($m, PASSWORD_DEFAULT), empreinteCode($code), $s, time(), time()]); }
        catch (PDOException $e) { if (str_starts_with((string) $e->getCode(), '23')) refuser('Ce pseudo est déjà pris.', 409); throw $e; }
        compter($essai); $j = requete('SELECT * FROM zbam_joueurs WHERE cle = ?', [$cle])->fetch(); ouvrir((int) $j['id']); repondre(['joueur' => profil($j), 'code' => $code]);

    case 'connecter':
        $cle = cle(texte($d, 'pseudo', 200)); $m = texte($d, 'passe', 200); $a = limiter('connecter', $ip . '|' . $cle, 8, 900); $b = limiter('connecter-ip', $ip, 40, 900); $c = limiter('connecter-pseudo', $cle, 40, 3600);
        $j = requete('SELECT * FROM zbam_joueurs WHERE cle = ?', [$cle])->fetch();
        // On vérifie toujours un mot de passe, même si le pseudo n'existe pas, pour que la réponse prenne le même temps
        $bon = password_verify($m, $j['passe'] ?? '$2y$10$BmncuRy9NU0RKQSrL9FwG.qOtkjjMsQZaHPoDMX1ARLroAymk6XuS'); if (!$j || !$bon) { compter($a, $b, $c); refuser('Pseudo ou mot de passe incorrect.', 401); }
        requete('UPDATE zbam_joueurs SET vu = ? WHERE id = ?', [time(), $j['id']]); ouvrir((int) $j['id']); repondre(['joueur' => profil($j)]);

    case 'secourir':
        $cle = cle(texte($d, 'pseudo', 200)); $a = limiter('secourir', $ip, 10, 3600); $j = requete('SELECT * FROM zbam_joueurs WHERE cle = ?', [$cle])->fetch();
        if (!$j || !hash_equals($j['secours'], empreinteCode(texte($d, 'code', 60)))) { compter($a); refuser('Pseudo ou code de secours incorrect.', 401); }
        $m = passe($d, 'passe', $j['pseudo']); $code = nouveauCode(); requete('UPDATE zbam_joueurs SET passe = ?, secours = ? WHERE id = ?', [password_hash($m, PASSWORD_DEFAULT), empreinteCode($code), $j['id']]);
        requete('DELETE FROM zbam_sessions WHERE joueur = ?', [$j['id']]); ouvrir((int) $j['id']); repondre(['joueur' => profil($j), 'code' => $code]);

    case 'sauver':
        $j = connecte(); $s = sauvegarde(); $v = (int) ($d['version'] ?? 0);
        // Si une autre machine a sauvegardé entre-temps, on renvoie sa version : le jeu fusionne puis recommence
        $n = requete('UPDATE zbam_joueurs SET sauvegarde = ?, version = version + 1, vu = ? WHERE id = ? AND version = ?', [$s, time(), $j['id'], $v])->rowCount();
        if (!$n) repondre(['conflit' => true, 'joueur' => profil(requete('SELECT * FROM zbam_joueurs WHERE id = ?', [$j['id']])->fetch())], 409); repondre(['version' => $v + 1]);

    case 'deconnecter': requete('DELETE FROM zbam_sessions WHERE jeton = ?', [hash('sha256', (string) ($_COOKIE[COOKIE] ?? ''))]); poser('', 1); repondre(['ok' => true]);

    case 'supprimer':
        $j = connecte(); $a = limiter('supprimer', $ip . '|' . $j['cle'], 8, 900); if (!password_verify(texte($d, 'passe', 200), $j['passe'])) { compter($a); refuser('Mot de passe incorrect.', 401); }
        requete('DELETE FROM zbam_sessions WHERE joueur = ?', [$j['id']]); requete('DELETE FROM zbam_joueurs WHERE id = ?', [$j['id']]); poser('', 1); repondre(['ok' => true]);

    default: refuser('Demande inconnue.');
}
