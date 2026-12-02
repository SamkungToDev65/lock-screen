import React from 'react';
import { Tooltip } from '@mui/material';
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
  EyeOff,
  ZoomIn,
  ZoomOut,
  RotateCw,
} from 'lucide-react';
import { formatDuration as formatTime } from '../../utils/time';

/**
 * Responsive Top HUD for ExamLockScreen:
 * - Mobile (< md): Identity + Timer + Warning badge + Primary Exit button (other QOL tools live in the thumb-friendly bottom dock).
 * - iPad / Tablet & Desktop (>= md): All key controls (Zoom, Watermark, Reload, Info, Submit/Exit) directly accessible outside without a hidden menu.
 */
export default function ExamHeader({
  documentZoom,
  elapsedSeconds,
  isOnline,
  openExitModal,
  onRequestReload,
  room,
  setDocumentZoom,
  setInfoModalOpen,
  setWatermarkEnabled,
  student,
  violations,
  watermarkEnabled,
}) {
  const handleZoomOut = () =>
    setDocumentZoom((zoom) => Math.max(0.7, Number((zoom - 0.1).toFixed(1))));
  const handleZoomIn = () =>
    setDocumentZoom((zoom) => Math.min(2.0, Number((zoom + 0.1).toFixed(1))));
  const handleZoomReset = () => setDocumentZoom(1);

  return (
    <header
      className="bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-2.5 sm:px-4 flex items-center justify-between gap-2 text-white shrink-0 z-30 shadow-lg"
      style={{
        minHeight: '3.5rem',
        paddingTop: 'max(0.4rem, env(safe-area-inset-top))',
        paddingBottom: '0.4rem',
      }}
    >
      {/* LEFT: Room Identity & Student Profile */}
      <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1 lg:flex-initial">
        <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20 shrink-0">
          <Lock className="w-4 h-4" aria-hidden="true" />
          <span
            className={`absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-slate-900 ${
              isOnline ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
            }`}
          />
        </div>

        <div className="min-w-0 flex flex-col justify-center">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="font-bold text-xs sm:text-sm text-white truncate max-w-[130px] sm:max-w-[200px] lg:max-w-[260px]">
              {room.title || 'ห้องสอบออนไลน์'}
            </span>
            {room.roomCode && (
              <span className="hidden xs:inline-block font-mono text-[10px] px-1.5 py-0.5 rounded-md bg-slate-800 text-blue-300 border border-slate-700 font-bold shrink-0">
                {room.roomCode}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-slate-300 min-w-0">
            <span className="truncate max-w-[110px] sm:max-w-[160px] font-medium">
              {student.studentName}
            </span>
            <span className="font-mono text-slate-400 font-semibold shrink-0">
              ({student.studentId})
            </span>
          </div>
        </div>
      </div>

      {/* CENTER: Timer + Connection + Warning Status */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Elapsed Timer */}
        <div
          className="flex items-center gap-1.5 bg-slate-800/90 px-2.5 py-1.5 rounded-xl border border-slate-700 text-slate-100"
          title="เวลาที่ใช้ในการสอบ"
        >
          <Clock className="w-3.5 h-3.5 text-blue-400 shrink-0" aria-hidden="true" />
          <span className="text-xs font-mono font-bold tracking-tight tabular-nums">
            {formatTime(elapsedSeconds)}
          </span>
        </div>

        {/* Online / Offline Status (iPad & Desktop) */}
        <div
          className={`hidden xl:flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold ${
            isOnline
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
          }`}
        >
          {isOnline ? (
            <>
              <Wifi className="w-3.5 h-3.5" aria-hidden="true" />
              <span>ออนไลน์</span>
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5 animate-pulse" aria-hidden="true" />
              <span>ออฟไลน์</span>
            </>
          )}
        </div>

        {/* Violation / Normal Status Badge */}
        <button
          type="button"
          onClick={() => setInfoModalOpen(true)}
          title={violations > 0 ? `มีการแจ้งเตือน ${violations} ครั้ง (กดดูรายละเอียด)` : 'สถานะปกติ'}
          className={`touch-manipulation flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-colors ${
            violations > 0
              ? 'bg-red-500/20 border-red-400/50 text-red-200 hover:bg-red-500/30'
              : 'hidden sm:flex bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20'
          }`}
        >
          {violations > 0 ? (
            <>
              <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">เตือน {violations}</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
              <span className="hidden lg:inline">ปกติ</span>
            </>
          )}
        </button>
      </div>

      {/* RIGHT: Direct External QOL Controls (iPad/Desktop) + Primary Submit/Exit CTA (All devices) */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* Desktop & iPad Direct Controls */}
        <div className="hidden md:flex items-center gap-1.5">
          {/* Zoom Pill */}
          <div
            className="flex items-center bg-slate-800/90 border border-slate-700 rounded-xl p-0.5"
            role="group"
            aria-label="ปรับขนาดหน้าข้อสอบ"
          >
            <Tooltip title="ซูมออก" arrow>
              <button
                type="button"
                onClick={handleZoomOut}
                disabled={documentZoom <= 0.7}
                aria-label="ซูมออก"
                className="touch-manipulation w-8 h-8 rounded-lg flex items-center justify-center text-slate-200 hover:bg-slate-700 disabled:opacity-35 transition-colors"
              >
                <ZoomOut className="w-4 h-4" aria-hidden="true" />
              </button>
            </Tooltip>
            <Tooltip title="แตะเพื่อรีเซ็ตเป็น 100%" arrow>
              <button
                type="button"
                onClick={handleZoomReset}
                aria-label="รีเซ็ตขนาดซูม"
                className="touch-manipulation px-1.5 h-8 rounded-lg text-xs font-mono font-bold text-slate-100 hover:bg-slate-700 tabular-nums transition-colors"
              >
                {Math.round(documentZoom * 100)}%
              </button>
            </Tooltip>
            <Tooltip title="ซูมเข้า" arrow>
              <button
                type="button"
                onClick={handleZoomIn}
                disabled={documentZoom >= 2.0}
                aria-label="ซูมเข้า"
                className="touch-manipulation w-8 h-8 rounded-lg flex items-center justify-center text-slate-200 hover:bg-slate-700 disabled:opacity-35 transition-colors"
              >
                <ZoomIn className="w-4 h-4" aria-hidden="true" />
              </button>
            </Tooltip>
          </div>

          {/* Watermark Toggle */}
          <Tooltip title={watermarkEnabled ? 'คลิกเพื่อปิดลายน้ำ' : 'คลิกเพื่อเปิดลายน้ำ'} arrow>
            <button
              type="button"
              aria-pressed={watermarkEnabled}
              onClick={() => setWatermarkEnabled((prev) => !prev)}
              className={`touch-manipulation h-9 px-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors ${
                watermarkEnabled
                  ? 'bg-blue-600/25 border-blue-400/50 text-blue-100 hover:bg-blue-600/35'
                  : 'bg-slate-800/90 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
              }`}
            >
              {watermarkEnabled ? (
                <Eye className="w-4 h-4 text-blue-300 shrink-0" aria-hidden="true" />
              ) : (
                <EyeOff className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              )}
              <span className="hidden lg:inline">{watermarkEnabled ? 'ลายน้ำ: เปิด' : 'ลายน้ำ: ปิด'}</span>
            </button>
          </Tooltip>

          {/* Safe Reload Exam Button */}
          <Tooltip title="โหลดหน้าข้อสอบใหม่ (หากหน้าฟอร์มค้าง)" arrow>
            <button
              type="button"
              onClick={onRequestReload}
              aria-label="โหลดหน้าข้อสอบใหม่"
              className="touch-manipulation h-9 px-2.5 rounded-xl bg-slate-800/90 border border-slate-700 text-slate-200 hover:bg-slate-700 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <RotateCw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden xl:inline">โหลดใหม่</span>
            </button>
          </Tooltip>

          {/* Exam Info & Rules Button */}
          <Tooltip title="ข้อมูลและกฎการสอบ" arrow>
            <button
              type="button"
              onClick={() => setInfoModalOpen(true)}
              aria-label="ข้อมูลและกฎการสอบ"
              className="touch-manipulation w-9 h-9 rounded-xl bg-slate-800/90 border border-slate-700 text-slate-200 hover:bg-slate-700 hover:text-white flex items-center justify-center transition-colors"
            >
              <Info className="w-4 h-4" aria-hidden="true" />
            </button>
          </Tooltip>
        </div>

        {/* Primary Submit & Exit CTA (Always visible outside on Mobile, iPad, and Desktop) */}
        <button
          type="button"
          onClick={openExitModal}
          className="touch-manipulation h-9 sm:h-10 px-3 sm:px-3.5 rounded-xl bg-red-600 hover:bg-red-700 active:bg-red-800 text-white text-xs sm:text-sm font-extrabold flex items-center gap-1.5 shadow-md shadow-red-900/30 transition-colors shrink-0"
        >
          <Unlock className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">ส่งข้อสอบ / ออก</span>
          <span className="sm:hidden">ส่ง/ออก</span>
        </button>
      </div>
    </header>
  );
}
