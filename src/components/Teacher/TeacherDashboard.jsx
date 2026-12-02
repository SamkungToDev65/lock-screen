import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Box,
  Typography,
  Button,
  ButtonBase,
  IconButton,
  Chip,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  Paper,
  TextField,
  Tooltip,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Stack,
  Avatar,
  Menu,
  ListItemIcon,
  ListItemText,
  Skeleton,
  Divider,
} from '@mui/material';
import MuiAlert from '@mui/material/Alert';
import {
  Users,
  AlertTriangle,
  CheckCircle,
  Search,
  RefreshCw,
  PlusCircle,
  QrCode,
  Tv,
  Download,
  Volume2,
  VolumeX,
  Copy,
  CheckCircle2,
  Radio,
  MoreHorizontal,
  RotateCcw,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Link2,
  KeyRound,
  X,
} from 'lucide-react';
import {
  getDashboardData,
  listRooms,
  resetStudentViolations,
  forceSubmitStudent,
} from '../../services/api';
import { playViolationSound } from '../../utils/sound';
import LiveAuditTimeline from './LiveAuditTimeline';
import { ReportMenuButton } from './ReportPanel';

// WCAG AA high-contrast status badge styles (all >= 6.5:1 contrast)
function getStatusBadgeConfig(status) {
  switch (status) {
    case 'ACTIVE':
      return {
        label: 'ปกติ (ในจอ)',
        bg: '#dcfce7',
        color: '#166534',
        border: '#86efac',
        icon: CheckCircle,
      };
    case 'SUBMITTED':
      return {
        label: 'ส่งข้อสอบแล้ว',
        bg: '#dbeafe',
        color: '#1e40af',
        border: '#93c5fd',
        icon: CheckCircle2,
      };
    case 'LEFT_FULLSCREEN':
      return {
        label: 'หลุดเต็มจอ',
        bg: '#fee2e2',
        color: '#991b1b',
        border: '#fca5a5',
        icon: AlertTriangle,
      };
    case 'TAB_SWITCH':
    case 'BLUR':
      return {
        label: 'สลับแท็บ / ยุบจอ',
        bg: '#fee2e2',
        color: '#991b1b',
        border: '#fca5a5',
        icon: AlertTriangle,
      };
    default:
      return {
        label: status || 'ไม่ทราบสถานะ',
        bg: '#f1f5f9',
        color: '#334155',
        border: '#cbd5e1',
        icon: AlertTriangle,
      };
  }
}

export default function TeacherDashboard({
  onOpenCreateRoom,
  onOpenQR,
  onOpenProjector,
  selectedRoomCode,
  setSelectedRoomCode,
}) {
  const [rooms, setRooms] = useState([]);
  const [currentRoom, setCurrentRoom] = useState(null);
  const [students, setStudents] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [autoRefresh] = useState(true);
  const [lastRefreshed, setLastRefreshed] = useState(new Date());
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedPin, setCopiedPin] = useState(false);
  const [showExitPin, setShowExitPin] = useState(false);
  const [staleData, setStaleData] = useState(false);

  // Student action menu
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [selectedStudentForAction, setSelectedStudentForAction] = useState(null);

  const prevViolationsCountRef = useRef({});
  const isPollingRef = useRef(false);

  const fetchRooms = async () => {
    const res = await listRooms();
    if (res.success && Array.isArray(res.rooms)) {
      setRooms(res.rooms);
      if (res.rooms.length > 0) {
        if (!selectedRoomCode || !res.rooms.some((r) => r.roomCode === selectedRoomCode)) {
          setSelectedRoomCode(res.rooms[0].roomCode);
          setCurrentRoom(res.rooms[0]);
        } else {
          const found = res.rooms.find((r) => r.roomCode === selectedRoomCode);
          setCurrentRoom(found || res.rooms[0]);
        }
      } else {
        setCurrentRoom(null);
      }
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  useEffect(() => {
    if (selectedRoomCode && rooms.length > 0) {
      const found = rooms.find((r) => r.roomCode === selectedRoomCode);
      if (found) setCurrentRoom(found);
    }
  }, [selectedRoomCode, rooms]);

  useEffect(() => {
    setShowExitPin(false);
  }, [selectedRoomCode]);

  const loadData = async (isManual = false) => {
    if (!selectedRoomCode) return;
    if (isPollingRef.current && !isManual) return;
    isPollingRef.current = true;
    if (isManual) setLoading(true);

    try {
      const res = await getDashboardData(selectedRoomCode, isManual);
      if (res.success) {
        if (soundEnabled) {
          let hasNewViolation = false;
          res.students.forEach((s) => {
            const prev = prevViolationsCountRef.current[s.studentId] || 0;
            if (s.violations > prev) {
              hasNewViolation = true;
            }
            prevViolationsCountRef.current[s.studentId] = s.violations;
          });

          if (hasNewViolation) {
            playViolationSound();
          }
        }

        setStudents(res.students || []);
        setLogs(res.logs || []);
        setStaleData(Boolean(res.offline));
        if (!res.offline) setLastRefreshed(new Date());
      }
    } catch (err) {
      console.warn('Dashboard load error:', err);
    } finally {
      isPollingRef.current = false;
      if (isManual) setLoading(false);
    }
  };

  useEffect(() => {
    loadData(true);
  }, [selectedRoomCode]);

  // High-concurrency adaptive polling loop (non-overlapping + tab visibility aware)
  useEffect(() => {
    if (!autoRefresh || !selectedRoomCode) return;

    let timerId = null;
    let isCancelled = false;

    const poll = async () => {
      if (isCancelled) return;
      await loadData(false);
      if (isCancelled) return;
      const intervalMs = document.hidden ? 15000 : 5000;
      timerId = setTimeout(poll, intervalMs);
    };

    timerId = setTimeout(poll, 5000);

    return () => {
      isCancelled = true;
      if (timerId) clearTimeout(timerId);
    };
  }, [autoRefresh, selectedRoomCode, soundEnabled]);

  const handleCopyLink = () => {
    if (currentRoom?.examUrl) {
      navigator.clipboard.writeText(currentRoom.examUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleCopyPin = () => {
    if (currentRoom?.exitPin) {
      navigator.clipboard.writeText(currentRoom.exitPin);
      setCopiedPin(true);
      setTimeout(() => setCopiedPin(false), 2000);
    }
  };

  const handleOpenStudentMenu = (e, student) => {
    setMenuAnchor(e.currentTarget);
    setSelectedStudentForAction(student);
  };

  const handleCloseStudentMenu = () => {
    setMenuAnchor(null);
    setSelectedStudentForAction(null);
  };

  const handleResetViolation = async () => {
    if (selectedStudentForAction && currentRoom) {
      await resetStudentViolations(currentRoom.roomCode, selectedStudentForAction.studentId);
      handleCloseStudentMenu();
      loadData(false);
    }
  };

  const handleForceSubmit = async () => {
    if (selectedStudentForAction && currentRoom) {
      await forceSubmitStudent(currentRoom.roomCode, selectedStudentForAction.studentId);
      handleCloseStudentMenu();
      loadData(false);
    }
  };

  // Pagination State
  const [pageSize, setPageSize] = useState(25);
  const [currentPage, setCurrentPage] = useState(1);

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const matchSearch =
        (s.studentName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (s.studentId || '').toLowerCase().includes(searchTerm.toLowerCase());

      if (!matchSearch) return false;

      if (statusFilter === 'ALL') return true;
      if (statusFilter === 'ACTIVE') return s.status === 'ACTIVE';
      if (statusFilter === 'WARNING')
        return s.status === 'BLUR' || s.status === 'LEFT_FULLSCREEN' || s.status === 'TAB_SWITCH' || s.violations > 0;
      if (statusFilter === 'SUBMITTED') return s.status === 'SUBMITTED';

      return true;
    });
  }, [students, searchTerm, statusFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, pageSize]);

  const totalFilteredStudents = filteredStudents.length;
  const isAllStudents = pageSize === 'ALL';
  const studentLimit = isAllStudents ? totalFilteredStudents : Number(pageSize);
  const totalStudentPages = isAllStudents ? 1 : Math.max(1, Math.ceil(totalFilteredStudents / studentLimit));

  const paginatedStudents = useMemo(() => {
    if (isAllStudents) return filteredStudents;
    const start = (currentPage - 1) * studentLimit;
    return filteredStudents.slice(start, start + studentLimit);
  }, [filteredStudents, currentPage, studentLimit, isAllStudents]);

  const totalCount = students.length;
  const activeCount = students.filter((s) => s.status === 'ACTIVE').length;
  const breachCount = students.filter(
    (s) => s.status === 'BLUR' || s.status === 'LEFT_FULLSCREEN' || s.status === 'TAB_SWITCH' || s.violations > 0
  ).length;
  const submittedCount = students.filter((s) => s.status === 'SUBMITTED').length;

  const handleExportCSV = () => {
    if (students.length === 0) {
      alert('ยังไม่มีข้อมูลนักศึกษาในห้องสอบนี้');
      return;
    }

    const headers = ['RoomCode', 'StudentId', 'StudentName', 'Status', 'Violations', 'JoinedAt', 'SubmittedAt', 'LastPing'];
    const rows = students.map((s) => [
      `"${s.roomCode || ''}"`,
      `"${s.studentId || ''}"`,
      `"${s.studentName || ''}"`,
      `"${s.status || ''}"`,
      s.violations || 0,
      `"${s.joinedAt || ''}"`,
      `"${s.submittedAt || ''}"`,
      `"${s.lastPing || ''}"`,
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Exam_Report_${selectedRoomCode || 'ALL'}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const kpiCards = [
    {
      id: 'ALL',
      label: 'นักศึกษาทั้งหมด',
      count: totalCount,
      icon: Users,
      iconBg: '#f1f5f9',
      iconColor: '#334155',
      valueColor: '#0f172a',
      accentBorder: '#334155',
      activeBg: '#f8fafc',
    },
    {
      id: 'ACTIVE',
      label: 'กำลังสอบปกติ (ในจอ)',
      count: activeCount,
      icon: CheckCircle,
      iconBg: '#dcfce7',
      iconColor: '#166534',
      valueColor: '#166534',
      accentBorder: '#15803d',
      activeBg: '#f0fdf4',
    },
    {
      id: 'WARNING',
      label: 'หลุดจอ / สลับแท็บ',
      count: breachCount,
      icon: AlertTriangle,
      iconBg: '#fee2e2',
      iconColor: '#991b1b',
      valueColor: '#991b1b',
      accentBorder: '#b91c1c',
      activeBg: '#fef2f2',
    },
    {
      id: 'SUBMITTED',
      label: 'ส่งข้อสอบเรียบร้อย',
      count: submittedCount,
      icon: CheckCircle2,
      iconBg: '#dbeafe',
      iconColor: '#1e40af',
      valueColor: '#1e40af',
      accentBorder: '#1d4ed8',
      activeBg: '#eff6ff',
    },
  ];

  return (
    <Box
      sx={{
        maxWidth: 1560,
        mx: 'auto',
        p: { xs: 2, sm: 3, lg: 4 },
        display: 'flex',
        flexDirection: 'column',
        gap: 3.5,
      }}
    >
      {staleData && (
        <MuiAlert severity="warning" sx={{ borderRadius: 2.5, fontWeight: 600 }}>
          เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ข้อมูลด้านล่างเป็นข้อมูลล่าสุดที่เครื่องนี้เคยได้รับ
          {lastRefreshed ? ` (อัปเดตล่าสุด ${lastRefreshed.toLocaleTimeString('th-TH')})` : ''} อาจไม่ตรงกับสถานะจริง
        </MuiAlert>
      )}

      {/* 1. CLEAN 2-TIER ROOM COMMAND HEADER */}
      <Paper
        elevation={1}
        sx={{
          borderRadius: 3.5,
          border: '1px solid #e2e8f0',
          borderTop: '4px solid #1d4ed8',
          backgroundColor: '#ffffff',
          overflow: 'hidden',
        }}
      >
        {/* Row 1: Room Identity & Room Switcher */}
        <Box
          sx={{
            p: { xs: 2.5, sm: 3 },
            display: 'flex',
            flexDirection: { xs: 'column', lg: 'row' },
            alignItems: { xs: 'stretch', lg: 'center' },
            justifyContent: 'space-between',
            gap: 2.5,
          }}
        >
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mb: 1.25 }}>
              <Chip
                icon={<Radio className="w-3.5 h-3.5" aria-hidden="true" style={{ color: '#166534' }} />}
                label="กำลังคุมสอบสด"
                size="small"
                sx={{
                  backgroundColor: '#dcfce7',
                  color: '#166534',
                  border: '1px solid #86efac',
                  fontWeight: 800,
                }}
              />
              {currentRoom && (
                <Chip
                  label={`รหัสห้อง: ${currentRoom.roomCode}`}
                  size="small"
                  sx={{
                    backgroundColor: '#dbeafe',
                    color: '#1e40af',
                    border: '1px solid #93c5fd',
                    fontWeight: 800,
                    fontFamily: 'monospace',
                  }}
                />
              )}
            </Stack>

            <Typography
              component="h2"
              variant="h5"
              sx={{
                fontWeight: 800,
                color: 'text.primary',
                fontSize: { xs: '1.25rem', sm: '1.5rem' },
                lineHeight: 1.35,
              }}
            >
              {currentRoom ? currentRoom.title : 'ยังไม่ได้เลือกห้องสอบ'}
            </Typography>
          </Box>

          {/* Room Switcher + Create Room CTA */}
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            alignItems={{ xs: 'stretch', sm: 'center' }}
            sx={{ flexShrink: 0 }}
          >
            {rooms.length > 0 && (
              <FormControl size="small" sx={{ minWidth: { xs: '100%', sm: 260 } }}>
                <InputLabel id="dashboard-room-select-label">เลือกห้องสอบ</InputLabel>
                <Select
                  labelId="dashboard-room-select-label"
                  label="เลือกห้องสอบ"
                  value={selectedRoomCode}
                  onChange={(e) => setSelectedRoomCode(e.target.value)}
                  sx={{
                    backgroundColor: '#ffffff',
                    fontWeight: 700,
                    borderRadius: 2.5,
                  }}
                >
                  {rooms.map((r) => (
                    <MenuItem key={r.roomCode} value={r.roomCode}>
                      {r.roomCode} — {r.title}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}

            <Button
              variant="contained"
              color="primary"
              onClick={onOpenCreateRoom}
              startIcon={<PlusCircle className="w-4 h-4" aria-hidden="true" />}
              sx={{ whiteSpace: 'nowrap', px: 2.5 }}
            >
              สร้างห้องสอบใหม่
            </Button>
          </Stack>
        </Box>

        {/* Row 2: Room Credentials (PIN & URL) + Quick Actions */}
        {currentRoom && (
          <Box
            sx={{
              px: { xs: 2.5, sm: 3 },
              py: 2,
              backgroundColor: '#f8fafc',
              borderTop: '1px solid #e2e8f0',
              display: 'flex',
              flexDirection: { xs: 'column', xl: 'row' },
              alignItems: { xs: 'stretch', xl: 'center' },
              justifyContent: 'space-between',
              gap: 2,
            }}
          >
            {/* Credentials Strip */}
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={1.5}
              alignItems={{ xs: 'stretch', md: 'center' }}
              sx={{ minWidth: 0 }}
            >
              {/* Exit PIN Box */}
              <Box
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 1.5,
                  px: 1.75,
                  py: 0.75,
                  borderRadius: 2.5,
                  backgroundColor: '#fef3c7',
                  border: '1px solid #f59e0b',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <KeyRound className="w-4 h-4 text-amber-800 shrink-0" aria-hidden="true" />
                  <Typography variant="caption" sx={{ fontWeight: 700, color: '#92400e' }}>
                    Exit PIN:
                  </Typography>
                  <Typography
                    component="span"
                    sx={{
                      fontFamily: 'monospace',
                      fontWeight: 900,
                      fontSize: '1.05rem',
                      color: '#78350f',
                      letterSpacing: 2,
                    }}
                  >
                    {showExitPin
                      ? currentRoom.exitPin
                      : '•'.repeat(String(currentRoom.exitPin || '').length || 4)}
                  </Typography>
                </Box>

                <Stack direction="row" spacing={0.5}>
                  <Tooltip title={showExitPin ? 'ซ่อนรหัส Exit PIN' : 'แสดงรหัส Exit PIN'} arrow>
                    <IconButton
                      size="small"
                      aria-label={showExitPin ? 'ซ่อนรหัส Exit PIN' : 'แสดงรหัส Exit PIN'}
                      onClick={() => setShowExitPin((visible) => !visible)}
                      sx={{
                        color: '#78350f',
                        backgroundColor: 'rgba(255, 255, 255, 0.7)',
                        '&:hover': { backgroundColor: '#ffffff' },
                      }}
                    >
                      {showExitPin ? <Eye className="w-4 h-4" aria-hidden="true" /> : <EyeOff className="w-4 h-4" aria-hidden="true" />}
                    </IconButton>
                  </Tooltip>
                  <Tooltip title={copiedPin ? 'คัดลอกแล้ว' : 'คัดลอกรหัส Exit PIN'} arrow>
                    <IconButton
                      size="small"
                      aria-label="คัดลอกรหัส Exit PIN"
                      onClick={handleCopyPin}
                      sx={{
                        color: copiedPin ? '#166534' : '#78350f',
                        backgroundColor: 'rgba(255, 255, 255, 0.7)',
                        '&:hover': { backgroundColor: '#ffffff' },
                      }}
                    >
                      {copiedPin ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
                    </IconButton>
                  </Tooltip>
                </Stack>
              </Box>

              {/* Exam Link Pill */}
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                  px: 1.75,
                  py: 0.75,
                  borderRadius: 2.5,
                  backgroundColor: '#ffffff',
                  border: '1px solid #cbd5e1',
                  minWidth: 0,
                  maxWidth: { xs: '100%', md: 420 },
                }}
              >
                <Link2 className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />
                <Typography
                  variant="body2"
                  noWrap
                  title={currentRoom.examUrl || 'ยังไม่ได้ระบุลิงก์ข้อสอบ'}
                  sx={{
                    fontFamily: 'monospace',
                    fontSize: '0.82rem',
                    color: '#1e40af',
                    flex: 1,
                    minWidth: 0,
                  }}
                >
                  {currentRoom.examUrl || 'ยังไม่ได้ระบุลิงก์ข้อสอบ'}
                </Typography>
                <Tooltip title={copiedLink ? 'คัดลอกลิงก์แล้ว' : 'คัดลอกลิงก์ข้อสอบ'} arrow>
                  <IconButton
                    size="small"
                    aria-label="คัดลอกลิงก์ข้อสอบ"
                    onClick={handleCopyLink}
                    disabled={!currentRoom.examUrl}
                    sx={{
                      color: copiedLink ? '#166534' : '#334155',
                      '&:hover': { backgroundColor: '#f1f5f9' },
                    }}
                  >
                    {copiedLink ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
                  </IconButton>
                </Tooltip>
              </Box>
            </Stack>

            {/* Quick Tool Buttons */}
            <Stack direction="row" spacing={1.25} flexWrap="wrap" useFlexGap alignItems="center">
              <Button
                variant="outlined"
                color="secondary"
                size="small"
                onClick={() => onOpenQR(currentRoom)}
                startIcon={<QrCode className="w-4 h-4" aria-hidden="true" />}
                sx={{ borderColor: '#cbd5e1', backgroundColor: '#ffffff' }}
              >
                QR Code
              </Button>
              <Button
                variant="outlined"
                color="secondary"
                size="small"
                onClick={() => onOpenProjector(currentRoom)}
                startIcon={<Tv className="w-4 h-4" aria-hidden="true" />}
                sx={{ borderColor: '#cbd5e1', backgroundColor: '#ffffff' }}
              >
                ฉายจอ
              </Button>
              <ReportMenuButton
                roomCode={currentRoom.roomCode}
                sx={{
                  borderColor: '#cbd5e1',
                  backgroundColor: '#ffffff',
                  color: '#0f172a',
                  minHeight: 36,
                  '&:hover': { borderColor: '#64748b', backgroundColor: '#f8fafc' },
                }}
              />
              <Button
                variant="outlined"
                size="small"
                aria-pressed={soundEnabled}
                onClick={() => setSoundEnabled((prev) => !prev)}
                startIcon={
                  soundEnabled ? (
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <VolumeX className="w-4 h-4" aria-hidden="true" />
                  )
                }
                sx={{
                  borderColor: soundEnabled ? '#93c5fd' : '#cbd5e1',
                  backgroundColor: soundEnabled ? '#eff6ff' : '#ffffff',
                  color: soundEnabled ? '#1e40af' : '#475569',
                }}
              >
                {soundEnabled ? 'เสียงเตือน: เปิด' : 'เสียงเตือน: ปิด'}
              </Button>
            </Stack>
          </Box>
        )}
      </Paper>

      {/* 2. 4 INTERACTIVE KPI METRIC CARDS (Click to Filter Table) */}
      <Box
        component="section"
        aria-label="สรุปสถานะนักศึกษาในห้องสอบ"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' },
          gap: 2.5,
        }}
      >
        {kpiCards.map((card) => {
          const IconComp = card.icon;
          const isSelected = statusFilter === card.id;
          return (
            <ButtonBase
              key={card.id}
              component="button"
              type="button"
              aria-pressed={isSelected}
              onClick={() => setStatusFilter(card.id)}
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-start',
                gap: 2,
                p: 2.5,
                borderRadius: 3.5,
                textAlign: 'left',
                backgroundColor: isSelected ? card.activeBg : '#ffffff',
                border: isSelected ? `2px solid ${card.accentBorder}` : '1px solid #e2e8f0',
                boxShadow: isSelected
                  ? '0 4px 14px -2px rgba(15, 23, 42, 0.08)'
                  : '0 1px 3px rgba(15, 23, 42, 0.04)',
                transition: 'border-color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease',
                '&:hover': {
                  borderColor: card.accentBorder,
                  boxShadow: '0 4px 14px -2px rgba(15, 23, 42, 0.08)',
                },
                '&:focus-visible': {
                  outline: '3px solid #1d4ed8',
                  outlineOffset: '2px',
                },
              }}
            >
              <Box
                aria-hidden="true"
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: 3,
                  backgroundColor: card.iconBg,
                  color: card.iconColor,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <IconComp className="w-6 h-6" />
              </Box>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography
                  variant="body2"
                  sx={{ fontWeight: 700, color: '#334155', fontSize: '0.875rem', lineHeight: 1.3 }}
                >
                  {card.label}
                </Typography>
                {loading && students.length === 0 ? (
                  <Skeleton variant="text" width={72} height={36} sx={{ borderRadius: 1, mt: 0.5 }} />
                ) : (
                  <Typography
                    variant="h5"
                    sx={{
                      fontWeight: 900,
                      color: card.valueColor,
                      mt: 0.25,
                      fontSize: '1.65rem',
                      fontVariantNumeric: 'tabular-nums',
                      lineHeight: 1.2,
                    }}
                  >
                    {card.count}{' '}
                    <Typography component="span" sx={{ fontSize: '0.9rem', fontWeight: 700, color: '#475569' }}>
                      คน
                    </Typography>
                  </Typography>
                )}
              </Box>
            </ButtonBase>
          );
        })}
      </Box>

      {/* 3. SPACIOUS LOWER SECTION: FULL-WIDTH ON LAPTOPS, SIDE-BY-SIDE ON WIDE MONITORS (xl) */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', xl: 'minmax(0, 1fr) 400px' },
          gap: 3.5,
          alignItems: 'start',
        }}
      >
        {/* Left / Primary: Students Monitoring Table */}
        <Paper
          component="section"
          aria-label="รายชื่อนักศึกษาในห้องสอบ"
          elevation={1}
          sx={{
            borderRadius: 3.5,
            border: '1px solid #e2e8f0',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            backgroundColor: '#ffffff',
          }}
        >
          {/* Table Toolbar */}
          <Box
            sx={{
              p: { xs: 2, sm: 2.5 },
              backgroundColor: '#ffffff',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              flexDirection: { xs: 'column', lg: 'row' },
              alignItems: { xs: 'stretch', lg: 'center' },
              justifyContent: 'space-between',
              gap: 2,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexWrap: 'wrap' }}>
              <Users className="w-5 h-5 text-blue-700 shrink-0" aria-hidden="true" />
              <Typography component="h3" variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary' }}>
                รายชื่อนักศึกษาในห้องสอบ ({filteredStudents.length} คน)
              </Typography>
              {statusFilter !== 'ALL' && (
                <Chip
                  label="ล้างตัวกรอง"
                  size="small"
                  onDelete={() => setStatusFilter('ALL')}
                  onClick={() => setStatusFilter('ALL')}
                  sx={{
                    backgroundColor: '#eff6ff',
                    color: '#1e40af',
                    border: '1px solid #bfdbfe',
                  }}
                />
              )}
            </Box>

            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1.25}
              alignItems={{ xs: 'stretch', sm: 'center' }}
            >
              <TextField
                size="small"
                placeholder="ค้นหารหัส หรือ ชื่อ-นามสกุล..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                inputProps={{ 'aria-label': 'ค้นหารหัสหรือชื่อนักศึกษา' }}
                InputProps={{
                  startAdornment: <Search className="w-4 h-4 text-slate-500 mr-1.5" aria-hidden="true" />,
                  endAdornment: searchTerm ? (
                    <IconButton
                      size="small"
                      aria-label="ล้างคำค้นหา"
                      onClick={() => setSearchTerm('')}
                      sx={{ minWidth: 28, minHeight: 28 }}
                    >
                      <X className="w-4 h-4 text-slate-600" aria-hidden="true" />
                    </IconButton>
                  ) : null,
                }}
                sx={{ width: { xs: '100%', sm: 240 } }}
              />

              <Select
                size="small"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                inputProps={{ 'aria-label': 'กรองตามสถานะนักศึกษา' }}
                sx={{ minWidth: 165, fontSize: '0.875rem', fontWeight: 600 }}
              >
                <MenuItem value="ALL">สถานะทั้งหมด</MenuItem>
                <MenuItem value="ACTIVE">ปกติ (ในจอ)</MenuItem>
                <MenuItem value="WARNING">มีประวัติหลุดจอ</MenuItem>
                <MenuItem value="SUBMITTED">ส่งข้อสอบแล้ว</MenuItem>
              </Select>

              <Stack direction="row" spacing={1}>
                <Tooltip title="รีเฟรชข้อมูล" arrow>
                  <IconButton
                    onClick={() => loadData(true)}
                    disabled={loading}
                    aria-label="รีเฟรชข้อมูลนักศึกษา"
                    sx={{ border: '1px solid #cbd5e1', color: '#334155' }}
                  >
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                  </IconButton>
                </Tooltip>

                <Tooltip title="ส่งออกเป็นไฟล์ CSV" arrow>
                  <IconButton
                    onClick={handleExportCSV}
                    aria-label="ส่งออกรายชื่อนักศึกษาเป็นไฟล์ CSV"
                    sx={{ border: '1px solid #cbd5e1', color: '#334155' }}
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                  </IconButton>
                </Tooltip>
              </Stack>
            </Stack>
          </Box>

          {/* DESKTOP VIEW: Spacious Table */}
          <TableContainer sx={{ display: { xs: 'none', md: 'block' }, maxHeight: 620, overflowY: 'auto' }}>
            <Table stickyHeader aria-label="ตารางรายชื่อนักศึกษาในห้องสอบ">
              <TableHead>
                <TableRow>
                  <TableCell scope="col">รหัสนักศึกษา</TableCell>
                  <TableCell scope="col">ชื่อ - นามสกุล</TableCell>
                  <TableCell scope="col">สถานะปัจจุบัน</TableCell>
                  <TableCell scope="col" sx={{ textAlign: 'center' }}>หลุดจอ</TableCell>
                  <TableCell scope="col">เข้าสอบเมื่อ</TableCell>
                  <TableCell scope="col">ส่งข้อสอบเมื่อ</TableCell>
                  <TableCell scope="col" sx={{ textAlign: 'center' }}>จัดการ</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading && students.length === 0 ? (
                  [...Array(6)].map((_, idx) => (
                    <TableRow key={`skeleton-student-${idx}`}>
                      <TableCell><Skeleton variant="text" width={85} height={24} /></TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <Skeleton variant="circular" width={32} height={32} />
                          <Skeleton variant="text" width={140} height={24} />
                        </Box>
                      </TableCell>
                      <TableCell><Skeleton variant="rounded" width={105} height={26} /></TableCell>
                      <TableCell sx={{ textAlign: 'center' }}><Skeleton variant="rounded" width={48} height={24} sx={{ mx: 'auto' }} /></TableCell>
                      <TableCell><Skeleton variant="text" width={90} height={22} /></TableCell>
                      <TableCell><Skeleton variant="text" width={90} height={22} /></TableCell>
                      <TableCell sx={{ textAlign: 'center' }}><Skeleton variant="circular" width={34} height={34} sx={{ mx: 'auto' }} /></TableCell>
                    </TableRow>
                  ))
                ) : filteredStudents.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} sx={{ textAlign: 'center', py: 9 }}>
                      <Users className="w-10 h-10 text-slate-400 mx-auto mb-2.5" aria-hidden="true" />
                      <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'text.primary' }}>
                        {searchTerm || statusFilter !== 'ALL'
                          ? 'ไม่พบนักศึกษาที่ตรงกับตัวกรอง'
                          : 'ยังไม่มีนักศึกษาเข้าห้องสอบนี้'}
                      </Typography>
                      <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
                        {searchTerm || statusFilter !== 'ALL'
                          ? 'ลองล้างคำค้นหาหรือเปลี่ยนตัวกรองสถานะ'
                          : 'เปิด QR Code หรือส่งลิงก์ให้นักศึกษาสแกนเพื่อเริ่มทำข้อสอบ'}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedStudents.map((s) => {
                    const isViolation = s.violations > 0;
                    const badge = getStatusBadgeConfig(s.status);
                    const BadgeIcon = badge.icon;
                    return (
                      <TableRow
                        key={s.studentId}
                        hover
                        sx={{
                          backgroundColor: isViolation ? '#fff5f5' : undefined,
                          '&:hover': { backgroundColor: isViolation ? '#fee2e2 !important' : '#f8fafc' },
                        }}
                      >
                        <TableCell sx={{ fontFamily: 'monospace', fontWeight: 800, color: 'text.primary', whiteSpace: 'nowrap' }}>
                          {s.studentId}
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                            <Avatar
                              aria-hidden="true"
                              sx={{
                                width: 32,
                                height: 32,
                                fontSize: '0.82rem',
                                fontWeight: 800,
                                backgroundColor: '#dbeafe',
                                color: '#1e40af',
                              }}
                            >
                              {s.studentName ? s.studentName.charAt(0) : 'S'}
                            </Avatar>
                            <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.primary' }}>
                              {s.studentName}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
                            <Chip
                              icon={<BadgeIcon className="w-3.5 h-3.5" aria-hidden="true" style={{ color: badge.color }} />}
                              label={badge.label}
                              size="small"
                              sx={{
                                backgroundColor: badge.bg,
                                color: badge.color,
                                border: `1px solid ${badge.border}`,
                                fontWeight: 700,
                              }}
                            />
                            {s.formSubmittedAt && s.status !== 'SUBMITTED' && (
                              <Chip
                                label="ส่งฟอร์มแล้ว"
                                size="small"
                                title={`ได้รับคำตอบ Google Form เมื่อ ${s.formSubmittedAt}`}
                                sx={{
                                  backgroundColor: '#f3e8ff',
                                  color: '#6b21a8',
                                  border: '1px solid #d8b4fe',
                                  fontWeight: 700,
                                }}
                              />
                            )}
                          </Stack>
                        </TableCell>
                        <TableCell sx={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                          {s.violations > 0 ? (
                            <Chip
                              label={`${s.violations} ครั้ง`}
                              size="small"
                              sx={{
                                backgroundColor: '#fee2e2',
                                color: '#991b1b',
                                border: '1px solid #fca5a5',
                                fontWeight: 800,
                                fontFamily: 'monospace',
                              }}
                            />
                          ) : (
                            <Typography
                              component="span"
                              sx={{ fontFamily: 'monospace', fontSize: '0.85rem', fontWeight: 600, color: '#475569' }}
                            >
                              0 ครั้ง
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell sx={{ fontSize: '0.82rem', fontFamily: 'monospace', color: '#475569', whiteSpace: 'nowrap' }}>
                          {s.joinedAt || '-'}
                        </TableCell>
                        <TableCell sx={{ fontSize: '0.82rem', fontFamily: 'monospace', color: '#475569', whiteSpace: 'nowrap' }}>
                          {s.submittedAt || '-'}
                        </TableCell>
                        <TableCell sx={{ textAlign: 'center' }}>
                          <Tooltip title="คำสั่งจัดการนักศึกษา" arrow>
                            <IconButton
                              size="small"
                              aria-label={`จัดการนักศึกษา ${s.studentName || s.studentId}`}
                              onClick={(e) => handleOpenStudentMenu(e, s)}
                              sx={{ border: '1px solid #cbd5e1', color: '#334155' }}
                            >
                              <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>

          {/* MOBILE / TABLET VIEW: Card List */}
          <Box sx={{ display: { xs: 'block', md: 'none' }, p: 2 }}>
            {loading && students.length === 0 ? (
              <Stack spacing={1.5}>
                {[...Array(4)].map((_, idx) => (
                  <Paper key={idx} variant="outlined" sx={{ p: 2, borderRadius: 2.5 }}>
                    <Skeleton variant="text" width="60%" height={24} />
                    <Skeleton variant="text" width="40%" height={18} />
                  </Paper>
                ))}
              </Stack>
            ) : filteredStudents.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 6 }}>
                <Users className="w-10 h-10 text-slate-400 mx-auto mb-2" aria-hidden="true" />
                <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.primary' }}>
                  ยังไม่มีนักศึกษาเข้าห้องสอบนี้
                </Typography>
              </Box>
            ) : (
              <Stack spacing={1.5}>
                {paginatedStudents.map((s) => {
                  const isViolation = s.violations > 0;
                  const badge = getStatusBadgeConfig(s.status);
                  const BadgeIcon = badge.icon;
                  return (
                    <Paper
                      key={s.studentId}
                      variant="outlined"
                      sx={{
                        p: 2,
                        borderRadius: 3,
                        backgroundColor: isViolation ? '#fff5f5' : '#ffffff',
                        borderColor: isViolation ? '#fca5a5' : '#e2e8f0',
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1.5, mb: 1.5 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                          <Avatar
                            aria-hidden="true"
                            sx={{
                              width: 36,
                              height: 36,
                              fontSize: '0.85rem',
                              fontWeight: 800,
                              backgroundColor: '#dbeafe',
                              color: '#1e40af',
                            }}
                          >
                            {s.studentName ? s.studentName.charAt(0) : 'S'}
                          </Avatar>
                          <Box>
                            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'text.primary' }}>
                              {s.studentName}
                            </Typography>
                            <Typography variant="caption" sx={{ fontFamily: 'monospace', fontWeight: 700, color: 'text.secondary' }}>
                              รหัส: {s.studentId}
                            </Typography>
                          </Box>
                        </Box>

                        <Chip
                          icon={<BadgeIcon className="w-3.5 h-3.5" aria-hidden="true" style={{ color: badge.color }} />}
                          label={badge.label}
                          size="small"
                          sx={{
                            backgroundColor: badge.bg,
                            color: badge.color,
                            border: `1px solid ${badge.border}`,
                            fontWeight: 700,
                          }}
                        />
                      </Box>

                      <Divider sx={{ my: 1.25, borderColor: '#e2e8f0' }} />

                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'text.secondary' }}>
                        <Typography variant="caption" sx={{ fontWeight: 600, color: '#334155' }}>
                          หลุดจอ:{' '}
                          <strong style={{ color: isViolation ? '#991b1b' : '#166534' }}>
                            {s.violations || 0} ครั้ง
                          </strong>
                        </Typography>
                        <Typography variant="caption" sx={{ fontFamily: 'monospace', color: '#475569' }}>
                          เข้า: {s.joinedAt ? (s.joinedAt.split(' ')[1] || s.joinedAt) : '-'}
                        </Typography>
                      </Box>

                      <Button
                        size="small"
                        variant="outlined"
                        color="secondary"
                        fullWidth
                        onClick={(e) => handleOpenStudentMenu(e, s)}
                        startIcon={<MoreHorizontal className="w-4 h-4" aria-hidden="true" />}
                        sx={{ mt: 1.5, borderColor: '#cbd5e1' }}
                      >
                        จัดการผู้สอบ
                      </Button>
                    </Paper>
                  );
                })}
              </Stack>
            )}
          </Box>

          {/* PAGINATION TOOLBAR */}
          {totalFilteredStudents > 0 && (
            <Box
              sx={{
                p: 2,
                px: 2.5,
                backgroundColor: '#ffffff',
                borderTop: '1px solid #e2e8f0',
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 1.5,
              }}
            >
              <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                แสดง {totalFilteredStudents === 0 ? 0 : (currentPage - 1) * studentLimit + 1}–
                {isAllStudents ? totalFilteredStudents : Math.min(currentPage * studentLimit, totalFilteredStudents)} จากทั้งหมด{' '}
                <strong style={{ color: '#0f172a' }}>{totalFilteredStudents}</strong> คน
              </Typography>

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', justifyContent: 'center' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700 }}>
                    แสดงทีละ:
                  </Typography>
                  <Select
                    size="small"
                    value={pageSize}
                    onChange={(e) => setPageSize(e.target.value)}
                    inputProps={{ 'aria-label': 'จำนวนรายการต่อหน้า' }}
                    sx={{ height: 36, fontSize: '0.85rem', fontWeight: 700, borderRadius: 2 }}
                  >
                    <MenuItem value={25}>25 คน</MenuItem>
                    <MenuItem value={50}>50 คน</MenuItem>
                    <MenuItem value={100}>100 คน</MenuItem>
                    <MenuItem value="ALL">ทั้งหมด ({totalFilteredStudents})</MenuItem>
                  </Select>
                </Box>

                {!isAllStudents && totalStudentPages > 1 && (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Button
                      size="small"
                      variant="outlined"
                      disabled={currentPage === 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      startIcon={<ChevronLeft className="w-4 h-4" aria-hidden="true" />}
                    >
                      ก่อนหน้า
                    </Button>

                    <Box
                      aria-live="polite"
                      sx={{
                        px: 1.5,
                        py: 0.75,
                        borderRadius: 2,
                        backgroundColor: '#f1f5f9',
                        color: '#0f172a',
                        fontWeight: 800,
                        fontSize: '0.85rem',
                        fontFamily: 'monospace',
                      }}
                    >
                      {currentPage} / {totalStudentPages}
                    </Box>

                    <Button
                      size="small"
                      variant="outlined"
                      disabled={currentPage === totalStudentPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalStudentPages, p + 1))}
                      endIcon={<ChevronRight className="w-4 h-4" aria-hidden="true" />}
                    >
                      ถัดไป
                    </Button>
                  </Box>
                )}
              </Box>
            </Box>
          )}

          {/* Footer Status */}
          <Box
            sx={{
              px: 2.5,
              py: 1.5,
              backgroundColor: '#f8fafc',
              borderTop: '1px solid #e2e8f0',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 1,
            }}
          >
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
              อัปเดตสถานะอัตโนมัติทุก 5 วินาที
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontFamily: 'monospace', fontWeight: 600 }}>
              อัปเดตล่าสุด: {lastRefreshed.toLocaleTimeString('th-TH')}
            </Typography>
          </Box>
        </Paper>

        {/* Right / Secondary: Live Audit Feed */}
        <LiveAuditTimeline logs={logs} loading={loading} />
      </Box>

      {/* Student Action Menu */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleCloseStudentMenu}
        PaperProps={{ elevation: 3, sx: { borderRadius: 2.5, minWidth: 210, border: '1px solid #e2e8f0' } }}
      >
        <MenuItem onClick={handleResetViolation} sx={{ py: 1.25 }}>
          <ListItemIcon>
            <RotateCcw className="w-4 h-4 text-amber-700" aria-hidden="true" />
          </ListItemIcon>
          <ListItemText primary="ล้างการเตือน (Reset)" />
        </MenuItem>
        <MenuItem onClick={handleForceSubmit} sx={{ py: 1.25 }}>
          <ListItemIcon>
            <CheckCircle2 className="w-4 h-4 text-blue-700" aria-hidden="true" />
          </ListItemIcon>
          <ListItemText primary="ส่งข้อสอบแทน (Submit)" />
        </MenuItem>
      </Menu>
    </Box>
  );
}
