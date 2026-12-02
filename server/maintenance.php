<?php
/**
 * SAMMLocker daily maintenance (CLI only)
 *
 *   php maintenance.php                 # retention cleanup + backup
 *   php maintenance.php --no-backup     # cleanup only
 *   php maintenance.php --dry-run       # show what would be deleted
 *
 * Suggested cron (02:30 every day):
 *   30 2 * * * php /var/www/html/api/SammLocker/maintenance.php >> /var/log/sammlocker-maintenance.log 2>&1
 *
 * Settings (optional, in config.php):
 *   LOG_RETENTION_DAYS      default 365  audit events older than this are deleted
 *   STUDENT_RETENTION_DAYS  default 365  student sessions of rooms idle longer than this are deleted
 *   BACKUP_DIR              default /var/backups/sammlocker  (keep it OUTSIDE the web root)
 *   BACKUP_KEEP_DAYS        default 14
 *   MYSQLDUMP_BIN           default mysqldump
 */

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

date_default_timezone_set('Asia/Bangkok');
require_once file_exists(__DIR__ . '/config.php') ? __DIR__ . '/config.php' : __DIR__ . '/config.example.php';
require_once __DIR__ . '/schema_upgrade.php';

$opts = getopt('', ['dry-run', 'no-backup']);
$dryRun = isset($opts['dry-run']);
$doBackup = !isset($opts['no-backup']);

$logDays = defined('LOG_RETENTION_DAYS') ? (int)LOG_RETENTION_DAYS : 365;
$studentDays = defined('STUDENT_RETENTION_DAYS') ? (int)STUDENT_RETENTION_DAYS : 365;
$backupDir = defined('BACKUP_DIR') ? BACKUP_DIR : '/var/backups/sammlocker';
$keepDays = defined('BACKUP_KEEP_DAYS') ? (int)BACKUP_KEEP_DAYS : 14;
$dumpBin = defined('MYSQLDUMP_BIN') ? MYSQLDUMP_BIN : 'mysqldump';

function out($msg) {
    echo '[' . date('Y-m-d H:i:s') . "] {$msg}\n";
}

$exit = 0;
$pdo = getDB();
upgradeSchema($pdo);

// ------------------------------------------------------------------
// 1. Retention
// ------------------------------------------------------------------
$logCutoff = date('Y-m-d H:i:s', strtotime("-{$logDays} days"));
$studentCutoff = date('Y-m-d H:i:s', strtotime("-{$studentDays} days"));

$count = function ($sql, $args) use ($pdo) {
    $st = $pdo->prepare($sql);
    $st->execute($args);
    return (int)$st->fetchColumn();
};

$oldLogs = $count("SELECT COUNT(*) FROM `logs` WHERE `timestamp` < ?", [$logCutoff]);
// A student session is old when it was last active before the cutoff
$oldStudents = $count("SELECT COUNT(*) FROM `students` WHERE COALESCE(`last_ping`, `joined_at`) < ?", [$studentCutoff]);

if ($dryRun) {
    out("DRY RUN: would delete {$oldLogs} log(s) older than {$logCutoff} and {$oldStudents} student session(s) idle since {$studentCutoff}");
} else {
    // Delete in batches so a large first run does not lock the table for long
    $deleted = 0;
    do {
        $st = $pdo->prepare("DELETE FROM `logs` WHERE `timestamp` < ? LIMIT 5000");
        $st->execute([$logCutoff]);
        $deleted += $st->rowCount();
    } while ($st->rowCount() === 5000);
    $st = $pdo->prepare("DELETE FROM `students` WHERE COALESCE(`last_ping`, `joined_at`) < ?");
    $st->execute([$studentCutoff]);
    $pdo->prepare("DELETE FROM `admin_sessions` WHERE `expires_at` < ?")->execute([date('Y-m-d H:i:s')]);
    out("Retention: deleted {$deleted} log(s) older than {$logDays} days, {$st->rowCount()} student session(s) idle > {$studentDays} days");
}

// ------------------------------------------------------------------
// 2. Backup (gzip'd mysqldump, rotated)
// ------------------------------------------------------------------
if ($doBackup && !$dryRun) {
    if (!is_dir($backupDir) && !@mkdir($backupDir, 0750, true)) {
        out("ERROR: cannot create backup directory {$backupDir}");
        exit(1);
    }

    // Password goes in a temporary option file, never on the command line (visible in `ps`)
    $cnf = tempnam(sys_get_temp_dir(), 'smlk');
    chmod($cnf, 0600);
    file_put_contents($cnf, "[client]\nuser=\"" . addcslashes(DB_USER, '"\\') . "\"\npassword=\"" . addcslashes(DB_PASS, '"\\') . "\"\nhost=\"" . DB_HOST . "\"\nport=" . (int)DB_PORT . "\n");

    $file = rtrim($backupDir, '/') . '/' . DB_NAME . '_' . date('Ymd_His') . '.sql.gz';
    $cmd = escapeshellarg($dumpBin) . ' --defaults-extra-file=' . escapeshellarg($cnf)
        . ' --single-transaction --quick --routines --default-character-set=utf8mb4 '
        . escapeshellarg(DB_NAME) . ' | gzip -9 > ' . escapeshellarg($file);
    // bash for pipefail: a failed mysqldump must not look like a successful (empty) gzip
    exec('bash -c ' . escapeshellarg('set -o pipefail; ' . $cmd) . ' 2>&1', $output, $code);
    @unlink($cnf);

    if ($code !== 0 || !file_exists($file) || filesize($file) < 100) {
        out('ERROR: backup failed: ' . implode(' | ', $output));
        @unlink($file);
        $exit = 1;
    } else {
        chmod($file, 0640);
        out('Backup: ' . $file . ' (' . round(filesize($file) / 1024, 1) . ' KB)');
        // Rotate
        foreach (glob(rtrim($backupDir, '/') . '/' . DB_NAME . '_*.sql.gz') as $old) {
            if (filemtime($old) < time() - $keepDays * 86400) {
                @unlink($old);
                out('Rotated out ' . basename($old));
            }
        }
    }
}

exit($exit);
