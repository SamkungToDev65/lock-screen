import React from 'react';
import {
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
  Stack,
  Box,
  Typography,
  Paper,
  IconButton,
} from '@mui/material';
import {
  Lock,
  Eye,
  EyeOff,
  X,
} from 'lucide-react';

/** Exit PIN entry to submit and unlock. */
export default function ExitPinDialog({ closeExitModal, exitError, exitModalOpen, exitPinInput, formSubmitted, handleVerifyExitPin, setExitPinInput, setShowExitPin, showExitPin, submitting }) {
  return (
    <Dialog
      open={exitModalOpen}
      onClose={closeExitModal}
      maxWidth="xs"
      fullWidth
      aria-labelledby="exit-modal-title"
      PaperProps={{
        sx: {
          borderRadius: 4,
          border: '1px solid #e2e8f0',
          boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)',
          m: 2,
        },
      }}
    >
      <form onSubmit={handleVerifyExitPin}>
        <DialogTitle sx={{ p: { xs: 2, sm: 2.5 }, backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box
                sx={{
                  width: 36,
                  height: 36,
                  borderRadius: 2.5,
                  backgroundColor: '#eff6ff',
                  color: '#2563eb',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Lock className="w-5 h-5" />
              </Box>
              <div>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.2 }}>
                  ส่งข้อสอบและปลดล็อก
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                  ยืนยันด้วย Exit PIN จากอาจารย์
                </Typography>
              </div>
            </Box>

            <IconButton size="small" onClick={closeExitModal}>
              <X className="w-4 h-4 text-slate-400" />
            </IconButton>
          </Box>
        </DialogTitle>

        <DialogContent sx={{ p: { xs: 2.5, sm: 3 } }}>
          <Stack spacing={2.5}>
            <Paper
              variant="outlined"
              sx={{
                p: 2,
                borderRadius: 2.5,
                backgroundColor: '#f8fafc',
                borderColor: '#e2e8f0',
              }}
            >
              {formSubmitted ? (
                <Typography variant="caption" sx={{ color: '#065f46', display: 'block', lineHeight: 1.5, fontWeight: 700 }}>
                  ✓ ระบบได้รับคำตอบจาก Google Form ของคุณแล้ว<br />
                  แจ้งอาจารย์ผู้คุมสอบเพื่อขอรับ <strong>รหัส Exit PIN</strong> ปลดล็อกหน้าจอ
                </Typography>
              ) : (
                <Typography variant="caption" sx={{ color: '#475569', display: 'block', lineHeight: 1.5 }}>
                  1. ตรวจสอบว่าได้กด <strong>"ส่งคำตอบ (Submit)"</strong> ในแบบฟอร์มข้อสอบด้านล่างเรียบร้อยแล้ว<br />
                  2. แจ้งอาจารย์ผู้คุมสอบเพื่อขอรับ <strong>รหัส Exit PIN</strong> ปลดล็อกหน้าจอ
                </Typography>
              )}
            </Paper>

            {exitError && (
              <Alert severity="error" sx={{ borderRadius: 2 }}>
                {exitError}
              </Alert>
            )}

            <TextField
              label="Exit PIN (รหัสปลดล็อก 4-8 หลัก)"
              type={showExitPin ? 'text' : 'password'}
              required
              autoFocus
              placeholder="กรอก Exit PIN"
              value={exitPinInput}
              onChange={(e) => setExitPinInput(e.target.value)}
              inputProps={{
                maxLength: 12,
                inputMode: 'numeric',
                style: {
                  fontFamily: 'monospace',
                  fontWeight: 900,
                  fontSize: '1.5rem',
                  letterSpacing: 6,
                  textAlign: 'center',
                },
              }}
              InputProps={{
                endAdornment: (
                  <IconButton
                    size="small"
                    type="button"
                    aria-label={showExitPin ? 'ซ่อนรหัส Exit PIN' : 'แสดงรหัส Exit PIN'}
                    onClick={() => setShowExitPin((prev) => !prev)}
                    sx={{ color: '#94a3b8' }}
                  >
                    {showExitPin ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </IconButton>
                ),
              }}
            />
          </Stack>
        </DialogContent>

        <DialogActions sx={{ p: { xs: 2, sm: 2.5 }, backgroundColor: '#f8fafc', borderTop: '1px solid #e2e8f0' }}>
          <Button
            onClick={closeExitModal}
            color="inherit"
            disabled={submitting}
            sx={{ fontWeight: 700 }}
          >
            ยกเลิก
          </Button>
          <Button
            type="submit"
            variant="contained"
            color="primary"
            disabled={submitting || !exitPinInput.trim()}
            sx={{ fontWeight: 800, borderRadius: 2.5, px: 3, py: 1 }}
          >
            {submitting ? 'กำลังตรวจสอบ...' : 'ยืนยันและส่งข้อสอบ'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
