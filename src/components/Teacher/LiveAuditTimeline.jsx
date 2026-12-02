import React, { useState, useMemo, useRef } from 'react';
import {
  Box,
  Typography,
  Paper,
  Chip,
  IconButton,
  TextField,
  Stack,
  Avatar,
  Skeleton,
  Tooltip,
  Fade,
  Button,
  ButtonBase,
} from '@mui/material';
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  UserPlus,
  KeyRound,
  EyeOff,
  LogOut,
  RotateCcw,
  Activity,
  Search,
  X,
  Clock,
  ArrowUp,
  Copy,
  Check,
} from 'lucide-react';

// WCAG AA high-contrast event configuration
const EVENT_CONFIG = {
  LEFT_FULLSCREEN: {
    category: 'VIOLATION',
    title: 'หลุดโหมดเต็มหน้าจอ',
    icon: ShieldAlert,
    badgeBg: '#fee2e2',
    badgeText: '#991b1b',
    badgeBorder: '#fca5a5',
    accentColor: '#b91c1c',
  },
  TAB_SWITCH: {
    category: 'VIOLATION',
    title: 'สลับหน้าต่าง / ยุบจอ',
    icon: AlertTriangle,
    badgeBg: '#ffedd5',
    badgeText: '#9a3412',
    badgeBorder: '#fdba74',
    accentColor: '#c2410c',
  },
  BLUR: {
    category: 'VIOLATION',
    title: 'หน้าต่างสอบหลุดโฟกัส',
    icon: EyeOff,
    badgeBg: '#fef3c7',
    badgeText: '#92400e',
    badgeBorder: '#fcd34d',
    accentColor: '#b45309',
  },
  EXIT_PIN_FAILED: {
    category: 'VIOLATION',
    title: 'รหัส Exit PIN ไม่ถูกต้อง',
    icon: KeyRound,
    badgeBg: '#fee2e2',
    badgeText: '#991b1b',
    badgeBorder: '#fca5a5',
    accentColor: '#b91c1c',
  },
  SUBMITTED: {
    category: 'SUBMISSION',
    title: 'ส่งข้อสอบสำเร็จและปลดล็อก',
    icon: CheckCircle2,
    badgeBg: '#dcfce7',
    badgeText: '#166534',
    badgeBorder: '#86efac',
    accentColor: '#15803d',
  },
  FORCE_SUBMITTED: {
    category: 'SUBMISSION',
    title: 'อาจารย์สั่งส่งข้อสอบแทน',
    icon: LogOut,
    badgeBg: '#f3e8ff',
    badgeText: '#6b21a8',
    badgeBorder: '#d8b4fe',
    accentColor: '#7e22ce',
  },
  FORM_SUBMITTED: {
    category: 'SUBMISSION',
    title: 'ส่งคำตอบ Google Form แล้ว',
    icon: CheckCircle2,
    badgeBg: '#dcfce7',
    badgeText: '#166534',
    badgeBorder: '#86efac',
    accentColor: '#15803d',
  },
  FORM_SUBMITTED_UNMATCHED: {
    category: 'SYSTEM',
    title: 'ได้รับคำตอบ Google Form แต่จับคู่นักศึกษาไม่ได้',
    icon: AlertTriangle,
    badgeBg: '#fef3c7',
    badgeText: '#92400e',
    badgeBorder: '#fcd34d',
    accentColor: '#b45309',
  },
  RESET_WARNING: {
    category: 'SYSTEM',
    title: 'ล้างประวัติการเตือนและรีเซ็ต',
    icon: RotateCcw,
    badgeBg: '#e0e7ff',
    badgeText: '#3730a3',
    badgeBorder: '#a5b4fc',
    accentColor: '#4338ca',
  },
  STUDENT_JOINED: {
    category: 'JOIN',
    title: 'เข้าสู่ห้องสอบ',
    icon: UserPlus,
    badgeBg: '#e0f2fe',
    badgeText: '#075985',
    badgeBorder: '#7dd3fc',
    accentColor: '#0369a1',
  },
};

const DEFAULT_CONFIG = {
  category: 'OTHER',
  title: 'บันทึกเหตุการณ์',
  icon: Activity,
  badgeBg: '#f1f5f9',
  badgeText: '#334155',
  badgeBorder: '#cbd5e1',
  accentColor: '#475569',
};

function parseTime(ts) {
  if (!ts) return { time: '--:--', full: '', relative: '' };

  if (typeof ts === 'string' && /^\d{4}-\d{2}-\d{2}/.test(ts)) {
    const d = new Date(ts.replace(' ', 'T'));
    if (!isNaN(d.getTime())) {
      const time = d.toLocaleTimeString('th-TH', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      });
      const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
      let relative = 'เมื่อสักครู่';
      if (diffSec >= 60 && diffSec < 3600) {
        relative = `${Math.floor(diffSec / 60)} นาทีก่อน`;
      } else if (diffSec >= 3600 && diffSec < 86400) {
        relative = `${Math.floor(diffSec / 3600)} ชม.ก่อน`;
      } else if (diffSec >= 86400) {
        relative = `${Math.floor(diffSec / 86400)} วันก่อน`;
      }
      return { time, full: ts, relative };
    }
  }

  const match = String(ts).match(/(\d{1,2}:\d{2}(?::\d{2})?)/);
  if (match) {
    return { time: match[1], full: String(ts), relative: '' };
  }

  return { time: String(ts), full: String(ts), relative: '' };
}

export default function LiveAuditTimeline({ logs = [], loading = false }) {
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const scrollContainerRef = useRef(null);

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const cfg = EVENT_CONFIG[log.eventType] || DEFAULT_CONFIG;

      if (activeFilter !== 'ALL') {
        if (activeFilter === 'VIOLATION' && cfg.category !== 'VIOLATION') return false;
        if (activeFilter === 'SUBMISSION' && cfg.category !== 'SUBMISSION') return false;
        if (activeFilter === 'JOIN' && cfg.category !== 'JOIN') return false;
      }

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        return (
          (log.studentId || '').toLowerCase().includes(query) ||
          (log.studentName || '').toLowerCase().includes(query) ||
          (log.details || '').toLowerCase().includes(query) ||
          (cfg.title || '').toLowerCase().includes(query)
        );
      }

      return true;
    });
  }, [logs, activeFilter, searchQuery]);

  const counts = useMemo(() => {
    let violations = 0;
    let submissions = 0;
    let joins = 0;

    logs.forEach((log) => {
      const cfg = EVENT_CONFIG[log.eventType] || DEFAULT_CONFIG;
      if (cfg.category === 'VIOLATION') violations++;
      else if (cfg.category === 'SUBMISSION') submissions++;
      else if (cfg.category === 'JOIN') joins++;
    });

    return { total: logs.length, violations, submissions, joins };
  }, [logs]);

  const handleScroll = () => {
    if (scrollContainerRef.current) {
      setShowScrollTop(scrollContainerRef.current.scrollTop > 200);
    }
  };

  const scrollToTop = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleCopyId = (id) => {
    if (!id) return;
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filterButtons = [
    { id: 'ALL', label: `ทั้งหมด (${counts.total})` },
    { id: 'VIOLATION', label: `การเตือน (${counts.violations})` },
    { id: 'SUBMISSION', label: `ส่งข้อสอบ (${counts.submissions})` },
    { id: 'JOIN', label: `เข้าห้อง (${counts.joins})` },
  ];

  return (
    <Paper
      component="section"
      aria-label="เหตุการณ์สด (Live Audit Feed)"
      elevation={1}
      sx={{
        borderRadius: 3.5,
        border: '1px solid #e2e8f0',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: '#ffffff',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <Box sx={{ p: 2.5, borderBottom: '1px solid #e2e8f0', backgroundColor: '#ffffff' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5, mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
            <Box
              aria-hidden="true"
              sx={{
                width: 40,
                height: 40,
                borderRadius: 2.5,
                backgroundColor: '#eff6ff',
                border: '1px solid #bfdbfe',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#1d4ed8',
                flexShrink: 0,
              }}
            >
              <ShieldAlert className="w-5 h-5" />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                <Typography component="h3" variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary' }}>
                  เหตุการณ์สด
                </Typography>
                <Chip
                  label="LIVE"
                  size="small"
                  sx={{
                    height: 22,
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    backgroundColor: '#dcfce7',
                    color: '#166534',
                    border: '1px solid #86efac',
                  }}
                />
              </Box>
              <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                บันทึกความปลอดภัยแบบเรียลไทม์
              </Typography>
            </Box>
          </Box>

          {counts.violations > 0 && (
            <Chip
              icon={<AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" style={{ color: '#991b1b' }} />}
              label={`${counts.violations} เตือน`}
              size="small"
              sx={{
                backgroundColor: '#fee2e2',
                color: '#991b1b',
                border: '1px solid #fca5a5',
                fontWeight: 800,
                fontFamily: 'monospace',
              }}
            />
          )}
        </Box>

        {/* Accessible Filter Bar */}
        <Box
          role="group"
          aria-label="กรองประเภทเหตุการณ์"
          sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', mb: 2 }}
        >
          {filterButtons.map((btn) => {
            const isActive = activeFilter === btn.id;
            return (
              <ButtonBase
                key={btn.id}
                component="button"
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveFilter(btn.id)}
                sx={{
                  px: 1.5,
                  py: 0.65,
                  minHeight: 34,
                  borderRadius: 2,
                  fontSize: '0.8125rem',
                  fontWeight: 700,
                  backgroundColor: isActive ? '#0f172a' : '#f1f5f9',
                  color: isActive ? '#ffffff' : '#334155',
                  border: isActive ? '1px solid #0f172a' : '1px solid #e2e8f0',
                  transition: 'background-color 0.15s ease',
                  '&:hover': {
                    backgroundColor: isActive ? '#1e293b' : '#e2e8f0',
                  },
                  '&:focus-visible': {
                    outline: '3px solid #1d4ed8',
                    outlineOffset: '2px',
                  },
                }}
              >
                {btn.label}
              </ButtonBase>
            );
          })}
        </Box>

        {/* Search Input */}
        <TextField
          fullWidth
          size="small"
          placeholder="ค้นหาชื่อ, รหัสนักศึกษา หรือเหตุการณ์..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          inputProps={{ 'aria-label': 'ค้นหาในบันทึกเหตุการณ์สด' }}
          InputProps={{
            startAdornment: <Search className="w-4 h-4 text-slate-500 mr-1.5" aria-hidden="true" />,
            endAdornment: searchQuery ? (
              <IconButton
                size="small"
                aria-label="ล้างคำค้นหาเหตุการณ์"
                onClick={() => setSearchQuery('')}
                sx={{ minWidth: 28, minHeight: 28 }}
              >
                <X className="w-4 h-4 text-slate-600" aria-hidden="true" />
              </IconButton>
            ) : null,
          }}
        />
      </Box>

      {/* Scrollable Timeline Body */}
      <Box
        ref={scrollContainerRef}
        onScroll={handleScroll}
        aria-live="polite"
        sx={{
          maxHeight: 540,
          overflowY: 'auto',
          p: 2,
          backgroundColor: '#f8fafc',
          '&::-webkit-scrollbar': { width: '6px' },
          '&::-webkit-scrollbar-track': { background: '#f8fafc' },
          '&::-webkit-scrollbar-thumb': { background: '#cbd5e1', borderRadius: '4px' },
        }}
      >
        <Stack spacing={1.5}>
          {loading && logs.length === 0 ? (
            [...Array(4)].map((_, idx) => (
              <Paper key={`skeleton-log-${idx}`} variant="outlined" sx={{ p: 2, borderRadius: 2.5 }}>
                <Skeleton variant="text" width="55%" height={22} />
                <Skeleton variant="text" width="40%" height={18} sx={{ my: 0.75 }} />
                <Skeleton variant="rounded" width="65%" height={24} />
              </Paper>
            ))
          ) : filteredLogs.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 7, px: 2 }}>
              <Activity className="w-9 h-9 text-slate-400 mx-auto mb-2" aria-hidden="true" />
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'text.primary' }}>
                {searchQuery || activeFilter !== 'ALL'
                  ? 'ไม่พบเหตุการณ์ที่ตรงกับเงื่อนไข'
                  : 'ยังไม่มีประวัติเหตุการณ์'}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
                {searchQuery || activeFilter !== 'ALL'
                  ? 'ลองเปลี่ยนตัวกรองหรือล้างคำค้นหา'
                  : 'ระบบกำลังเฝ้าระวังการหลุดจอ สลับแท็บ และการส่งข้อสอบ'}
              </Typography>
              {(searchQuery || activeFilter !== 'ALL') && (
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() => {
                    setActiveFilter('ALL');
                    setSearchQuery('');
                  }}
                  sx={{ mt: 2 }}
                >
                  ล้างตัวกรองทั้งหมด
                </Button>
              )}
            </Box>
          ) : (
            filteredLogs.map((log, index) => {
              const cfg = EVENT_CONFIG[log.eventType] || DEFAULT_CONFIG;
              const IconComponent = cfg.icon;
              const { time, full, relative } = parseTime(log.timestamp);
              const isAlert = cfg.category === 'VIOLATION';
              const isCopied = copiedId === log.studentId;

              return (
                <Paper
                  key={`audit-item-${index}`}
                  elevation={0}
                  sx={{
                    p: 2,
                    borderRadius: 2.5,
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderLeft: `4px solid ${cfg.accentColor}`,
                  }}
                >
                  {/* Card Header */}
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 1,
                      mb: 1.25,
                      flexWrap: 'wrap',
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
                      <Avatar
                        aria-hidden="true"
                        sx={{
                          width: 28,
                          height: 28,
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          backgroundColor: isAlert ? '#fee2e2' : '#dbeafe',
                          color: isAlert ? '#991b1b' : '#1e40af',
                        }}
                      >
                        {log.studentName ? log.studentName.trim().charAt(0) : 'S'}
                      </Avatar>
                      <Typography variant="body2" noWrap sx={{ fontWeight: 700, color: 'text.primary', maxWidth: 160 }}>
                        {log.studentName || 'ไม่ระบุชื่อ'}
                      </Typography>

                      {log.studentId && (
                        <Tooltip title={isCopied ? 'คัดลอกรหัสแล้ว' : 'คลิกเพื่อคัดลอกรหัสนักศึกษา'} arrow>
                          <ButtonBase
                            component="button"
                            type="button"
                            onClick={() => handleCopyId(log.studentId)}
                            aria-label={`คัดลอกรหัสนักศึกษา ${log.studentId}`}
                            sx={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 0.5,
                              fontFamily: 'monospace',
                              fontWeight: 700,
                              fontSize: '0.78rem',
                              color: '#334155',
                              backgroundColor: '#f1f5f9',
                              border: '1px solid #cbd5e1',
                              px: 1,
                              py: 0.25,
                              borderRadius: 1.5,
                              '&:hover': { backgroundColor: '#e2e8f0' },
                              '&:focus-visible': { outline: '3px solid #1d4ed8', outlineOffset: '2px' },
                            }}
                          >
                            {isCopied ? (
                              <Check className="w-3 h-3 text-emerald-700" aria-hidden="true" />
                            ) : (
                              <Copy className="w-3 h-3 text-slate-600" aria-hidden="true" />
                            )}
                            <span>{log.studentId}</span>
                          </ButtonBase>
                        </Tooltip>
                      )}
                    </Box>

                    <Tooltip title={full || time} arrow>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0, color: '#475569' }}>
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        <Typography variant="caption" sx={{ fontFamily: 'monospace', fontWeight: 700, color: '#334155' }}>
                          {time}
                        </Typography>
                        {relative && (
                          <Typography variant="caption" sx={{ color: '#475569' }}>
                            ({relative})
                          </Typography>
                        )}
                      </Box>
                    </Tooltip>
                  </Box>

                  {/* Event Badge */}
                  <Chip
                    icon={<IconComponent className="w-3.5 h-3.5" aria-hidden="true" style={{ color: cfg.badgeText }} />}
                    label={cfg.title}
                    size="small"
                    sx={{
                      backgroundColor: cfg.badgeBg,
                      color: cfg.badgeText,
                      border: `1px solid ${cfg.badgeBorder}`,
                      fontWeight: 700,
                    }}
                  />

                  {/* Details Callout */}
                  {log.details && (
                    <Box
                      sx={{
                        mt: 1.25,
                        px: 1.5,
                        py: 0.85,
                        borderRadius: 2,
                        backgroundColor: isAlert ? '#fef2f2' : '#f8fafc',
                        border: `1px solid ${isAlert ? '#fecaca' : '#e2e8f0'}`,
                      }}
                    >
                      <Typography
                        variant="caption"
                        sx={{
                          color: isAlert ? '#991b1b' : '#334155',
                          lineHeight: 1.5,
                          wordBreak: 'break-word',
                          display: 'block',
                        }}
                      >
                        <strong>รายละเอียด:</strong> {log.details}
                      </Typography>
                    </Box>
                  )}
                </Paper>
              );
            })
          )}
        </Stack>
      </Box>

      {/* Footer */}
      <Box
        sx={{
          px: 2.5,
          py: 1.5,
          backgroundColor: '#ffffff',
          borderTop: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
        }}
      >
        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
          แสดง {filteredLogs.length} จาก {logs.length} เหตุการณ์
        </Typography>

        <Fade in={showScrollTop}>
          <Button
            size="small"
            variant="text"
            color="primary"
            onClick={scrollToTop}
            startIcon={<ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />}
            sx={{ minHeight: 32, py: 0.25 }}
          >
            กลับด้านบน
          </Button>
        </Fade>
      </Box>
    </Paper>
  );
}
