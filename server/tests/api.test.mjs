/**
 * End-to-end API tests against a running server + empty database.
 *
 *   API_URL=http://127.0.0.1:8765/index.php \
 *   ADMIN_EMAIL=ci@example.com ADMIN_PASSWORD=ci-password \
 *   node --test server/tests/
 *
 * The admin account must exist (CI inserts it with a plain-text password to
 * also exercise the automatic upgrade to a bcrypt hash on first login).
 */
import { test, before } from 'node:test';
import assert from 'node:assert/strict';

const API = process.env.API_URL || 'http://127.0.0.1:8765/index.php';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'ci@example.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'ci-password';
const ROOM = `T${Date.now().toString(36).toUpperCase().slice(-6)}`;

let token = '';

async function call(body, { auth = true, method = 'POST' } = {}) {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
  if (auth && token) headers.Authorization = `Bearer ${token}`;
  const res = method === 'GET'
    ? await fetch(`${API}?${new URLSearchParams(body)}`, { headers })
    : await fetch(API, { method: 'POST', headers, body: JSON.stringify(body) });
  const data = await res.json();
  return { status: res.status, ...data };
}

before(async () => {
  const res = await call({ action: 'adminLogin', username: ADMIN_EMAIL, password: ADMIN_PASSWORD }, { auth: false });
  assert.equal(res.success, true, `login failed: ${res.error}`);
  assert.match(res.token, /^[a-f0-9]{64}$/);
  token = res.token;
});

test('ping is public and reports the Google Form feature', async () => {
  const res = await call({ action: 'ping' }, { auth: false, method: 'GET' });
  assert.equal(res.success, true);
  assert.equal(res.features.googleForm, true);
});

test('teacher actions require a valid token', async () => {
  for (const action of ['listRooms', 'getDashboard', 'getReport', 'deleteRoom', 'forceSubmit', 'clearLogs']) {
    const res = await call({ action, roomCode: 'X' }, { auth: false });
    assert.equal(res.status, 401, action);
    assert.equal(res.authRequired, true, action);
  }
  const forged = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${'0'.repeat(64)}` },
    body: JSON.stringify({ action: 'listRooms' }),
  });
  assert.equal(forged.status, 401);
});

test('wrong password is rejected', async () => {
  const res = await call({ action: 'adminLogin', username: ADMIN_EMAIL, password: 'nope' }, { auth: false });
  assert.equal(res.success, false);
  assert.equal(res.token, undefined);
});

test('room lifecycle, PIN privacy and Google Form flow', async () => {
  const created = await call({ action: 'createRoom', roomCode: ROOM.toLowerCase(), title: 'CI', examUrl: 'https://docs.google.com/forms/d/e/x/viewform', exitPin: '5555' });
  assert.equal(created.success, true);
  assert.equal(created.room.roomCode, ROOM);
  assert.match(created.room.formSecret, /^[a-f0-9]{32}$/);

  // Students' endpoint never reveals the PIN or the webhook secret
  const pub = await call({ action: 'getRoom', roomCode: ROOM }, { auth: false, method: 'GET' });
  assert.equal(pub.success, true);
  assert.equal(pub.room.exitPin, undefined);
  assert.equal(pub.room.formSecret, undefined);

  for (const [id, name] of [['6501', 'สมชาย ใจดี'], ['6502', 'สมหญิง รักเรียน']]) {
    const j = await call({ action: 'joinRoom', roomCode: ROOM, studentId: id, studentName: name, consentVersion: '2026-12' }, { auth: false });
    assert.equal(j.success, true);
    assert.equal(j.student.studentName, name);
  }

  const wrongPin = await call({ action: 'submitExam', roomCode: ROOM, studentId: '6501', pin: '0000' }, { auth: false });
  assert.equal(wrongPin.success, false);

  const badSecret = await call({ action: 'googleFormSubmit', roomCode: ROOM, secret: 'x', studentId: '6501' }, { auth: false });
  assert.equal(badSecret.status, 403);

  // Without auto-unlock: recorded, still locked
  const f1 = await call({ action: 'googleFormSubmit', roomCode: ROOM, secret: created.room.formSecret, studentId: '6501' }, { auth: false });
  assert.deepEqual([f1.matched, f1.autoUnlocked], [true, false]);
  const hb1 = await call({ action: 'heartbeat', roomCode: ROOM, studentId: '6501' }, { auth: false });
  assert.equal(hb1.status, 'ACTIVE');
  assert.ok(hb1.formSubmittedAt);

  // With auto-unlock, matched by name: unlocked remotely
  assert.equal((await call({ action: 'updateRoom', roomCode: ROOM, formAutoUnlock: true })).success, true);
  const f2 = await call({ action: 'googleFormSubmit', roomCode: ROOM, secret: created.room.formSecret, studentName: 'สมหญิง รักเรียน' }, { auth: false });
  assert.deepEqual([f2.matched, f2.autoUnlocked], [true, true]);

  // A late violation must not overwrite SUBMITTED
  await call({ action: 'logViolation', roomCode: ROOM, studentId: '6502', eventType: 'BLUR' }, { auth: false });
  await call({ action: 'updateStudentStatus', roomCode: ROOM, studentId: '6502', status: 'ACTIVE' }, { auth: false });
  const hb2 = await call({ action: 'heartbeat', roomCode: ROOM, studentId: '6502' }, { auth: false });
  assert.equal(hb2.status, 'SUBMITTED');

  // Violations increment atomically under concurrency
  await Promise.all(Array.from({ length: 5 }, () =>
    call({ action: 'logViolation', roomCode: ROOM, studentId: '6501', eventType: 'TAB_SWITCH' }, { auth: false })));
  const dash = await call({ action: 'getDashboard', roomCode: ROOM }, { method: 'GET' });
  assert.equal(dash.students.find((s) => s.studentId === '6501').violations, 5);

  const ok = await call({ action: 'submitExam', roomCode: ROOM, studentId: '6501', pin: '5555' }, { auth: false });
  assert.equal(ok.success, true);

  // Post-exam report
  const report = await call({ action: 'getReport', roomCode: ROOM }, { method: 'GET' });
  assert.equal(report.success, true);
  assert.equal(report.students.length, 2);
  const types = report.events.map((e) => e.eventType);
  for (const t of ['STUDENT_JOINED', 'EXIT_PIN_FAILED', 'FORM_SUBMITTED', 'TAB_SWITCH', 'SUBMITTED']) {
    assert.ok(types.includes(t), `report missing ${t}`);
  }
  assert.ok(report.events.some((e) => (e.details || '').includes('2026-12')), 'consent version recorded');

  // Closed rooms refuse new students
  await call({ action: 'updateRoom', roomCode: ROOM, status: 'CLOSED' });
  const closed = await call({ action: 'joinRoom', roomCode: ROOM, studentId: '7', studentName: 'x' }, { auth: false });
  assert.equal(closed.success, false);

  assert.equal((await call({ action: 'deleteRoom', roomCode: ROOM })).success, true);
});

test('logout revokes the token', async () => {
  const login = await call({ action: 'adminLogin', username: ADMIN_EMAIL, password: ADMIN_PASSWORD }, { auth: false });
  const saved = token;
  token = login.token;
  assert.equal((await call({ action: 'me' }, { method: 'GET' })).success, true);
  assert.equal((await call({ action: 'logout' })).success, true);
  assert.equal((await call({ action: 'me' }, { method: 'GET' })).status, 401);
  token = saved;
});
