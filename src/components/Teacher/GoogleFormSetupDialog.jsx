import React, { useEffect, useMemo, useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Stack,
  Alert,
  Switch,
  FormControlLabel,
  Chip,
  IconButton,
  CircularProgress,
} from '@mui/material';
import { ClipboardCheck, Copy, FileText, RefreshCw, X, CheckCircle2, AlertTriangle } from 'lucide-react';
import { getApiUrl, regenerateFormSecret, updateRoom } from '../../services/api';
import { buildAppsScript, hasPrefillPlaceholder, isGoogleFormUrl } from '../../utils/googleForm';

const Step = ({ n, title, children }) => (
  <Box sx={{ display: 'flex', gap: 1.5 }}>
    <Box
      sx={{
        width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
        bgcolor: '#1d4ed8', color: '#fff', fontWeight: 800, fontSize: '0.85rem',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}
    >
      {n}
    </Box>
    <Box sx={{ flex: 1, minWidth: 0 }}>
      <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary', mb: 0.5 }}>
        {title}
      </Typography>
      <Box sx={{ fontSize: '0.85rem', color: '#334155', lineHeight: 1.7 }}>{children}</Box>
    </Box>
  </Box>
);

const Code = ({ children }) => (
  <Box component="code" sx={{ fontFamily: 'monospace', bgcolor: '#f1f5f9', px: 0.75, py: 0.25, borderRadius: 1, fontWeight: 700, color: '#0f172a' }}>
    {children}
  </Box>
);

export default function GoogleFormSetupDialog({ open, onClose, room, onRoomUpdated }) {
  const [secret, setSecret] = useState(room?.formSecret || '');
  const [autoUnlock, setAutoUnlock] = useState(Boolean(room?.formAutoUnlock));
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setSecret(room?.formSecret || '');
    setAutoUnlock(Boolean(room?.formAutoUnlock));
    setCopied(false);
    setError('');
  }, [open, room]);

  const script = useMemo(
    () => (room && secret ? buildAppsScript({ apiUrl: getApiUrl(), roomCode: room.roomCode, formSecret: secret }) : ''),
    [room, secret]
  );

  if (!room) return null;

  const isForm = isGoogleFormUrl(room.examUrl);
  const hasPrefill = hasPrefillPlaceholder(room.examUrl);

  const copyScript = async () => {
    try {
      await navigator.clipboard.writeText(script);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (_) {
      setError('คัดลอกอัตโนมัติไม่ได้ กรุณาเลือกโค้ดแล้วกด Ctrl+C');
    }
  };

  const toggleAutoUnlock = async (checked) => {
    setAutoUnlock(checked);
    setError('');
    const res = await updateRoom(room.roomCode, { formAutoUnlock: checked });
    if (!res.success) {
      setAutoUnlock(!checked);
      setError(res.error);
      return;
    }
    onRoomUpdated?.({ ...room, formAutoUnlock: checked });
  };

  const handleRegenerate = async () => {
    if (!window.confirm('สร้างรหัสเชื่อมต่อใหม่? สคริปต์เดิมที่ติดตั้งในฟอร์มจะใช้งานไม่ได้ ต้องวางโค้ดใหม่')) return;
    setBusy(true);
    setError('');
    const res = await regenerateFormSecret(room.roomCode);
    setBusy(false);
    if (!res.success) {
      setError(res.error);
      return;
    }
    setSecret(res.formSecret);
    onRoomUpdated?.({ ...room, formSecret: res.formSecret });
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth scroll="paper" PaperProps={{ sx: { borderRadius: 4, m: { xs: 1, sm: 4 } } }}>
      <DialogTitle sx={{ p: 2.5, bgcolor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{ width: 38, height: 38, borderRadius: 2, bgcolor: '#f3e8ff', color: '#7e22ce', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <FileText className="w-5 h-5" />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
              เชื่อมต่อ Google Form
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              ห้อง {room.roomCode} · {room.title}
            </Typography>
          </Box>
          <IconButton onClick={onClose} aria-label="ปิด">
            <X className="w-5 h-5" />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent sx={{ p: { xs: 2, sm: 3 } }}>
        <Stack spacing={3} sx={{ pt: 1 }}>
          <Typography variant="body2" sx={{ color: '#334155' }}>
            เมื่อเชื่อมต่อแล้ว ทันทีที่นักศึกษากด <strong>ส่ง</strong> ใน Google Form แดชบอร์ดจะแสดงว่าส่งแล้ว
            และ (ถ้าเปิดไว้) ระบบจะปลดล็อกหน้าจอนักศึกษาให้เองโดยไม่ต้องใช้ Exit PIN
          </Typography>

          {!isForm && (
            <Alert severity="warning" icon={<AlertTriangle className="w-5 h-5" />} sx={{ borderRadius: 2 }}>
              ลิงก์ข้อสอบของห้องนี้ยังไม่ใช่ Google Form ให้แก้ไขห้องสอบแล้วใส่ลิงก์ Google Form ก่อน
            </Alert>
          )}
          {error && <Alert severity="error" sx={{ borderRadius: 2 }}>{error}</Alert>}

          <Box sx={{ p: 2, borderRadius: 2.5, border: '1px solid #e2e8f0', bgcolor: autoUnlock ? '#ecfdf5' : '#fff' }}>
            <FormControlLabel
              control={<Switch checked={autoUnlock} onChange={(e) => toggleAutoUnlock(e.target.checked)} />}
              label={
                <Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>ปลดล็อกอัตโนมัติเมื่อส่งฟอร์ม</Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    ปิดไว้ = นักศึกษายังต้องขอ Exit PIN จากอาจารย์ แต่แดชบอร์ดจะแสดงว่าส่งฟอร์มแล้ว
                  </Typography>
                </Box>
              }
            />
          </Box>

          <Step n={1} title="ให้ฟอร์มกรอกรหัสและชื่อนักศึกษาให้อัตโนมัติ (แนะนำ)">
            ในหน้าแก้ไขฟอร์ม กด <Code>⋮</Code> → <strong>รับลิงก์ที่กรอกไว้ล่วงหน้า</strong> แล้วพิมพ์
            {' '}<Code>{'{studentId}'}</Code> ในช่องรหัสนักศึกษา และ <Code>{'{studentName}'}</Code> ในช่องชื่อ
            → กด <strong>รับลิงก์</strong> → คัดลอกลิงก์มาใส่เป็น “ลิงก์ข้อสอบ” ของห้องนี้
            <Box sx={{ mt: 1 }}>
              {hasPrefill ? (
                <Chip size="small" color="success" icon={<CheckCircle2 className="w-3.5 h-3.5" />} label="ลิงก์ของห้องนี้ตั้งค่ากรอกอัตโนมัติแล้ว" sx={{ fontWeight: 700 }} />
              ) : (
                <Chip size="small" variant="outlined" label="ยังไม่ได้ตั้งค่า (ไม่บังคับ แต่ช่วยให้จับคู่คำตอบได้แม่นยำ)" sx={{ fontWeight: 600 }} />
              )}
            </Box>
          </Step>

          <Step n={2} title="ติดตั้งสคริปต์ในฟอร์ม">
            ในหน้าแก้ไขฟอร์ม กด <Code>⋮</Code> → <strong>Apps Script</strong> → ลบโค้ดเดิมทั้งหมด แล้ววางโค้ดด้านล่าง → กด <strong>บันทึก</strong>
          </Step>

          <Box sx={{ position: 'relative' }}>
            {secret ? (
              <>
                <Box
                  component="pre"
                  sx={{
                    m: 0, p: 2, pr: 6, maxHeight: 260, overflow: 'auto', borderRadius: 2.5,
                    bgcolor: '#0f172a', color: '#e2e8f0', fontSize: '0.75rem', lineHeight: 1.55,
                    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', userSelect: 'text',
                  }}
                >
                  {script}
                </Box>
                <Button
                  onClick={copyScript}
                  variant="contained"
                  size="small"
                  startIcon={copied ? <ClipboardCheck className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  sx={{ position: 'absolute', top: 10, right: 10, fontWeight: 800, bgcolor: copied ? '#047857' : undefined }}
                >
                  {copied ? 'คัดลอกแล้ว' : 'คัดลอกโค้ด'}
                </Button>
              </>
            ) : (
              <Alert severity="info" sx={{ borderRadius: 2 }}>
                ห้องนี้ยังไม่มีรหัสเชื่อมต่อ กดปุ่ม “สร้างรหัสเชื่อมต่อ” ด้านล่าง
              </Alert>
            )}
          </Box>

          <Step n={3} title="เปิดใช้งาน">
            เลือกฟังก์ชัน <Code>setupSammLocker</Code> จากเมนูด้านบน → กด <strong>เรียกใช้ (Run)</strong> →
            อนุญาตสิทธิ์ด้วยบัญชี Google ของเจ้าของฟอร์ม ทำครั้งเดียวต่อฟอร์ม
          </Step>

          <Step n={4} title="ทดสอบ">
            เข้าห้องสอบด้วยรหัสนักศึกษาทดลอง → ทำฟอร์มแล้วกดส่ง → ภายในไม่กี่วินาทีแดชบอร์ดจะแสดง
            {' '}<Chip size="small" label="ส่งฟอร์มแล้ว" color="secondary" sx={{ fontWeight: 700, height: 22 }} />{' '}
            ถ้าไม่ขึ้น ให้ดูที่ “การดำเนินการ (Executions)” ใน Apps Script
          </Step>

          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            ระบบจับคู่คำตอบกับนักศึกษาจากคำถามที่มีคำว่า “รหัส” หรือ “Student ID” ในชื่อคำถาม (สำรองด้วยชื่อ-นามสกุล)
          </Typography>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ p: 2, bgcolor: '#f8fafc', borderTop: '1px solid #e2e8f0', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
        <Button
          onClick={handleRegenerate}
          disabled={busy}
          color="inherit"
          startIcon={busy ? <CircularProgress size={16} /> : <RefreshCw className="w-4 h-4" />}
          sx={{ fontWeight: 700 }}
        >
          {secret ? 'สร้างรหัสเชื่อมต่อใหม่' : 'สร้างรหัสเชื่อมต่อ'}
        </Button>
        <Button onClick={onClose} variant="contained" sx={{ fontWeight: 800, px: 3 }}>
          เสร็จสิ้น
        </Button>
      </DialogActions>
    </Dialog>
  );
}
