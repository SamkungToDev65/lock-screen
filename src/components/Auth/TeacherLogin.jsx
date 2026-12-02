import React, { useState, useEffect } from 'react';
import {
  Card,
  Button,
  Box,
  Grid,
} from '@mui/material';
import {
  School,
  Users,
} from 'lucide-react';
import LoginHeroPanel from './LoginHeroPanel';
import TeacherLoginForm from './TeacherLoginForm';
import StudentJoinForm from './StudentJoinForm';

/**
 * Login page shell: brand panel + tab switcher between the teacher sign-in
 * form and the student "join exam" form.
 */
export default function TeacherLogin({
  initialTab = 'teacher', // 'teacher' | 'student'
  initialRoomCode = '',
  onLoginSuccess,
  onStartExam,
}) {
  const [activeTab, setActiveTab] = useState(initialTab || 'teacher');

  // Sync tab if prop changes
  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);

  return (
    <Box
      sx={{
        minHeight: 'calc(100vh - 68px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: { xs: 2, sm: 3, md: 4 },
        position: 'relative',
        overflow: 'hidden',
        background: 'radial-gradient(ellipse at 50% 20%, #ffffff 0%, #f1f7ff 65%, #dbeafe 100%)',
      }}
    >
      {/* Decorative soft bottom wave accents */}
      <Box
        sx={{
          position: 'absolute',
          bottom: -80,
          left: -80,
          width: 380,
          height: 380,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(147, 197, 253, 0.45) 0%, rgba(219, 234, 254, 0) 70%)',
          filter: 'blur(35px)',
          pointerEvents: 'none',
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          bottom: -100,
          right: -80,
          width: 440,
          height: 440,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(191, 219, 254, 0.5) 0%, rgba(219, 234, 254, 0) 70%)',
          filter: 'blur(40px)',
          pointerEvents: 'none',
        }}
      />

      {/* Main 2-Column Floating Card */}
      <Card
        elevation={0}
        sx={{
          maxWidth: { xs: 500, md: 1100 },
          width: '100%',
          borderRadius: { xs: 4, md: '28px' },
          overflow: 'hidden',
          backgroundColor: '#ffffff',
          boxShadow: '0 25px 60px -15px rgba(15, 23, 42, 0.12), 0 0 1px 1px rgba(15, 23, 42, 0.05)',
          border: '1px solid rgba(255, 255, 255, 0.9)',
          position: 'relative',
          zIndex: 1,
        }}
      >
        <Grid container>
          <LoginHeroPanel activeTab={activeTab} />

          {/* RIGHT SIDE: White Clean Interactive Panel */}
          <Grid
            item
            xs={12}
            md={7}
            sx={{
              p: { xs: 3, sm: 4, md: 5 },
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              backgroundColor: '#ffffff',
            }}
          >
            {/* Top Interactive Segmented Tab Switcher */}
            <Box
              sx={{
                backgroundColor: '#f1f5f9',
                p: '5px',
                borderRadius: '999px',
                display: 'flex',
                gap: 0.5,
                mb: 3.5,
              }}
            >
              <Button
                variant={activeTab === 'teacher' ? 'contained' : 'text'}
                disableElevation
                onClick={() => {
                  setActiveTab('teacher');
                  window.history.replaceState(null, '', '#/login');
                }}
                startIcon={<School className="w-4 h-4" />}
                sx={{
                  flex: 1,
                  py: 1,
                  borderRadius: '999px',
                  fontWeight: 800,
                  fontSize: '0.86rem',
                  backgroundColor: activeTab === 'teacher' ? '#1d4ed8' : 'transparent',
                  color: activeTab === 'teacher' ? '#ffffff' : '#64748b',
                  boxShadow: activeTab === 'teacher' ? '0 2px 8px rgba(29, 78, 216, 0.25)' : 'none',
                  textTransform: 'none',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    backgroundColor: activeTab === 'teacher' ? '#1e40af' : 'rgba(255, 255, 255, 0.6)',
                    color: activeTab === 'teacher' ? '#ffffff' : '#0f172a',
                  },
                }}
              >
                อาจารย์ / แอดมิน
              </Button>

              <Button
                variant={activeTab === 'student' ? 'contained' : 'text'}
                disableElevation
                onClick={() => {
                  setActiveTab('student');
                  window.history.replaceState(null, '', '#/student');
                }}
                startIcon={<Users className="w-4 h-4" />}
                sx={{
                  flex: 1,
                  py: 1,
                  borderRadius: '999px',
                  fontWeight: 800,
                  fontSize: '0.86rem',
                  backgroundColor: activeTab === 'student' ? '#1d4ed8' : 'transparent',
                  color: activeTab === 'student' ? '#ffffff' : '#64748b',
                  boxShadow: activeTab === 'student' ? '0 2px 8px rgba(29, 78, 216, 0.25)' : 'none',
                  textTransform: 'none',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    backgroundColor: activeTab === 'student' ? '#1e40af' : 'rgba(255, 255, 255, 0.6)',
                    color: activeTab === 'student' ? '#ffffff' : '#0f172a',
                  },
                }}
              >
                นักศึกษาเข้าสอบ
              </Button>
            </Box>

            {activeTab === 'teacher' && <TeacherLoginForm onLoginSuccess={onLoginSuccess} />}

            {activeTab === 'student' && (
              <StudentJoinForm initialRoomCode={initialRoomCode} onStartExam={onStartExam} />
            )}
          </Grid>
        </Grid>
      </Card>
    </Box>
  );
}
