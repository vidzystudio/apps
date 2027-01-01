<?php
// Les salons de Zbam : ce fichier met en contact les navigateurs de deux joueurs, puis il ne sert plus à rien.
// La partie elle-même passe directement d'un navigateur à l'autre. Rien n'est gardé : un salon s'efface tout seul.
declare(strict_types=1);

const ABSENT = 25, VIE_APPEL = 60, TAILLE_MAX = 20000, PLACES = 12;

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function repondre(array $donnees, int $statut = 200): never { http_response_code($statut); echo json_encode($donnees, JSON_UNESCAPED_UNICODE); exit; }
function refuser(string $erreur, int $statut = 400): never { repondre(['erreur' => $erreur], $statut); }
set_exception_handler(function (Throwable $e): void { error_log('Zbam salons : ' . $e->getMessage()); refuser('Le serveur a un souci. Réessaie dans un moment.', 500); });

function base(): PDO {
    static $pdo = null; if ($pdo) return $pdo;
    $dossier = getenv('ZBAM_SALONS') ?: __DIR__ . '/donnees'; if (!is_dir($dossier)) mkdir($dossier, 0700, true); if (!is_file("$dossier/.htaccess")) file_put_contents("$dossier/.htaccess", "Require all denied\n");
    $pdo = new PDO("sqlite:$dossier/.ht-salons.sqlite", null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
    $pdo->exec('PRAGMA busy_timeout = 4000; PRAGMA journal_mode = WAL');
    $pdo->exec('CREATE TABLE IF NOT EXISTS salons (code TEXT PRIMARY KEY, cle TEXT NOT NULL, vu INTEGER NOT NULL)');
    $pdo->exec('CREATE TABLE IF NOT EXISTS appels (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL, cle TEXT NOT NULL, offre TEXT, reponse TEXT, t INTEGER NOT NULL)');
    $pdo->exec('CREATE TABLE IF NOT EXISTS essais (id INTEGER PRIMARY KEY AUTOINCREMENT, cle TEXT NOT NULL, t INTEGER NOT NULL)');
    return $pdo;
}
function requete(string $sql, array $valeurs = []): PDOStatement { $r = base()->prepare($sql); $r->execute($valeurs); return $r; }
/** L'adresse du visiteur n'est jamais gardée en clair, et son empreinte disparaît au bout d'une heure. */
function limiter(string $genre, int $max, int $duree): void {
    requete('DELETE FROM essais WHERE t < ?', [time() - 3600]); $cle = hash('sha256', $genre . '|' . ($_SERVER['REMOTE_ADDR'] ?? '') . '|' . __DIR__);
    if ((int) requete('SELECT COUNT(*) FROM essais WHERE cle = ? AND t > ?', [$cle, time() - $duree])->fetchColumn() >= $max) refuser('Trop d\'essais. Attends quelques minutes.', 429);
    requete('INSERT INTO essais (cle, t) VALUES (?, ?)', [$cle, time()]);
}
function texte(array $d, string $nom, int $max): string { $v = $d[$nom] ?? ''; if (!is_string($v) || $v === '' || strlen($v) > $max || !mb_check_encoding($v, 'UTF-8')) refuser('Demande illisible.'); return $v; }
function code(array $d): string { $c = strtoupper(texte($d, 'code', 8)); if (!preg_match('/^[A-Z0-9]{4}$/', $c)) refuser('Le code fait 4 caractères.'); return $c; }
/** La description d'une connexion, telle que le navigateur l'écrit. */
function connexion(array $d, string $nom): string { $v = texte($d, $nom, 12000); if (!str_starts_with($v, 'v=0')) refuser('Demande illisible.'); return $v; }
function salon(array $d): array { $s = requete('SELECT * FROM salons WHERE code = ?', [code($d)])->fetch(); if (!$s || !hash_equals($s['cle'], hash('sha256', texte($d, 'cle', 80)))) refuser('Ce salon est fermé.', 404); return $s; }

// Seul le jeu peut appeler, depuis les adresses de config.php ou depuis ce site
$origine = $_SERVER['HTTP_ORIGIN'] ?? ''; $amie = in_array($origine, (require __DIR__ . '/config.php')['jeux'] ?? [], true); header('Vary: Origin');
if ($amie) {
    header("Access-Control-Allow-Origin: $origine");
    if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { header('Access-Control-Allow-Methods: POST'); header('Access-Control-Allow-Headers: Content-Type, X-Zbam'); header('Access-Control-Max-Age: 86400'); http_response_code(204); exit; }
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || ($_SERVER['HTTP_X_ZBAM'] ?? '') !== '1') refuser('Demande refusée.', 403);
if ($origine !== '' && !$amie && parse_url($origine, PHP_URL_HOST) !== explode(':', $_SERVER['HTTP_HOST'] ?? '')[0]) refuser('Demande refusée.', 403);
$d = json_decode(file_get_contents('php://input', false, null, 0, TAILLE_MAX) ?: '', true); if (!is_array($d)) refuser('Demande illisible.');

switch ($d['action'] ?? '') {
    // Celui qui invite
    case 'creer':
        limiter('creer', 40, 3600); requete('DELETE FROM salons WHERE vu < ?', [time() - 600]); requete('DELETE FROM appels WHERE t < ?', [time() - VIE_APPEL]);
        $l = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; $cle = bin2hex(random_bytes(20)); // ni I, L, O, 0 ou 1 : on les confond
        for ($n = 0; $n < 30; $n++) { $c = ''; for ($i = 0; $i < 4; $i++) $c .= $l[random_int(0, strlen($l) - 1)]; if (requete('INSERT OR IGNORE INTO salons (code, cle, vu) VALUES (?, ?, ?)', [$c, hash('sha256', $cle), time()])->rowCount()) repondre(['code' => $c, 'cle' => $cle]); }
        refuser('Trop de salons ouverts. Réessaie dans un moment.', 503);
    case 'ecouter':
        $s = salon($d); requete('UPDATE salons SET vu = ? WHERE code = ?', [time(), $s['code']]); $l = requete('SELECT id, offre FROM appels WHERE code = ? AND offre IS NOT NULL AND t > ?', [$s['code'], time() - VIE_APPEL])->fetchAll();
        foreach ($l as $a) requete('UPDATE appels SET offre = NULL WHERE id = ?', [$a['id']]); repondre(['appels' => $l]);
    case 'repondre': $s = salon($d); requete('UPDATE appels SET reponse = ? WHERE id = ? AND code = ?', [connexion($d, 'reponse'), (int) ($d['id'] ?? 0), $s['code']]); repondre(['ok' => true]);
    case 'fermer': $s = salon($d); requete('DELETE FROM appels WHERE code = ?', [$s['code']]); requete('DELETE FROM salons WHERE code = ?', [$s['code']]); repondre(['ok' => true]);

    // Celui qui rejoint
    case 'appeler':
        limiter('appeler', 60, 600); $c = code($d); $o = connexion($d, 'offre');
        if (!requete('SELECT 1 FROM salons WHERE code = ? AND vu > ?', [$c, time() - ABSENT])->fetch()) refuser('Aucun salon avec ce code. Demande à ton pote de vérifier.', 404);
        if ((int) requete('SELECT COUNT(*) FROM appels WHERE code = ? AND t > ?', [$c, time() - VIE_APPEL])->fetchColumn() >= PLACES) refuser('Trop de monde arrive en même temps. Réessaie.', 429);
        $cle = bin2hex(random_bytes(20)); requete('INSERT INTO appels (code, cle, offre, t) VALUES (?, ?, ?, ?)', [$c, hash('sha256', $cle), $o, time()]); repondre(['id' => (int) base()->lastInsertId(), 'cle' => $cle]);
    case 'attendre':
        $a = requete('SELECT * FROM appels WHERE id = ?', [(int) ($d['id'] ?? 0)])->fetch(); if (!$a || !hash_equals($a['cle'], hash('sha256', texte($d, 'cle', 80)))) refuser('Cet appel a expiré. Réessaie.', 404);
        if ($a['reponse'] !== null) requete('DELETE FROM appels WHERE id = ?', [$a['id']]); repondre(['reponse' => $a['reponse']]);

    default: refuser('Demande inconnue.');
}
