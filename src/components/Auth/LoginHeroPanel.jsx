import React from 'react';
import {
  Typography,
  Box,
  Chip,
  Stack,
  Grid,
} from '@mui/material';
import {
  Lock,
  ShieldCheck,
  CheckCircle2,
  Maximize2,
  AlertTriangle,
} from 'lucide-react';

/** Left-hand brand panel of the login page (hidden on mobile). */
export default function LoginHeroPanel({ activeTab }) {
  return (
    <Grid
      item
      xs={12}
      md={5}
      sx={{
        background: 'linear-gradient(180deg, #07153b 0%, #0a2052 50%, #061536 100%)',
        p: { xs: 3.5, sm: 4, md: 5 },
        display: { xs: 'none', md: 'flex' },
        flexDirection: 'column',
        justifyContent: 'center',
        color: '#ffffff',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Ambient subtle glow inside hero */}
      <Box
        sx={{
          position: 'absolute',
          top: 0,
          right: 0,
          width: 250,
          height: 250,
          background: 'radial-gradient(circle, rgba(59, 130, 246, 0.25) 0%, transparent 70%)',
          filter: 'blur(30px)',
          pointerEvents: 'none',
        }}
      />

      {/* Decorative animated moving waves (3-layer multi-speed wave) */}
      <Box
        sx={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 140,
          pointerEvents: 'none',
          overflow: 'hidden',
          zIndex: 0,
        }}
      >
        <style>{`
          @keyframes loginWaveSlide1 {
            0% { transform: translate3d(0, 0, 0); }
            100% { transform: translate3d(-50%, 0, 0); }
          }
          @keyframes loginWaveSlide2 {
            0% { transform: translate3d(-50%, 0, 0); }
            100% { transform: translate3d(0, 0, 0); }
          }
          @keyframes loginWaveSlide3 {
            0% { transform: translate3d(0, 0, 0); }
            100% { transform: translate3d(-50%, 0, 0); }
          }
          @keyframes loginWaveBob {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(5px); }
          }
        `}</style>

        {/* Layer 1: Deep slow ocean wave */}
        <svg
          viewBox="0 0 1200 140"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            width: '200%',
            height: '100%',
            animation: 'loginWaveSlide1 18s linear infinite',
            opacity: 0.25,
            willChange: 'transform',
          }}
        >
          <path
            d="M 0 50 Q 150 15, 300 50 T 600 50 Q 750 15, 900 50 T 1200 50 L 1200 140 L 0 140 Z"
            fill="url(#login-wave-grad-1)"
          />
          <defs>
            <linearGradient id="login-wave-grad-1" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#1e3a8a" />
              <stop offset="50%" stopColor="#2563eb" />
              <stop offset="100%" stopColor="#1e3a8a" />
            </linearGradient>
          </defs>
        </svg>

        {/* Layer 2: Middle counter-flow wave */}
        <svg
          viewBox="0 0 1200 140"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            width: '200%',
            height: '100%',
            animation: 'loginWaveSlide2 12s linear infinite',
            opacity: 0.42,
            willChange: 'transform',
          }}
        >
          <path
            d="M 0 70 Q 150 110, 300 70 T 600 70 Q 750 110, 900 70 T 1200 70 L 1200 140 L 0 140 Z"
            fill="url(#login-wave-grad-2)"
          />
          <defs>
            <linearGradient id="login-wave-grad-2" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#0284c7" />
              <stop offset="50%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
          </defs>
        </svg>

        {/* Layer 3: Foreground luminous crest wave with gentle undulating bob */}
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            width: '100%',
            height: '100%',
            animation: 'loginWaveBob 6s ease-in-out infinite',
          }}
        >
          <svg
            viewBox="0 0 1200 140"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            preserveAspectRatio="none"
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              width: '200%',
              height: '100%',
              animation: 'loginWaveSlide3 7.5s linear infinite',
              opacity: 0.6,
              willChange: 'transform',
            }}
          >
            <path
              d="M 0 85 Q 150 45, 300 85 T 600 85 Q 750 45, 900 85 T 1200 85 L 1200 140 L 0 140 Z"
              fill="url(#login-wave-grad-3)"
            />
            <defs>
              <linearGradient id="login-wave-grad-3" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#3b82f6" />
                <stop offset="50%" stopColor="#60a5fa" />
                <stop offset="100%" stopColor="#3b82f6" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </Box>

      {/* Top Brand & Title */}
      <Box sx={{ position: 'relative', zIndex: 1 }}>
        <Box
          sx={{
            width: 50,
            height: 50,
            borderRadius: 3,
            background: 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ffffff',
            mb: 2.5,
            boxShadow: '0 8px 20px rgba(37, 99, 235, 0.35)',
          }}
        >
          <ShieldCheck className="w-6 h-6" />
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mb: 1 }}>
          <Typography
            variant="h5"
            sx={{
              fontWeight: 900,
              letterSpacing: '-0.02em',
              color: '#ffffff',
              fontSize: { xs: '1.45rem', sm: '1.75rem' },
              lineHeight: 1.2,
            }}
          >
            SAMMLocker
          </Typography>
          <Chip
            label="PWA"
            size="small"
            sx={{
              height: 22,
              fontSize: '0.7rem',
              fontWeight: 800,
              backgroundColor: 'rgba(59, 130, 246, 0.25)',
              color: '#93c5fd',
              border: '1px solid rgba(147, 197, 253, 0.35)',
              borderRadius: '999px',
            }}
          />
        </Box>

        <Typography
          variant="body2"
          sx={{
            color: '#bfdbfe',
            fontSize: '0.9rem',
            fontWeight: 600,
            lineHeight: 1.5,
          }}
        >
          ระบบสอบออนไลน์แบบล็อกหน้าจอ
        </Typography>
        <Typography
          variant="caption"
          sx={{
            color: '#93c5fd',
            fontSize: '0.82rem',
            fontWeight: 600,
            display: 'block',
          }}
        >
          (WCAG AA 60-30-10 Compliance)
        </Typography>
      </Box>

      {/* Dynamic Feature Highlights based on Active Tab */}
      <Stack spacing={2} sx={{ mt: { xs: 3, md: 3.5 }, position: 'relative', zIndex: 1 }}>
        {activeTab === 'teacher' ? (
          <>
            <Box
              sx={{
                p: 2.2,
                borderRadius: 3,
                backgroundColor: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                backdropFilter: 'blur(10px)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 1.6,
              }}
            >
              <CheckCircle2 className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
              <Box>
                <Typography variant="body2" sx={{ color: '#ffffff', fontWeight: 700, fontSize: '0.88rem' }}>
                  ควบคุมการสอบ ป้องกันการสลับหน้าจอ
                </Typography>
                <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.76rem', display: 'block', mt: 0.4 }}>
                  ตรวจจับ Tab Switch, Window Blur และการออกจาก Fullscreen ทันที
                </Typography>
              </Box>
            </Box>

            <Box
              sx={{
                p: 2.2,
                borderRadius: 3,
                backgroundColor: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                backdropFilter: 'blur(10px)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 1.6,
              }}
            >
              <CheckCircle2 className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
              <Box>
                <Typography variant="body2" sx={{ color: '#ffffff', fontWeight: 700, fontSize: '0.88rem' }}>
                  บล็อกคัดลอก คลิกขวา และปุ่มลัด
                </Typography>
                <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.76rem', display: 'block', mt: 0.4 }}>
                  ตัดสิทธิ์ Developer Tools ป้องกันการทุจริตอย่างรัดกุม
                </Typography>
              </Box>
            </Box>

            <Box
              sx={{
                p: 2.2,
                borderRadius: 3,
                backgroundColor: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                backdropFilter: 'blur(10px)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 1.6,
              }}
            >
              <CheckCircle2 className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
              <Box>
                <Typography variant="body2" sx={{ color: '#ffffff', fontWeight: 700, fontSize: '0.88rem' }}>
                  บันทึกผลสดลงฐานข้อมูล MariaDB เรียลไทม์
                </Typography>
                <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.76rem', display: 'block', mt: 0.4 }}>
                  จัดเก็บห้องสอบ รายชื่อผู้สอบ และ Audit Trail สดตลอดการสอบ
                </Typography>
              </Box>
            </Box>
          </>
        ) : (
          <>
            <Box
              sx={{
                p: 2.2,
                borderRadius: 3,
                backgroundColor: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                backdropFilter: 'blur(10px)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 1.6,
              }}
            >
              <Maximize2 className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
              <Box>
                <Typography variant="body2" sx={{ color: '#ffffff', fontWeight: 700, fontSize: '0.88rem' }}>
                  โหมดเต็มจออัตโนมัติ (Fullscreen Lockdown)
                </Typography>
                <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.76rem', display: 'block', mt: 0.4 }}>
                  ระบบจะสั่งเปิดแบบเต็มจอทันทีที่กดเริ่มทำข้อสอบ
                </Typography>
              </Box>
            </Box>

            <Box
              sx={{
                p: 2.2,
                borderRadius: 3,
                backgroundColor: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                backdropFilter: 'blur(10px)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 1.6,
              }}
            >
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <Box>
                <Typography variant="body2" sx={{ color: '#ffffff', fontWeight: 700, fontSize: '0.88rem' }}>
                  แจ้งเตือนสดเมื่อหลุดจอหรือสลับแท็บ
                </Typography>
                <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.76rem', display: 'block', mt: 0.4 }}>
                  จำนวนครั้งที่ทำผิดกฎจะถูกบันทึกและส่งให้อาจารย์ผู้คุมสอบทราบ
                </Typography>
              </Box>
            </Box>

            <Box
              sx={{
                p: 2.2,
                borderRadius: 3,
                backgroundColor: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                backdropFilter: 'blur(10px)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 1.6,
              }}
            >
              <Lock className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
              <Box>
                <Typography variant="body2" sx={{ color: '#ffffff', fontWeight: 700, fontSize: '0.88rem' }}>
                  รหัสปลดล็อก Exit PIN จากอาจารย์
                </Typography>
                <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.76rem', display: 'block', mt: 0.4 }}>
                  ต้องให้นักศึกษากรอก Exit PIN เพื่อยืนยันการส่งข้อสอบและออกจากระบบ
                </Typography>
              </Box>
            </Box>
          </>
        )}
      </Stack>
    </Grid>
  );
}
