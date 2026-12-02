import React from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography, Box, Stack, IconButton } from '@mui/material';
import { BookOpen, ShieldCheck, Radar, ShieldOff, ClipboardList, X } from 'lucide-react';

const Block = ({ icon: Icon, color, bg, title, items }) => (
  <Box sx={{ p: 2, borderRadius: 2.5, bgcolor: bg, border: `1px solid ${color}33` }}>
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
      <Icon className="w-5 h-5" style={{ color }} aria-hidden="true" />
      <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0f172a' }}>
        {title}
      </Typography>
    </Box>
    <Box component="ul" sx={{ m: 0, pl: 2.5, color: '#334155', fontSize: '0.875rem', lineHeight: 1.75 }}>
      {items.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </Box>
  </Box>
);

/**
 * In-app teacher guide. Deliberately explicit about what a browser-based
 * lockdown can and cannot do, so results are interpreted fairly.
 */
export default function TeacherGuideDialog({ open, onClose }) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth scroll="paper" aria-labelledby="guide-title" PaperProps={{ sx: { borderRadius: 4, m: { xs: 1, sm: 4 } } }}>
      <DialogTitle id="guide-title" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, bgcolor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
        <BookOpen className="w-5 h-5 text-blue-700" aria-hidden="true" />
        <Box sx={{ flex: 1 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
            คู่มืออาจารย์: ระบบทำอะไรได้ และทำอะไรไม่ได้
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            อ่านก่อนใช้ผลจากระบบในการตัดสินกรณีทุจริต
          </Typography>
        </Box>
        <IconButton onClick={onClose} aria-label="ปิด">
          <X className="w-5 h-5" />
        </IconButton>
      </DialogTitle>
      <DialogContent sx={{ pt: '20px !important' }}>
        <Stack spacing={2}>
          <Block
            icon={ShieldCheck}
            color="#047857"
            bg="#ecfdf5"
            title="สิ่งที่ระบบป้องกันได้ (บนคอมพิวเตอร์ที่ใช้ Chrome / Edge)"
            items={[
              'บังคับโหมดเต็มจอ และบล็อกปุ่ม Esc / F11 เมื่อเบราว์เซอร์รองรับ Keyboard Lock',
              'บล็อกคลิกขวา คัดลอก/วาง ลากวาง และคีย์ลัดทั่วไป (Ctrl+P, Ctrl+S, Ctrl+U, F5, Ctrl+T/N)',
              'แสดงลายน้ำชื่อและรหัสนักศึกษาทับข้อสอบตลอดเวลา ภาพที่ถูกถ่ายจึงสืบกลับได้',
              'ปลดล็อกได้ด้วย Exit PIN ที่เซิร์ฟเวอร์ตรวจเท่านั้น หรือเมื่อส่ง Google Form (ถ้าเปิดไว้)',
            ]}
          />
          <Block
            icon={Radar}
            color="#1d4ed8"
            bg="#eff6ff"
            title="สิ่งที่ระบบตรวจจับและบันทึกได้ (แต่ห้ามไม่ได้)"
            items={[
              'ออกจากเต็มจอ, สลับแท็บ/ยุบหน้าต่าง, คลิกออกนอกหน้าต่าง, แบ่งหน้าจอ, ปิดหน้าสอบ',
              'กดคีย์ลัดจับภาพหน้าจอที่ส่งถึงเบราว์เซอร์ และพยายามเปิด DevTools',
              'เวลาเข้าห้อง เวลาส่ง การใส่ Exit PIN ผิด และการเข้าห้องซ้ำ',
              'ถ้าเน็ตหลุด เหตุการณ์จะถูกเก็บในเครื่องนักศึกษาแล้วส่งตามมาเมื่อกลับมาออนไลน์',
            ]}
          />
          <Block
            icon={ShieldOff}
            color="#b91c1c"
            bg="#fef2f2"
            title="สิ่งที่ระบบป้องกันหรือตรวจจับไม่ได้"
            items={[
              'อุปกรณ์อื่น เช่น โทรศัพท์มือถือเครื่องที่สอง เครื่องคิดเลข หรือการถามคนข้าง ๆ',
              'ปุ่มจับภาพของระบบปฏิบัติการ/มือถือ และโปรแกรมอัดหน้าจอที่ไม่ส่งคีย์ผ่านเบราว์เซอร์',
              'จอที่สองที่ต่อแบบ Mirror, การ Remote Desktop หรือ Virtual Machine',
              'บนมือถือ/แท็บเล็ต (โดยเฉพาะ iPhone/iPad) บังคับเต็มจอไม่ได้ ระบบตรวจได้เพียงการสลับแอปหรือแท็บ',
              'ระบบไม่ได้ยืนยันตัวตน: ใครรู้รหัสนักศึกษาก็กรอกแทนได้ ควรตรวจบัตรในห้องสอบ',
            ]}
          />
          <Block
            icon={ClipboardList}
            color="#7e22ce"
            bg="#faf5ff"
            title="ข้อแนะนำในการใช้ผล"
            items={[
              'เหตุการณ์ "ละเมิด" คือสัญญาณจากเบราว์เซอร์ ไม่ใช่หลักฐานการทุจริตโดยตรง เช่น การแจ้งเตือนของ Windows ก็ทำให้หลุดเต็มจอได้',
              'พิจารณาความถี่ ช่วงเวลา และบริบทประกอบเสมอ และเปิดโอกาสให้นักศึกษาชี้แจง',
              'ใช้คู่กับการคุมสอบในห้อง ระบบนี้ช่วยลดโอกาสและบันทึกหลักฐาน แต่ไม่ได้แทนผู้คุมสอบ',
              'หลังสอบ ดาวน์โหลดรายงาน (เมนู รายงานและสถิติ) เก็บไว้ บันทึกบนเซิร์ฟเวอร์จะถูกลบอัตโนมัติตามนโยบายการเก็บข้อมูล',
            ]}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2, bgcolor: '#f8fafc', borderTop: '1px solid #e2e8f0' }}>
        <Button onClick={onClose} variant="contained" sx={{ fontWeight: 800, px: 3 }}>
          เข้าใจแล้ว
        </Button>
      </DialogActions>
    </Dialog>
  );
}
