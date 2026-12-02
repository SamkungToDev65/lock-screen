import React, { useState } from 'react';
import {
  TextField,
  Button,
  Typography,
  Box,
  Alert,
  InputAdornment,
  IconButton,
  Stack,
  FormControlLabel,
  Checkbox,
  CircularProgress,
} from '@mui/material';
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  LogIn,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

/** Teacher / admin sign-in form. */
export default function TeacherLoginForm({ onLoginSuccess }) {
  const { login, sessionMessage, clearSessionMessage } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loadingTeacher, setLoadingTeacher] = useState(false);
  const [errorTeacher, setErrorTeacher] = useState('');

  const handleTeacherSubmit = async (e) => {
    e.preventDefault();
    setErrorTeacher('');
    clearSessionMessage();

    if (!email.trim()) {
      setErrorTeacher('กรุณากรอกอีเมลอาจารย์ / บุคลากร');
      return;
    }
    if (!password) {
      setErrorTeacher('กรุณากรอกรหัสผ่าน');
      return;
    }

    setLoadingTeacher(true);
    try {
      const res = await login(email, password);
      if (res.success) {
        if (onLoginSuccess) onLoginSuccess();
      } else {
        setErrorTeacher(res.error || 'เข้าสู่ระบบไม่สำเร็จ');
      }
    } catch (err) {
      setErrorTeacher(err.message || 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ');
    } finally {
      setLoadingTeacher(false);
    }
  };

  return (
    <Box sx={{ animation: 'fadeIn 0.25s ease' }}>
      {/* Title & Subtitle */}
      <Box sx={{ textAlign: 'center', mb: 3 }}>
        <Typography
          variant="h5"
          sx={{
            fontWeight: 900,
            color: '#0f172a',
            fontSize: { xs: '1.3rem', sm: '1.5rem' },
            letterSpacing: '-0.02em',
            mb: 0.5,
          }}
        >
          ระบบจัดการควบคุมสอบหลังบ้าน
        </Typography>
        <Typography
          variant="body2"
          sx={{
            color: '#64748b',
            fontSize: '0.84rem',
            lineHeight: 1.4,
          }}
        >
          สำหรับอาจารย์ผู้คุมสอบ และผู้ดูแลระบบห้องสอบ (Proctor Portal)
        </Typography>
      </Box>

      {sessionMessage && !errorTeacher && (
        <Alert severity="warning" sx={{ mb: 2.5, borderRadius: 2.5, fontSize: '0.85rem' }}>
          {sessionMessage}
        </Alert>
      )}

      {errorTeacher && (
        <Alert severity="error" sx={{ mb: 2.5, borderRadius: 2.5, fontSize: '0.85rem' }}>
          {errorTeacher}
        </Alert>
      )}

      {/* Form with Large & Comfortable Fields */}
      <form onSubmit={handleTeacherSubmit}>
        <Stack spacing={2.5}>
          <TextField
            fullWidth
            label="อีเมลอาจารย์ / บุคลากร (Email) *"
            placeholder="เช่น name@school.ac.th"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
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
                  <Mail className="w-5 h-5 text-slate-400 mr-0.5" />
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

          <TextField
            fullWidth
            label="รหัสผ่าน (Password) *"
            type={showPassword ? 'text' : 'password'}
            placeholder="กรอกรหัสผ่านของคุณ"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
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
                  <Lock className="w-5 h-5 text-slate-400 mr-0.5" />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    aria-label="สลับการมองเห็นรหัสผ่าน"
                    onClick={() => setShowPassword(!showPassword)}
                    edge="end"
                    size="medium"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5 text-slate-400" /> : <Eye className="w-5 h-5 text-slate-400" />}
                  </IconButton>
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

          {/* Remember me & Forgot Password */}
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pt: 0.2 }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  color="primary"
                  size="small"
                  sx={{ p: 0.5, mr: 0.5, '&.Mui-checked': { color: '#1d4ed8' } }}
                />
              }
              label={
                <Typography variant="body2" sx={{ fontWeight: 600, color: '#475569', fontSize: '0.85rem' }}>
                  จดจำการเข้าสู่ระบบ
                </Typography>
              }
            />

            <Typography
              variant="caption"
              onClick={() => alert('หากลืมรหัสผ่าน กรุณาติดต่อผู้ดูแลระบบเพื่อรีเซ็ตรหัสผ่าน')}
              sx={{
                color: '#2563eb',
                fontWeight: 700,
                cursor: 'pointer',
                fontSize: '0.85rem',
                '&:hover': { textDecoration: 'underline' },
              }}
            >
              ลืมรหัสผ่าน?
            </Typography>
          </Box>

          {/* Submit Button */}
          <Button
            type="submit"
            variant="contained"
            fullWidth
            disabled={loadingTeacher}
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
            startIcon={loadingTeacher ? <CircularProgress size={20} color="inherit" /> : <LogIn className="w-5 h-5" />}
            endIcon={!loadingTeacher && <ArrowRight className="w-5 h-5" />}
          >
            {loadingTeacher ? 'กำลังตรวจสอบสิทธิ์...' : 'เข้าสู่ระบบหลังบ้าน'}
          </Button>
        </Stack>
      </form>
    </Box>
  );
}
