import React, { useState, useEffect } from 'react';
import {
  Card,
  TextField,
  Button,
  Typography,
  Box,
  Alert,
  InputAdornment,
  Stack,
  FormControlLabel,
  Checkbox,
  CircularProgress,
  Paper,
  Skeleton,
  Dialog,
  DialogTitle,
  DialogContent,
  LinearProgress,
} from '@mui/material';
import {
  ShieldAlert,
  CheckCircle2,
  User,
  Maximize2,
  BookOpen,
} from 'lucide-react';
import { getRoom, joinRoom } from '../../services/api';
import PrivacyNoticeDialog, { PRIVACY_NOTICE_VERSION } from '../Student/PrivacyNoticeDialog';

/** Student "join exam" form, including the 5-second preparation dialog. */
export default function StudentJoinForm({ initialRoomCode = '', onStartExam }) {
  const [roomCode, setRoomCode] = useState(initialRoomCode || '');
  const [studentId, setStudentId] = useState('');
  const [studentName, setStudentName] = useState('');
  const [roomInfo, setRoomInfo] = useState(null);
  const [checkingRoom, setCheckingRoom] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [loadingStudent, setLoadingStudent] = useState(false);
  const [loadingElapsed, setLoadingElapsed] = useState(0);
  const [errorStudent, setErrorStudent] = useState('');

  useEffect(() => {
    if (!loadingStudent) {
      setLoadingElapsed(0);
      return undefined;
    }
    const startedAt = Date.now();
    const timer = setInterval(() => setLoadingElapsed((Date.now() - startedAt) / 1000), 100);
    return () => clearInterval(timer);
  }, [loadingStudent]);

  const checkRoom = async (code) => {
    if (!code || !code.trim()) {
      setRoomInfo(null);
      return;
    }
    setCheckingRoom(true);
    try {
      const res = await getRoom(code.trim());
      if (res.success && res.room) {
        setRoomInfo(res.room);
        setErrorStudent('');
      } else {
        setRoomInfo(null);
      }
    } catch {
      setRoomInfo(null);
    } finally {
      setCheckingRoom(false);
    }
  };

  useEffect(() => {
    if (initialRoomCode) {
      setRoomCode(initialRoomCode.toUpperCase());
      checkRoom(initialRoomCode);
    }
  }, [initialRoomCode]);

  const handleStudentSubmit = async (e) => {
    e.preventDefault();
    setErrorStudent('');

    if (!roomCode.trim()) {
      setErrorStudent('กรุณาระบุรหัสห้องสอบ');
      return;
    }
    if (!studentId.trim()) {
      setErrorStudent('กรุณากรอกรหัสนักศึกษา');
      return;
    }
    if (!studentName.trim()) {
      setErrorStudent('กรุณากรอกชื่อ-นามสกุล');
      return;
    }
    if (!agreed) {
      setErrorStudent('กรุณาทำเครื่องหมายยอมรับกฎการสอบและนโยบายความเป็นส่วนตัว');
      return;
    }

    // Keep the fullscreen request inside the user click before waiting on the
    // stagger timer or network; browser user activation may otherwise expire.
    try {
      const root = document.documentElement;
      if (root.requestFullscreen) await root.requestFullscreen();
      else if (root.webkitRequestFullscreen) await root.webkitRequestFullscreen();
    } catch (fsErr) {
      console.warn('Fullscreen request prompt notice:', fsErr);
    }

    const loadingStartedAt = Date.now();
    setLoadingElapsed(0);
    setLoadingStudent(true);
    try {
      const rRes = await getRoom(roomCode.trim());
      if (!rRes.success || !rRes.room) {
        setErrorStudent(rRes.error || 'ไม่พบห้องสอบที่ระบุ กรุณาตรวจสอบรหัสห้องอีกครั้ง');
        const remaining = 5000 - (Date.now() - loadingStartedAt);
        if (remaining > 0) await new Promise((resolve) => setTimeout(resolve, remaining));
        return;
      }

      const jRes = await joinRoom(roomCode.trim(), studentId.trim(), studentName.trim(), { consentVersion: PRIVACY_NOTICE_VERSION });
      if (jRes.success) {
        const remaining = 5000 - (Date.now() - loadingStartedAt);
        if (remaining > 0) await new Promise((resolve) => setTimeout(resolve, remaining));
        if (onStartExam) {
          onStartExam({
            room: rRes.room,
            student: jRes.student,
          });
        }
      } else {
        setErrorStudent(jRes.error || 'เกิดข้อผิดพลาดในการลงทะเบียนเข้าห้องสอบ');
      }
    } catch (err) {
      const remaining = 5000 - (Date.now() - loadingStartedAt);
      if (remaining > 0) await new Promise((resolve) => setTimeout(resolve, remaining));
      setErrorStudent(err.message || 'ไม่สามารถบันทึกการเข้าห้องได้ กรุณาลองอีกครั้ง');
    } finally {
      setLoadingStudent(false);
    }
  };

  return (
    <>
      <Box sx={{ animation: 'fadeIn 0.25s ease' }}>
        {errorStudent && (
          <Alert severity="error" sx={{ mb: 2.5, borderRadius: 2.5, fontSize: '0.85rem' }}>
            {errorStudent}
          </Alert>
        )}

        {/* Form matching media_1793877868556_9fd60749.png exactly */}
        <form onSubmit={handleStudentSubmit}>
          <Stack spacing={2.2}>
            {/* 1. Room Code */}
            <TextField
              fullWidth
              label="รหัสห้องสอบ (Room Code) *"
              placeholder="เช่น CS101"
              value={roomCode}
              onChange={(e) => {
                const val = e.target.value.toUpperCase();
                setRoomCode(val);
                checkRoom(val);
              }}
              InputLabelProps={{
                shrink: true,
                sx: {
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  color: '#334155',
                  '&.Mui-focused': { color: '#1d4ed8' },
                },
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Typography sx={{ fontWeight: 800, fontSize: '1.3rem', color: '#94a3b8', mr: 0.5 }}>#</Typography>
                  </InputAdornment>
                ),
                sx: {
                  borderRadius: '16px',
                  backgroundColor: '#ffffff',
                  fontSize: '1.15rem',
                  fontWeight: 800,
                  letterSpacing: '0.06em',
                  minHeight: '58px',
                  '& fieldset': {
                    borderColor: '#cbd5e1',
                    borderWidth: '1.5px',
                  },
                  '&:hover fieldset': {
                    borderColor: '#94a3b8',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: '#2563eb',
                    borderWidth: '2px',
                  },
                },
              }}
            />

            {/* Room Preview Pill (or Skeleton while checking) */}
            {checkingRoom ? (
              <Paper
                elevation={0}
                sx={{
                  p: 1.8,
                  borderRadius: '20px',
                  backgroundColor: '#f8fafc',
                  border: '1.5px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.8,
                }}
              >
                <Skeleton variant="circular" width={44} height={44} />
                <Box sx={{ flex: 1 }}>
                  <Skeleton variant="text" width="65%" height={24} sx={{ borderRadius: 1 }} />
                  <Skeleton variant="text" width="40%" height={18} sx={{ borderRadius: 1, mt: 0.5 }} />
                </Box>
              </Paper>
            ) : roomInfo && (
              <Paper
                elevation={0}
                sx={{
                  p: 1.8,
                  borderRadius: '20px',
                  backgroundColor: '#eff6ff',
                  border: '1.5px solid #bfdbfe',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.8,
                  transition: 'all 0.2s ease',
                }}
              >
                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    backgroundColor: '#dbeafe',
                    color: '#2563eb',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    shrink: 0,
                  }}
                >
                  <BookOpen className="w-5 h-5" />
                </Box>
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography
                    variant="subtitle2"
                    sx={{
                      fontWeight: 800,
                      color: '#1e3a8a',
                      fontSize: '0.95rem',
                      lineHeight: 1.3,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {roomInfo.title || 'ห้องสอบออนไลน์'}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      color: '#2563eb',
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 0.5,
                      mt: 0.3,
                    }}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                    ห้องสอบพร้อมเริ่มทำข้อสอบ
                  </Typography>
                </Box>
              </Paper>
            )}

            {/* 2. Student ID */}
            <TextField
              fullWidth
              label="รหัสนักศึกษา (Student ID) *"
              placeholder="เช่น 64010234 หรือ 12345"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              InputLabelProps={{
                shrink: true,
                sx: {
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  color: '#334155',
                  '&.Mui-focused': { color: '#1d4ed8' },
                },
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Typography sx={{ fontWeight: 800, fontSize: '1.2rem', color: '#94a3b8', mr: 0.5 }}>#</Typography>
                  </InputAdornment>
                ),
                sx: {
                  borderRadius: '16px',
                  backgroundColor: '#ffffff',
                  fontSize: '1.02rem',
                  fontWeight: 600,
                  minHeight: '58px',
                  '& fieldset': {
                    borderColor: '#cbd5e1',
                    borderWidth: '1.5px',
                  },
                  '&:hover fieldset': {
                    borderColor: '#94a3b8',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: '#2563eb',
                    borderWidth: '2px',
                  },
                },
              }}
            />

            {/* 3. Full Name */}
            <TextField
              fullWidth
              label="ชื่อ - นามสกุล (Full Name) *"
              placeholder="เช่น สมชาย ใจดี"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              InputLabelProps={{
                shrink: true,
                sx: {
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  color: '#334155',
                  '&.Mui-focused': { color: '#1d4ed8' },
                },
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <User className="w-5 h-5 text-slate-400 mr-0.5" />
                  </InputAdornment>
                ),
                sx: {
                  borderRadius: '16px',
                  backgroundColor: '#ffffff',
                  fontSize: '1.02rem',
                  fontWeight: 600,
                  minHeight: '58px',
                  '& fieldset': {
                    borderColor: '#cbd5e1',
                    borderWidth: '1.5px',
                  },
                  '&:hover fieldset': {
                    borderColor: '#94a3b8',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: '#2563eb',
                    borderWidth: '2px',
                  },
                },
              }}
            />

            {/* 4. Rules & Safety Agreement Card */}
            <Paper
              variant="outlined"
              sx={{
                p: { xs: 2, sm: 2.2 },
                borderRadius: '20px',
                backgroundColor: '#f8fafc',
                borderColor: '#e2e8f0',
                borderWidth: '1.5px',
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mb: 1.2 }}>
                <Box
                  sx={{
                    width: 26,
                    height: 26,
                    borderRadius: '50%',
                    backgroundColor: '#fee2e2',
                    color: '#dc2626',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    shrink: 0,
                  }}
                >
                  <ShieldAlert className="w-4 h-4" />
                </Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0f172a', fontSize: '0.88rem' }}>
                  กฎระเบียบและข้อตกลงความปลอดภัยในการสอบ:
                </Typography>
              </Box>

              <Stack spacing={0.6} sx={{ pl: 0.5 }}>
                <Typography variant="caption" sx={{ color: '#475569', fontSize: '0.8rem', lineHeight: 1.6, display: 'block' }}>
                  • เมื่อกดเริ่มทำข้อสอบ หน้าจอจะเข้าสู่ <strong>โหมดเต็มจอ (Fullscreen)</strong> ทันที
                </Typography>
                <Typography variant="caption" sx={{ color: '#475569', fontSize: '0.8rem', lineHeight: 1.6, display: 'block' }}>
                  • ระบบจะ <strong>บล็อกคลิกขวา</strong> และคีย์ลัดคัดลอก/ดูซอร์สโค้ดตลอดการสอบ
                </Typography>
                <Typography variant="caption" sx={{ color: '#475569', fontSize: '0.8rem', lineHeight: 1.6, display: 'block' }}>
                  • ระบบตรวจจับทันทีเมื่อ <strong>สลับแท็บ, หลุดเต็มจอ หรือเปิดหน้าต่างอื่น</strong> และบันทึกลงรายงานอาจารย์
                </Typography>
                <Typography variant="caption" sx={{ color: '#475569', fontSize: '0.8rem', lineHeight: 1.6, display: 'block' }}>
                  • เมื่อทำข้อสอบเสร็จ ต้องติดต่ออาจารย์เพื่อขอ <strong>Exit PIN</strong> ในการปลดล็อกส่งข้อสอบ
                </Typography>
                <Typography variant="caption" sx={{ color: '#475569', fontSize: '0.8rem', lineHeight: 1.6, display: 'block' }}>
                  • ระบบบันทึกรหัส ชื่อ เวลาเข้า-ส่ง และเหตุการณ์ที่ตรวจพบ <strong>ไม่บันทึกภาพหรือเสียง</strong>{' '}
                  <Box
                    component="button"
                    type="button"
                    onClick={() => setPrivacyOpen(true)}
                    sx={{ p: 0, border: 0, background: 'none', color: '#1d4ed8', fontWeight: 800, fontSize: 'inherit', textDecoration: 'underline', cursor: 'pointer' }}
                  >
                    อ่านนโยบายความเป็นส่วนตัว
                  </Box>
                </Typography>
              </Stack>
            </Paper>

            {/* 5. Checkbox Agreement */}
            <FormControlLabel
              control={
                <Checkbox
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  color="primary"
                  sx={{
                    p: 0.8,
                    '&.Mui-checked': { color: '#1d4ed8' },
                    '& .MuiSvgIcon-root': { fontSize: 24 },
                  }}
                />
              }
              label={
                <Typography variant="body2" sx={{ fontWeight: 700, color: '#0f172a', fontSize: '0.88rem' }}>
                  ข้าพเจ้ายอมรับกฎการสอบข้างต้น และรับทราบนโยบายความเป็นส่วนตัวในการเก็บข้อมูลการสอบ
                </Typography>
              }
            />

            {/* 6. Action Button */}
            <Button
              type="submit"
              variant="contained"
              fullWidth
              disabled={loadingStudent}
              sx={{
                minHeight: '56px',
                fontWeight: 800,
                fontSize: '1.02rem',
                borderRadius: '18px',
                background: 'linear-gradient(90deg, #1d4ed8 0%, #2563eb 100%)',
                boxShadow: '0 8px 24px -4px rgba(37, 99, 235, 0.4)',
                textTransform: 'none',
                letterSpacing: '0.01em',
                '&:hover': {
                  background: 'linear-gradient(90deg, #1e40af 0%, #1d4ed8 100%)',
                  boxShadow: '0 12px 28px -4px rgba(37, 99, 235, 0.5)',
                },
              }}
              startIcon={loadingStudent ? <CircularProgress size={20} color="inherit" /> : <Maximize2 className="w-5 h-5" />}
            >
              {loadingStudent ? 'กำลังเข้าสู่ห้องสอบ...' : 'เริ่มทำข้อสอบ (เข้าโหมดเต็มจอ)'}
            </Button>
          </Stack>
        </form>
      </Box>

      <Dialog
        open={loadingStudent}
        disableEscapeKeyDown
        aria-labelledby="student-join-loading-title"
        PaperProps={{ sx: { width: 'min(420px, calc(100% - 32px))', borderRadius: 4, p: 1 } }}
      >
        <DialogTitle id="student-join-loading-title" sx={{ textAlign: 'center', pt: 3, fontWeight: 800 }}>
          กำลังเข้าสู่ห้องสอบ
        </DialogTitle>
        <DialogContent sx={{ textAlign: 'center', pb: 3 }}>
          <Box sx={{ width: 56, height: 56, mx: 'auto', mb: 2, color: '#2563eb' }}>
            <CircularProgress size={56} thickness={4} aria-label="กำลังโหลด" />
          </Box>
          <Typography variant="h6" sx={{ color: '#0f172a', fontWeight: 800, mb: 0.5 }}>
            {roomInfo?.title || roomCode || 'กำลังตรวจสอบห้องสอบ'}
          </Typography>
          <Typography variant="body2" sx={{ color: '#475569', mb: 2 }}>
            ห้อง {roomCode || '—'} · {studentName || 'ผู้เข้าสอบ'}
          </Typography>
          <LinearProgress
            variant="determinate"
            value={Math.min(100, (loadingElapsed / 5) * 100)}
            sx={{ height: 8, borderRadius: 8, mb: 1.25, bgcolor: '#dbeafe', '& .MuiLinearProgress-bar': { borderRadius: 8 } }}
          />
          <Typography variant="body2" aria-live="polite" sx={{ color: '#334155', fontWeight: 700 }}>
            {loadingElapsed < 5
              ? `กำลังเตรียมข้อมูล ${Math.min(5, Math.floor(loadingElapsed) + 1)} / 5 วินาที`
              : 'กำลังรอการยืนยันจากเซิร์ฟเวอร์...'}
          </Typography>
          <Typography variant="caption" sx={{ display: 'block', color: '#64748b', mt: 1 }}>
            กรุณาอย่าปิดหน้านี้
          </Typography>
        </DialogContent>
      </Dialog>

      <PrivacyNoticeDialog open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </>
  );
}
