import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  WifiOff,
  FileText,
  Eye,
  EyeOff,
  ZoomIn,
  ZoomOut,
  RotateCw,
  Info,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import { logViolation, sendStudentHeartbeat, submitExam, updateStudentStatus } from '../../services/api';
import { playViolationSound, playSuccessSound } from '../../utils/sound';
import { buildExamEmbedUrl, isGoogleFormUrl } from '../../utils/googleForm';
import ExamHeader from './ExamHeader';
import { formatDuration as formatTime } from '../../utils/time';
import SubmittedView from './SubmittedView';
import LockoutOverlay from './LockoutOverlay';
import ExitPinDialog from './ExitPinDialog';
import ExamInfoDialog from './ExamInfoDialog';

export default function ExamLockScreen({ room = {}, student = {}, onExitExam }) {
  // Check actual browser fullscreen status
  const checkIsFullscreen = () => {
    return Boolean(
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.mozFullScreenElement ||
      document.msFullscreenElement
    );
  };

  // Mobile Safari/iPadOS changes the browser viewport as its toolbar appears
  // and disappears while scrolling, and does not consistently expose the
  // Fullscreen API. Treat touch devices as having no enforceable fullscreen.
  const isTouchDevice = Boolean(
    navigator.maxTouchPoints > 0 ||
    window.matchMedia?.('(pointer: coarse)').matches
  );

  const [isFullscreen, setIsFullscreen] = useState(() => checkIsFullscreen() || isTouchDevice);
  const [violations, setViolations] = useState(student.violations || 0);
  const [warningModalOpen, setWarningModalOpen] = useState(false);
  const [warningReason, setWarningReason] = useState('ออกจากโหมดเต็มจอ หรือสลับหน้าต่าง');
  const [exitModalOpen, setExitModalOpen] = useState(false);
  const [exitPinInput, setExitPinInput] = useState('');
  const [exitError, setExitError] = useState('');
  const [showExitPin, setShowExitPin] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [infoModalOpen, setInfoModalOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [watermarkEnabled, setWatermarkEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [documentZoom, setDocumentZoom] = useState(1);
  const [iframeKey, setIframeKey] = useState(0);
  const [iframeLoading, setIframeLoading] = useState(Boolean(room.examUrl));
  const [confirmReloadOpen, setConfirmReloadOpen] = useState(false);
  // Google Form submission confirmed by the server (via Apps Script webhook)
  const [formSubmitted, setFormSubmitted] = useState(Boolean(student.formSubmittedAt));
  // 'pin' | 'form' | 'teacher': how the exam was unlocked
  const [unlockReason, setUnlockReason] = useState('pin');

  const containerRef = useRef(null);
  const iframeRef = useRef(null);
  const examViewportRef = useRef(null);
  const timerRef = useRef(null);
  const isHandlingViolationRef = useRef(false);
  const departureViolationLoggedRef = useRef(false);
  const splitScreenDetectedRef = useRef(false);
  const recentViolationRef = useRef(new Map());
  const submittedRef = useRef(false);
  const iframeLoadCountRef = useRef(0);
  const quickCheckTimersRef = useRef([]);

  const examSrc = useMemo(
    () => buildExamEmbedUrl(room.examUrl, {
      studentId: student.studentId,
      studentName: student.studentName,
      roomCode: room.roomCode,
    }),
    [room.examUrl, room.roomCode, student.studentId, student.studentName]
  );
  const isGoogleForm = isGoogleFormUrl(room.examUrl);

  useEffect(() => {
    submittedRef.current = submitted;
  }, [submitted]);

  // Apply what the server knows: a teacher force-submit or a Google Form
  // auto-unlock ends the exam on this device without an Exit PIN.
  const applyServerState = useCallback((res) => {
    if (!res?.success || submittedRef.current) return;
    if (res.formSubmittedAt) setFormSubmitted(true);
    if (typeof res.violations === 'number') setViolations((v) => Math.max(v, res.violations));
    if (res.status === 'SUBMITTED') {
      submittedRef.current = true;
      setUnlockReason(res.formSubmittedAt ? 'form' : 'teacher');
      playSuccessSound();
      setSubmitted(true);
      setWarningModalOpen(false);
      setExitModalOpen(false);
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }
  }, []);

  const checkServerNow = useCallback(async () => {
    if (submittedRef.current || !room.roomCode || !student.studentId) return;
    try {
      applyServerState(await sendStudentHeartbeat(room.roomCode, student.studentId));
    } catch (_) {}
  }, [room.roomCode, student.studentId, applyServerState]);

  // The form iframe navigates when the student presses Submit (and between
  // sections). Check the server a few times shortly after, so the webhook
  // result shows up in seconds instead of waiting for the next heartbeat.
  const handleIframeLoad = () => {
    setIframeLoading(false);
    iframeLoadCountRef.current += 1;
    if (iframeLoadCountRef.current < 2 || !isGoogleForm) return;
    quickCheckTimersRef.current.forEach(clearTimeout);
    quickCheckTimersRef.current = [3000, 7000, 15000].map((ms) => setTimeout(checkServerNow, ms));
  };

  // Fallback so loading indicator never stays stuck on cross-origin frames
  useEffect(() => {
    if (!iframeLoading) return;
    const t = setTimeout(() => setIframeLoading(false), 4500);
    return () => clearTimeout(t);
  }, [iframeLoading, iframeKey]);

  const handleConfirmReloadIframe = () => {
    setConfirmReloadOpen(false);
    setIframeLoading(true);
    setIframeKey((k) => k + 1);
  };

  useEffect(() => () => quickCheckTimersRef.current.forEach(clearTimeout), []);

  useEffect(() => {
    const viewport = examViewportRef.current;
    if (!viewport) return;
    viewport.scrollLeft = documentZoom > 1
      ? Math.max(0, (viewport.scrollWidth - viewport.clientWidth) / 2)
      : 0;
  }, [documentZoom]);

  // Lock Escape key using Chrome/Edge Keyboard Lock API if available
  const lockKeyboardKeys = async () => {
    if (navigator.keyboard && navigator.keyboard.lock) {
      try {
        await navigator.keyboard.lock(['Escape', 'F11']);
      } catch (e) {
        console.warn('Keyboard Lock API:', e);
      }
    }
  };

  // Exam Elapsed Timer
  useEffect(() => {
    timerRef.current = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, []);

  // Heartbeat updates liveness only; pause in background and send immediately
  // when the exam becomes visible again. Recursive timeout prevents overlapping
  // requests on slow mobile connections.
  useEffect(() => {
    if (submitted) return;
    let timer;
    let stopped = false;
    let inFlight = false;
    const sendHeartbeat = async () => {
      if (stopped) return;
      if (!document.hidden && navigator.onLine && room.roomCode && student.studentId && !inFlight) {
        inFlight = true;
        try {
          applyServerState(await sendStudentHeartbeat(room.roomCode, student.studentId));
        } catch (_) {
          // offline: try again on the next tick
        } finally {
          inFlight = false;
        }
      }
      if (!stopped) timer = setTimeout(sendHeartbeat, 15000);
    };
    const onVisibilityChange = () => {
      if (!document.hidden) {
        clearTimeout(timer);
        sendHeartbeat();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    sendHeartbeat();
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [room.roomCode, student.studentId, submitted, applyServerState]);

  // Online / Offline monitor
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Fullscreen Enforcer: Re-enter Fullscreen (Triggered by user click)
  const requestFullScreen = async () => {
    try {
      const el = document.documentElement;
      if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen();
      } else if (el.mozRequestFullScreen) {
        await el.mozRequestFullScreen();
      } else if (el.msRequestFullscreen) {
        await el.msRequestFullscreen();
      }

      await lockKeyboardKeys();
      setIsFullscreen(true);
      setWarningModalOpen(false);

      if (room.roomCode && student.studentId) {
        updateStudentStatus(room.roomCode, student.studentId, 'ACTIVE');
      }
    } catch (err) {
      console.warn('Fullscreen request prompt:', err);
      // If browser rejected fullscreen without gesture, user MUST click again
    }
  };

  // Trigger Violation Event & Popup Alert
  const handleViolationTrigger = useCallback(async (type, reason) => {
    if (submitted || submittedRef.current) return;

    // Different browser signals can describe the same action (Escape and the
    // resulting fullscreenchange, for example). Collapse only near-identical
    // repeats while keeping later, distinct incidents countable.
    const now = Date.now();
    const lastSeen = recentViolationRef.current.get(type) || 0;
    if (now - lastSeen < 1200) return;
    recentViolationRef.current.set(type, now);

    // Play warning sound & mobile vibration
    if (soundEnabled) {
      playViolationSound();
    }
    if (navigator.vibrate) {
      navigator.vibrate([250, 100, 250]);
    }

    setWarningReason(reason);
    setWarningModalOpen(true);
    setViolations((prev) => prev + 1);

    try {
      const res = await logViolation(
        room.roomCode,
        student.studentId,
        student.studentName,
        type,
        reason
      );
      if (res && res.violations !== undefined) {
        setViolations(res.violations);
      }
    } catch (e) {
      console.warn('Log violation error:', e);
    }
  }, [room.roomCode, student.studentId, student.studentName, submitted, soundEnabled]);

  // Anti-Cheat & Lockdown Event Listeners
  useEffect(() => {
    // Attempt fullscreen and keyboard lock on mount
    requestFullScreen();

    // 1. Fullscreen change listener (Catches ESC key, F11, or browser exit button)
    const onFullscreenChange = () => {
      const isNowFs = Boolean(
        document.fullscreenElement ||
        document.webkitFullscreenElement ||
        document.mozFullScreenElement ||
        document.msFullscreenElement
      );

      setIsFullscreen(isNowFs || isTouchDevice);

      if (!isNowFs && !isTouchDevice && !submitted) {
        // Immediate violation trigger on ESC / Fullscreen exit
        handleViolationTrigger('LEFT_FULLSCREEN', 'ออกจากโหมดเต็มจอ (Exited Fullscreen)');
      } else if (isNowFs) {
        lockKeyboardKeys();
      }
    };

    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFullscreenChange);
    document.addEventListener('mozfullscreenchange', onFullscreenChange);
    document.addEventListener('MSFullscreenChange', onFullscreenChange);

    // Count as soon as the exam page is backgrounded. Mobile browsers may
    // terminate the app shortly after hiding it, before delayed timers run.
    const onVisibilityChange = () => {
      if (submitted) return;

      if (document.hidden) {
        if (!departureViolationLoggedRef.current) {
          departureViolationLoggedRef.current = true;
          handleViolationTrigger('TAB_SWITCH', 'สลับแท็บเบราว์เซอร์ หรือยุบหน้าจอสอบ');
        }
      } else {
        departureViolationLoggedRef.current = false;
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    // pagehide fires after the user confirms leaving in the browser's
    // beforeunload prompt. A persisted page is being cached, so count it as
    // a tab switch instead of a browser exit.
    const onPageHide = (event) => {
      if (submitted || departureViolationLoggedRef.current) return;

      departureViolationLoggedRef.current = true;
      if (event.persisted) {
        handleViolationTrigger('TAB_SWITCH', 'ออกจากหน้าสอบชั่วคราว หรือสลับแท็บเบราว์เซอร์');
      } else {
        handleViolationTrigger('BROWSER_EXIT', 'ปิดแท็บหรือออกจากหน้าสอบ');
      }
    };
    window.addEventListener('pagehide', onPageHide);

    // 3. Smart Window Blur listener (with iframe activeElement filter)
    const onWindowBlur = () => {
      if (isTouchDevice || submitted || exitModalOpen || infoModalOpen) return;

      setTimeout(() => {
        if (submitted || exitModalOpen || infoModalOpen) return;

        // If focus shifted to our exam iframe, student is typing answers in Google Forms (NOT a violation)
        if (document.activeElement === iframeRef.current) {
          return;
        }

        // If focus is truly outside window (Alt+Tab, dual monitor, or clicked desktop application)
        // Visibility is handled by visibilitychange; don't count the same
        // backgrounding as both TAB_SWITCH and BLUR.
        if (!document.hidden && !document.hasFocus()) {
          handleViolationTrigger('BLUR', 'คลิกออกนอกหน้าต่างสอบ หรือเปิดโปรแกรมอื่น');
        }
      }, 120);
    };
    window.addEventListener('blur', onWindowBlur);

    // 4. Block Context Menu (Right Click)
    const onContextMenu = (e) => {
      e.preventDefault();
      return false;
    };
    window.addEventListener('contextmenu', onContextMenu);

    // 5. Block Keyboard Shortcuts & Prevent ESC
    const onKeyDown = (e) => {
      // Enter key to quickly re-enter fullscreen when warning is up
      if (e.key === 'Enter' && (!isFullscreen || warningModalOpen)) {
        e.preventDefault();
        requestFullScreen();
        return;
      }

      // Escape key: block default behavior
      if (e.key === 'Escape') {
        if (!submitted) {
          e.preventDefault();
          handleViolationTrigger('LEFT_FULLSCREEN', 'กดปุ่ม Escape (ออกจากโหมดเต็มจอ)');
          return false;
        }
      }

      // Best-effort block for screenshot shortcuts delivered to the page.
      // OS-reserved shortcuts and hardware buttons may never reach a website.
      if (
        e.key === 'PrintScreen' ||
        e.code === 'PrintScreen' ||
        ((e.metaKey || e.ctrlKey) && e.shiftKey && ['3', '4', '5', 's', 'S'].includes(e.key))
      ) {
        e.preventDefault();
        e.stopImmediatePropagation?.();
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText('').catch(() => {});
          }
        } catch (_) {}
        handleViolationTrigger('SCREENSHOT_ATTEMPT', 'ตรวจพบคีย์ลัดพยายามจับภาพหน้าจอ');
        return false;
      }

      // F12 or DevTools (Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+Shift+C)
      if (
        e.key === 'F12' ||
        (e.ctrlKey && e.shiftKey && ['I', 'i', 'J', 'j', 'C', 'c'].includes(e.key))
      ) {
        e.preventDefault();
        handleViolationTrigger('DEVTOOLS', 'ตรวจพบการพยายามเปิด Developer Tools');
        return false;
      }

      // Ctrl+U (View Source)
      if (e.ctrlKey && (e.key === 'u' || e.key === 'U')) {
        e.preventDefault();
        return false;
      }

      // Ctrl+P (Print)
      if (e.ctrlKey && (e.key === 'p' || e.key === 'P')) {
        e.preventDefault();
        return false;
      }

      // Ctrl+S (Save)
      if (e.ctrlKey && (e.key === 's' || e.key === 'S')) {
        e.preventDefault();
        return false;
      }

      // Refresh F5, Ctrl+R
      if (e.key === 'F5' || (e.ctrlKey && (e.key === 'r' || e.key === 'R'))) {
        e.preventDefault();
        return false;
      }

      // New tab Ctrl+T, New window Ctrl+N
      if (e.ctrlKey && (e.key === 't' || e.key === 'T' || e.key === 'n' || e.key === 'N')) {
        e.preventDefault();
        return false;
      }
    };
    window.addEventListener('keydown', onKeyDown, true);

    // 6. Window resize / split screen detection
    let resizeTimer = null;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (submitted) return;
        // Pinch/browser zoom changes the CSS viewport without changing the
        // actual app layout. Ignore those temporary dimensions.
        if ((window.visualViewport?.scale || 1) > 1.05) return;

        // Touch browsers change viewport height as their chrome appears while
        // scrolling, so use width only on phones/tablets. Side-by-side split
        // view substantially reduces the available width without reacting to
        // normal page scrolling or the on-screen keyboard.
        const screenW = (isTouchDevice ? window.screen.width : window.screen.availWidth) || window.screen.width;
        const screenH = window.screen.availHeight || window.screen.height;
        const isSplitScreen = isTouchDevice
          ? window.innerWidth < screenW * 0.8
          : window.innerWidth < screenW * 0.65 || window.innerHeight < screenH * 0.65;

        if (isSplitScreen && !splitScreenDetectedRef.current) {
          splitScreenDetectedRef.current = true;
          handleViolationTrigger('SPLIT_SCREEN', 'ตรวจพบการย่อหรือแบ่งหน้าจอ (Split Screen)');
        } else if (!isSplitScreen) {
          splitScreenDetectedRef.current = false;
        }
      }, 500);
    };
    window.addEventListener('resize', onResize);
    onResize();

    // 7. Prevent Unload / Back navigation
    const onBeforeUnload = (e) => {
      if (!submitted) {
        e.preventDefault();
        e.returnValue = 'คุณกำลังอยู่ในระหว่างการสอบ ห้ามปิดหน้าต่างนี้';
        return e.returnValue;
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);

    // History popstate trap
    window.history.pushState(null, '', window.location.href);
    const onPopState = () => {
      window.history.pushState(null, '', window.location.href);
    };
    window.addEventListener('popstate', onPopState);

    // 8. Block Copy / Cut / Paste / Drag on wrapper
    const onCopy = (e) => e.preventDefault();
    const onPaste = (e) => e.preventDefault();
    const onDragStart = (e) => e.preventDefault();

    document.addEventListener('copy', onCopy);
    document.addEventListener('paste', onPaste);
    document.addEventListener('dragstart', onDragStart);

    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', onFullscreenChange);
      document.removeEventListener('mozfullscreenchange', onFullscreenChange);
      document.removeEventListener('MSFullscreenChange', onFullscreenChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('blur', onWindowBlur);
      window.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('resize', onResize);
      clearTimeout(resizeTimer);
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('popstate', onPopState);
      document.removeEventListener('copy', onCopy);
      document.removeEventListener('paste', onPaste);
      document.removeEventListener('dragstart', onDragStart);
    };
  }, [submitted, exitModalOpen, infoModalOpen, handleViolationTrigger, isTouchDevice]);

  const openExitModal = () => {
    setShowExitPin(false);
    setExitModalOpen(true);
  };

  const closeExitModal = () => {
    setShowExitPin(false);
    setExitModalOpen(false);
  };

  // Handle Exit PIN verify
  const handleVerifyExitPin = async (e) => {
    e.preventDefault();
    setExitError('');
    setSubmitting(true);

    try {
      const res = await submitExam(
        room.roomCode,
        student.studentId,
        student.studentName,
        exitPinInput.trim()
      );

      if (res.success) {
        playSuccessSound();
        submittedRef.current = true;
        setUnlockReason('pin');
        setSubmitted(true);
        closeExitModal();
        setWarningModalOpen(false);

        if (document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
      } else {
        setExitError(res.error || 'รหัส Exit PIN ไม่ถูกต้อง กรุณาติดต่ออาจารย์ผู้คุมสอบ');
      }
    } catch (err) {
      setExitError(err.message || 'เกิดข้อผิดพลาดในการตรวจสอบ Exit PIN');
    } finally {
      setSubmitting(false);
    }
  };

  // Whether student is currently locked out (MUST return to fullscreen)
  const isLockedOut = (!isFullscreen || warningModalOpen) && !submitted;

  // ----------------------------------------------------
  // VIEW: Exam Submitted Successfully
  // ----------------------------------------------------
  if (submitted) {
    return (
      <SubmittedView elapsedSeconds={elapsedSeconds} onExitExam={onExitExam} room={room} student={student} unlockReason={unlockReason} violations={violations} />
    );
  }

  // ----------------------------------------------------
  // VIEW: Active Proctor Lockdown Shell
  // ----------------------------------------------------
  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 bg-slate-950 flex flex-col no-select overflow-hidden select-none"
      style={{ height: '100dvh', overscrollBehavior: 'none' }}
    >
      {/* ========================================================= */}
      {/* TOP RESPONSIVE PROCTOR HUD BAR (External Easy-to-Use Controls) */}
      {/* ========================================================= */}
      <ExamHeader
        documentZoom={documentZoom}
        elapsedSeconds={elapsedSeconds}
        isOnline={isOnline}
        onRequestReload={() => setConfirmReloadOpen((prev) => !prev)}
        openExitModal={openExitModal}
        room={room}
        setDocumentZoom={setDocumentZoom}
        setInfoModalOpen={setInfoModalOpen}
        setWatermarkEnabled={setWatermarkEnabled}
        student={student}
        violations={violations}
        watermarkEnabled={watermarkEnabled}
      />

      {/* ========================================================= */}
      {/* MAIN EXAM CANVAS WORKSPACE (Clear Framed Paper Area) */}
      {/* ========================================================= */}
      <div
        className={`flex-1 min-h-0 relative w-full bg-slate-200/95 p-1.5 sm:p-3 md:p-3.5 flex flex-col overflow-hidden transition-all duration-300 ${
          isLockedOut ? 'filter blur-md pointer-events-none select-none opacity-40' : ''
        }`}
      >
        {/* Offline Alert Strip */}
        {!isOnline && (
          <div className="mb-2 shrink-0 rounded-xl bg-amber-400 text-slate-950 px-3 py-2 text-xs font-bold flex items-center justify-center gap-2 shadow-sm">
            <WifiOff className="w-4 h-4 animate-pulse shrink-0" aria-hidden="true" />
            <span>สัญญาณอินเทอร์เน็ตขาดหาย! ระบบยังคงบันทึกข้อมูลและรอเชื่อมต่อให้อัตโนมัติ</span>
          </div>
        )}

        {/* Safe 2-Tap Reload Confirmation Banner (Prevents accidentally wiping unsaved answers) */}
        {confirmReloadOpen && (
          <div
            role="alertdialog"
            aria-label="ยืนยันการโหลดหน้าข้อสอบใหม่"
            className="mb-2 shrink-0 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 px-3 py-2 shadow-sm flex flex-wrap items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
              <span>ต้องการโหลดหน้าข้อสอบใหม่หรือไม่? คำตอบที่ยังไม่ได้กดส่งในฟอร์มอาจถูกล้าง</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmReloadOpen(false)}
                className="touch-manipulation px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-900 text-xs font-bold hover:bg-amber-100"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleConfirmReloadIframe}
                className="touch-manipulation px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-bold hover:bg-amber-700"
              >
                ยืนยันโหลดใหม่
              </button>
            </div>
          </div>
        )}

        {/* Clearly Framed Exam Canvas Card */}
        <div className="flex-1 min-h-0 relative bg-white rounded-xl sm:rounded-2xl border-2 border-slate-300/90 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.16)] overflow-hidden flex flex-col">
          {/* Subtle Canvas Header Strip (Clearly defines the exam paper & quick zoom reset) */}
          <div className="shrink-0 bg-slate-50 border-b border-slate-200 px-3 py-1.5 flex items-center justify-between gap-2 text-[11px] sm:text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="w-3.5 h-3.5 text-blue-600 shrink-0" aria-hidden="true" />
              <span className="font-bold text-slate-700 truncate">พื้นที่ทำข้อสอบ</span>
              {isGoogleForm && (
                <span className="hidden xs:inline-block px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 font-bold text-[10px]">
                  Google Form
                </span>
              )}
              {!watermarkEnabled && (
                <span className="px-1.5 py-0.5 rounded-md bg-slate-200/80 text-slate-600 font-semibold text-[10px]">
                  ปิดลายน้ำแล้ว
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {documentZoom !== 1 && (
                <button
                  type="button"
                  onClick={() => setDocumentZoom(1)}
                  className="touch-manipulation px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-blue-700 font-bold hover:bg-blue-100"
                >
                  ซูม {Math.round(documentZoom * 100)}% · รีเซ็ต
                </button>
              )}
              <span className="hidden sm:inline text-slate-500 font-medium">
                เลื่อนทำข้อสอบภายในกรอบสีขาวนี้
              </span>
            </div>
          </div>

          {/* Canvas Body */}
          <div className="flex-1 min-h-0 relative bg-white overflow-hidden">
            {/* Dynamic Watermark Protection Overlay (Toggleable) */}
            {watermarkEnabled && (
              <div
                className="absolute inset-0 pointer-events-none z-20 select-none overflow-hidden opacity-25"
                style={{
                  backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(`
                    <svg xmlns='http://www.w3.org/2000/svg' width='320' height='160'>
                      <text x='20' y='80' fill='#0f172a' opacity='0.25' font-size='12' font-family='monospace' font-weight='bold' transform='rotate(-20 20 80)'>
                        ${student.studentName} • ${student.studentId} • ${room.roomCode}
                      </text>
                    </svg>
                  `)}")`,
                }}
              />
            )}

            {/* Smooth Iframe Loading Indicator */}
            {room.examUrl && iframeLoading && (
              <div className="absolute inset-0 z-10 bg-white/90 backdrop-blur-[1px] flex flex-col items-center justify-center gap-2.5 text-slate-600 pointer-events-none">
                <Loader2 className="w-8 h-8 text-blue-600 animate-spin" aria-hidden="true" />
                <span className="text-sm font-bold text-slate-700">กำลังโหลดหน้าข้อสอบ...</span>
              </div>
            )}

            {formSubmitted && (
              <div
                role="status"
                className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-1.5rem)] max-w-xl bg-emerald-700 text-white rounded-2xl px-4 py-3 shadow-xl flex items-center gap-3"
              >
                <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="text-xs sm:text-sm font-bold flex-1">
                  ระบบได้รับคำตอบของคุณแล้ว แจ้งอาจารย์เพื่อรับ Exit PIN
                </span>
                <button
                  type="button"
                  onClick={openExitModal}
                  className="touch-manipulation shrink-0 bg-white text-emerald-800 font-extrabold text-xs sm:text-sm rounded-xl px-3 py-2 min-h-[40px]"
                >
                  ใส่ Exit PIN
                </button>
              </div>
            )}

            {/* Secure Exam Iframe Shell */}
            {room.examUrl ? (
              <div
                ref={examViewportRef}
                className="exam-document-viewport absolute inset-0 overflow-auto bg-white"
                style={{
                  overscrollBehavior: 'contain',
                  WebkitOverflowScrolling: 'touch',
                }}
              >
                <div
                  style={{
                    width: `${Math.max(1, documentZoom) * 100}%`,
                    height: `${Math.max(1, documentZoom) * 100}%`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <iframe
                    key={iframeKey}
                    ref={iframeRef}
                    src={examSrc}
                    onLoad={handleIframeLoad}
                    title="Online Exam Sheet"
                    className="block border-0 select-none bg-white"
                    style={{
                      width: `${100 / Math.max(1, documentZoom)}%`,
                      height: `${100 / Math.max(1, documentZoom)}%`,
                      transform: `scale(${documentZoom})`,
                      transformOrigin: 'center center',
                    }}
                    allow="fullscreen; clipboard-read; clipboard-write; microphone; camera"
                    sandbox="allow-forms allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-modals"
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-slate-500 space-y-3 p-6 text-center">
                <AlertCircle className="w-12 h-12 text-slate-400" />
                <h2 className="text-lg font-bold text-slate-700">ไม่พบ URL ข้อสอบ</h2>
                <p className="text-xs text-slate-500 max-w-sm">
                  ห้องสอบนี้ยังไม่ได้กำหนดลิงก์ข้อสอบ กรุณาแจ้งอาจารย์ผู้คุมสอบ
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* MOBILE THUMB-FRIENDLY BOTTOM QOL DOCK (Visible on < md) */}
      {/* ========================================================= */}
      <nav
        aria-label="แถบเครื่องมือด่วนสำหรับมือถือ"
        className="md:hidden shrink-0 bg-slate-900 border-t border-slate-800 px-2 pt-1.5 flex items-center justify-between gap-1 text-white z-30"
        style={{
          paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))',
        }}
      >
        {/* Zoom Controls */}
        <div className="flex items-center bg-slate-800 border border-slate-700 rounded-xl p-0.5">
          <button
            type="button"
            onClick={() => setDocumentZoom((z) => Math.max(0.7, Number((z - 0.1).toFixed(1))))}
            disabled={documentZoom <= 0.7}
            aria-label="ซูมออก"
            className="touch-manipulation w-10 h-10 rounded-lg flex items-center justify-center text-slate-200 active:bg-slate-700 disabled:opacity-35"
          >
            <ZoomOut className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setDocumentZoom(1)}
            aria-label="รีเซ็ตขนาดซูม"
            className="touch-manipulation px-1.5 h-10 rounded-lg text-xs font-mono font-bold text-slate-100 active:bg-slate-700 tabular-nums"
          >
            {Math.round(documentZoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => setDocumentZoom((z) => Math.min(2.0, Number((z + 0.1).toFixed(1))))}
            disabled={documentZoom >= 2.0}
            aria-label="ซูมเข้า"
            className="touch-manipulation w-10 h-10 rounded-lg flex items-center justify-center text-slate-200 active:bg-slate-700 disabled:opacity-35"
          >
            <ZoomIn className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Watermark Toggle */}
        <button
          type="button"
          aria-pressed={watermarkEnabled}
          onClick={() => setWatermarkEnabled((prev) => !prev)}
          className={`touch-manipulation flex-1 min-h-[44px] px-2 rounded-xl border text-[11px] font-bold flex flex-col items-center justify-center gap-0.5 transition-colors ${
            watermarkEnabled
              ? 'bg-blue-600/25 border-blue-400/50 text-blue-100'
              : 'bg-slate-800 border-slate-700 text-slate-300'
          }`}
        >
          {watermarkEnabled ? (
            <Eye className="w-4 h-4 text-blue-300" aria-hidden="true" />
          ) : (
            <EyeOff className="w-4 h-4 text-slate-400" aria-hidden="true" />
          )}
          <span>{watermarkEnabled ? 'ลายน้ำเปิด' : 'ลายน้ำปิด'}</span>
        </button>

        {/* Safe Reload */}
        <button
          type="button"
          onClick={() => setConfirmReloadOpen((prev) => !prev)}
          className="touch-manipulation min-h-[44px] px-3 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 active:bg-slate-700 text-[11px] font-bold flex flex-col items-center justify-center gap-0.5"
        >
          <RotateCw className="w-4 h-4" aria-hidden="true" />
          <span>โหลดใหม่</span>
        </button>

        {/* Info & Rules */}
        <button
          type="button"
          onClick={() => setInfoModalOpen(true)}
          className="touch-manipulation min-h-[44px] px-3 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 active:bg-slate-700 text-[11px] font-bold flex flex-col items-center justify-center gap-0.5"
        >
          <Info className="w-4 h-4" aria-hidden="true" />
          <span>ข้อมูล</span>
        </button>
      </nav>

      {/* ========================================================= */}
      {/* AIRTIGHT EMERGENCY LOCKDOWN OVERLAY (WHEN ESC PRESSED OR BLUR) */}
      {/* ========================================================= */}
      {isLockedOut && (
        <LockoutOverlay requestFullScreen={requestFullScreen} violations={violations} warningReason={warningReason} />
      )}

      {/* ========================================================= */}
      {/* 2. EXIT PIN / SUBMISSION MODAL */}
      {/* ========================================================= */}
      <ExitPinDialog closeExitModal={closeExitModal} exitError={exitError} exitModalOpen={exitModalOpen} exitPinInput={exitPinInput} formSubmitted={formSubmitted} handleVerifyExitPin={handleVerifyExitPin} setExitPinInput={setExitPinInput} setShowExitPin={setShowExitPin} showExitPin={showExitPin} submitting={submitting} />

      {/* ========================================================= */}
      {/* 3. EXAM RULES & STUDENT INFO MODAL */}
      {/* ========================================================= */}
      <ExamInfoDialog
        infoModalOpen={infoModalOpen}
        room={room}
        setInfoModalOpen={setInfoModalOpen}
        setSoundEnabled={setSoundEnabled}
        setWatermarkEnabled={setWatermarkEnabled}
        soundEnabled={soundEnabled}
        student={student}
        violations={violations}
        watermarkEnabled={watermarkEnabled}
      />
    </div>
  );
}
