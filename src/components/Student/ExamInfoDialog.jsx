import React from 'react';
import {
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Stack,
  Box,
  Typography,
  Paper,
  IconButton,
} from '@mui/material';
import {
  Info,
  Volume2,
  Eye,
  EyeOff,
  X,
} from 'lucide-react';

/** Exam details, rules and sound/watermark preferences. */
export default function ExamInfoDialog({
  infoModalOpen,
  room,
  setInfoModalOpen,
  setSoundEnabled,
  setWatermarkEnabled,
  soundEnabled,
  student,
  violations,
  watermarkEnabled = true,
}) {
  return (
    <Dialog
      open={infoModalOpen}
      onClose={() => setInfoModalOpen(false)}
      maxWidth="xs"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 4,
          border: '1px solid #e2e8f0',
          boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.2)',
          m: 2,
        },
      }}
    >
      <DialogTitle sx={{ p: 2.5, backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box
              sx={{
                width: 36,
                height: 36,
                borderRadius: 2,
                backgroundColor: '#eff6ff',
                color: '#2563eb',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Info className="w-5 h-5" />
            </Box>
            <div>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.2 }}>
                ข้อมูลและกฎการสอบ
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                ระบบความปลอดภัย SAMMLocker
              </Typography>
            </div>
          </Box>
          <IconButton size="small" onClick={() => setInfoModalOpen(false)}>
            <X className="w-4 h-4 text-slate-400" />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent sx={{ p: 2.5 }}>
        <Stack spacing={2}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5, backgroundColor: '#f8fafc' }}>
            <div className="space-y-1.5 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-slate-500 font-sans">วิชาสอบ:</span>
                <span className="text-slate-900 font-bold font-sans">{room.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-sans">รหัสห้อง:</span>
                <span className="text-brand-600 font-bold">{room.roomCode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-sans">ผู้เข้าสอบ:</span>
                <span className="text-slate-900 font-bold font-sans">{student.studentName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-sans">รหัสนักศึกษา:</span>
                <span className="text-slate-900 font-bold">{student.studentId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-sans">เวลาที่เริ่มสอบ:</span>
                <span className="text-slate-700">{student.joinedAt || 'วันนี้'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-sans">หลุดจอสะสม:</span>
                <span className={violations > 0 ? 'text-red-600 font-bold' : 'text-emerald-600 font-bold'}>
                  {violations} ครั้ง
                </span>
              </div>
            </div>
          </Paper>

          <div>
            <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.primary', display: 'block', mb: 1 }}>
              กฎระเบียบความปลอดภัย 5 ข้อ:
            </Typography>
            <ul className="text-xs text-slate-600 space-y-1 pl-4 list-disc">
              <li>ห้ามออกจากโหมดเต็มจอ หรือกดปุ่ม ESC / F11</li>
              <li>ห้ามสลับไปแท็บอื่น หรือเปิดโปรแกรมใดๆ บนเครื่อง</li>
              <li>ห้ามแบ่งหน้าจอ (Split Screen) หรือใช้จอเสริม</li>
              <li>ห้ามจับภาพหน้าจอหรือเปิด DevTools ระบบจะบันทึกคีย์ลัดจับภาพที่เบราว์เซอร์แจ้ง และแสดงลายน้ำระบุตัวผู้สอบตลอดการสอบ</li>
              <li className="text-amber-800">ปุ่มจับภาพของระบบปฏิบัติการหรืออุปกรณ์อาจบล็อกไม่ได้</li>
              <li>เมื่อทำข้อสอบเสร็จ ให้กดส่งในแบบฟอร์มก่อน แล้วติดต่ออาจารย์เพื่อรับ Exit PIN</li>
            </ul>
          </div>

          <Stack spacing={1.25} sx={{ pt: 1.25, borderTop: '1px solid #e2e8f0' }}>
            {typeof setWatermarkEnabled === 'function' && (
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                  ลายน้ำระบุตัวผู้สอบบนหน้าข้อสอบ
                </Typography>
                <Button
                  size="small"
                  variant={watermarkEnabled ? 'outlined' : 'text'}
                  color={watermarkEnabled ? 'primary' : 'inherit'}
                  onClick={() => setWatermarkEnabled((prev) => !prev)}
                  startIcon={watermarkEnabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  sx={{ textTransform: 'none', fontSize: '0.75rem', py: 0.3, minHeight: 34 }}
                >
                  {watermarkEnabled ? 'เปิดลายน้ำอยู่' : 'ปิดลายน้ำแล้ว'}
                </Button>
              </Box>
            )}

            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                เสียงแจ้งเตือนการละเมิด
              </Typography>
              <Button
                size="small"
                variant={soundEnabled ? 'outlined' : 'text'}
                color={soundEnabled ? 'primary' : 'inherit'}
                onClick={() => setSoundEnabled((prev) => !prev)}
                startIcon={<Volume2 className="w-3.5 h-3.5" />}
                sx={{ textTransform: 'none', fontSize: '0.75rem', py: 0.3, minHeight: 34 }}
              >
                {soundEnabled ? 'เปิดเสียงอยู่' : 'ปิดเสียง'}
              </Button>
            </Box>
          </Stack>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ p: 2, backgroundColor: '#f8fafc', borderTop: '1px solid #e2e8f0' }}>
        <Button
          fullWidth
          variant="contained"
          color="primary"
          onClick={() => setInfoModalOpen(false)}
          sx={{ fontWeight: 800, borderRadius: 2.5 }}
        >
          เข้าใจแล้ว (กลับสู่การสอบ)
        </Button>
      </DialogActions>
    </Dialog>
  );
}
