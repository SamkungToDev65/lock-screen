import React, { Component, Suspense, lazy, useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Box, Drawer } from '@mui/material';

// Split large views into route-level chunks so student clients do not need to
// download teacher dashboards and reports before joining an exam.
const Navbar = lazy(() => import('./components/Navbar'));
const AdminSidebar = lazy(() => import('./components/Layout/AdminSidebar'));
const AdminTopbar = lazy(() => import('./components/Layout/AdminTopbar'));
const TeacherDashboard = lazy(() => import('./components/Teacher/TeacherDashboard'));
const AdminPortal = lazy(() => import('./components/Teacher/AdminPortal'));
const TeacherLogin = lazy(() => import('./components/Auth/TeacherLogin'));
const CreateRoomModal = lazy(() => import('./components/Teacher/CreateRoomModal'));
const RoomQRModal = lazy(() => import('./components/Teacher/RoomQRModal'));
const ProjectorModal = lazy(() => import('./components/Teacher/ProjectorModal'));
const SettingsModal = lazy(() => import('./components/SettingsModal'));
const TeacherGuideDialog = lazy(() => import('./components/Teacher/TeacherGuideDialog'));
const ExamLockScreen = lazy(() => import('./components/Student/ExamLockScreen'));

class ExamScreenErrorBoundary extends Component {
  state = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('Exam screen render failed:', error, info);
    this.setState({ errorMessage: error?.message || 'ไม่พบรายละเอียดข้อผิดพลาด' });
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main className="min-h-screen bg-slate-950 flex items-center justify-center p-5" role="alert">
        <section className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 text-center text-white shadow-2xl">
          <h1 className="text-xl font-bold">เปิดหน้าล็อกข้อสอบไม่สำเร็จ</h1>
          <p className="mt-3 text-sm leading-6 text-slate-300">
            กรุณาลองโหลดหน้าใหม่ หากยังพบปัญหา ให้กลับไปหน้าเข้าห้องสอบและแจ้งอาจารย์ผู้คุมสอบ
          </p>
          {this.state.errorMessage && (
            <details open className="mt-4 rounded-lg border border-slate-700 bg-slate-950 p-3 text-left">
              <summary className="cursor-pointer text-sm font-semibold text-slate-200">รายละเอียดสำหรับแจ้งผู้ดูแล</summary>
              <code className="mt-2 block break-words text-xs text-amber-200">{this.state.errorMessage}</code>
            </details>
          )}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-12 rounded-xl bg-blue-600 px-5 font-bold text-white hover:bg-blue-700 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
            >
              โหลดหน้าใหม่
            </button>
            <button
              type="button"
              onClick={this.props.onExitExam}
              className="min-h-12 rounded-xl border border-slate-500 px-5 font-bold text-white hover:bg-slate-800 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
            >
              กลับไปหน้าเข้าห้องสอบ
            </button>
          </div>
        </section>
      </main>
    );
  }
}

function AppContent() {
  const { isAuthenticated } = useAuth();
  const [currentView, setCurrentView] = useState('dashboard'); // 'dashboard' | 'login' | 'student-join' | 'exam-active'
  const [adminTab, setAdminTab] = useState('dashboard'); // 'dashboard' | 'rooms' | 'students' | 'exams' | 'reports' | 'settings'
  const [selectedRoomCode, setSelectedRoomCode] = useState('');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [modalCreateRoom, setModalCreateRoom] = useState(false);
  const [modalQR, setModalQR] = useState(false);
  const [modalProjector, setModalProjector] = useState(false);
  const [modalSettings, setModalSettings] = useState(false);
  const [modalGuide, setModalGuide] = useState(false);
  const [activeModalRoom, setActiveModalRoom] = useState(null);

  // Student active session
  const [activeExamSession, setActiveExamSession] = useState(null);

  // Check URL hash
  const parseHashRoute = () => {
    const hash = window.location.hash || '';

    const roomMatch = hash.match(/#\/room\/([a-zA-Z0-9_-]+)/i);
    if (roomMatch && roomMatch[1]) {
      const code = roomMatch[1].toUpperCase();
      setSelectedRoomCode(code);
      setCurrentView('student-join');
      return;
    }

    if (hash === '#/student') {
      setCurrentView('student-join');
      return;
    }

    if (hash === '#/login') {
      if (isAuthenticated) {
        setCurrentView('dashboard');
        window.location.hash = '#/dashboard';
      } else {
        setCurrentView('login');
      }
      return;
    }

    if (!hash || hash === '#/' || hash === '#/admin' || hash === '#/dashboard') {
      setCurrentView(isAuthenticated ? 'dashboard' : 'login');
      return;
    }
  };

  useEffect(() => {
    parseHashRoute();
    const handleHashChange = () => parseHashRoute();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [isAuthenticated]);

  // When user successfully authenticates, immediately redirect to dashboard
  useEffect(() => {
    if (isAuthenticated && (currentView === 'login' || window.location.hash === '#/login')) {
      setCurrentView('dashboard');
      window.location.hash = '#/dashboard';
    }
  }, [isAuthenticated, currentView]);

  const handleNavigate = (view, forceAuth = false) => {
    const isAuth = forceAuth || isAuthenticated;
    if ((view === 'dashboard' || view === 'admin') && !isAuth) {
      setCurrentView('login');
      window.location.hash = '#/login';
      return;
    }

    setCurrentView(view);
    if (view === 'dashboard' || view === 'admin') {
      window.location.hash = '#/dashboard';
    } else if (view === 'student-join') {
      window.location.hash = selectedRoomCode ? `#/room/${selectedRoomCode}` : '#/student';
    } else if (view === 'login') {
      window.location.hash = '#/login';
    }
  };

  const handleSelectAdminTab = (tabId) => {
    setAdminTab(tabId);
  };

  const handleRoomCreated = (newRoom) => {
    setSelectedRoomCode(newRoom.roomCode);
    setActiveModalRoom(newRoom);
    setModalQR(true);
  };

  const handleStartExam = ({ room, student }) => {
    setActiveExamSession({ room, student });
    setCurrentView('exam-active');
  };

  const handleExitExam = () => {
    setActiveExamSession(null);
    setCurrentView('student-join');
    window.location.hash = '';
  };

  const getAdminTabTitle = () => {
    switch (adminTab) {
      case 'dashboard':
        return 'แดชบอร์ดคุมสอบ';
      case 'rooms':
        return 'จัดการห้องสอบ';
      case 'students':
        return 'จัดการนักศึกษา';
      case 'exams':
        return 'ข้อสอบและคลังข้อสอบ';
      case 'reports':
        return 'รายงานและสถิติ';
      case 'settings':
        return 'ตั้งค่าระบบ';
      default:
        return 'แดชบอร์ดคุมสอบ';
    }
  };

  // 1. FULLSCREEN EXAM ACTIVE
  if (currentView === 'exam-active' && activeExamSession) {
    return (
      <ExamScreenErrorBoundary onExitExam={handleExitExam}>
        <ExamLockScreen
          room={activeExamSession.room}
          student={activeExamSession.student}
          onExitExam={handleExitExam}
        />
      </ExamScreenErrorBoundary>
    );
  }

  // 2. AUTHENTICATED ADMIN / TEACHER PORTAL
  if (isAuthenticated && (currentView === 'dashboard' || currentView === 'admin')) {
    return (
      <Box sx={{ display: 'flex', minHeight: '100vh', backgroundColor: '#f8fafc' }}>
        <a href="#main-content" className="skip-link">
          ข้ามไปยังเนื้อหาหลัก
        </a>

        {/* Desktop Sidebar (Sticky 100vh full height on md and up) */}
        <Box
          sx={{
            display: { xs: 'none', md: 'block' },
            position: 'sticky',
            top: 0,
            height: '100vh',
            flexShrink: 0,
            zIndex: 1000,
          }}
        >
          <AdminSidebar
            currentTab={adminTab}
            onSelectTab={handleSelectAdminTab}
            onOpenSettings={() => setModalSettings(true)}
            onOpenGuide={() => setModalGuide(true)}
          />
        </Box>

        {/* Mobile / Tablet Drawer Sidebar */}
        <Drawer
          anchor="left"
          open={mobileDrawerOpen}
          onClose={() => setMobileDrawerOpen(false)}
          sx={{ display: { xs: 'block', md: 'none' } }}
          PaperProps={{
            sx: {
              border: 'none',
              backgroundColor: '#0f172a',
              width: 264,
            },
          }}
        >
          <AdminSidebar
            currentTab={adminTab}
            onSelectTab={(tab) => {
              handleSelectAdminTab(tab);
              setMobileDrawerOpen(false);
            }}
            onOpenSettings={() => {
              setModalSettings(true);
              setMobileDrawerOpen(false);
            }}
            onOpenGuide={() => {
              setModalGuide(true);
              setMobileDrawerOpen(false);
            }}
          />
        </Drawer>

        {/* Right Main Body */}
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, overflowX: 'hidden' }}>
          {/* Top Bar with hamburger trigger on mobile */}
          <AdminTopbar
            title={getAdminTabTitle()}
            onOpenSettings={() => setModalSettings(true)}
            onOpenGuide={() => setModalGuide(true)}
            onToggleMobileSidebar={() => setMobileDrawerOpen((prev) => !prev)}
          />

          {/* Dynamic Content based on selected sidebar tab */}
          <Box component="main" id="main-content" tabIndex={-1} sx={{ flex: 1, outline: 'none' }}>
            {adminTab === 'dashboard' && (
              <TeacherDashboard
                onOpenCreateRoom={() => setModalCreateRoom(true)}
                onOpenQR={(room) => {
                  setActiveModalRoom(room);
                  setModalQR(true);
                }}
                onOpenProjector={(room) => {
                  setActiveModalRoom(room);
                  setModalProjector(true);
                }}
                selectedRoomCode={selectedRoomCode}
                setSelectedRoomCode={setSelectedRoomCode}
              />
            )}

            {(adminTab === 'rooms' || adminTab === 'exams') && (
              <AdminPortal
                initialTab={0}
                onOpenCreateRoom={() => setModalCreateRoom(true)}
                onOpenQR={(room) => {
                  setActiveModalRoom(room);
                  setModalQR(true);
                }}
                onOpenProjector={(room) => {
                  setActiveModalRoom(room);
                  setModalProjector(true);
                }}
                onOpenLiveDashboard={() => setAdminTab('dashboard')}
              />
            )}

            {adminTab === 'students' && (
              <AdminPortal
                initialTab={1}
                onOpenCreateRoom={() => setModalCreateRoom(true)}
                onOpenQR={(room) => {
                  setActiveModalRoom(room);
                  setModalQR(true);
                }}
                onOpenProjector={(room) => {
                  setActiveModalRoom(room);
                  setModalProjector(true);
                }}
                onOpenLiveDashboard={() => setAdminTab('dashboard')}
              />
            )}

            {(adminTab === 'reports' || adminTab === 'settings') && (
              <AdminPortal
                initialTab={adminTab === 'reports' ? 2 : 3}
                onOpenCreateRoom={() => setModalCreateRoom(true)}
                onOpenQR={(room) => {
                  setActiveModalRoom(room);
                  setModalQR(true);
                }}
                onOpenProjector={(room) => {
                  setActiveModalRoom(room);
                  setModalProjector(true);
                }}
                onOpenLiveDashboard={() => setAdminTab('dashboard')}
              />
            )}
          </Box>
        </Box>

        {/* Global Modals */}
        {modalCreateRoom && <CreateRoomModal
          open={modalCreateRoom}
          onClose={() => setModalCreateRoom(false)}
          onRoomCreated={handleRoomCreated}
        />}

        {modalQR && <RoomQRModal
          open={modalQR}
          onClose={() => setModalQR(false)}
          room={activeModalRoom}
          onOpenProjector={(room) => {
            setActiveModalRoom(room);
            setModalProjector(true);
          }}
        />}

        {modalProjector && <ProjectorModal
          open={modalProjector}
          onClose={() => setModalProjector(false)}
          room={activeModalRoom}
        />}

        {modalSettings && <SettingsModal
          open={modalSettings}
          onClose={() => setModalSettings(false)}
        />}

        {modalGuide && <TeacherGuideDialog open={modalGuide} onClose={() => setModalGuide(false)} />}
      </Box>
    );
  }

  // 3. UNAUTHENTICATED OR STUDENT VIEWS
  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: '#f8fafc', display: 'flex', flexDirection: 'column' }}>
      <Navbar
        currentView={currentView}
        onNavigate={handleNavigate}
        onOpenSettings={() => setModalSettings(true)}
      />

      <Box component="main" sx={{ flex: 1 }}>
        <TeacherLogin
          initialTab={currentView === 'student-join' ? 'student' : 'teacher'}
          initialRoomCode={selectedRoomCode}
          onLoginSuccess={() => handleNavigate('dashboard', true)}
          onStartExam={handleStartExam}
          onOpenSettings={() => setModalSettings(true)}
        />
      </Box>

      {/* Global Modals */}
      {modalSettings && <SettingsModal
        open={modalSettings}
        onClose={() => setModalSettings(false)}
      />}
    </Box>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Suspense fallback={null}>
        <AppContent />
      </Suspense>
    </AuthProvider>
  );
}
