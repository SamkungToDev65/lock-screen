/**
 * Post-exam evidence report: per-student summary + full event trail,
 * exported as .xlsx or as a printable page (browser "Save as PDF").
 */
import { buildXlsx, downloadBlob } from './xlsx';

export const VIOLATION_TYPES = {
  LEFT_FULLSCREEN: 'ออกจากเต็มจอ',
  TAB_SWITCH: 'สลับแท็บ/ยุบจอ',
  BLUR: 'คลิกออกนอกหน้าต่าง',
  WINDOW_BLUR: 'คลิกออกนอกหน้าต่าง',
  SPLIT_SCREEN: 'แบ่งหน้าจอ',
  SCREENSHOT_ATTEMPT: 'พยายามจับภาพ',
  DEVTOOLS: 'เปิด DevTools',
  BROWSER_EXIT: 'ปิด/ออกจากหน้าสอบ',
};

export const EVENT_LABELS = {
  ...VIOLATION_TYPES,
  STUDENT_JOINED: 'เข้าห้องสอบ',
  SUBMITTED: 'ส่งข้อสอบด้วย Exit PIN',
  FORCE_SUBMITTED: 'อาจารย์ส่งแทน',
  FORM_SUBMITTED: 'ส่ง Google Form',
  FORM_SUBMITTED_UNMATCHED: 'ได้รับ Google Form (จับคู่ไม่ได้)',
  EXIT_PIN_FAILED: 'ใส่ Exit PIN ผิด',
  RESET_WARNING: 'อาจารย์ล้างการเตือน',
};

const STATUS_LABELS = {
  ACTIVE: 'กำลังสอบ',
  SUBMITTED: 'ส่งแล้ว',
  ...VIOLATION_TYPES,
};

// Column order for the per-type breakdown (duplicates like WINDOW_BLUR merge into BLUR)
const BREAKDOWN = ['LEFT_FULLSCREEN', 'TAB_SWITCH', 'BLUR', 'SPLIT_SCREEN', 'SCREENSHOT_ATTEMPT', 'DEVTOOLS', 'BROWSER_EXIT'];
const canonical = (t) => (t === 'WINDOW_BLUR' ? 'BLUR' : t);

const parseTime = (v) => {
  if (!v) return null;
  const d = new Date(String(v).replace(' ', 'T'));
  return Number.isNaN(d.getTime()) ? null : d;
};

const minutesBetween = (a, b) => {
  const da = parseTime(a);
  const db = parseTime(b);
  if (!da || !db || db < da) return '';
  return Math.round(((db - da) / 60000) * 10) / 10;
};

/** One summary row per student, derived from the server's event trail. */
export function summarizeReport(report) {
  const byStudent = new Map();
  report.events.forEach((e) => {
    if (!byStudent.has(e.studentId)) byStudent.set(e.studentId, []);
    byStudent.get(e.studentId).push(e);
  });

  return report.students.map((s, idx) => {
    const events = byStudent.get(s.studentId) || [];
    const counts = {};
    events.forEach((e) => {
      const t = canonical(e.eventType);
      counts[t] = (counts[t] || 0) + 1;
    });
    const joins = events.filter((e) => e.eventType === 'STUDENT_JOINED');
    const firstJoin = joins[0]?.timestamp || s.joinedAt;
    const finishedAt = s.submittedAt || s.formSubmittedAt;
    const totalViolations = BREAKDOWN.reduce((sum, t) => sum + (counts[t] || 0), 0);

    const notes = [];
    if (joins.length > 1) notes.push(`เข้าห้องซ้ำ ${joins.length - 1} ครั้ง`);
    if (counts.RESET_WARNING) notes.push(`อาจารย์ล้างการเตือน ${counts.RESET_WARNING} ครั้ง`);
    if (counts.FORCE_SUBMITTED) notes.push('อาจารย์ส่งแทน');
    if (s.status !== 'SUBMITTED') notes.push('ยังไม่ได้ส่ง');

    return {
      no: idx + 1,
      studentId: s.studentId,
      studentName: s.studentName,
      joinedAt: firstJoin || '',
      submittedAt: s.submittedAt || '',
      formSubmittedAt: s.formSubmittedAt || '',
      durationMin: minutesBetween(firstJoin, finishedAt),
      status: STATUS_LABELS[s.status] || s.status,
      totalViolations,
      breakdown: BREAKDOWN.map((t) => counts[t] || 0),
      pinFailures: counts.EXIT_PIN_FAILED || 0,
      notes: notes.join(' · '),
      events,
    };
  });
}

const fileBase = (report) => `รายงานการสอบ_${report.room.roomCode}_${report.generatedAt.slice(0, 10)}`;

export function exportReportXlsx(report) {
  const rows = summarizeReport(report);
  const header = [
    'ลำดับ', 'รหัสนักศึกษา', 'ชื่อ-นามสกุล', 'เข้าห้องสอบ', 'ส่งข้อสอบ (ปลดล็อก)', 'ส่ง Google Form',
    'ใช้เวลา (นาที)', 'สถานะล่าสุด', 'ละเมิดรวม', ...BREAKDOWN.map((t) => VIOLATION_TYPES[t]), 'ใส่ PIN ผิด', 'หมายเหตุ',
  ];
  const summary = [
    header,
    ...rows.map((r) => [
      r.no, r.studentId, r.studentName, r.joinedAt, r.submittedAt, r.formSubmittedAt, r.durationMin, r.status,
      r.totalViolations, ...r.breakdown, r.pinFailures, r.notes,
    ]),
  ];

  const events = [
    ['เวลา', 'รหัสนักศึกษา', 'ชื่อ-นามสกุล', 'เหตุการณ์', 'รหัสเหตุการณ์', 'รายละเอียด'],
    ...report.events.map((e) => [e.timestamp, e.studentId, e.studentName, EVENT_LABELS[e.eventType] || e.eventType, e.eventType, e.details || '']),
  ];

  const info = [
    ['หัวข้อ', 'ข้อมูล'],
    ['รหัสห้องสอบ', report.room.roomCode],
    ['ชื่อการสอบ', report.room.title],
    ['ลิงก์ข้อสอบ', report.room.examUrl],
    ['จำนวนผู้เข้าสอบ', rows.length],
    ['ส่งแล้ว', rows.filter((r) => r.submittedAt).length],
    ['มีการละเมิดอย่างน้อย 1 ครั้ง', rows.filter((r) => r.totalViolations > 0).length],
    ['จำนวนเหตุการณ์ทั้งหมด', report.events.length],
    ['สร้างรายงานเมื่อ', report.generatedAt],
    ['สร้างโดย', report.generatedBy],
    ['แหล่งข้อมูล', 'บันทึกบนเซิร์ฟเวอร์ SAMMLocker (เวลาตามเครื่องผู้สอบเมื่อมี มิฉะนั้นเวลาเซิร์ฟเวอร์)'],
  ];

  const blob = buildXlsx([
    { name: 'สรุปรายบุคคล', rows: summary, widths: [7, 15, 28, 20, 20, 20, 12, 14, 10, ...BREAKDOWN.map(() => 12), 11, 40] },
    { name: 'เหตุการณ์ทั้งหมด', rows: events, widths: [20, 15, 28, 26, 22, 60] },
    { name: 'ข้อมูลการสอบ', rows: info, widths: [28, 70] },
  ]);
  downloadBlob(blob, `${fileBase(report)}.xlsx`);
}

const h = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** HTML document for printing / "Save as PDF" (A4, Thai fonts from the OS). */
export function buildPrintableReport(report) {
  const rows = summarizeReport(report);
  const submitted = rows.filter((r) => r.submittedAt).length;
  const flagged = rows.filter((r) => r.totalViolations > 0).length;

  const summaryRows = rows
    .map(
      (r) => `<tr class="${r.totalViolations > 0 ? 'flag' : ''}">
        <td class="c">${r.no}</td><td class="mono">${h(r.studentId)}</td><td>${h(r.studentName)}</td>
        <td class="mono">${h(r.joinedAt)}</td><td class="mono">${h(r.submittedAt || '-')}</td>
        <td class="c">${h(r.durationMin)}</td><td class="c"><b>${r.totalViolations}</b></td>
        <td>${r.breakdown.map((n, i) => (n ? `${h(VIOLATION_TYPES[BREAKDOWN[i]])} ${n}` : '')).filter(Boolean).join(', ') || '-'}</td>
        <td>${h(r.notes)}</td></tr>`
    )
    .join('');

  const detail = rows
    .filter((r) => r.events.length)
    .map(
      (r) => `<section class="person">
        <h3>${h(r.studentId)} · ${h(r.studentName)} <span>ละเมิด ${r.totalViolations} ครั้ง</span></h3>
        <table><thead><tr><th style="width:150px">เวลา</th><th style="width:170px">เหตุการณ์</th><th>รายละเอียด</th></tr></thead><tbody>
        ${r.events
          .map(
            (e) => `<tr class="${VIOLATION_TYPES[e.eventType] ? 'flag' : ''}"><td class="mono">${h(e.timestamp)}</td>
              <td>${h(EVENT_LABELS[e.eventType] || e.eventType)}</td><td>${h(e.details)}</td></tr>`
          )
          .join('')}
        </tbody></table></section>`
    )
    .join('');

  return `<!doctype html><html lang="th"><head><meta charset="utf-8">
<title>${h(fileBase(report))}</title>
<style>
  @page { size: A4; margin: 14mm 12mm; }
  * { box-sizing: border-box; }
  body { font-family: "Sarabun", "TH Sarabun New", "Leelawadee UI", Tahoma, sans-serif; color: #0f172a; font-size: 12px; margin: 0; padding: 24px; }
  h1 { font-size: 20px; margin: 0 0 4px; } h2 { font-size: 15px; margin: 24px 0 8px; } h3 { font-size: 13px; margin: 14px 0 6px; }
  h3 span { font-weight: 400; color: #475569; margin-left: 8px; }
  .meta { color: #334155; line-height: 1.7; }
  .stats { display: flex; gap: 12px; margin: 14px 0; }
  .stat { border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px 14px; } .stat b { display: block; font-size: 18px; }
  table { width: 100%; border-collapse: collapse; } th, td { border: 1px solid #cbd5e1; padding: 4px 6px; text-align: left; vertical-align: top; }
  th { background: #e2e8f0; font-weight: 700; } tr.flag td { background: #fef2f2; }
  thead { display: table-header-group; } tr, .person h3 { break-inside: avoid; }
  .c { text-align: center; } .mono { font-family: ui-monospace, Consolas, monospace; font-size: 11px; white-space: nowrap; }
  .sign { display: flex; justify-content: flex-end; margin-top: 40px; } .sign div { text-align: center; width: 260px; }
  .foot { margin-top: 18px; color: #64748b; font-size: 10.5px; }
  .toolbar { position: sticky; top: 0; background: #fff; padding: 8px 0 12px; } .toolbar button { font: inherit; padding: 6px 14px; }
  @media print { .toolbar { display: none; } body { padding: 0; } }
</style></head><body>
<div class="toolbar"><button onclick="window.print()">พิมพ์ / บันทึกเป็น PDF</button></div>
<h1>รายงานผลการคุมสอบ</h1>
<div class="meta">
  <div><b>การสอบ:</b> ${h(report.room.title)} &nbsp; <b>รหัสห้อง:</b> ${h(report.room.roomCode)}</div>
  <div><b>สร้างรายงานเมื่อ:</b> ${h(report.generatedAt)} &nbsp; <b>โดย:</b> ${h(report.generatedBy)}</div>
</div>
<div class="stats">
  <div class="stat">ผู้เข้าสอบ<b>${rows.length}</b></div>
  <div class="stat">ส่งแล้ว<b>${submitted}</b></div>
  <div class="stat">มีการละเมิด<b>${flagged}</b></div>
  <div class="stat">เหตุการณ์ทั้งหมด<b>${report.events.length}</b></div>
</div>
<h2>สรุปรายบุคคล</h2>
<table><thead><tr><th>#</th><th>รหัส</th><th>ชื่อ-นามสกุล</th><th>เข้าห้อง</th><th>ส่งข้อสอบ</th><th>นาที</th><th>ละเมิด</th><th>ประเภท</th><th>หมายเหตุ</th></tr></thead>
<tbody>${summaryRows || '<tr><td colspan="9" class="c">ไม่มีผู้เข้าสอบ</td></tr>'}</tbody></table>
<h2>บันทึกเหตุการณ์รายบุคคล</h2>
${detail || '<p>ไม่มีบันทึกเหตุการณ์</p>'}
<div class="sign"><div>ลงชื่อ ......................................................<br>(......................................................)<br>อาจารย์ผู้คุมสอบ</div></div>
<p class="foot">ข้อมูลจากบันทึกบนเซิร์ฟเวอร์ระบบ SAMMLocker เหตุการณ์ "ละเมิด" คือสัญญาณที่เบราว์เซอร์ตรวจพบ
ซึ่งอาจเกิดจากเหตุไม่ได้ตั้งใจ (เช่น การแจ้งเตือนของระบบปฏิบัติการ) ควรพิจารณาประกอบกับข้อเท็จจริงอื่นเสมอ</p>
</body></html>`;
}

/**
 * Open the printable report. Call `openReportWindow()` synchronously inside the
 * click handler (popup blockers), then `fillReportWindow(win, report)` after fetching.
 */
export const openReportWindow = () => {
  const win = window.open('', '_blank');
  if (win) {
    win.document.write('<!doctype html><meta charset="utf-8"><title>กำลังสร้างรายงาน</title><p style="font-family:Tahoma;padding:24px">กำลังสร้างรายงาน...</p>');
  }
  return win;
};

export const fillReportWindow = (win, report) => {
  win.document.open();
  win.document.write(buildPrintableReport(report));
  win.document.close();
  win.focus();
};
