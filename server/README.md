# SAMMLocker API (PHP + MariaDB)

REST API ของระบบสอบล็อกหน้าจอ รองรับ PHP 7.4+ และ MariaDB 5.5+ / MySQL 5.7+

## ไฟล์ในโฟลเดอร์นี้

| ไฟล์ | หน้าที่ |
|---|---|
| `index.php` | API ทั้งหมด (`?action=...`) |
| `schema_upgrade.php` | อัปเกรดตารางแบบรันซ้ำได้ ถูกเรียกจาก `migrate.php` และจาก `index.php` อัตโนมัติ |
| `config.example.php` | ต้นแบบค่าตั้ง คัดลอกเป็น `config.php` บนเซิร์ฟเวอร์ (ไม่อยู่ใน git) |
| `migrate.php` | สร้างฐานข้อมูล/ตาราง และบัญชีผู้ดูแลระบบคนแรก |
| `maintenance.php` | งานรายวัน: ลบข้อมูลเก่าตามนโยบาย และสำรองฐานข้อมูล (command line เท่านั้น) |
| `schema.sql` | โครงสร้างตารางสำหรับนำเข้าผ่าน phpMyAdmin (ไม่มีข้อมูลตัวอย่าง) |
| `demo_seed.sql` | ข้อมูลทดลอง **ห้ามใช้บนเซิร์ฟเวอร์จริง** |
| `.htaccess` | ส่งต่อ header `Authorization` และบล็อกการเปิดไฟล์ config/SQL/สคริปต์ภายในผ่านเว็บ |
| `tests/api.test.mjs` | ชุดทดสอบ API (รันใน GitHub Actions ทุกครั้งที่ push) |

## ติดตั้งครั้งแรก

1. อัปโหลดทุกไฟล์ในโฟลเดอร์นี้ไปยังโฟลเดอร์ของ API บนเซิร์ฟเวอร์
2. คัดลอก `config.example.php` เป็น `config.php` แล้วใส่ค่าฐานข้อมูล
   - แนะนำให้สร้างผู้ใช้ฐานข้อมูลแยกที่มีสิทธิ์เฉพาะฐานข้อมูล `sammlocker` แทนการใช้ `root`
3. สร้างตารางและบัญชีผู้ดูแลระบบคนแรก (เลือกวิธีเดียว)
   - command line: `php migrate.php --admin=you@school.ac.th`
   - เบราว์เซอร์: `https://<server>/<path>/migrate.php?admin=you@school.ac.th`

   ระบบจะสุ่มรหัสผ่านและ**แสดงเพียงครั้งเดียว** ให้จดไว้ทันที บัญชีจะถูกสร้างเฉพาะเมื่อยังไม่มีผู้ดูแลระบบในฐานข้อมูล
4. ตั้ง cron สำหรับงานรายวัน (ดูหัวข้อด้านล่าง)

## อัปเดตจากเวอร์ชันเดิม

อัปโหลด `index.php`, `schema_upgrade.php`, `maintenance.php`, `migrate.php`, `.htaccess` แล้วเปิด `migrate.php` หนึ่งครั้ง
(ถ้าไม่ได้เปิด `index.php` จะอัปเกรดตารางเองเมื่อเจอคอลัมน์หรือตารางที่ยังไม่มี)

- บัญชีเดิมที่เก็บรหัสผ่านเป็นข้อความธรรมดา จะถูกแปลงเป็น bcrypt อัตโนมัติเมื่อเจ้าของล็อกอินสำเร็จครั้งถัดไป
- หลังอัปเดต อาจารย์ทุกคนต้องล็อกอินใหม่หนึ่งครั้งเพื่อรับ token
- ถ้า `config.php` เดิมมี `if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS')` ให้แก้เป็น
  `if (isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] === 'OPTIONS')` เพื่อให้ `maintenance.php` รันผ่าน cron ได้โดยไม่มี warning

## การยืนยันตัวตน

- `adminLogin` คืน `token` (สุ่ม 256 บิต) ฐานข้อมูลเก็บเฉพาะ SHA-256 ของ token ในตาราง `admin_sessions`
- คำสั่งของอาจารย์ต้องส่ง `Authorization: Bearer <token>` ไม่งั้นจะได้ `401` (สำรองด้วย `authToken` ใน JSON body กรณีโฮสต์ตัด header ทิ้ง)
- อายุ token กำหนดด้วย `SESSION_TTL_HOURS` (ค่าเริ่มต้น 12 ชั่วโมง) และ `logout` ยกเลิก token ทันที

| ต้องล็อกอิน | สาธารณะ (นักศึกษา / Apps Script) |
|---|---|
| `me`, `logout`, `listRooms`, `createRoom`, `updateRoom`, `deleteRoom`, `regenerateFormSecret`, `resetStudent`, `forceSubmit`, `getDashboard`, `getReport`, `clearLogs` | `ping`, `adminLogin`, `getRoom` (ไม่ส่ง PIN/secret), `joinRoom`, `logViolation`, `heartbeat`, `updateStudentStatus`, `submitExam` (เซิร์ฟเวอร์ตรวจ PIN), `googleFormSubmit` (ตรวจ secret ของห้อง) |

## รายงานหลังสอบ

`getReport&roomCode=...` คืนข้อมูลนักศึกษาทุกคนและเหตุการณ์ทั้งหมดของห้องเรียงตามเวลา
หน้าเว็บนำไปสร้างไฟล์ Excel (3 ชีต: สรุปรายบุคคล / เหตุการณ์ทั้งหมด / ข้อมูลการสอบ) หรือหน้าพิมพ์สำหรับบันทึกเป็น PDF

## งานรายวัน: ลบข้อมูลเก่าและสำรองฐานข้อมูล

```bash
# ทดลองดูก่อนว่าจะลบอะไร
php maintenance.php --dry-run

# cron ทุกวันเวลา 02:30
30 2 * * * php /path/to/api/maintenance.php >> /var/log/sammlocker-maintenance.log 2>&1
```

| ค่าใน `config.php` | ค่าเริ่มต้น | ความหมาย |
|---|---|---|
| `LOG_RETENTION_DAYS` | 365 | ลบบันทึกเหตุการณ์ที่เก่ากว่านี้ |
| `STUDENT_RETENTION_DAYS` | 365 | ลบเซสชันนักศึกษาที่ไม่มีความเคลื่อนไหวนานกว่านี้ |
| `BACKUP_DIR` | `/var/backups/sammlocker` | ที่เก็บไฟล์สำรอง **ต้องอยู่นอก web root** |
| `BACKUP_KEEP_DAYS` | 14 | เก็บไฟล์สำรองย้อนหลังกี่วัน |

ไฟล์สำรองเป็น `mysqldump | gzip` ส่งรหัสผ่านผ่านไฟล์ชั่วคราวสิทธิ์ 600 (ไม่โผล่ใน `ps`)
ระยะเวลาเก็บข้อมูลต้องตรงกับที่แจ้งนักศึกษาในนโยบายความเป็นส่วนตัว (`src/components/Student/PrivacyNoticeDialog.jsx`)
ถ้าเปลี่ยนค่า ให้แก้ข้อความในไฟล์นั้นและเพิ่ม `PRIVACY_NOTICE_VERSION` ด้วย

แนะนำให้คัดลอกไฟล์สำรองออกนอกเซิร์ฟเวอร์ (เช่น rsync ไปเครื่องอื่น) อย่างน้อยสัปดาห์ละครั้ง และทดลองกู้คืนเป็นระยะ:
`gunzip < backup.sql.gz | mysql sammlocker_restore_test`

## Google Form

ดูขั้นตอนในหน้าเว็บ: **จัดการห้องสอบ → ปุ่ม Google Form**

```
นักศึกษากดส่ง Google Form
  → Apps Script (onFormSubmit) POST {action: googleFormSubmit, roomCode, secret, studentId}
  → API บันทึก form_submitted_at (และปลดล็อกถ้าห้องเปิด "ปลดล็อกอัตโนมัติ")
  → หน้าจอนักศึกษาเห็นผลผ่าน heartbeat ภายในไม่กี่วินาที
```

- ลิงก์ที่กรอกไว้ล่วงหน้า: ใส่ `{studentId}`, `{studentName}`, `{roomCode}` ในช่องคำตอบ ระบบจะแทนค่าให้นักศึกษาแต่ละคน
- ลิงก์ `forms.gle` จะถูกแปลงเป็นลิงก์เต็มตอนบันทึกห้อง (ต้องมี PHP cURL)
- `secret` แยกต่อห้อง และสร้างใหม่ได้จากหน้าตั้งค่า (สคริปต์เดิมจะใช้ไม่ได้ทันที)

## ข้อมูลทดลอง

ใช้บนเครื่องทดลองเท่านั้น: `php migrate.php --demo` (เปิดผ่านเว็บไม่ได้)
จะได้บัญชี `demo@example.com` / `demo1234` และห้อง `DEMO01`

## ทดสอบ

```bash
# ต้องมีฐานข้อมูลว่างที่นำเข้า schema.sql แล้ว และบัญชีผู้ดูแลระบบสำหรับทดสอบ
DB_HOST=127.0.0.1 DB_NAME=sammlocker_test DB_USER=root DB_PASS= php -S 127.0.0.1:8765 -t server
API_URL=http://127.0.0.1:8765/index.php ADMIN_EMAIL=ci@example.com ADMIN_PASSWORD=ci-password npm run test:api
```

ต้องใช้ Node 20 ขึ้นไป ขั้นตอนเต็มดูได้ใน `.github/workflows/ci.yml`
