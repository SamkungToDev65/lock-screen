<?php
/**
 * Idempotent schema upgrades (MariaDB 5.5+ compatible: no "ADD COLUMN IF NOT EXISTS").
 * Called by migrate.php, and automatically by index.php the first time a query
 * hits a missing column/table after deploying new code.
 */

function columnExists(PDO $pdo, $table, $column) {
    $stmt = $pdo->prepare("SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?");
    $stmt->execute([$table, $column]);
    return (int)$stmt->fetchColumn() > 0;
}

function indexExists(PDO $pdo, $table, $index) {
    $stmt = $pdo->prepare("SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?");
    $stmt->execute([$table, $index]);
    return (int)$stmt->fetchColumn() > 0;
}

function generateFormSecret() {
    return bin2hex(random_bytes(16));
}

/**
 * @return string[] human-readable list of changes applied
 */
function upgradeSchema(PDO $pdo) {
    $changes = [];

    // rooms: Google Form integration
    if (!columnExists($pdo, 'rooms', 'form_secret')) {
        $pdo->exec("ALTER TABLE `rooms` ADD COLUMN `form_secret` VARCHAR(64) NULL DEFAULT NULL AFTER `status`");
        $changes[] = 'rooms.form_secret';
    }
    if (!columnExists($pdo, 'rooms', 'form_auto_unlock')) {
        $pdo->exec("ALTER TABLE `rooms` ADD COLUMN `form_auto_unlock` TINYINT(1) NOT NULL DEFAULT 0 AFTER `form_secret`");
        $changes[] = 'rooms.form_auto_unlock';
    }

    // Every room needs its own webhook secret
    $missing = $pdo->query("SELECT `id` FROM `rooms` WHERE `form_secret` IS NULL OR `form_secret` = ''")->fetchAll(PDO::FETCH_COLUMN);
    if ($missing) {
        $upd = $pdo->prepare("UPDATE `rooms` SET `form_secret` = ? WHERE `id` = ?");
        foreach ($missing as $id) {
            $upd->execute([generateFormSecret(), $id]);
        }
        $changes[] = 'generated form_secret for ' . count($missing) . ' room(s)';
    }

    // students: Google Form submission tracking
    if (!columnExists($pdo, 'students', 'form_submitted_at')) {
        $pdo->exec("ALTER TABLE `students` ADD COLUMN `form_submitted_at` DATETIME NULL DEFAULT NULL AFTER `submitted_at`");
        $changes[] = 'students.form_submitted_at';
    }
    if (!columnExists($pdo, 'students', 'form_response_id')) {
        $pdo->exec("ALTER TABLE `students` ADD COLUMN `form_response_id` VARCHAR(191) NULL DEFAULT NULL AFTER `form_submitted_at`");
        $changes[] = 'students.form_response_id';
    }

    // logs: "newest N logs of a room" becomes an index range scan instead of a filesort
    if (!indexExists($pdo, 'logs', 'idx_room_id')) {
        $pdo->exec("ALTER TABLE `logs` ADD INDEX `idx_room_id` (`room_code`, `id`)");
        $changes[] = 'logs.idx_room_id';
    }

    // Teacher/admin login sessions (only a SHA-256 of the token is stored)
    $pdo->exec("CREATE TABLE IF NOT EXISTS `admin_sessions` (
        `token_hash` CHAR(64) NOT NULL,
        `admin_id` INT(11) NOT NULL,
        `created_at` DATETIME NOT NULL,
        `expires_at` DATETIME NOT NULL,
        `user_agent` VARCHAR(255) NULL DEFAULT NULL,
        PRIMARY KEY (`token_hash`),
        KEY `idx_admin` (`admin_id`),
        KEY `idx_expires` (`expires_at`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    return $changes;
}
