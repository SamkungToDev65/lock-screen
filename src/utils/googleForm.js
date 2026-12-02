/**
 * Google Form helpers: embed-URL normalisation, student pre-fill placeholders,
 * and the Apps Script that reports submissions back to the SAMMLocker API.
 */

export const PREFILL_PLACEHOLDERS = ['{studentId}', '{studentName}', '{roomCode}'];

export const isGoogleFormUrl = (value) => {
  try {
    const url = new URL(value);
    return (
      url.hostname === 'forms.gle' ||
      (url.hostname === 'docs.google.com' && url.pathname.startsWith('/forms/'))
    );
  } catch (_) {
    return false;
  }
};

export const hasPrefillPlaceholder = (value = '') => {
  const decoded = safeDecode(value);
  return PREFILL_PLACEHOLDERS.some((p) => decoded.includes(p));
};

function safeDecode(value) {
  try {
    return decodeURIComponent(value.replace(/\+/g, ' '));
  } catch (_) {
    return value;
  }
}

/**
 * Turn the teacher's exam link into the URL loaded in the exam iframe:
 *  - Google Drive file links  -> /preview
 *  - Google Form links        -> /viewform?embedded=true (also fixes /edit links)
 *  - {studentId} {studentName} {roomCode} placeholders (from a Google Forms
 *    "Get pre-filled link") are replaced with the current student's values.
 */
export const buildExamEmbedUrl = (value, { studentId = '', studentName = '', roomCode = '' } = {}) => {
  if (!value) return value;
  let url;
  try {
    url = new URL(value.trim());
  } catch (_) {
    return value;
  }

  if (url.hostname === 'drive.google.com') {
    const fileId = url.pathname.match(/^\/file\/d\/([^/]+)/i)?.[1] || url.searchParams.get('id');
    if (fileId) {
      url.pathname = `/file/d/${fileId}/preview`;
      url.search = '';
    }
    return url.toString();
  }

  if (url.hostname === 'docs.google.com' && url.pathname.startsWith('/forms/')) {
    // A teacher may paste the editor link by mistake; students need the viewer.
    url.pathname = url.pathname.replace(/\/(edit|prefill)\/?$/, '/viewform');
    if (url.pathname.endsWith('/viewform')) {
      url.searchParams.set('embedded', 'true');
    }
  }

  const replacements = {
    '{studentId}': studentId,
    '{studentName}': studentName,
    '{roomCode}': roomCode,
  };
  const params = [...url.searchParams.entries()];
  if (params.some(([, v]) => PREFILL_PLACEHOLDERS.some((p) => v.includes(p)))) {
    url.search = '';
    params.forEach(([k, v]) => {
      let next = v;
      Object.entries(replacements).forEach(([ph, val]) => {
        next = next.split(ph).join(val);
      });
      url.searchParams.append(k, next);
    });
  }

  return url.toString();
};

/**
 * Apps Script for the exam's Google Form. Installed once per form; on every
 * submission it posts the student's ID to the API so the dashboard updates
 * (and the student is unlocked automatically when the room allows it).
 */
export const buildAppsScript = ({ apiUrl, roomCode, formSecret }) => `/**
 * SAMMLocker × Google Form  (ห้องสอบ ${roomCode})
 * วิธีติดตั้ง: ดูขั้นตอนในหน้า "เชื่อมต่อ Google Form" ของระบบ SAMMLocker
 */
const SAMMLOCKER_API = '${apiUrl}';
const ROOM_CODE = '${roomCode}';
const SECRET = '${formSecret}';

// คำถามที่ถือเป็น "รหัสนักศึกษา" และ "ชื่อ-นามสกุล" (เทียบกับชื่อคำถามในฟอร์ม)
const STUDENT_ID_QUESTION = /รหัส|student\\s*id|id\\s*no/i;
const STUDENT_NAME_QUESTION = /ชื่อ|name/i;

function onFormSubmit(e) {
  const response = e.response;
  let studentId = '';
  let studentName = '';
  response.getItemResponses().forEach(function (r) {
    const title = r.getItem().getTitle();
    const answer = String(r.getResponse() || '').trim();
    if (!studentId && STUDENT_ID_QUESTION.test(title)) studentId = answer;
    else if (!studentName && STUDENT_NAME_QUESTION.test(title)) studentName = answer;
  });

  const res = UrlFetchApp.fetch(SAMMLOCKER_API, {
    method: 'post',
    contentType: 'application/json',
    muteHttpExceptions: true,
    payload: JSON.stringify({
      action: 'googleFormSubmit',
      roomCode: ROOM_CODE,
      secret: SECRET,
      studentId: studentId,
      studentName: studentName,
      email: response.getRespondentEmail() || '',
      responseId: response.getId(),
    }),
  });
  console.log(res.getResponseCode() + ' ' + res.getContentText());
}

// รันฟังก์ชันนี้ 1 ครั้งเพื่อติดตั้ง Trigger (และกดอนุญาตสิทธิ์)
function setupSammLocker() {
  const form = FormApp.getActiveForm();
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'onFormSubmit') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('onFormSubmit').forForm(form).onFormSubmit().create();
  const ping = UrlFetchApp.fetch(SAMMLOCKER_API + '?action=ping', { muteHttpExceptions: true });
  console.log('ติดตั้งเรียบร้อย · API: ' + ping.getResponseCode());
}
`;
