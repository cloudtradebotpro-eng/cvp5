<?php
// api/verify_move.php
header('Content-Type: application/json');
require_once '../db.php'; // Ensure your SQLite PDO connection is here

$input = json_decode(file_get_contents('php://input'), true);
$puzzleId = $input['puzzle_id'] ?? '';
$userMove = $input['move'] ?? '';
$moveIndex = $input['move_index'] ?? 0;

if (!$puzzleId || !$userMove) {
    echo json_encode(['success' => false, 'message' => 'Invalid input']);
    exit;
}

try {
    $stmt = $pdo->prepare("SELECT moves FROM puzzles WHERE puzzle_id = :id");
    $stmt->execute([':id' => $puzzleId]);
    $puzzle = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$puzzle) {
        echo json_encode(['success' => false, 'message' => 'Puzzle not found']);
        exit;
    }

    $solution = explode(' ', trim($puzzle['moves']));
    
    if (isset($solution[$moveIndex]) && $solution[$moveIndex] === $userMove) {
        $nextIndex = $moveIndex + 1;
        $isCompleted = ($nextIndex >= count($solution));
        $opponentMove = (!$isCompleted && isset($solution[$nextIndex])) ? $solution[$nextIndex] : null;

        echo json_encode([
            'success' => true,
            'correct' => true,
            'completed' => $isCompleted,
            'opponent_move' => $opponentMove,
            'next_index' => $nextIndex + 1
        ]);
    } else {
        echo json_encode(['success' => true, 'correct' => false]);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Database error']);
}
?>