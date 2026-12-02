import React from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography, Box, Stack } from '@mui/material';
import { ShieldCheck } from 'lucide-react';

// Bump when the notice text changes; the accepted version is stored in the audit log.
export const PRIVACY_NOTICE_VERSION = '2026-12';
export const LOG_RETENTION_TEXT = 'ไม่เกิน 1 ปีนับจากวันสอบ';

const Section = ({ title, children }) => (
  <Box>
    <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0f172a', mb: 0.5 }}>
      {title}
    </Typography>
    <Box sx={{ fontSize: '0.875rem', color: '#334155', lineHeight: 1.7, '& ul': { pl: 2.5, m: 0 } }}>{children}</Box>
  </Box>
);

/** PDPA notice shown to students before they consent and join an exam. */
export default function PrivacyNoticeDialog({ open, onClose }) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth scroll="paper" aria-labelledby="privacy-title" PaperProps={{ sx: { borderRadius: 4, m: 2 } }}>
      <DialogTitle id="privacy-title" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, bgcolor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
        <ShieldCheck className="w-5 h-5 text-blue-700" aria-hidden="true" />
        <Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
            นโยบายความเป็นส่วนตัวในการสอบ
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            ตาม พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 · ฉบับ {PRIVACY_NOTICE_VERSION}
          </Typography>
        </Box>
      </DialogTitle>
      <DialogContent sx={{ pt: '20px !important' }}>
        <Stack spacing={2.25}>
          <Section title="ข้อมูลที่เก็บ">
            <ul>
              <li>รหัสนักศึกษา ชื่อ-นามสกุล และรหัสห้องสอบที่คุณกรอก</li>
              <li>เวลาเข้าห้องสอบ เวลาส่งข้อสอบ และสถานะการเชื่อมต่อระหว่างสอบ</li>
              <li>
                เหตุการณ์ที่ระบบตรวจพบ เช่น ออกจากโหมดเต็มจอ สลับแท็บ แบ่งหน้าจอ หรือกดคีย์ลัดจับภาพ
                พร้อมเวลาที่เกิด
              </li>
            </ul>
          </Section>
          <Section title="ข้อมูลที่ไม่เก็บ">
            ระบบ <strong>ไม่</strong> เปิดกล้องหรือไมโครโฟน ไม่บันทึกภาพหน้าจอ ไม่อ่านไฟล์หรือโปรแกรมอื่นในเครื่อง
            และไม่ได้เก็บคำตอบข้อสอบ (คำตอบอยู่ในแบบฟอร์มของอาจารย์ เช่น Google Form)
          </Section>
          <Section title="วัตถุประสงค์">
            เพื่อควบคุมความเรียบร้อยของการสอบ และใช้เป็นหลักฐานประกอบการพิจารณาหากมีข้อสงสัยเรื่องการทุจริต
          </Section>
          <Section title="ผู้เข้าถึงข้อมูล">
            เฉพาะอาจารย์ผู้คุมสอบและผู้ดูแลระบบของสถาบันที่ต้องเข้าสู่ระบบก่อนดูข้อมูล
          </Section>
          <Section title="ระยะเวลาเก็บ">
            บันทึกเหตุการณ์ถูกเก็บ{LOG_RETENTION_TEXT} แล้วลบออกโดยอัตโนมัติ เว้นแต่ต้องใช้ในการพิจารณากรณีที่ยังไม่สิ้นสุด
          </Section>
          <Section title="สิทธิของคุณ">
            คุณขอดู ขอสำเนา หรือขอแก้ไขข้อมูลของตนเองได้ โดยติดต่ออาจารย์ผู้คุมสอบหรือหน่วยงานผู้ดูแลระบบของสถาบัน
            หากไม่ยินยอม คุณจะยังเข้าสอบผ่านระบบนี้ไม่ได้ กรุณาแจ้งอาจารย์เพื่อหาวิธีสอบอื่น
          </Section>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2, bgcolor: '#f8fafc', borderTop: '1px solid #e2e8f0' }}>
        <Button onClick={onClose} variant="contained" fullWidth sx={{ fontWeight: 800, minHeight: 44 }}>
          รับทราบ
        </Button>
      </DialogActions>
    </Dialog>
  );
}
