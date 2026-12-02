-- ========================================================
-- SAMMLocker DEMO DATA — สำหรับเครื่องทดลอง/สาธิตเท่านั้น
-- ห้ามนำเข้าบนเซิร์ฟเวอร์จริง: รหัสผ่านด้านล่างเป็นที่รู้กันทั่วไป
-- ใช้งาน (command line เท่านั้น): php migrate.php --demo
-- ========================================================

-- บัญชีทดลอง (รหัสผ่าน demo1234 จะถูกแปลงเป็น hash อัตโนมัติเมื่อล็อกอินครั้งแรก)
INSERT INTO `admins` (`username`, `password`, `name`, `role`, `department`, `avatar`, `status`)
VALUES ('demo@example.com', 'demo1234', 'อาจารย์ทดลอง', 'อาจารย์ผู้สอน (Demo)', 'บัญชีสาธิตระบบ', '', 'ACTIVE')
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`);

-- ห้องสอบทดลอง
INSERT INTO `rooms` (`room_code`, `title`, `exam_url`, `exit_pin`, `max_violations`, `status`, `form_secret`, `created_at`)
VALUES ('DEMO01', 'ห้องสอบทดลอง (Demo)', 'https://docs.google.com/forms/d/e/EXAMPLE/viewform', '2468', 3, 'ACTIVE', MD5(CONCAT(RAND(), NOW())), NOW())
ON DUPLICATE KEY UPDATE `title` = VALUES(`title`);
