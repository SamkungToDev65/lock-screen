<?php
/**
 * SAMMLocker Backend API Configuration (Template Example)
 * คัดลอกไฟล์นี้เป็น config.php และกรอกรหัสผ่านฐานข้อมูลของท่าน
 */

// Set PHP Default Timezone to Thailand (Asia/Bangkok UTC+7)
date_default_timezone_set('Asia/Bangkok');

// Allow CORS from any origin
$origin = isset($_SERVER['HTTP_ORIGIN']) ? $_SERVER['HTTP_ORIGIN'] : '*';

header("Access-Control-Allow-Origin: {$origin}");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, Origin, Accept");
header("Access-Control-Max-Age: 86400");

if (isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Database Connection Configuration
// ค่าในวงเล็บหลัง ?: คือค่าเริ่มต้น หรือกำหนดผ่าน environment variable ได้ (ใช้ใน CI)
// แนะนำ: สร้างผู้ใช้ฐานข้อมูลแยกที่มีสิทธิ์เฉพาะฐานข้อมูลนี้ แทนการใช้ root
define('DB_HOST', getenv('DB_HOST') ?: 'localhost');
define('DB_PORT', getenv('DB_PORT') ?: '3306');
define('DB_NAME', getenv('DB_NAME') ?: 'sammlocker');
define('DB_USER', getenv('DB_USER') ?: 'sammlocker');
define('DB_PASS', getenv('DB_PASS') !== false ? getenv('DB_PASS') : '');

// อายุ token หลังอาจารย์ล็อกอิน (ชั่วโมง)
define('SESSION_TTL_HOURS', 12);

// การเก็บข้อมูล (ใช้โดย maintenance.php) — ให้ตรงกับนโยบายความเป็นส่วนตัวที่แจ้งนักศึกษา
define('LOG_RETENTION_DAYS', 365);
define('STUDENT_RETENTION_DAYS', 365);
define('BACKUP_DIR', '/var/backups/sammlocker'); // ต้องอยู่นอก web root
define('BACKUP_KEEP_DAYS', 14);
define('DB_CHARSET', 'utf8mb4');

/**
 * Get PDO Database Connection
 * @return PDO
 */
function getDB() {
    static $pdo = null;
    if ($pdo === null) {
        $dsn = "mysql:host=" . DB_HOST . ";port=" . DB_PORT . ";dbname=" . DB_NAME . ";charset=" . DB_CHARSET;
        $options = [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
            PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES " . DB_CHARSET
        ];
        try {
            $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'error' => 'Database connection failed: ' . $e->getMessage(),
                'hint' => 'กรุณาตรวจสอบ DB_USER / DB_PASS ใน config.php และรัน migrate.php เพื่อสร้างฐานข้อมูล'
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }
    }
    return $pdo;
}

/**
 * Return JSON or JSONP response
 */
function sendResponse($data, $statusCode = 200) {
    http_response_code($statusCode);
    $callback = isset($_GET['callback']) ? preg_replace('/[^a-zA-Z0-9_]/', '', $_GET['callback']) : null;
    $json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    
    if ($callback) {
        header('Content-Type: application/javascript; charset=utf-8');
        echo "{$callback}({$json});";
    } else {
        header('Content-Type: application/json; charset=utf-8');
        echo $json;
    }
    exit;
}

