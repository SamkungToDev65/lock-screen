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
    { id: 'ALL', label: `ทั้งหมด (${counts.total})`, activeBg: '#2563eb', activeBorder: '#2563eb' },
    { id: 'VIOLATION', label: `การเตือน (${counts.violations})`, activeBg: '#dc2626', activeBorder: '#dc2626' },
    { id: 'SUBMISSION', label: `ส่งข้อสอบ (${counts.submissions})`, activeBg: '#059669', activeBorder: '#059669' },
    { id: 'JOIN', label: `เข้าห้อง (${counts.joins})`, activeBg: '#0284c7', activeBorder: '#0284c7' },
  ];

  return (
    <Paper
      component="section"
      aria-label="เหตุการณ์สด (Live Audit Feed)"
      elevation={0}
      sx={{
        borderRadius: '16px',
        border: '1px solid #e2e8f0',
        boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: '#ffffff',
        overflow: 'hidden',
      }}
    >
      {/* Clean 2-Row Header: Title + Search on Row 1, Single-Line Filter Tabs on Row 2 */}
      <Box
        sx={{
          px: { xs: 2, sm: 2.5 },
          pt: { xs: 2, sm: 2.25 },
          pb: 1.75,
          borderBottom: '1px solid #e2e8f0',
          backgroundColor: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          gap: 1.5,
        }}
      >
        {/* Row 1: Title + Search */}
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            alignItems: { xs: 'stretch', sm: 'center' },
            justifyContent: 'space-between',
            gap: 1.5,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
            <Box
              aria-hidden="true"
              sx={{
                width: 38,
                height: 38,
                borderRadius: '11px',
                backgroundColor: '#eef2ff',
                border: '1px solid #c7d2fe',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#4f46e5',
                flexShrink: 0,
              }}
            >
              <ShieldAlert className="w-5 h-5" />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                <Typography component="h3" variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary' }}>
                  บันทึกเหตุการณ์สด
                </Typography>
                <Chip
                  label="LIVE"
                  size="small"
                  sx={{
                    height: 22,
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    backgroundColor: '#d1fae5',
                    color: '#047857',
                    border: '1px solid #6ee7b7',
                    borderRadius: '999px',
                  }}
                />
                {counts.violations > 0 && (
                  <Chip
                    icon={<AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" style={{ color: '#b91c1c' }} />}
                    label={`${counts.violations} การเตือน`}
                    size="small"
                    sx={{
                      height: 22,
                      backgroundColor: '#fee2e2',
                      color: '#b91c1c',
                      border: '1px solid #fca5a5',
                      fontWeight: 800,
                      borderRadius: '999px',
                    }}
                  />
                )}
              </Box>
              <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                ประวัติการเข้าห้อง การหลุดจอ สลับแท็บ และการส่งข้อสอบแบบเรียลไทม์
              </Typography>
            </Box>
          </Box>

          <TextField
            size="small"
            placeholder="ค้นหาชื่อ, รหัส หรือเหตุการณ์..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            inputProps={{ 'aria-label': 'ค้นหาในบันทึกเหตุการณ์สด' }}
            sx={{ width: { xs: '100%', sm: 260 }, flexShrink: 0 }}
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

        {/* Row 2: Clean Single-Line Filter Pills */}
        <Box
          role="group"
          aria-label="กรองประเภทเหตุการณ์"
          sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}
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
                  px: 1.75,
                  py: 0.6,
                  minHeight: 32,
                  borderRadius: '999px',
                  fontSize: '0.8125rem',
                  fontWeight: 700,
                  whiteSpace: 'nowrap',
                  backgroundColor: isActive ? btn.activeBg : '#f1f5f9',
                  color: isActive ? '#ffffff' : '#475569',
                  border: isActive ? `1px solid ${btn.activeBorder}` : '1px solid #e2e8f0',
                  transition: 'background-color 0.15s ease, color 0.15s ease',
                  '&:hover': {
                    backgroundColor: isActive ? btn.activeBg : '#e2e8f0',
                    color: isActive ? '#ffffff' : '#0f172a',
                  },
                  '&:focus-visible': {
                    outline: '3px solid #2563eb',
                    outlineOffset: '2px',
                  },
                }}
              >
                {btn.label}
              </ButtonBase>
            );
          })}
        </Box>
      </Box>

      {/* Scrollable Clean Flat List Body (No nested rounded boxes or curved borders) */}
      <Box
        ref={scrollContainerRef}
        onScroll={handleScroll}
        aria-live="polite"
        sx={{
          maxHeight: 520,
          overflowY: 'auto',
          backgroundColor: '#ffffff',
          '&::-webkit-scrollbar': { width: '6px' },
          '&::-webkit-scrollbar-track': { background: '#f8fafc' },
          '&::-webkit-scrollbar-thumb': { background: '#cbd5e1', borderRadius: '4px' },
        }}
      >
        {loading && logs.length === 0 ? (
          <Box sx={{ p: 2.5 }}>
            <Stack spacing={2}>
              {[...Array(4)].map((_, idx) => (
                <Box key={`skeleton-log-${idx}`} sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Skeleton variant="circular" width={32} height={32} />
                  <Skeleton variant="text" width="45%" height={24} />
                  <Skeleton variant="rounded" width={120} height={24} />
                </Box>
              ))}
            </Stack>
          </Box>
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
          <Box>
            {filteredLogs.map((log, index) => {
              const cfg = EVENT_CONFIG[log.eventType] || DEFAULT_CONFIG;
              const IconComponent = cfg.icon;
              const { time, full, relative } = parseTime(log.timestamp);
              const isAlert = cfg.category === 'VIOLATION';
              const isCopied = copiedId === log.studentId;

              return (
                <Box
                  key={`audit-item-${index}`}
                  sx={{
                    position: 'relative',
                    px: { xs: 2, sm: 2.5 },
                    py: 1.5,
                    backgroundColor: isAlert ? '#fff8f8' : '#ffffff',
                    borderBottom: index === filteredLogs.length - 1 ? 'none' : '1px solid #f1f5f9',
                    transition: 'background-color 0.15s ease',
                    '&::before': {
                      content: '""',
                      position: 'absolute',
                      left: 0,
                      top: 0,
                      bottom: 0,
                      width: 3,
                      backgroundColor: cfg.accentColor,
                    },
                    '&:hover': {
                      backgroundColor: isAlert ? '#fef2f2' : '#f8fafc',
                    },
                  }}
                >
                  <Box
                    sx={{
                      display: 'flex',
                      flexDirection: { xs: 'column', md: 'row' },
                      alignItems: { xs: 'flex-start', md: 'center' },
                      justifyContent: 'space-between',
                      gap: 1.5,
                    }}
                  >
                    {/* Left Group: Avatar + Student Name + ID + Event Badge + Details */}
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1.5,
                        flexWrap: 'wrap',
                        flex: 1,
                        minWidth: 0,
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 180 }}>
                        <Avatar
                          aria-hidden="true"
                          sx={{
                            width: 30,
                            height: 30,
                            fontSize: '0.8rem',
                            fontWeight: 800,
                            backgroundColor: isAlert ? '#fee2e2' : '#dbeafe',
                            color: isAlert ? '#b91c1c' : '#1d4ed8',
                            flexShrink: 0,
                          }}
                        >
                          {log.studentName ? log.studentName.trim().charAt(0) : 'S'}
                        </Avatar>
                        <Typography variant="body2" noWrap sx={{ fontWeight: 700, color: 'text.primary' }}>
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
                                gap: 0.45,
                                fontFamily: 'monospace',
                                fontWeight: 700,
                                fontSize: '0.76rem',
                                color: '#334155',
                                backgroundColor: '#f1f5f9',
                                border: '1px solid #cbd5e1',
                                px: 0.85,
                                py: 0.2,
                                borderRadius: '6px',
                                '&:hover': { backgroundColor: '#e2e8f0' },
                                '&:focus-visible': { outline: '3px solid #2563eb', outlineOffset: '2px' },
                              }}
                            >
                              {isCopied ? (
                                <Check className="w-3 h-3 text-emerald-700" aria-hidden="true" />
                              ) : (
                                <Copy className="w-3 h-3 text-slate-500" aria-hidden="true" />
                              )}
                              <span>{log.studentId}</span>
                            </ButtonBase>
                          </Tooltip>
                        )}
                      </Box>

                      <Chip
                        icon={<IconComponent className="w-3.5 h-3.5" aria-hidden="true" style={{ color: cfg.badgeText }} />}
                        label={cfg.title}
                        size="small"
                        sx={{
                          height: 26,
                          backgroundColor: cfg.badgeBg,
                          color: cfg.badgeText,
                          border: `1px solid ${cfg.badgeBorder}`,
                          fontWeight: 700,
                          borderRadius: '7px',
                        }}
                      />

                      {log.details && (
                        <Typography
                          variant="body2"
                          sx={{
                            color: isAlert ? '#991b1b' : '#475569',
                            fontSize: '0.84rem',
                            lineHeight: 1.45,
                            wordBreak: 'break-word',
                          }}
                        >
                          {log.details}
                        </Typography>
                      )}
                    </Box>

                    {/* Right: Clean Timestamp */}
                    <Tooltip title={full || time} arrow>
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 0.6,
                          flexShrink: 0,
                          color: '#64748b',
                        }}
                      >
                        <Clock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                        <Typography variant="caption" sx={{ fontFamily: 'monospace', fontWeight: 700, color: '#334155' }}>
                          {time}
                        </Typography>
                        {relative && (
                          <Typography variant="caption" sx={{ color: '#64748b' }}>
                            ({relative})
                          </Typography>
                        )}
                      </Box>
                    </Tooltip>
                  </Box>
                </Box>
              );
            })}
          </Box>
        )}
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
