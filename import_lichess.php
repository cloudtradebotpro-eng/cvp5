<?php
declare(strict_types=1);

ini_set('memory_limit', '1024M');
set_time_limit(0);
date_default_timezone_set('UTC');

echo "=========================================\n";
echo " Chess Vision Pro - Lichess Importer\n";
echo "=========================================\n\n";

$dbDir = __DIR__ . '/db';

if (!is_dir($dbDir)) {
    mkdir($dbDir, 0755, true);
}

$dbFile = $dbDir . '/puzzles.db';

$pdo = new PDO("sqlite:$dbFile");
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

/* ---------- SQLite Performance ---------- */

$pdo->exec("PRAGMA journal_mode = OFF;");
$pdo->exec("PRAGMA synchronous = OFF;");
$pdo->exec("PRAGMA temp_store = MEMORY;");
$pdo->exec("PRAGMA cache_size = -200000;");
$pdo->exec("PRAGMA locking_mode = EXCLUSIVE;");
$pdo->exec("PRAGMA foreign_keys = OFF;");

/* ---------- Create Extended Table Schema ---------- */

$pdo->exec("
CREATE TABLE IF NOT EXISTS puzzles (
    puzzle_id TEXT PRIMARY KEY,
    fen TEXT NOT NULL,
    moves TEXT NOT NULL,
    rating INTEGER,
    rating_deviation INTEGER,
    popularity INTEGER,
    nb_plays INTEGER,
    themes TEXT,
    game_url TEXT,
    opening_tags TEXT
)
");

/* ---------- Detect CSV ---------- */

$csv = __DIR__ . "/lichess_db_puzzle.csv";

if (!file_exists($csv)) {
    echo "ERROR\n";
    echo "-----------------------------------------\n";
    echo "Missing file:\n";
    echo basename($csv) . "\n\n";

    if (file_exists(__DIR__ . "/lichess_db_puzzle.csv.zst")) {
        echo "Found:\n";
        echo "lichess_db_puzzle.csv.zst\n\n";
        echo "Please extract it on your PC first.\n";
        echo "Then upload the extracted CSV.\n";
    }

    exit;
}

$fileSize = filesize($csv);

echo "CSV Size : " .
    number_format($fileSize / 1024 / 1024, 2) .
    " MB\n\n";

/* ---------- Count Lines ---------- */

echo "Counting rows...\n";

$totalRows = 0;
$counter = fopen($csv, "r");

while (!feof($counter)) {
    fgets($counter);
    $totalRows++;
}

fclose($counter);

echo "Rows : " . number_format($totalRows) . "\n\n";

/* ---------- Import ---------- */

$file = fopen($csv, "r");

$stmt = $pdo->prepare("
INSERT OR IGNORE INTO puzzles
(
    puzzle_id,
    fen,
    moves,
    rating,
    rating_deviation,
    popularity,
    nb_plays,
    themes,
    game_url,
    opening_tags
)
VALUES
(?,?,?,?,?,?,?,?,?,?)
");

$count = 0;
$batch = 50000;
$start = microtime(true);

$pdo->beginTransaction();

while (($row = fgetcsv($file)) !== false) {
    // Lichess CSV standard format check (at least 10 columns for full support)
    if (
        count($row) < 8 ||
        $row[0] === "PuzzleId"
    ) {
        continue;
    }

    $stmt->execute([
        $row[0],                             // PuzzleId
        $row[1],                             // FEN
        $row[2],                             // Moves
        (int)($row[3] ?? 1500),              // Rating
        (int)($row[4] ?? 0),                 // RatingDeviation
        (int)($row[5] ?? 0),                 // Popularity
        (int)($row[6] ?? 0),                 // NbPlays
        ($row[7] ?? ''),                     // Themes
        ($row[8] ?? ''),                     // GameUrl
        ($row[9] ?? '')                      // OpeningTags
    ]);

    $count++;

    if ($count % $batch === 0) {
        $pdo->commit();

        $elapsed = microtime(true) - $start;
        $speed = $count / max($elapsed, 1);
        $percent = ($count / max($totalRows, 1)) * 100;
        $eta = ($totalRows - $count) / max($speed, 1);

        echo sprintf(
            "%8d imported | %6.2f%% | %.0f puzzles/sec | ETA %s\n",
            $count,
            $percent,
            $speed,
            gmdate("H:i:s", (int)$eta)
        );

        $pdo->beginTransaction();
    }
}

$pdo->commit();
fclose($file);

/* ---------- Create Indexes for High-Speed Filtering ---------- */

echo "\nCreating indexes...\n";

$pdo->exec("CREATE INDEX IF NOT EXISTS idx_rating ON puzzles(rating)");
$pdo->exec("CREATE INDEX IF NOT EXISTS idx_themes ON puzzles(themes)");
$pdo->exec("CREATE INDEX IF NOT EXISTS idx_opening_tags ON puzzles(opening_tags)");

/* ---------- Optimize ---------- */

echo "Optimizing database...\n";

$pdo->exec("ANALYZE;");
$pdo->exec("VACUUM;");

$pdo->exec("PRAGMA journal_mode=WAL;");
$pdo->exec("PRAGMA synchronous=NORMAL;");

$totalTime = microtime(true) - $start;

echo "\n=========================================\n";
echo " Import Completed Successfully\n";
echo "=========================================\n";
echo "Imported : " . number_format($count) . "\n";
echo "Time     : " . gmdate("H:i:s", (int)$totalTime) . "\n";
echo "Database : $dbFile\n";
echo "=========================================\n";
?>