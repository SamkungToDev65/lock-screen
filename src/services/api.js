/**
 * SAMMLocker REST API client (PHP / MariaDB backend)
 *
 *  - Teacher actions carry a Bearer token issued by `adminLogin`.
 *    A 401 from the server fires `onAuthExpired` listeners (AuthContext logs out).
 *  - Writes that fail because there is no connection go into a persistent
 *    outbox and are re-sent automatically when the browser is back online.
 *    Callers get `{ queued: true }` so the UI can say "not saved yet".
 */

const API_URL_KEY = 'secure_exam_api_url';
const AUTH_TOKEN_KEY = 'secure_exam_auth_token';
const OUTBOX_KEY = 'secure_exam_outbox';
const LOCAL_ROOMS_KEY = 'secure_exam_rooms';
const LOCAL_STUDENTS_KEY = 'secure_exam_students';
const LOCAL_LOGS_KEY = 'secure_exam_logs';

export const DEFAULT_API_URL = 'https://dashboard.bcnlp.ac.th/api/SammLocker/index.php';

// ------------------------------------------------------------------
// Safe localStorage helpers (private mode / blocked storage must not crash)
// ------------------------------------------------------------------
const readJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
};
const writeJson = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (_) {}
};
const readString = (key) => {
  try {
    return localStorage.getItem(key) || '';
  } catch (_) {
    return '';
  }
};
const writeString = (key, value) => {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch (_) {}
};

// ------------------------------------------------------------------
// API URL
// ------------------------------------------------------------------
export const normalizeApiUrl = (url) => {
  let trimmed = (url || '').trim();
  if (!trimmed) return DEFAULT_API_URL;
  trimmed = trimmed.replace(/\.{2,}$/, '').replace(/\/+$/, '');
  if (!trimmed.endsWith('.php')) trimmed = `${trimmed}/index.php`;
  return trimmed;
};
export const normalizeGasUrl = normalizeApiUrl;

export const getApiUrl = () => {
  const stored = readString(API_URL_KEY) || readString('secure_exam_gas_url');
  if (!stored || stored.includes('script.google.com')) {
    writeString(API_URL_KEY, DEFAULT_API_URL);
    return DEFAULT_API_URL;
  }
  const normalized = normalizeApiUrl(stored);
  if (normalized !== stored) writeString(API_URL_KEY, normalized);
  return normalized;
};

export const setApiUrl = (url) => {
  const norm = normalizeApiUrl(url);
  writeString(API_URL_KEY, norm);
  writeString('secure_exam_gas_url', norm);
};
export const getGasUrl = getApiUrl;
export const setGasUrl = setApiUrl;

// ------------------------------------------------------------------
// Auth token
// ------------------------------------------------------------------
export const getAuthToken = () => readString(AUTH_TOKEN_KEY);
export const setAuthToken = (token) => writeString(AUTH_TOKEN_KEY, token);

const authExpiredListeners = new Set();
export const onAuthExpired = (fn) => {
  authExpiredListeners.add(fn);
  return () => authExpiredListeners.delete(fn);
};
const notifyAuthExpired = (message) => {
  setAuthToken('');
  authExpiredListeners.forEach((fn) => {
    try {
      fn(message);
    } catch (_) {}
  });
};

const authHeaders = () => {
  const token = getAuthToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// ------------------------------------------------------------------
// Low-level transport
// ------------------------------------------------------------------
const inFlightRequests = new Map();
const memoryCache = new Map();

const getCache = (key) => {
  const item = memoryCache.get(key);
  if (!item) return null;
  if (Date.now() > item.expiry) {
    memoryCache.delete(key);
    return null;
  }
  return item.value;
};
const setCache = (key, value, ttlMs = 5000) => {
  memoryCache.set(key, { value, expiry: Date.now() + ttlMs });
};
export const invalidateCache = (prefix) => {
  for (const key of memoryCache.keys()) {
    if (!prefix || key.startsWith(prefix)) memoryCache.delete(key);
  }
};

const withTimeout = (ms) => {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), ms) : null;
  return { signal: controller?.signal, done: () => timer && clearTimeout(timer) };
};

const handleResponse = async (res) => {
  let data = null;
  try {
    data = await res.json();
  } catch (_) {
    data = { success: false, error: `HTTP ${res.status}` };
  }
  if (res.status === 401 || data?.authRequired) {
    notifyAuthExpired(data?.error);
    return { success: false, authRequired: true, error: data?.error || 'กรุณาเข้าสู่ระบบใหม่' };
  }
  return data;
};

/** GET with in-flight de-duplication. Network failures resolve to { networkError: true }. */
const apiGet = async (params = {}, timeoutMs = 15000) => {
  const fullUrl = `${getApiUrl()}?${new URLSearchParams(params).toString()}`;
  if (inFlightRequests.has(fullUrl)) return inFlightRequests.get(fullUrl);

  const promise = (async () => {
    const t = withTimeout(timeoutMs);
    try {
      const res = await fetch(fullUrl, {
        method: 'GET',
        headers: { Accept: 'application/json', ...authHeaders() },
        signal: t.signal,
      });
      return await handleResponse(res);
    } catch (err) {
      return { success: false, networkError: true, error: err.message };
    } finally {
      t.done();
      inFlightRequests.delete(fullUrl);
    }
  })();

  inFlightRequests.set(fullUrl, promise);
  return promise;
};

/** POST JSON. Network failures resolve to { networkError: true }. */
const apiPost = async (payload = {}, timeoutMs = 12000) => {
  const t = withTimeout(timeoutMs);
  const token = getAuthToken();
  try {
    const res = await fetch(getApiUrl(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...authHeaders() },
      keepalive: true,
      signal: t.signal,
      // authToken in the body is a fallback for hosts that strip Authorization
      body: JSON.stringify(token ? { ...payload, authToken: token } : payload),
    });
    return await handleResponse(res);
  } catch (err) {
    return { success: false, networkError: true, error: err.message };
  } finally {
    t.done();
  }
};

// ------------------------------------------------------------------
// Offline outbox: writes are kept until the server confirms them
// ------------------------------------------------------------------
const outboxListeners = new Set();
let flushing = false;

const readOutbox = () => readJson(OUTBOX_KEY, []);
const writeOutbox = (items) => {
  writeJson(OUTBOX_KEY, items);
  outboxListeners.forEach((fn) => fn(items.length));
};

export const getOutboxCount = () => readOutbox().length;
export const subscribeOutbox = (fn) => {
  outboxListeners.add(fn);
  fn(getOutboxCount());
  return () => outboxListeners.delete(fn);
};

const enqueue = (payload, label) => {
  const items = readOutbox();
  items.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, payload, label, queuedAt: Date.now() });
  writeOutbox(items.slice(-500));
};

/** Re-send queued writes in order; stops at the first one that still cannot reach the server. */
export const flushOutbox = async () => {
  if (flushing || (typeof navigator !== 'undefined' && navigator.onLine === false)) return;
  flushing = true;
  try {
    for (const item of readOutbox()) {
      const res = await apiPost(item.payload);
      if (res?.networkError || res?.authRequired) break; // keep it; try again later
      writeOutbox(readOutbox().filter((i) => i.id !== item.id));
      if (!res?.success) console.warn(`Queued "${item.label}" rejected by server:`, res?.error);
    }
  } finally {
    flushing = false;
  }
};

const postOrQueue = async (payload, label) => {
  // Keep write order: if older writes are still waiting, queue behind them.
  if (getOutboxCount() > 0) {
    enqueue(payload, label);
    flushOutbox();
    return { success: true, queued: true };
  }
  const res = await apiPost(payload);
  if (res?.networkError) {
    enqueue(payload, label);
    return { success: true, queued: true };
  }
  return res;
};

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => flushOutbox());
  setInterval(() => {
    if (getOutboxCount() > 0) flushOutbox();
  }, 20000);
  setTimeout(() => flushOutbox(), 1500);
}

// ------------------------------------------------------------------
// Local mirror (used for instant UI updates and as a read fallback)
// ------------------------------------------------------------------
const localRooms = () => readJson(LOCAL_ROOMS_KEY, []);
const localStudents = () => readJson(LOCAL_STUDENTS_KEY, []);

function logAuditLocal(roomCode, studentId, studentName, eventType, details) {
  const logs = readJson(LOCAL_LOGS_KEY, []);
  logs.unshift({ timestamp: new Date().toLocaleString('th-TH'), roomCode, studentId, studentName, eventType, details });
  writeJson(LOCAL_LOGS_KEY, logs.slice(0, 300));
}

const updateLocalStudent = (roomCode, studentId, patch) => {
  const students = localStudents();
  const s = students.find((x) => x.roomCode.toUpperCase() === roomCode && x.studentId === studentId);
  if (s) {
    Object.assign(s, typeof patch === 'function' ? patch(s) : patch);
    writeJson(LOCAL_STUDENTS_KEY, students);
  }
  return s;
};

export const getLocalMysqlTimestamp = () => {
  const d = new Date();
  const pad = (n) => n.toString().padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

// ------------------------------------------------------------------
// Connection & auth
// ------------------------------------------------------------------
export const testApiConnection = async (urlToTest) => {
  const target = normalizeApiUrl(urlToTest || getApiUrl());
  try {
    const res = await fetch(`${target}?action=ping`, { headers: { Accept: 'application/json' } });
    const data = await res.json();
    if (data?.success) return data;
    throw new Error(data?.error || 'เซิร์ฟเวอร์ตอบกลับไม่ถูกต้อง');
  } catch (err) {
    throw new Error(`ไม่สามารถเชื่อมต่อ API ได้ (${err.message}): กรุณาตรวจสอบ URL หรือสถานะเซิร์ฟเวอร์`);
  }
};
export const testGasConnection = testApiConnection;

export const adminLogin = async (username, password) => {
  const data = await apiPost({ action: 'adminLogin', username: username.trim(), password });
  if (data?.success && data.user && data.token) {
    setAuthToken(data.token);
    return data;
  }
  if (data?.networkError) {
    return { success: false, error: 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาตรวจสอบอินเทอร์เน็ต' };
  }
  if (data?.success && !data.token) {
    return { success: false, error: 'เซิร์ฟเวอร์ยังเป็นเวอร์ชันเก่า (ไม่ออก token) กรุณาอัปเดต index.php' };
  }
  return { success: false, error: data?.error || 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' };
};
export const adminLoginSheet = adminLogin;

/** Ask the server whether the stored token is still valid. */
export const verifySession = async () => {
  if (!getAuthToken()) return { success: false, authRequired: true };
  return apiGet({ action: 'me' });
};

export const logoutSession = async () => {
  if (getAuthToken()) await apiPost({ action: 'logout' }, 4000);
  setAuthToken('');
  invalidateCache();
};

// ------------------------------------------------------------------
// Rooms (teacher)
// ------------------------------------------------------------------
export const listRooms = async () => {
  const cached = getCache('rooms_list');
  if (cached) return { success: true, rooms: cached };

  const data = await apiGet({ action: 'listRooms' });
  if (data?.success && Array.isArray(data.rooms)) {
    setCache('rooms_list', data.rooms, 10000);
    writeJson(LOCAL_ROOMS_KEY, data.rooms);
    return { success: true, rooms: data.rooms };
  }
  if (data?.authRequired) return { success: false, authRequired: true, rooms: [] };
  return { success: true, rooms: localRooms(), offline: true };
};

export const createRoom = async ({ roomCode, title, examUrl, exitPin, maxViolations = 3, formAutoUnlock = false }) => {
  const normalizedCode = (roomCode || `ROOM-${Math.floor(1000 + Math.random() * 9000)}`).toUpperCase();
  const roomObj = {
    roomCode: normalizedCode,
    title: title || 'ห้องสอบออนไลน์',
    examUrl: examUrl || '',
    exitPin: exitPin || String(Math.floor(1000 + Math.random() * 9000)),
    maxViolations: Number(maxViolations) || 3,
    status: 'ACTIVE',
    formAutoUnlock: Boolean(formAutoUnlock),
    createdAt: new Date().toLocaleString('th-TH'),
  };
  invalidateCache('rooms_list');
  invalidateCache('room_' + normalizedCode);

  const res = await postOrQueue({ action: 'createRoom', ...roomObj }, `สร้างห้อง ${normalizedCode}`);
  if (res?.queued) {
    writeJson(LOCAL_ROOMS_KEY, [roomObj, ...localRooms().filter((r) => r.roomCode !== normalizedCode)]);
    return { success: true, queued: true, room: roomObj };
  }
  if (res?.success && res.room) {
    const synced = { ...roomObj, ...res.room };
    writeJson(LOCAL_ROOMS_KEY, [synced, ...localRooms().filter((r) => r.roomCode !== normalizedCode)]);
    return { success: true, room: synced };
  }
  return { success: false, error: res?.error || 'สร้างห้องสอบไม่สำเร็จ' };
};

export const updateRoom = async (roomCode, updatedFields) => {
  const normalized = roomCode.toUpperCase().trim();
  invalidateCache('rooms_list');
  invalidateCache('room_' + normalized);

  const res = await postOrQueue({ action: 'updateRoom', roomCode: normalized, ...updatedFields }, `แก้ไขห้อง ${normalized}`);
  if (!res?.success) return { success: false, error: res?.error || 'บันทึกห้องสอบไม่สำเร็จ' };

  writeJson(LOCAL_ROOMS_KEY, localRooms().map((r) => (r.roomCode.toUpperCase() === normalized ? { ...r, ...updatedFields } : r)));
  return { success: true, queued: Boolean(res.queued) };
};

export const regenerateFormSecret = async (roomCode) => {
  const normalized = roomCode.toUpperCase().trim();
  invalidateCache('rooms_list');
  const res = await apiPost({ action: 'regenerateFormSecret', roomCode: normalized });
  if (res?.networkError) return { success: false, error: 'ต้องเชื่อมต่ออินเทอร์เน็ตเพื่อสร้างรหัสใหม่' };
  if (!res?.success) return { success: false, error: res?.error || 'สร้างรหัสใหม่ไม่สำเร็จ' };
  return { success: true, formSecret: res.formSecret };
};

export const deleteRoom = async (roomCode) => {
  const normalized = roomCode.toUpperCase().trim();
  invalidateCache('rooms_list');
  invalidateCache('room_' + normalized);

  const res = await postOrQueue({ action: 'deleteRoom', roomCode: normalized }, `ลบห้อง ${normalized}`);
  if (!res?.success) return { success: false, error: res?.error || 'ลบห้องสอบไม่สำเร็จ' };
  writeJson(LOCAL_ROOMS_KEY, localRooms().filter((r) => r.roomCode.toUpperCase() !== normalized));
  return { success: true, queued: Boolean(res.queued) };
};

// ------------------------------------------------------------------
// Rooms & exam (student, public)
// ------------------------------------------------------------------
export const getRoom = async (roomCode) => {
  if (!roomCode) return { success: false, error: 'Missing room code' };
  const normalized = roomCode.toUpperCase().trim();

  const cached = getCache('room_' + normalized);
  if (cached) return { success: true, room: cached };

  const data = await apiGet({ action: 'getRoom', roomCode: normalized });
  if (data?.success && data.room) {
    setCache('room_' + normalized, data.room, 20000);
    return data;
  }
  if (data?.networkError) {
    return { success: false, error: 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง' };
  }
  return { success: false, error: data?.error || 'ไม่พบรหัสห้องสอบนี้ในฐานข้อมูล' };
};

export const joinRoom = async (roomCode, studentId, studentName, { consentVersion = '' } = {}) => {
  const normalized = roomCode.trim().toUpperCase();
  const id = studentId.trim();
  const name = studentName.trim();

  const response = await apiPost({ action: 'joinRoom', roomCode: normalized, studentId: id, studentName: name, consentVersion });
  if (response?.networkError) {
    throw new Error('เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง');
  }
  if (!response?.success) {
    throw new Error(response?.error || 'เซิร์ฟเวอร์ยังยืนยันการเข้าห้องไม่ได้ กรุณาลองอีกครั้ง');
  }

  const now = new Date().toLocaleString('th-TH');
  const student = { roomCode: normalized, studentId: id, studentName: name, joinedAt: now, status: 'ACTIVE', violations: 0, lastPing: now, submittedAt: null, ...(response.student || {}) };
  writeJson(LOCAL_STUDENTS_KEY, [...localStudents().filter((s) => !(s.roomCode === normalized && s.studentId === id)), student]);
  logAuditLocal(normalized, id, name, 'STUDENT_JOINED', 'เข้าสู่ห้องสอบ');
  return { success: true, student };
};

// Burst throttling: one request per student every 2s, the rest merged into a trailing request
const lastViolationSent = new Map();
const violationTimers = new Map();

export const logViolation = async (roomCode, studentId, studentName, eventType, details) => {
  const normalized = roomCode.toUpperCase();
  const s = updateLocalStudent(normalized, studentId, (cur) => ({
    violations: (cur.violations || 0) + 1,
    status: eventType,
    lastPing: new Date().toLocaleString('th-TH'),
  }));
  const violations = s ? s.violations : 1;
  logAuditLocal(normalized, studentId, studentName, eventType, details || 'พบการละเมิดกฎการสอบ');

  const payload = (extraDetails) => ({
    action: 'logViolation',
    roomCode: normalized,
    studentId,
    studentName,
    eventType,
    details: extraDetails,
    clientTimestamp: getLocalMysqlTimestamp(),
  });

  const key = `${normalized}_${studentId}`;
  const nowMs = Date.now();
  if (nowMs - (lastViolationSent.get(key) || 0) > 2000) {
    lastViolationSent.set(key, nowMs);
    // Queued when offline: the evidence reaches the teacher once the device reconnects
    postOrQueue(payload(details), `บันทึกการละเมิด ${studentId}`);
  } else {
    clearTimeout(violationTimers.get(key));
    violationTimers.set(key, setTimeout(() => {
      lastViolationSent.set(key, Date.now());
      violationTimers.delete(key);
      postOrQueue(payload(`${details} (สะสม ${violations} ครั้ง)`), `บันทึกการละเมิด ${studentId}`);
    }, 2100));
  }

  return { success: true, violations, status: eventType };
};

export const updateStudentStatus = async (roomCode, studentId, status) => {
  const normalized = roomCode.toUpperCase();
  updateLocalStudent(normalized, studentId, { status, lastPing: new Date().toLocaleString('th-TH') });
  return apiPost({ action: 'updateStudentStatus', roomCode: normalized, studentId, status });
};

// Heartbeats refresh liveness only, and report remote unlocks back to the exam screen.
export const sendStudentHeartbeat = async (roomCode, studentId) => {
  const normalized = roomCode.toUpperCase();
  updateLocalStudent(normalized, studentId, { lastPing: new Date().toLocaleString('th-TH') });
  return apiPost({ action: 'heartbeat', roomCode: normalized, studentId });
};

/** Submit & unlock. Only the server can verify the Exit PIN. */
export const submitExam = async (roomCode, studentId, studentName, pin) => {
  const normalized = roomCode.toUpperCase();
  const res = await apiPost({ action: 'submitExam', roomCode: normalized, studentId, studentName, pin });
  if (res?.networkError) {
    return { success: false, error: 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ จึงยังตรวจสอบ Exit PIN ไม่ได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง' };
  }
  if (!res?.success) {
    logAuditLocal(normalized, studentId, studentName, 'EXIT_PIN_FAILED', 'รหัส Exit PIN ไม่ถูกต้อง');
    return { success: false, error: res?.error || 'รหัสปลดล็อก (Exit PIN) ไม่ถูกต้อง กรุณาติดต่ออาจารย์ประจำวิชา' };
  }
  const now = new Date().toLocaleString('th-TH');
  updateLocalStudent(normalized, studentId, { status: 'SUBMITTED', submittedAt: now, lastPing: now });
  logAuditLocal(normalized, studentId, studentName, 'SUBMITTED', 'ส่งข้อสอบสำเร็จและปลดล็อกหน้าจอ');
  return { success: true, message: 'ส่งข้อสอบและปลดล็อกเรียบร้อยแล้ว' };
};

// ------------------------------------------------------------------
// Proctoring (teacher)
// ------------------------------------------------------------------
export const resetStudentViolations = async (roomCode, studentId) => {
  const normalized = roomCode.toUpperCase();
  invalidateCache('dash_');
  const res = await postOrQueue({ action: 'resetStudent', roomCode: normalized, studentId }, `ล้างการเตือน ${studentId}`);
  if (!res?.success) return { success: false, error: res?.error || 'ล้างการเตือนไม่สำเร็จ' };
  updateLocalStudent(normalized, studentId, { violations: 0, status: 'ACTIVE' });
  return { success: true, queued: Boolean(res.queued) };
};

export const forceSubmitStudent = async (roomCode, studentId) => {
  const normalized = roomCode.toUpperCase();
  invalidateCache('dash_');
  const res = await postOrQueue({ action: 'forceSubmit', roomCode: normalized, studentId }, `ส่งแทน ${studentId}`);
  if (!res?.success) return { success: false, error: res?.error || 'ส่งข้อสอบแทนไม่สำเร็จ' };
  updateLocalStudent(normalized, studentId, { status: 'SUBMITTED', submittedAt: new Date().toLocaleString('th-TH') });
  return { success: true, queued: Boolean(res.queued) };
};

export const getDashboardData = async (roomCode, bypassCache = false, limit = 0, offset = 0) => {
  const normalized = roomCode ? roomCode.toUpperCase().trim() : '';
  const cacheKey = `dash_${normalized}_${limit}_${offset}`;
  if (!bypassCache) {
    const cached = getCache(cacheKey);
    if (cached) return cached;
  }

  const params = { action: 'getDashboard', roomCode: normalized };
  if (limit > 0) {
    params.limit = limit;
    params.offset = offset;
  }
  const data = await apiGet(params);
  if (data?.success) {
    const result = {
      success: true,
      students: data.students || [],
      totalStudents: data.totalStudents !== undefined ? data.totalStudents : (data.students || []).length,
      logs: data.logs || [],
      source: 'MARIADB_API',
    };
    setCache(cacheKey, result, 3000);
    return result;
  }
  if (data?.authRequired) return { success: false, authRequired: true, students: [], totalStudents: 0, logs: [] };

  // Offline: show what this device last saw, clearly marked as stale
  const students = localStudents().filter((s) => !normalized || s.roomCode.toUpperCase() === normalized);
  const logs = readJson(LOCAL_LOGS_KEY, []).filter((l) => !normalized || l.roomCode.toUpperCase() === normalized);
  return {
    success: true,
    offline: true,
    students: limit > 0 ? students.slice(offset, offset + limit) : students,
    totalStudents: students.length,
    logs: logs.slice(0, 50),
    source: 'LOCAL_SYNC',
  };
};

/** Full evidence report for one room (all students + every event). */
export const getReport = async (roomCode) => {
  const data = await apiGet({ action: 'getReport', roomCode: roomCode.toUpperCase().trim() }, 30000);
  if (data?.networkError) return { success: false, error: 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ รายงานต้องดึงจากเซิร์ฟเวอร์เท่านั้น' };
  if (!data?.success) return { success: false, error: data?.error || 'ดึงข้อมูลรายงานไม่สำเร็จ' };
  return data;
};

export const clearAuditLogs = async (roomCode) => {
  invalidateCache('dash_');
  const res = await postOrQueue({ action: 'clearLogs', roomCode: roomCode || '' }, 'ล้างบันทึกเหตุการณ์');
  if (!res?.success) return { success: false, error: res?.error || 'ล้างบันทึกไม่สำเร็จ' };
  writeJson(LOCAL_LOGS_KEY, []);
  return { success: true, queued: Boolean(res.queued) };
};
