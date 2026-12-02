<?php
/**
 * SAMMLocker High-Performance REST API Router
 * Server: Apache / PHP 7.4+ / MariaDB 5.5+
 * Endpoint: https://dashboard.bcnlp.ac.th/api/SammLocker
 *
 * Google Form integration:
 *   An Apps Script bound to the exam's Google Form POSTs
 *   { action: "googleFormSubmit", roomCode, secret, studentId, ... }
 *   on every form submission. See GOOGLE_FORM_SETUP.md.
 */

date_default_timezone_set('Asia/Bangkok');

if (file_exists(__DIR__ . '/config.php')) {
    require_once __DIR__ . '/config.php';
} else {
    require_once __DIR__ . '/config.example.php';
}
require_once __DIR__ . '/schema_upgrade.php';

// Compress JSON responses (dashboard polling payloads shrink ~80%)
if (extension_loaded('zlib') && !ini_get('zlib.output_compression')) {
    ob_start('ob_gzhandler');
}

/**
 * Compact JSON / JSONP response (no pretty-print: smaller payloads on every poll)
 */
function respond($data, $statusCode = 200) {
    http_response_code($statusCode);
    header('Cache-Control: no-store');
    $callback = isset($_GET['callback']) ? preg_replace('/[^a-zA-Z0-9_]/', '', $_GET['callback']) : null;
    $json = json_encode($data, JSON_UNESCAPED_UNICODE);
    if ($callback) {
        header('Content-Type: application/javascript; charset=utf-8');
        echo "{$callback}({$json});";
    } else {
        header('Content-Type: application/json; charset=utf-8');
        echo $json;
    }
    exit;
}

function param($params, $key, $default = '') {
    return isset($params[$key]) && !is_array($params[$key]) ? trim((string)$params[$key]) : $default;
}

function roomCodeParam($params) {
    return strtoupper(param($params, 'roomCode'));
}

function mapRoom($row, $includeSecrets) {
    $room = [
        'roomCode' => $row['room_code'],
        'title' => $row['title'],
        'examUrl' => $row['exam_url'],
        'maxViolations' => (int)$row['max_violations'],
        'status' => $row['status'],
        'createdAt' => $row['created_at'],
        'formAutoUnlock' => !empty($row['form_auto_unlock']),
    ];
    if ($includeSecrets) {
        $room['exitPin'] = $row['exit_pin'];
        $room['formSecret'] = isset($row['form_secret']) ? $row['form_secret'] : '';
    }
    return $room;
}

function mapStudent($row) {
    return [
        'roomCode' => $row['room_code'],
        'studentId' => $row['student_id'],
        'studentName' => $row['student_name'],
        'joinedAt' => $row['joined_at'],
        'status' => $row['status'],
        'violations' => (int)$row['violations'],
        'lastPing' => $row['last_ping'],
        'submittedAt' => $row['submitted_at'],
        'formSubmittedAt' => isset($row['form_submitted_at']) ? $row['form_submitted_at'] : null,
    ];
}

/**
 * Follow forms.gle short links once so the stored URL can carry
 * ?embedded=true and pre-fill parameters. Falls back to the original URL.
 */
function resolveFormUrl($url) {
    $host = parse_url($url, PHP_URL_HOST);
    if (!$host || strtolower($host) !== 'forms.gle' || !function_exists('curl_init')) {
        return $url;
    }
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_NOBODY => true,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_MAXREDIRS => 5,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 5,
    ]);
    curl_exec($ch);
    $final = curl_getinfo($ch, CURLINFO_EFFECTIVE_URL);
    if (PHP_VERSION_ID < 80000) curl_close($ch); // no-op (deprecated) on PHP 8+
    $finalHost = $final ? parse_url($final, PHP_URL_HOST) : '';
    return ($finalHost === 'docs.google.com') ? $final : $url;
}

// ------------------------------------------------------------------
// Teacher / admin authentication (Bearer token)
// ------------------------------------------------------------------
if (!defined('SESSION_TTL_HOURS')) define('SESSION_TTL_HOURS', 12);

// Actions that only a logged-in teacher/admin may call
const PROTECTED_ACTIONS = [
    'me', 'logout', 'listRooms', 'createRoom', 'updateRoom', 'deleteRoom', 'regenerateFormSecret',
    'resetStudent', 'forceSubmit', 'getDashboard', 'getReport', 'clearLogs',
];

function getBearerToken($params) {
    $header = '';
    if (!empty($_SERVER['HTTP_AUTHORIZATION'])) {
        $header = $_SERVER['HTTP_AUTHORIZATION'];
    } elseif (!empty($_SERVER['REDIRECT_HTTP_AUTHORIZATION'])) {
        $header = $_SERVER['REDIRECT_HTTP_AUTHORIZATION'];
    } elseif (function_exists('apache_request_headers')) {
        foreach (apache_request_headers() as $k => $v) {
            if (strcasecmp($k, 'Authorization') === 0) { $header = $v; break; }
        }
    }
    if (preg_match('/^Bearer\s+([a-f0-9]{64})$/i', trim($header), $m)) {
        return strtolower($m[1]);
    }
    // Fallback for hosts that strip the Authorization header: token in the JSON body
    $bodyToken = param($params, 'authToken');
    return preg_match('/^[a-f0-9]{64}$/i', $bodyToken) ? strtolower($bodyToken) : '';
}

function publicUser($user) {
    return [
        'email' => $user['username'],
        'name' => $user['name'] ?: $user['username'],
        'role' => $user['role'] ?: 'อาจารย์ผู้สอน',
        'department' => $user['department'] ?: '',
        'avatar' => $user['avatar'] ?: '',
        'status' => $user['status'] ?: 'ACTIVE',
    ];
}

/**
 * @return array the logged-in admin row; responds 401 and exits otherwise
 */
function requireAdmin(PDO $pdo, $params) {
    $token = getBearerToken($params);
    if ($token === '') {
        respond(['success' => false, 'authRequired' => true, 'error' => 'กรุณาเข้าสู่ระบบก่อนใช้งาน'], 401);
    }
    $stmt = $pdo->prepare("SELECT a.* FROM `admin_sessions` s JOIN `admins` a ON a.`id` = s.`admin_id`
        WHERE s.`token_hash` = ? AND s.`expires_at` > ? LIMIT 1");
    $stmt->execute([hash('sha256', $token), date('Y-m-d H:i:s')]);
    $admin = $stmt->fetch();
    if (!$admin || strtoupper($admin['status']) === 'INACTIVE') {
        respond(['success' => false, 'authRequired' => true, 'error' => 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่'], 401);
    }
    $admin['_token_hash'] = hash('sha256', $token);
    return $admin;
}

function logAudit($pdo, $roomCode, $studentId, $studentName, $eventType, $details, $customTime = null) {
    try {
        $now = ($customTime && preg_match('/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/', $customTime)) ? $customTime : date('Y-m-d H:i:s');
        $stmt = $pdo->prepare("INSERT INTO `logs` (`timestamp`, `room_code`, `student_id`, `student_name`, `event_type`, `details`) VALUES (?, ?, ?, ?, ?, ?)");
        $stmt->execute([$now, $roomCode, $studentId, $studentName, $eventType, $details]);
    } catch (Exception $e) {
        // Never block the core flow because of an audit write
    }
}

// ------------------------------------------------------------------
// Request parsing
// ------------------------------------------------------------------
$jsonInput = json_decode(file_get_contents('php://input'), true);
if (!is_array($jsonInput)) {
    $jsonInput = [];
}
$params = array_merge($_GET, $_POST, $jsonInput);
$action = param($params, 'action');

if ($action === '') {
    respond([
        'success' => false,
        'error' => 'Missing action parameter',
        'available_actions' => [
            'ping', 'adminLogin', 'getRoom', 'listRooms', 'createRoom', 'updateRoom', 'deleteRoom',
            'regenerateFormSecret', 'me', 'logout', 'getReport', 'joinRoom', 'logViolation', 'submitExam', 'resetStudent',
            'forceSubmit', 'heartbeat', 'updateStudentStatus', 'getDashboard', 'clearLogs',
            'googleFormSubmit'
        ]
    ], 400);
}

$pdo = getDB();

// Run the action; if the DB is still on the old schema, upgrade once and retry.
try {
    handleAction($pdo, $action, $params);
} catch (PDOException $e) {
    $code = $e->getCode();
    if ($code === '42S22' || $code === '42S02') { // unknown column / table
        try {
            upgradeSchema($pdo);
            handleAction($pdo, $action, $params);
        } catch (Exception $e2) {
            respond(['success' => false, 'error' => 'Database error: ' . $e2->getMessage(), 'hint' => 'รัน migrate.php เพื่ออัปเดตฐานข้อมูล'], 500);
        }
    }
    respond(['success' => false, 'error' => 'Database error: ' . $e->getMessage()], 500);
}

function handleAction(PDO $pdo, $action, $params) {
    $admin = in_array($action, PROTECTED_ACTIONS, true) ? requireAdmin($pdo, $params) : null;

    switch ($action) {

    case 'ping':
        respond([
            'success' => true,
            'message' => 'SAMMLocker MariaDB/PHP API is connected and ready!',
            'timestamp' => date('c'),
            'server' => 'dashboard.bcnlp.ac.th',
            'database' => DB_NAME,
            'features' => ['googleForm' => true],
        ]);

    case 'adminLogin':
        $username = param($params, 'username', param($params, 'email'));
        $password = param($params, 'password');
        if ($username === '' || $password === '') {
            respond(['success' => false, 'error' => 'กรุณากรอกอีเมลและรหัสผ่าน'], 400);
        }

        $stmt = $pdo->prepare("SELECT * FROM `admins` WHERE `username` = ? LIMIT 1");
        $stmt->execute([$username]);
        $user = $stmt->fetch();
        if (!$user) {
            respond(['success' => false, 'error' => 'อีเมลหรือรหัสผ่านไม่ถูกต้อง (ไม่พบบัญชีผู้ใช้)']);
        }

        // Supports both password_hash() values and legacy plain-text passwords
        $isMatch = password_verify($password, $user['password']) || hash_equals((string)$user['password'], $password);
        if (!$isMatch) {
            respond(['success' => false, 'error' => 'รหัสผ่านไม่ถูกต้อง']);
        }
        if (strtoupper($user['status']) === 'INACTIVE') {
            respond(['success' => false, 'error' => 'บัญชีผู้ใช้นี้ถูกระงับการใช้งาน (INACTIVE)']);
        }

        // Upgrade legacy plain-text passwords to a bcrypt hash on first successful login
        $info = password_get_info($user['password']);
        if (empty($info['algo'])) {
            $pdo->prepare("UPDATE `admins` SET `password` = ? WHERE `id` = ?")
                ->execute([password_hash($password, PASSWORD_DEFAULT), $user['id']]);
        }

        $now = date('Y-m-d H:i:s');
        $pdo->prepare("DELETE FROM `admin_sessions` WHERE `expires_at` < ?")->execute([$now]);
        $token = bin2hex(random_bytes(32));
        $expiresAt = date('Y-m-d H:i:s', time() + SESSION_TTL_HOURS * 3600);
        $pdo->prepare("INSERT INTO `admin_sessions` (`token_hash`, `admin_id`, `created_at`, `expires_at`, `user_agent`) VALUES (?, ?, ?, ?, ?)")
            ->execute([hash('sha256', $token), $user['id'], $now, $expiresAt, substr(isset($_SERVER['HTTP_USER_AGENT']) ? $_SERVER['HTTP_USER_AGENT'] : '', 0, 255)]);

        respond([
            'success' => true,
            'token' => $token,
            'expiresAt' => $expiresAt,
            'user' => publicUser($user),
        ]);

    case 'me':
        respond(['success' => true, 'user' => publicUser($admin)]);

    case 'logout':
        $pdo->prepare("DELETE FROM `admin_sessions` WHERE `token_hash` = ?")->execute([$admin['_token_hash']]);
        respond(['success' => true]);

    // Public (students): never expose the Exit PIN or webhook secret here
    case 'getRoom':
        $roomCode = roomCodeParam($params);
        if ($roomCode === '') {
            respond(['success' => false, 'error' => 'Missing roomCode'], 400);
        }
        $stmt = $pdo->prepare("SELECT * FROM `rooms` WHERE `room_code` = ? LIMIT 1");
        $stmt->execute([$roomCode]);
        $row = $stmt->fetch();
        if (!$row) {
            respond(['success' => false, 'error' => 'ไม่พบห้องสอบนี้ในฐานข้อมูล']);
        }
        respond(['success' => true, 'room' => mapRoom($row, false)]);

    case 'listRooms':
        $rows = $pdo->query("SELECT * FROM `rooms` ORDER BY `id` DESC")->fetchAll();
        respond(['success' => true, 'rooms' => array_map(function ($r) { return mapRoom($r, true); }, $rows)]);

    case 'createRoom':
        $roomCode = roomCodeParam($params) ?: 'ROOM-' . rand(1000, 9999);
        $title = param($params, 'title') ?: 'แบบทดสอบออนไลน์';
        $examUrl = resolveFormUrl(param($params, 'examUrl'));
        $exitPin = param($params, 'exitPin') ?: '1234';
        $maxViolations = (int)param($params, 'maxViolations', '3') ?: 3;
        $status = param($params, 'status') ?: 'ACTIVE';
        $autoUnlock = filter_var(param($params, 'formAutoUnlock', '0'), FILTER_VALIDATE_BOOLEAN) ? 1 : 0;
        $now = date('Y-m-d H:i:s');

        $stmt = $pdo->prepare("INSERT INTO `rooms` (`room_code`, `title`, `exam_url`, `exit_pin`, `max_violations`, `status`, `form_secret`, `form_auto_unlock`, `created_at`)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
                `title` = VALUES(`title`),
                `exam_url` = VALUES(`exam_url`),
                `exit_pin` = VALUES(`exit_pin`),
                `max_violations` = VALUES(`max_violations`),
                `status` = VALUES(`status`),
                `form_auto_unlock` = VALUES(`form_auto_unlock`)");
        $stmt->execute([$roomCode, $title, $examUrl, $exitPin, $maxViolations, $status, generateFormSecret(), $autoUnlock, $now]);

        $stmt = $pdo->prepare("SELECT * FROM `rooms` WHERE `room_code` = ? LIMIT 1");
        $stmt->execute([$roomCode]);
        respond(['success' => true, 'room' => mapRoom($stmt->fetch(), true)]);

    case 'updateRoom':
        $roomCode = roomCodeParam($params);
        if ($roomCode === '') {
            respond(['success' => false, 'error' => 'Missing roomCode'], 400);
        }
        $fields = [];
        $values = [];
        if (isset($params['title'])) { $fields[] = "`title` = ?"; $values[] = param($params, 'title'); }
        if (isset($params['examUrl'])) { $fields[] = "`exam_url` = ?"; $values[] = resolveFormUrl(param($params, 'examUrl')); }
        if (isset($params['exitPin'])) { $fields[] = "`exit_pin` = ?"; $values[] = param($params, 'exitPin'); }
        if (isset($params['maxViolations'])) { $fields[] = "`max_violations` = ?"; $values[] = (int)$params['maxViolations']; }
        if (isset($params['status'])) { $fields[] = "`status` = ?"; $values[] = param($params, 'status'); }
        if (isset($params['formAutoUnlock'])) {
            $fields[] = "`form_auto_unlock` = ?";
            $values[] = filter_var($params['formAutoUnlock'], FILTER_VALIDATE_BOOLEAN) ? 1 : 0;
        }
        if (!$fields) {
            respond(['success' => true, 'message' => 'No changes made']);
        }
        $values[] = $roomCode;
        $pdo->prepare("UPDATE `rooms` SET " . implode(', ', $fields) . " WHERE `room_code` = ?")->execute($values);
        respond(['success' => true, 'message' => 'อัปเดตห้องสอบสำเร็จ']);

    case 'regenerateFormSecret':
        $roomCode = roomCodeParam($params);
        $secret = generateFormSecret();
        $stmt = $pdo->prepare("UPDATE `rooms` SET `form_secret` = ? WHERE `room_code` = ?");
        $stmt->execute([$secret, $roomCode]);
        respond(['success' => $stmt->rowCount() > 0, 'formSecret' => $secret]);

    case 'deleteRoom':
        $roomCode = roomCodeParam($params);
        if ($roomCode === '') {
            respond(['success' => false, 'error' => 'Missing roomCode'], 400);
        }
        $pdo->prepare("DELETE FROM `rooms` WHERE `room_code` = ?")->execute([$roomCode]);
        respond(['success' => true, 'message' => 'ลบห้องสอบเรียบร้อย']);

    case 'joinRoom':
        $roomCode = roomCodeParam($params);
        $studentId = param($params, 'studentId');
        $studentName = param($params, 'studentName');
        $now = date('Y-m-d H:i:s');
        if ($roomCode === '' || $studentId === '') {
            respond(['success' => false, 'error' => 'Missing roomCode or studentId'], 400);
        }

        $stmt = $pdo->prepare("SELECT `status` FROM `rooms` WHERE `room_code` = ? LIMIT 1");
        $stmt->execute([$roomCode]);
        $room = $stmt->fetch();
        if (!$room) {
            respond(['success' => false, 'error' => 'ไม่พบห้องสอบนี้ กรุณาตรวจสอบรหัสห้องอีกครั้ง']);
        }
        if (strtoupper($room['status']) === 'CLOSED') {
            respond(['success' => false, 'error' => 'ห้องสอบนี้ปิดรับผู้เข้าสอบแล้ว']);
        }

        $pdo->prepare("INSERT INTO `students` (`room_code`, `student_id`, `student_name`, `joined_at`, `status`, `violations`, `last_ping`)
            VALUES (?, ?, ?, ?, 'ACTIVE', 0, ?)
            ON DUPLICATE KEY UPDATE
                `student_name` = VALUES(`student_name`),
                `status` = 'ACTIVE',
                `last_ping` = VALUES(`last_ping`)")
            ->execute([$roomCode, $studentId, $studentName, $now, $now]);

        // Record which privacy notice the student accepted (PDPA evidence)
        $consent = substr(preg_replace('/[^A-Za-z0-9._-]/', '', param($params, 'consentVersion')), 0, 32);
        logAudit($pdo, $roomCode, $studentId, $studentName, 'STUDENT_JOINED',
            'เข้าสู่ระบบห้องสอบ' . ($consent !== '' ? " · ยอมรับนโยบายความเป็นส่วนตัว {$consent}" : ''));

        $stmt = $pdo->prepare("SELECT * FROM `students` WHERE `room_code` = ? AND `student_id` = ? LIMIT 1");
        $stmt->execute([$roomCode, $studentId]);
        respond(['success' => true, 'student' => mapStudent($stmt->fetch())]);

    case 'logViolation':
        $roomCode = roomCodeParam($params);
        $studentId = param($params, 'studentId');
        $studentName = param($params, 'studentName');
        $eventType = param($params, 'eventType') ?: 'WINDOW_BLUR';
        $details = param($params, 'details') ?: 'ตรวจพบการละเมิดกฎการสอบ';
        $clientTimestamp = param($params, 'clientTimestamp', param($params, 'timestamp'));
        $now = preg_match('/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/', $clientTimestamp) ? $clientTimestamp : date('Y-m-d H:i:s');
        if ($roomCode === '' || $studentId === '') {
            respond(['success' => false, 'error' => 'Missing roomCode or studentId'], 400);
        }

        // Atomic increment: no lost updates when several events arrive together
        $pdo->prepare("INSERT INTO `students` (`room_code`, `student_id`, `student_name`, `joined_at`, `status`, `violations`, `last_ping`)
            VALUES (?, ?, ?, ?, ?, 1, ?)
            ON DUPLICATE KEY UPDATE
                `violations` = `violations` + 1,
                `status` = IF(`status` = 'SUBMITTED', `status`, VALUES(`status`)),
                `last_ping` = VALUES(`last_ping`)")
            ->execute([$roomCode, $studentId, $studentName, $now, $eventType, $now]);

        $stmt = $pdo->prepare("SELECT `violations`, `student_name` FROM `students` WHERE `room_code` = ? AND `student_id` = ? LIMIT 1");
        $stmt->execute([$roomCode, $studentId]);
        $row = $stmt->fetch();
        if ($studentName === '' && $row) $studentName = $row['student_name'];

        logAudit($pdo, $roomCode, $studentId, $studentName, $eventType, $details, $now);

        respond([
            'success' => true,
            'violations' => $row ? (int)$row['violations'] : 1,
            'status' => $eventType,
            'timestamp' => $now
        ]);

    case 'submitExam':
        $roomCode = roomCodeParam($params);
        $studentId = param($params, 'studentId');
        $studentName = param($params, 'studentName');
        $pin = param($params, 'pin');
        $now = date('Y-m-d H:i:s');
        if ($roomCode === '' || $studentId === '') {
            respond(['success' => false, 'error' => 'Missing roomCode or studentId'], 400);
        }

        $stmt = $pdo->prepare("SELECT `exit_pin` FROM `rooms` WHERE `room_code` = ? LIMIT 1");
        $stmt->execute([$roomCode]);
        $room = $stmt->fetch();
        if ($room && $room['exit_pin'] !== '' && !hash_equals(trim($room['exit_pin']), $pin)) {
            logAudit($pdo, $roomCode, $studentId, $studentName, 'EXIT_PIN_FAILED', 'ใส่ Exit PIN ไม่ถูกต้อง');
            respond(['success' => false, 'error' => 'Exit PIN ไม่ถูกต้อง กรุณาติดต่ออาจารย์ผู้คุมสอบ']);
        }

        $pdo->prepare("UPDATE `students` SET `status` = 'SUBMITTED', `submitted_at` = ?, `last_ping` = ? WHERE `room_code` = ? AND `student_id` = ?")
            ->execute([$now, $now, $roomCode, $studentId]);
        logAudit($pdo, $roomCode, $studentId, $studentName, 'SUBMITTED', 'ส่งข้อสอบและปลดล็อกเรียบร้อย');
        respond(['success' => true, 'message' => 'บันทึกการส่งข้อสอบสำเร็จ']);

    case 'resetStudent':
        $roomCode = roomCodeParam($params);
        $studentId = param($params, 'studentId');
        $pdo->prepare("UPDATE `students` SET `violations` = 0, `status` = 'ACTIVE', `last_ping` = ? WHERE `room_code` = ? AND `student_id` = ?")
            ->execute([date('Y-m-d H:i:s'), $roomCode, $studentId]);
        logAudit($pdo, $roomCode, $studentId, '', 'RESET_WARNING', 'อาจารย์รีเซ็ตสถานะและล้างการเตือน (โดย ' . $admin['name'] . ')');
        respond(['success' => true, 'message' => 'รีเซ็ตสถานะสำเร็จ']);

    case 'forceSubmit':
        $roomCode = roomCodeParam($params);
        $studentId = param($params, 'studentId');
        $now = date('Y-m-d H:i:s');
        $pdo->prepare("UPDATE `students` SET `status` = 'SUBMITTED', `submitted_at` = ?, `last_ping` = ? WHERE `room_code` = ? AND `student_id` = ?")
            ->execute([$now, $now, $roomCode, $studentId]);
        logAudit($pdo, $roomCode, $studentId, '', 'FORCE_SUBMITTED', 'อาจารย์สั่งส่งข้อสอบแทน (โดย ' . $admin['name'] . ')');
        respond(['success' => true, 'message' => 'ส่งข้อสอบแทนสำเร็จ']);

    // Liveness ping. The response tells the student client whether it was
    // unlocked remotely (teacher force-submit or Google Form auto-unlock).
    case 'heartbeat':
        $roomCode = roomCodeParam($params);
        $studentId = param($params, 'studentId');
        if ($roomCode === '' || $studentId === '') {
            respond(['success' => true]);
        }
        $pdo->prepare("UPDATE `students` SET `last_ping` = ? WHERE `room_code` = ? AND `student_id` = ?")
            ->execute([date('Y-m-d H:i:s'), $roomCode, $studentId]);
        $stmt = $pdo->prepare("SELECT * FROM `students` WHERE `room_code` = ? AND `student_id` = ? LIMIT 1");
        $stmt->execute([$roomCode, $studentId]);
        $row = $stmt->fetch();
        respond([
            'success' => true,
            'status' => $row ? $row['status'] : null,
            'violations' => $row ? (int)$row['violations'] : 0,
            'formSubmittedAt' => $row && isset($row['form_submitted_at']) ? $row['form_submitted_at'] : null,
        ]);

    case 'updateStudentStatus':
        $roomCode = roomCodeParam($params);
        $studentId = param($params, 'studentId');
        $status = param($params, 'status') ?: 'ACTIVE';
        if ($roomCode !== '' && $studentId !== '') {
            // Never downgrade a finished exam back to ACTIVE
            $pdo->prepare("UPDATE `students` SET `status` = ?, `last_ping` = ? WHERE `room_code` = ? AND `student_id` = ? AND `status` <> 'SUBMITTED'")
                ->execute([$status, date('Y-m-d H:i:s'), $roomCode, $studentId]);
        }
        respond(['success' => true]);

    case 'getDashboard':
        $roomCode = roomCodeParam($params);
        $limit = max(0, (int)param($params, 'limit', '0'));
        $offset = max(0, (int)param($params, 'offset', '0'));
        $where = $roomCode !== '' ? 'WHERE `room_code` = ?' : '';
        $args = $roomCode !== '' ? [$roomCode] : [];
        $page = $limit > 0 ? " LIMIT {$limit} OFFSET {$offset}" : '';

        $stmt = $pdo->prepare("SELECT COUNT(*) FROM `students` {$where}");
        $stmt->execute($args);
        $totalStudents = (int)$stmt->fetchColumn();

        $stmt = $pdo->prepare("SELECT * FROM `students` {$where} ORDER BY `id` DESC{$page}");
        $stmt->execute($args);
        $students = array_map('mapStudent', $stmt->fetchAll());

        $stmt = $pdo->prepare("SELECT `timestamp`, `room_code`, `student_id`, `student_name`, `event_type`, `details` FROM `logs` {$where} ORDER BY `id` DESC LIMIT 60");
        $stmt->execute($args);
        $logs = [];
        foreach ($stmt->fetchAll() as $l) {
            $logs[] = [
                'timestamp' => $l['timestamp'],
                'roomCode' => $l['room_code'],
                'studentId' => $l['student_id'],
                'studentName' => $l['student_name'],
                'eventType' => $l['event_type'],
                'details' => $l['details']
            ];
        }

        respond([
            'success' => true,
            'roomCode' => $roomCode,
            'students' => $students,
            'totalStudents' => $totalStudents,
            'limit' => $limit,
            'offset' => $offset,
            'logs' => $logs
        ]);

    // Full evidence report for one room: every student plus every logged event
    case 'getReport':
        $roomCode = roomCodeParam($params);
        if ($roomCode === '') {
            respond(['success' => false, 'error' => 'Missing roomCode'], 400);
        }
        $stmt = $pdo->prepare("SELECT * FROM `rooms` WHERE `room_code` = ? LIMIT 1");
        $stmt->execute([$roomCode]);
        $room = $stmt->fetch();
        if (!$room) {
            respond(['success' => false, 'error' => 'ไม่พบห้องสอบนี้'], 404);
        }

        $stmt = $pdo->prepare("SELECT * FROM `students` WHERE `room_code` = ? ORDER BY `student_id` ASC");
        $stmt->execute([$roomCode]);
        $students = array_map('mapStudent', $stmt->fetchAll());

        $stmt = $pdo->prepare("SELECT `id`, `timestamp`, `student_id`, `student_name`, `event_type`, `details` FROM `logs` WHERE `room_code` = ? ORDER BY `timestamp` ASC, `id` ASC");
        $stmt->execute([$roomCode]);
        $events = [];
        foreach ($stmt->fetchAll() as $l) {
            $events[] = [
                'timestamp' => $l['timestamp'],
                'studentId' => $l['student_id'],
                'studentName' => $l['student_name'],
                'eventType' => $l['event_type'],
                'details' => $l['details'],
            ];
        }

        $r = mapRoom($room, false);
        respond([
            'success' => true,
            'room' => $r,
            'students' => $students,
            'events' => $events,
            'generatedAt' => date('Y-m-d H:i:s'),
            'generatedBy' => $admin['name'] ?: $admin['username'],
        ]);

    case 'clearLogs':
        $roomCode = roomCodeParam($params);
        if ($roomCode !== '') {
            $pdo->prepare("DELETE FROM `logs` WHERE `room_code` = ?")->execute([$roomCode]);
        } else {
            $pdo->exec("TRUNCATE TABLE `logs`");
        }
        respond(['success' => true, 'message' => 'ล้างบันทึกเรียบร้อย']);

    // ----------------------------------------------------
    // Google Form webhook (called by Apps Script onFormSubmit)
    // ----------------------------------------------------
    case 'googleFormSubmit':
        $roomCode = roomCodeParam($params);
        $secret = param($params, 'secret');
        $studentId = param($params, 'studentId');
        $studentName = param($params, 'studentName');
        $email = param($params, 'email');
        $responseId = substr(param($params, 'responseId'), 0, 191);
        $now = date('Y-m-d H:i:s');

        if ($roomCode === '' || $secret === '') {
            respond(['success' => false, 'error' => 'Missing roomCode or secret'], 400);
        }
        $stmt = $pdo->prepare("SELECT `form_secret`, `form_auto_unlock` FROM `rooms` WHERE `room_code` = ? LIMIT 1");
        $stmt->execute([$roomCode]);
        $room = $stmt->fetch();
        if (!$room || empty($room['form_secret']) || !hash_equals($room['form_secret'], $secret)) {
            respond(['success' => false, 'error' => 'Invalid room or secret'], 403);
        }

        // Match by student ID first, then by exact name (forms without an ID question)
        $student = null;
        if ($studentId !== '') {
            $stmt = $pdo->prepare("SELECT * FROM `students` WHERE `room_code` = ? AND `student_id` = ? LIMIT 1");
            $stmt->execute([$roomCode, $studentId]);
            $student = $stmt->fetch();
        }
        if (!$student && $studentName !== '') {
            $stmt = $pdo->prepare("SELECT * FROM `students` WHERE `room_code` = ? AND `student_name` = ? LIMIT 2");
            $stmt->execute([$roomCode, $studentName]);
            $matches = $stmt->fetchAll();
            if (count($matches) === 1) $student = $matches[0];
        }

        if (!$student) {
            $who = $studentId ?: ($studentName ?: ($email ?: 'ไม่ทราบตัวตน'));
            logAudit($pdo, $roomCode, $studentId ?: '-', $studentName ?: $email, 'FORM_SUBMITTED_UNMATCHED',
                "ได้รับคำตอบ Google Form แต่ไม่พบผู้เข้าสอบที่ตรงกัน ({$who})");
            respond(['success' => true, 'matched' => false]);
        }

        $autoUnlock = !empty($room['form_auto_unlock']);
        if ($autoUnlock) {
            $pdo->prepare("UPDATE `students` SET `form_submitted_at` = ?, `form_response_id` = ?, `status` = 'SUBMITTED', `submitted_at` = COALESCE(`submitted_at`, ?) WHERE `id` = ?")
                ->execute([$now, $responseId, $now, $student['id']]);
        } else {
            $pdo->prepare("UPDATE `students` SET `form_submitted_at` = ?, `form_response_id` = ? WHERE `id` = ?")
                ->execute([$now, $responseId, $student['id']]);
        }

        logAudit($pdo, $roomCode, $student['student_id'], $student['student_name'], 'FORM_SUBMITTED',
            $autoUnlock ? 'ส่งคำตอบ Google Form แล้ว (ปลดล็อกอัตโนมัติ)' : 'ส่งคำตอบ Google Form แล้ว (รอ Exit PIN)');

        respond(['success' => true, 'matched' => true, 'studentId' => $student['student_id'], 'autoUnlocked' => $autoUnlock]);

    default:
        respond(['success' => false, 'error' => "Unknown action: {$action}"], 404);
    }
}
