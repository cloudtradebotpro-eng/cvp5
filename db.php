<?php 
// db.php - Database connection & auto-table creator with full columns
try {     
    $dbDir = __DIR__ . '/db';     
    if (!file_exists($dbDir)) {         
        mkdir($dbDir, 0755, true);     
    }          
    $dbPath = $dbDir . '/puzzles.db';     
    $pdo = new PDO("sqlite:" . $dbPath);          
    
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);     
    $pdo->exec("PRAGMA journal_mode = WAL;"); 
    $pdo->exec("PRAGMA synchronous = NORMAL;");
    
    // Comprehensive Table Schema matching Lichess CSV structure
    $pdo->exec("CREATE TABLE IF NOT EXISTS puzzles (         
        puzzle_id TEXT PRIMARY KEY,         
        fen TEXT NOT NULL,         
        moves TEXT NOT NULL,         
        rating INTEGER DEFAULT 1500,         
        rating_deviation INTEGER DEFAULT 0,
        popularity INTEGER DEFAULT 0,
        nb_plays INTEGER DEFAULT 0,
        themes TEXT,
        game_url TEXT,
        opening_tags TEXT
    )");     
    
    // Create Index for ultra-fast filtering
    $pdo->exec("CREATE INDEX IF NOT EXISTS idx_puzzles_rating ON puzzles(rating);");
    $pdo->exec("CREATE INDEX IF NOT EXISTS idx_puzzles_themes ON puzzles(themes);");

    // Seed default puzzle if empty     
    $count = $pdo->query("SELECT COUNT(*) FROM puzzles")->fetchColumn();     
    if ($count == 0) {         
        $stmt = $pdo->prepare("INSERT OR IGNORE INTO puzzles (puzzle_id, fen, moves, rating, themes, game_url) VALUES (?, ?, ?, ?, ?, ?)");         
        $stmt->execute(['00sHx', 'r1bqkb1r/pppp1ppp/2n5/4p3/2B1n3/5N2/PPPP1PPP/RNBQ2K1 w kq - 0 5', 'c4f7 e8f7 d2d3 e4f6', 1450, 'fork tactical', 'https://lichess.org/abc/white']);         
        $stmt->execute(['00u7g', 'r1b2rk1/pppp1ppp/2n5/4p3/1bB1n3/2N2N2/PPPP1PPP/R1BQR1K1 w - - 0 7', 'c3e4 d7d5 c4d5 d8d5', 1600, 'pin', 'https://lichess.org/abc/black']);     
    } 
} catch (Exception $e) {     
    die(json_encode(['success' => false, 'error' => 'Database Error: ' . $e->getMessage()])); 
}
?>