import React, { useEffect, useState } from 'react';
import { Paper, Box, Typography, Stack, Button, Select, MenuItem, FormControl, InputLabel, Alert, CircularProgress, Menu, Snackbar } from '@mui/material';
import { FileSpreadsheet, Printer, FileBarChart, ChevronDown } from 'lucide-react';
import { getReport } from '../../services/api';
import { exportReportXlsx, openReportWindow, fillReportWindow } from '../../utils/examReport';

/** Shared export logic: 'xlsx' downloads a workbook, 'pdf' opens a printable page. */
function useReportExport() {
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const run = async (roomCode, kind) => {
    if (!roomCode) return;
    setError('');
    // Open the print window inside the click, before awaiting (popup blockers)
    const win = kind === 'pdf' ? openReportWindow() : null;
    if (kind === 'pdf' && !win) {
      setError('เบราว์เซอร์บล็อกหน้าต่างใหม่ กรุณาอนุญาต Pop-up สำหรับเว็บไซต์นี้แล้วลองอีกครั้ง');
      return;
    }
    setBusy(kind);
    try {
      const report = await getReport(roomCode);
      if (!report.success) {
        win?.close();
        setError(report.error);
        return;
      }
      if (kind === 'xlsx') exportReportXlsx(report);
      else fillReportWindow(win, report);
    } catch (e) {
      win?.close();
      setError(e.message || 'สร้างรายงานไม่สำเร็จ');
    } finally {
      setBusy('');
    }
  };

  return { busy, error, setError, run };
}

/** Compact "Report ▾" button for the live dashboard header. */
export function ReportMenuButton({ roomCode, sx }) {
  const [anchor, setAnchor] = useState(null);
  const { busy, error, setError, run } = useReportExport();
  const pick = (kind) => {
    setAnchor(null);
    run(roomCode, kind);
  };
  return (
    <>
      <Button
        variant="outlined"
        disabled={!roomCode || Boolean(busy)}
        onClick={(e) => setAnchor(e.currentTarget)}
        startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <FileBarChart className="w-4 h-4" />}
        endIcon={<ChevronDown className="w-4 h-4" />}
        aria-haspopup="menu"
        sx={sx}
      >
        รายงาน
      </Button>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
        <MenuItem onClick={() => pick('xlsx')} sx={{ gap: 1.25, minHeight: 44 }}>
          <FileSpreadsheet className="w-4 h-4 text-emerald-700" /> ดาวน์โหลด Excel
        </MenuItem>
        <MenuItem onClick={() => pick('pdf')} sx={{ gap: 1.25, minHeight: 44 }}>
          <Printer className="w-4 h-4 text-blue-700" /> พิมพ์ / บันทึกเป็น PDF
        </MenuItem>
      </Menu>
      <Snackbar open={Boolean(error)} autoHideDuration={8000} onClose={() => setError('')} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        {error ? <Alert severity="error" variant="filled" onClose={() => setError('')}>{error}</Alert> : <span />}
      </Snackbar>
    </>
  );
}

/**
 * Post-exam evidence report for one room: Excel (.xlsx) or printable PDF.
 * `compact` renders only the buttons (for the live dashboard header).
 */
export default function ReportPanel({ rooms = [], roomCode: fixedRoomCode, compact = false }) {
  const [roomCode, setRoomCode] = useState(fixedRoomCode || rooms[0]?.roomCode || '');
  const { busy, error, run: runExport } = useReportExport();

  useEffect(() => {
    if (fixedRoomCode) setRoomCode(fixedRoomCode);
    else if (!roomCode && rooms[0]) setRoomCode(rooms[0].roomCode);
  }, [fixedRoomCode, rooms, roomCode]);

  const run = (kind) => runExport(roomCode, kind);

  const buttons = (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25}>
      <Button
        variant="contained"
        color="success"
        disabled={!roomCode || Boolean(busy)}
        onClick={() => run('xlsx')}
        startIcon={busy === 'xlsx' ? <CircularProgress size={16} color="inherit" /> : <FileSpreadsheet className="w-4 h-4" />}
        sx={{ fontWeight: 800, whiteSpace: 'nowrap' }}
      >
        ดาวน์โหลด Excel
      </Button>
      <Button
        variant="outlined"
        disabled={!roomCode || Boolean(busy)}
        onClick={() => run('pdf')}
        startIcon={busy === 'pdf' ? <CircularProgress size={16} /> : <Printer className="w-4 h-4" />}
        sx={{ fontWeight: 800, whiteSpace: 'nowrap' }}
      >
        พิมพ์ / PDF
      </Button>
    </Stack>
  );

  if (compact) {
    return (
      <Box>
        {buttons}
        {error && <Alert severity="error" sx={{ mt: 1, borderRadius: 2 }}>{error}</Alert>}
      </Box>
    );
  }

  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 }, borderRadius: 3, borderColor: '#e2e8f0' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: 1 }}>
        <FileBarChart className="w-5 h-5 text-blue-700" aria-hidden="true" />
        <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
          รายงานหลังสอบ (หลักฐานรายบุคคล)
        </Typography>
      </Box>
      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
        สรุปเวลาเข้า-ส่ง จำนวนและประเภทการละเมิดของนักศึกษาแต่ละคน พร้อมบันทึกเหตุการณ์ทั้งหมดตามเวลา
        ดึงข้อมูลจากเซิร์ฟเวอร์โดยตรง ใช้แนบเป็นหลักฐานได้
      </Typography>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ md: 'center' }}>
        <FormControl size="small" sx={{ minWidth: 260 }}>
          <InputLabel id="report-room-label">ห้องสอบ</InputLabel>
          <Select labelId="report-room-label" label="ห้องสอบ" value={roomCode} onChange={(e) => setRoomCode(e.target.value)}>
            {rooms.map((r) => (
              <MenuItem key={r.roomCode} value={r.roomCode}>
                {r.roomCode} · {r.title}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        {buttons}
      </Stack>
      {error && <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>{error}</Alert>}
    </Paper>
  );
}
