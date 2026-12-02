import React, { useEffect, useState } from 'react';
import { Chip, Tooltip } from '@mui/material';
import { CloudOff, RefreshCw, CheckCircle2 } from 'lucide-react';
import { flushOutbox, subscribeOutbox } from '../../services/api';

/**
 * Honest connection indicator for the teacher portal:
 * offline / N changes waiting to be sent / all saved.
 */
export default function SyncStatus() {
  const [pending, setPending] = useState(0);
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);

  useEffect(() => subscribeOutbox(setPending), []);
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
    };
  }, []);

  if (!online || pending > 0) {
    const label = !online
      ? pending > 0 ? `ออฟไลน์ · รอส่ง ${pending} รายการ` : 'ออฟไลน์'
      : `รอส่ง ${pending} รายการ`;
    return (
      <Tooltip
        arrow
        title={
          !online
            ? 'ไม่มีอินเทอร์เน็ต การเปลี่ยนแปลงยังไม่ถูกบันทึกลงเซิร์ฟเวอร์ ระบบจะส่งให้อัตโนมัติเมื่อกลับมาออนไลน์'
            : 'มีการเปลี่ยนแปลงที่ยังไม่ถึงเซิร์ฟเวอร์ คลิกเพื่อส่งอีกครั้ง'
        }
      >
        <Chip
          role="status"
          size="small"
          color="warning"
          icon={online ? <RefreshCw className="w-3.5 h-3.5" /> : <CloudOff className="w-3.5 h-3.5" />}
          label={label}
          onClick={online ? () => flushOutbox() : undefined}
          sx={{ fontWeight: 800, maxWidth: { xs: 150, sm: 'none' } }}
        />
      </Tooltip>
    );
  }

  return (
    <Tooltip arrow title="ข้อมูลทั้งหมดบันทึกลงเซิร์ฟเวอร์แล้ว">
      <Chip
        role="status"
        size="small"
        variant="outlined"
        color="success"
        icon={<CheckCircle2 className="w-3.5 h-3.5" />}
        label="บันทึกแล้ว"
        sx={{ fontWeight: 700, display: { xs: 'none', sm: 'inline-flex' } }}
      />
    </Tooltip>
  );
}
