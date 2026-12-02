import React from 'react';
import {
  Button,
  Box,
} from '@mui/material';
import {
  Maximize2,
  AlertTriangle,
} from 'lucide-react';

/** Full-screen red warning shown after a rule violation until the student resumes fullscreen. */
export default function LockoutOverlay({ requestFullScreen, violations, warningReason }) {
  return (
    <div className="fixed inset-0 z-[9999] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
      <div
        className="max-w-sm sm:max-w-md w-full rounded-3xl p-6 sm:p-8 text-center space-y-5 shadow-2xl relative animate-in fade-in zoom-in-95 duration-200"
        style={{
          backgroundColor: '#fef2f2',
          border: '2px solid #dc2626',
          boxShadow: '0 25px 60px -15px rgba(220, 38, 38, 0.5)',
        }}
      >
        {/* Top red icon badge */}
        <div
          className="w-16 h-16 sm:w-20 sm:h-20 rounded-full text-white flex items-center justify-center mx-auto shadow-xl animate-bounce"
          style={{
            backgroundColor: '#dc2626',
            boxShadow: '0 10px 25px rgba(220, 38, 38, 0.45)',
          }}
        >
          <AlertTriangle className="w-9 h-9 sm:w-11 sm:h-11 text-white" />
        </div>

        <div>
          <h2
            className="text-xl sm:text-2xl font-black tracking-tight"
            style={{ color: '#991b1b' }}
          >
            ตรวจพบการทำผิดกฎการสอบ!
          </h2>
          <p
            className="text-sm sm:text-base font-bold mt-1"
            style={{ color: '#b91c1c' }}
          >
            {warningReason || 'คลิกออกนอกหน้าต่างสอบ หรือเปิดโปรแกรมอื่น'}
          </p>
        </div>

        {/* Violation Details Box (Pure white card matching reference) */}
        <div
          className="rounded-2xl p-4 text-center space-y-1 shadow-sm"
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid rgba(220, 38, 38, 0.25)',
          }}
        >
          <p className="text-sm sm:text-base font-bold text-slate-900">
            บันทึกการละเมิดสะสม:{' '}
            <span
              style={{
                color: '#dc2626',
                fontFamily: 'monospace',
                fontSize: '1.4rem',
                fontWeight: 900,
              }}
            >
              {violations}
            </span>{' '}
            ครั้ง
          </p>
          <p className="text-xs text-slate-500">
            เหตุการณ์นี้ถูกส่งไปยังแดชบอร์ดอาจารย์ผู้คุมสอบเรียบร้อยแล้ว
          </p>
        </div>

        {/* Resume Fullscreen Primary Action Button (Pure red, no blue focus outline) */}
        <button
          type="button"
          onClick={requestFullScreen}
          className="w-full py-3.5 sm:py-4 px-6 rounded-2xl text-white font-extrabold text-base sm:text-lg flex items-center justify-center gap-2 transition-all duration-200 active:scale-95 cursor-pointer"
          style={{
            backgroundColor: '#dc2626',
            boxShadow: '0 8px 24px rgba(220, 38, 38, 0.45)',
            border: 'none',
            outline: 'none',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = '#b91c1c';
            e.currentTarget.style.boxShadow = '0 12px 28px rgba(220, 38, 38, 0.6)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = '#dc2626';
            e.currentTarget.style.boxShadow = '0 8px 24px rgba(220, 38, 38, 0.45)';
          }}
        >
          <Maximize2 className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
          <span>กลับเข้าสู่โหมดเต็มจอทันที</span>
        </button>
      </div>
    </div>
  );
}
