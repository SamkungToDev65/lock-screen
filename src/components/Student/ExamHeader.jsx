import React from 'react';
import {
  Button,
  Box,
  Typography,
  IconButton,
  Tooltip,
  Menu,
  MenuItem,
  Divider,
} from '@mui/material';
import {
  Lock,
  Unlock,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Wifi,
  WifiOff,
  Info,
  Eye,
  Menu as MenuIcon,
  Search,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { formatDuration as formatTime } from '../../utils/time';

/** Top HUD: exam/student identity, timer, connection and the tools menu. */
export default function ExamHeader({ documentZoom, elapsedSeconds, isOnline, openExitModal, room, setDocumentZoom, setInfoModalOpen, setToolsMenuAnchor, student, toolsMenuAnchor, violations }) {
  return (
    <header className="h-14 sm:h-16 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-2.5 sm:px-4 flex items-center justify-between text-white shrink-0 z-30 shadow-lg">
      {/* LEFT: Room Title, Room Code, and Student Profile */}
      <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
        <div className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white shadow-md shadow-blue-500/20 shrink-0">
          <Lock className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-slate-900 animate-ping" />
          <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-slate-900" />
        </div>

        <div className="min-w-0 flex flex-col justify-center">
          <div className="flex items-center space-x-1.5 truncate">
            <span className="font-bold text-xs sm:text-sm text-white truncate max-w-[120px] xs:max-w-[160px] sm:max-w-[220px] md:max-w-[320px]">
              {room.title || 'ห้องสอบออนไลน์'}
            </span>
            <span className="font-mono text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-brand-300 border border-slate-700 font-bold shrink-0">
              {room.roomCode}
            </span>
          </div>

          <div className="flex items-center space-x-1.5 text-[10px] sm:text-[11px] text-slate-400">
            <span className="truncate max-w-[120px] sm:max-w-[180px] text-slate-300 font-medium hidden xs:inline">
              {student.studentName}
            </span>
            <span className="font-mono text-slate-400 font-semibold">
              ({student.studentId})
            </span>
          </div>
        </div>
      </div>

      {/* CENTER: Live Timer & Connection Status */}
      <div className="flex items-center space-x-2 shrink-0 mx-1">
        <div className="flex items-center space-x-1.5 bg-slate-800/90 px-2 sm:px-3 py-1 rounded-full border border-slate-700 text-slate-200 shadow-inner">
          <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-400 shrink-0" />
          <span className="text-[11px] sm:text-xs font-mono font-bold tracking-tight">
            {formatTime(elapsedSeconds)}
          </span>
        </div>

        <div className="hidden md:flex items-center space-x-1 px-2 py-1 rounded-full bg-slate-800/60 border border-slate-700/60 text-[10px] font-mono">
          {isOnline ? (
            <>
              <Wifi className="w-3 h-3 text-emerald-400" />
              <span className="text-emerald-400 font-bold">ONLINE</span>
            </>
          ) : (
            <>
              <WifiOff className="w-3 h-3 text-amber-400 animate-pulse" />
              <span className="text-amber-400 font-bold">RECONNECTING</span>
            </>
          )}
        </div>
      </div>

      {/* RIGHT: keep one large, easy-to-hit menu control */}
      <div className="flex items-center shrink-0">
        <Tooltip title="เมนูเครื่องมือ">
          <IconButton
            aria-label={`เปิดเมนูเครื่องมือ${violations > 0 ? ` มีการแจ้งเตือน ${violations} ครั้ง` : ''}`}
            aria-haspopup="menu"
            aria-expanded={Boolean(toolsMenuAnchor)}
            aria-controls={toolsMenuAnchor ? 'exam-tools-menu' : undefined}
            onClick={(e) => setToolsMenuAnchor(e.currentTarget)}
            sx={{
              color: '#cbd5e1',
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.1)', color: '#ffffff' },
              width: 48,
              height: 48,
              borderRadius: 2,
              outlineOffset: 2,
              '&.Mui-focusVisible': { outline: '3px solid #93c5fd' },
              position: 'relative',
            }}
          >
            <MenuIcon className="w-6 h-6" aria-hidden="true" />
            {violations > 0 && (
              <Box
                component="span"
                aria-hidden="true"
                sx={{
                  position: 'absolute', top: 1, right: 1, minWidth: 19, height: 19,
                  px: 0.25, borderRadius: '999px', bgcolor: '#b91c1c', color: '#fff',
                  border: '2px solid #0f172a', fontSize: 10, fontWeight: 900,
                  lineHeight: '15px', textAlign: 'center',
                }}
              >{violations > 99 ? '99+' : violations}</Box>
            )}
          </IconButton>
        </Tooltip>

        <Menu
          id="exam-tools-menu"
          anchorEl={toolsMenuAnchor}
          open={Boolean(toolsMenuAnchor)}
          onClose={() => setToolsMenuAnchor(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          transformOrigin={{ vertical: 'top', horizontal: 'right' }}
          PaperProps={{
            sx: {
              width: { xs: 'min(360px, calc(100vw - 16px))', sm: 340 },
              maxHeight: 'min(80dvh, 560px)', overflowY: 'auto',
              borderRadius: 2.5, p: 0.75,
            },
          }}
        >
          <Box
            role="status"
            aria-live="polite"
            sx={{
              minHeight: 52, px: 1.5, display: 'flex', alignItems: 'center', gap: 1.25,
              borderRadius: 1.5, color: violations > 0 ? '#991b1b' : '#065f46',
              bgcolor: violations > 0 ? '#fef2f2' : '#ecfdf5', fontWeight: 800,
            }}
          >
            {violations > 0 ? <AlertTriangle size={20} aria-hidden="true" /> : <CheckCircle2 size={20} aria-hidden="true" />}
            {violations > 0 ? `การแจ้งเตือน ${violations} ครั้ง` : 'สถานะปกติ · ไม่มีการแจ้งเตือน'}
          </Box>
          <MenuItem
            onClick={() => { setToolsMenuAnchor(null); setInfoModalOpen(true); }}
            sx={{ minHeight: 48, gap: 1.25, borderRadius: 1.5, color: '#0f172a', fontWeight: 700 }}
          >
            <Info size={20} aria-hidden="true" /> ข้อมูลและคำแนะนำการสอบ
          </MenuItem>
          <MenuItem disabled sx={{ minHeight: 48, gap: 1.25, borderRadius: 1.5, color: '#334155 !important', opacity: '1 !important' }}>
            <Eye size={20} aria-hidden="true" /> ลายน้ำระบุตัวผู้สอบเปิดอยู่ตลอด
          </MenuItem>
          <Divider sx={{ my: 0.75 }} />
          <Box sx={{ px: 1.5, pt: 0.5, pb: 0.5, display: 'flex', alignItems: 'center', gap: 1, color: '#334155', fontSize: '0.9rem', fontWeight: 800 }}>
            <Search size={17} /> ซูมเนื้อหาเอกสาร
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 0.5, pb: 0.75 }}>
            <IconButton
              aria-label="ซูมออก"
              title="ซูมออก"
              disabled={documentZoom <= 0.7}
              onClick={() => setDocumentZoom((zoom) => Math.max(0.7, Number((zoom - 0.1).toFixed(1))))}
              sx={{ width: 48, height: 48, '&.Mui-focusVisible': { outline: '3px solid #2563eb' } }}
            >
              <ZoomOut size={22} />
            </IconButton>
            <Typography variant="body2" sx={{ minWidth: 48, textAlign: 'center', fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
              {Math.round(documentZoom * 100)}%
            </Typography>
            <IconButton
              aria-label="ซูมเข้า"
              title="ซูมเข้า"
              disabled={documentZoom >= 2.5}
              onClick={() => setDocumentZoom((zoom) => Math.min(2.5, Number((zoom + 0.1).toFixed(1))))}
              sx={{ width: 48, height: 48, '&.Mui-focusVisible': { outline: '3px solid #2563eb' } }}
            >
              <ZoomIn size={22} />
            </IconButton>
            <Button onClick={() => setDocumentZoom(1)} sx={{ minWidth: 64, minHeight: 44, ml: 0.5, textTransform: 'none', fontWeight: 800, color: '#1d4ed8' }}>
              รีเซ็ต
            </Button>
          </Box>
          <Divider sx={{ mb: 0.75 }} />
          <MenuItem
            onClick={() => { setToolsMenuAnchor(null); openExitModal(); }}
            sx={{
              minHeight: 50, gap: 1.25, borderRadius: 1.5, color: '#fff', bgcolor: '#b91c1c',
              fontWeight: 800, justifyContent: 'center',
              '&:hover': { bgcolor: '#991b1b' },
              '&.Mui-focusVisible': { outline: '3px solid #1d4ed8', outlineOffset: 2 },
            }}
          >
            <Unlock size={20} aria-hidden="true" /> ส่งข้อสอบและออก (Exit PIN)
          </MenuItem>
        </Menu>
      </div>
    </header>
  );
}
