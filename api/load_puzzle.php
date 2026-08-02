<?php
// api/load_puzzle.php - Direct CSV Streaming Search Handler (No Database Required)
declare(strict_types=1);
header('Content-Type: application/json');

ini_set('memory_limit', '1024M');
set_time_limit(30); // 30 seconds max execution time per search

$csvFile = __DIR__ . '/../lichess_db_puzzle.csv';

if (!file_exists($csvFile)) {
    echo json_encode([
        'success' => false, 
        'error' => 'lichess_db_puzzle.csv not found in root directory.',
        'total_count' => 0
    ]);
    exit;
}

$minRating = isset($_GET['min_rating']) ? (int)$_GET['min_rating'] : 600;
$maxRating = isset($_GET['max_rating']) ? (int)$_GET['max_rating'] : 3000;
$theme     = isset($_GET['theme']) ? trim($_GET['theme']) : 'all';
$variation = isset($_GET['variation']) ? trim($_GET['variation']) : 'any';
$color     = isset($_GET['color']) ? trim($_GET['color']) : 'any';

$matchedPuzzles = [];
$totalMatchedCount = 0;
$fallbackPuzzle = null;

$handle = fopen($csvFile, 'r');
if ($handle !== false) {
    $isHeader = true;
    while (($row = fgetcsv($handle)) !== false) {
        if ($isHeader) {
            $isHeader = false;
            // Check if header row contains column names
            if (count($row) > 0 && ($row[0] === 'PuzzleId' || $row[0] === 'puzzle_id')) {
                continue;
            }
        }

        if (count($row) < 8) {
            continue;
        }

        $puzzleId = $row[0];
        $fen      = $row[1];
        $moves    = $row[2];
        $rating   = (int)($row[3] ?? 1500);
        $themes   = $row[7] ?? '';

        // 1. Rating Threshold Filter
        if ($rating < $minRating || $rating > $maxRating) {
            continue;
        }

        // Keep a fallback option within rating range in case strict theme filters fail
        if (!$fallbackPuzzle) {
            $fallbackPuzzle = [
                'puzzle_id' => $puzzleId,
                'fen'       => $fen,
                'moves'     => $moves,
                'rating'    => $rating,
                'themes'    => $themes
            ];
        }

        // 2. Tactical Theme Filter
        if ($theme !== 'all' && $theme !== '') {
            if (stripos($themes, $theme) === false) {
                // Special handling for mate themes
                if (($theme === 'mateIn1' || $theme === 'mate') && stripos($themes, 'mate') === false) {
                    continue;
                } elseif ($theme === 'fork' && stripos($themes, 'fork') === false && stripos($themes, 'doubleAttack') === false) {
                    continue;
                } elseif ($theme !== 'mate' && $theme !== 'fork') {
                    continue;
                }
            }
        }

        // 3. Side to Move Filter (White / Black via FEN)
        if ($color === 'white' && strpos($fen, ' w ') === false) {
            continue;
        }
        if ($color === 'black' && strpos($fen, ' b ') === false) {
            continue;
        }

        // If all filters match, collect it
        $totalMatchedCount++;
        $matchedPuzzles[] = [
            'puzzle_id' => $puzzleId,
            'fen'       => $fen,
            'moves'     => $moves,
            'rating'    => $rating,
            'themes'    => $themes
        ];

        // Limit collection size for performance during direct streaming
        if (count($matchedPuzzles) >= 50) {
            break;
        }
    }
    fclose($handle);
}

// Select a random puzzle from matched results
$selectedPuzzle = false;
if (!empty($matchedPuzzles)) {
    $randomIndex = array_rand($matchedPuzzles);
    $selectedPuzzle = $matchedPuzzles[$randomIndex];
} elseif ($fallbackPuzzle) {
    // Graceful fallback to any puzzle within rating range
    $selectedPuzzle = $fallbackPuzzle;
    $totalMatchedCount = 1;
}

if ($selectedPuzzle) {
    echo json_encode([
        'success' => true,
        'data' => $selectedPuzzle,
        'total_count' => max($totalMatchedCount, 1)
    ]);
} else {
    echo json_encode([
        'success' => false,
        'error' => 'No puzzles found matching your filters in CSV.',
        'total_count' => 0
    ]);
}
?>