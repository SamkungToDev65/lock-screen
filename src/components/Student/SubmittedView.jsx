import React from 'react';
import {
  Button,
} from '@mui/material';
import {
  AlertTriangle,
  Clock,
  User,
  CheckCircle2,
  Hash,
  BookOpen,
} from 'lucide-react';
import { formatDuration as formatTime } from '../../utils/time';

/** Shown after the exam is submitted / unlocked. */
export default function SubmittedView({ elapsedSeconds, onExitExam, room, student, unlockReason, violations }) {
  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 text-center space-y-6 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-1 bg-gradient-to-r from-emerald-500 to-teal-400" />

        <div className="w-20 h-20 rounded-full bg-emerald-500/10 border-2 border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20 animate-pulse">
          <CheckCircle2 className="w-10 h-10" />
        </div>

        <div>
          <span className="text-[11px] font-mono tracking-wider font-bold text-emerald-400 uppercase bg-emerald-950/70 border border-emerald-800/60 px-3 py-1 rounded-full">
            Submitted & Unlocked
          </span>
          <h1 className="text-xl sm:text-2xl font-black text-white mt-3">
            ส่งข้อสอบและปลดล็อกเรียบร้อย
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            {unlockReason === 'form'
              ? 'ระบบได้รับคำตอบจาก Google Form ของคุณแล้ว และปลดล็อกหน้าจอให้อัตโนมัติ'
              : unlockReason === 'teacher'
              ? 'อาจารย์ผู้คุมสอบได้ยืนยันการส่งข้อสอบและปลดล็อกหน้าจอให้แล้ว'
              : 'ระบบได้บันทึกเวลาและสถิติการสอบส่งไปยังอาจารย์ผู้คุมสอบเรียบร้อยแล้ว'}
          </p>
        </div>

        <div className="bg-slate-950/70 rounded-2xl p-4 border border-slate-800 text-left text-xs space-y-2.5 font-mono">
          <div className="flex justify-between items-center border-b border-slate-800/80 pb-2">
            <span className="text-slate-400 flex items-center gap-1.5 font-sans">
              <BookOpen className="w-3.5 h-3.5 text-slate-500" /> วิชาสอบ
            </span>
            <span className="text-white font-bold truncate max-w-[200px] text-right font-sans">
              {room.title || 'ห้องสอบออนไลน์'}
            </span>
          </div>

          <div className="flex justify-between items-center border-b border-slate-800/80 pb-2">
            <span className="text-slate-400 flex items-center gap-1.5 font-sans">
              <Hash className="w-3.5 h-3.5 text-slate-500" /> รหัสห้อง
            </span>
            <span className="text-brand-400 font-bold">{room.roomCode}</span>
          </div>

          <div className="flex justify-between items-center border-b border-slate-800/80 pb-2">
            <span className="text-slate-400 flex items-center gap-1.5 font-sans">
              <User className="w-3.5 h-3.5 text-slate-500" /> นักศึกษา
            </span>
            <span className="text-white font-bold font-sans">
              {student.studentName} ({student.studentId})
            </span>
          </div>

          <div className="flex justify-between items-center border-b border-slate-800/80 pb-2">
            <span className="text-slate-400 flex items-center gap-1.5 font-sans">
              <Clock className="w-3.5 h-3.5 text-slate-500" /> เวลาที่ใช้สอบ
            </span>
            <span className="text-emerald-400 font-bold">{formatTime(elapsedSeconds)}</span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-slate-400 flex items-center gap-1.5 font-sans">
              <AlertTriangle className="w-3.5 h-3.5 text-slate-500" /> บันทึกหลุดจอ
            </span>
            <span className={violations > 0 ? 'text-red-400 font-bold' : 'text-slate-300'}>
              {violations} ครั้ง
            </span>
          </div>
        </div>

        <Button
          variant="contained"
          color="primary"
          fullWidth
          size="large"
          onClick={onExitExam}
          sx={{
            py: 1.5,
            borderRadius: 3,
            fontWeight: 800,
            fontSize: '0.95rem',
            boxShadow: '0 8px 24px rgba(37, 99, 235, 0.35)',
          }}
        >
          เสร็จสิ้น (กลับสู่หน้าหลัก)
        </Button>
      </div>
    </div>
  );
}
