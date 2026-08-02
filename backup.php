<?php
// Database credentials
/*$host = 'localhost';
$username = 'mylapuin_Sara';
$password = 'gFU]ko*tcY%uk?@d80';
$dbname = 'mylapuin_horoscope';*/

$project_path = __DIR__;
chdir($project_path);

$action = isset($_GET['action']) ? $_GET['action'] : '';

if ($action == 'db' || $action == 'full') {
    ?>
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <title>Ultimate Git Backup & File Status Report</title>
        <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: #0f172a; color: #f8fafc; display: flex; justify-content: center; align-items: center; min-height: 100vh; margin: 0; }
            .card { background: #1e293b; padding: 30px; border-radius: 12px; box-shadow: 0 10px 25px rgba(0,0,0,0.5); width: 750px; text-align: left; border: 1px solid #334155; }
            h3 { margin-top: 0; color: #38bdf8; text-align: center; font-size: 22px; }
            .progress-container { background: #334155; border-radius: 8px; overflow: hidden; height: 16px; width: 100%; margin-bottom: 20px; }
            .progress-bar { background: linear-gradient(90deg, #38bdf8, #818cf8); height: 100%; width: 100%; transition: width 0.4s ease-in-out; }
            .section-title { color: #38bdf8; font-weight: bold; font-size: 15px; margin: 20px 0 8px 0; border-bottom: 1px solid #334155; padding-bottom: 4px; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; background: #0f172a; border-radius: 6px; overflow: hidden; font-size: 13px; }
            th, td { padding: 10px 12px; text-align: left; border-bottom: 1px solid #1e293b; }
            th { background: #1e293b; color: #38bdf8; font-weight: 600; }
            .badge-m { background: #f59e0b; color: #000; padding: 2px 6px; border-radius: 4px; font-weight: bold; font-size: 11px; }
            .badge-a { background: #10b981; color: #fff; padding: 2px 6px; border-radius: 4px; font-weight: bold; font-size: 11px; }
            .badge-d { background: #ef4444; color: #fff; padding: 2px 6px; border-radius: 4px; font-weight: bold; font-size: 11px; }
            .log-box { background: #0f172a; border: 1px solid #334155; padding: 12px; border-radius: 6px; font-size: 12px; max-height: 180px; overflow-y: auto; color: #34d399; font-family: monospace; white-space: pre-wrap; word-break: break-all; }
            .log-error { color: #f87171; border-color: #f87171; }
            .btn-back { display: block; text-align: center; margin-top: 25px; padding: 12px; background: #475569; color: white; text-decoration: none; border-radius: 6px; font-weight: bold; transition: 0.3s; }
            .btn-back:hover { background: #64748b; }
        </style>
    </head>
    <body>
        <div class="card">
            <h3>📊 Ultimate Git Backup & File Status Report</h3>
            <div class="progress-container">
                <div class="progress-bar"></div>
            </div>

            <?php
            flush();

            // Helper function to execute shell commands securely
            function executeCommand($cmd) {
                $output = [];
                $code = 0;
                exec($cmd . " 2>&1", $output, $code);
                return ['output' => implode("\n", $output), 'code' => $code, 'array' => $output];
            }

            // Step 1: Database Generation
            echo "<div class='section-title'>1. MySQL Database Backup Generation</div>";
            $backup_dir = $project_path . '/database_backups';
            if (!is_dir($backup_dir)) {
                mkdir($backup_dir, 0777, true);
            }
            $backup_file = $backup_dir . '/db_backup_' . date("Y-m-d") . '.sql';

            $db_cmd = sprintf(
                'mysqldump --host=%s --user=%s --password=%s %s > %s',
                escapeshellarg($host),
                escapeshellarg($username),
                escapeshellarg($password),
                escapeshellarg($dbname),
                escapeshellarg($backup_file)
            );
            $db_res = executeCommand($db_cmd);
            if (file_exists($backup_file) && filesize($backup_file) > 0) {
                echo "<div style='color: #34d399; font-size: 13px;'>✔ Database backup file generated successfully: <b>db_backup_" . date("Y-m-d") . ".sql</b></div>";
            } else {
                echo "<div style='color: #f87171; font-size: 13px;'>✖ Database backup generation failed!</div>";
            }

            // Step 2: Git Sync & Pull
            echo "<div class='section-title'>2. Repository Synchronization (Pull & Stash)</div>";
            exec("git config user.name 'cloudtradebotpro-eng'");
            exec("git config user.email 'cloudtradebotpro@gmail.com'");
            $sync_res = executeCommand("git stash && git pull origin main --rebase && git stash pop");
            echo "<div class='log-box'>" . htmlspecialchars($sync_res['output']) !== "" ? htmlspecialchars($sync_res['output']) : "No conflicts, repository is up to date." . "</div>";

            // Step 3: Staging Files
            echo "<div class='section-title'>3. Staging Files for Backup</div>";
            if ($action == 'db') {
                executeCommand("git add database_backups/");
                $commit_msg = "Automated database backup only: " . date("Y-m-d");
            } else {
                executeCommand("git add -A");
                executeCommand("git reset backup.php"); // Protect token file
                $commit_msg = "Full project and database backup: " . date("Y-m-d");
            }
            echo "<div style='color: #34d399; font-size: 13px;'>✔ Files staged successfully (excluding backup.php for security).</div>";

            // Step 4: Detailed File Name & Status Report Table
            echo "<div class='section-title'>4. Detailed File-by-File Status Report</div>";
            $status_res = executeCommand("git status --porcelain");
            $status_lines = $status_res['array'];

            if (!empty($status_lines) && trim($status_lines[0]) !== "") {
                echo "<table>";
                echo "<tr><th style='width: 15%'>Status</th><th>File Name / Path</th></tr>";
                foreach ($status_lines as $line) {
                    $statusCode = trim(substr($line, 0, 2));
                    $fileName = trim(substr($line, 3));
                    
                    $badge = "";
                    if ($statusCode == 'M' || strpos($statusCode, 'M') !== false) {
                        $badge = "<span class='badge-m'>MODIFIED</span>";
                    } elseif ($statusCode == 'A' || strpos($statusCode, 'A' !== false)) {
                        $badge = "<span class='badge-a'>ADDED</span>";
                    } elseif ($statusCode == 'D') {
                        $badge = "<span class='badge-d'>DELETED</span>";
                    } else {
                        $badge = "<span style='background: #64748b; color:#fff; padding:2px 6px; border-radius:4px; font-size:11px;'>$statusCode</span>";
                    }
                    echo "<tr><td>{$badge}</td><td><code>{$fileName}</code></td></tr>";
                }
                echo "</table>";
            } else {
                echo "<div style='color: #94a3b8; font-size: 13px; font-style: italic;'>No new file changes detected to stage.</div>";
            }

            // Step 5: Commit Operation
            echo "<div class='section-title'>5. Git Commit Execution</div>";
            $commit_res = executeCommand('git commit -m "' . $commit_msg . '"');
            echo "<div class='log-box'>" . htmlspecialchars($commit_res['output']) . "</div>";

            // Step 6: GitHub Push Report
            echo "<div class='section-title'>6. GitHub Push Report & Diagnostics</div>";
            $push_res = executeCommand("git push origin main");
            $box_class = ($push_res['code'] !== 0) ? 'log-box log-error' : 'log-box';
            echo "<div class='{$box_class}'>" . htmlspecialchars($push_res['output']) . "</div>";

            if ($push_res['code'] === 0) {
                echo "<div style='margin-top: 15px; padding: 12px; background: rgba(16, 185, 129, 0.1); border: 1px solid #10b981; border-radius: 6px; color: #34d399; text-align: center; font-weight: bold;'>✔ Backup Successfully Completed & Pushed to GitHub!</div>";
            } else {
                echo "<div style='margin-top: 15px; padding: 12px; background: rgba(239, 68, 68, 0.1); border: 1px solid #ef4444; border-radius: 6px; color: #f87171; text-align: center; font-weight: bold;'>✖ Push Failed! Check error details above.</div>";
            }
            ?>
            <a href="backup.php" class="btn-back">⬅ Go Back to Panel</a>
        </div>
    </body>
    </html>
    <?php
    exit;
}
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Ultimate GitHub Backup Panel</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: #0f172a; color: #f8fafc; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; }
        .panel-card { background: #1e293b; padding: 40px; border-radius: 16px; box-shadow: 0 10px 25px rgba(0,0,0,0.4); width: 480px; text-align: center; border: 1px solid #334155; }
        h2 { color: #38bdf8; margin-bottom: 10px; }
        p { color: #94a3b8; font-size: 14px; margin-bottom: 30px; }
        .btn-group { display: flex; flex-direction: column; gap: 15px; }
        .btn { padding: 14px 20px; font-size: 15px; font-weight: bold; border-radius: 8px; text-decoration: none; color: white; transition: 0.3s; display: flex; align-items: center; justify-content: center; gap: 10px; }
        .btn-db { background: #10b981; }
        .btn-db:hover { background: #059669; transform: translateY(-2px); }
        .btn-full { background: #3b82f6; }
        .btn-full:hover { background: #2563eb; transform: translateY(-2px); }
    </style>
</head>
<body>
    <div class="panel-card">
        <h2>Ultimate GitHub Backup Panel</h2>
        <p>Select your backup option with full file reporting:</p>
        <div class="btn-group">
            <a href="backup.php?action=db" class="btn btn-db">
                📦 Backup Database Only + File Report
            </a>
            <a href="backup.php?action=full" class="btn btn-full">
                🚀 Full Website Backup + Detailed Report
            </a>
        </div>
    </div>
</body>
</html>