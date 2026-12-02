import React, { useState, useMemo } from 'react';
import {
  Box,
  Typography,
  Button,
  Chip,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  Paper,
  Select,
  MenuItem,
  Stack,
  Skeleton,
} from '@mui/material';
import {
  ShieldAlert,
  Trash2,
  Clock,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import ReportPanel from './ReportPanel';

/** Post-exam reports + paginated audit trail. */
export default function AuditLogsTab({ logs, rooms, loading, onClearLogs }) {
  // Pagination State for Audit Logs (Tab 2)
  const [logPageSize, setLogPageSize] = useState(25);
  const [logPage, setLogPage] = useState(1);

  // Pagination for logs
  const totalLogs = logs.length;
  const isAllLogs = logPageSize === 'ALL';
  const logLimit = isAllLogs ? totalLogs : Number(logPageSize);
  const totalLogPages = isAllLogs ? 1 : Math.max(1, Math.ceil(totalLogs / logLimit));

  const paginatedLogs = useMemo(() => {
    if (isAllLogs) return logs;
    const start = (logPage - 1) * logLimit;
    return logs.slice(start, start + logLimit);
  }, [logs, logPage, logLimit, isAllLogs]);

  return (
    <Stack spacing={3}>
      <ReportPanel rooms={rooms} />

      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, fontSize: { xs: '1rem', sm: '1.25rem' } }}>
          ประวัติการกระทำและบันทึกความปลอดภัยทั้งหมด ({logs.length} รายการ)
        </Typography>
        <Button
          variant="outlined"
          color="error"
          size="small"
          onClick={onClearLogs}
          startIcon={<Trash2 className="w-4 h-4" />}
        >
          ล้างประวัติ
        </Button>
      </Box>

      {/* DESKTOP TABLE VIEW */}
      <Box sx={{ display: { xs: 'none', md: 'block' } }}>
        <TableContainer component={Paper} elevation={1} sx={{ borderRadius: 3.5, border: '1px solid #e2e8f0', maxHeight: 600 }}>
          <Table stickyHeader aria-label="ตารางประวัติเหตุการณ์ความปลอดภัย">
            <TableHead>
              <TableRow>
                <TableCell scope="col">วันและเวลา</TableCell>
                <TableCell scope="col">ห้องสอบ</TableCell>
                <TableCell scope="col">รหัสนักศึกษา</TableCell>
                <TableCell scope="col">ชื่อนักศึกษา</TableCell>
                <TableCell scope="col">ประเภทเหตุการณ์</TableCell>
                <TableCell scope="col">รายละเอียดเพิ่มเติม</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading && logs.length === 0 ? (
                [...Array(6)].map((_, idx) => (
                  <TableRow key={`skeleton-log-tab-${idx}`}>
                    <TableCell><Skeleton variant="text" width={110} height={20} sx={{ borderRadius: 1 }} /></TableCell>
                    <TableCell><Skeleton variant="rounded" width={65} height={22} sx={{ borderRadius: 1.5 }} /></TableCell>
                    <TableCell><Skeleton variant="text" width={80} height={20} sx={{ borderRadius: 1 }} /></TableCell>
                    <TableCell><Skeleton variant="text" width={120} height={20} sx={{ borderRadius: 1 }} /></TableCell>
                    <TableCell><Skeleton variant="rounded" width={90} height={22} sx={{ borderRadius: 2 }} /></TableCell>
                    <TableCell><Skeleton variant="text" width={180} height={20} sx={{ borderRadius: 1 }} /></TableCell>
                  </TableRow>
                ))
              ) : logs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} sx={{ textAlign: 'center', py: 7, color: 'text.secondary' }}>
                    ยังไม่มีประวัติเหตุการณ์
                  </TableCell>
                </TableRow>
              ) : (
                paginatedLogs.map((log, index) => {
                  const isAlert =
                    log.eventType === 'LEFT_FULLSCREEN' ||
                    log.eventType === 'TAB_SWITCH' ||
                    log.eventType === 'BLUR' ||
                    log.eventType === 'EXIT_PIN_FAILED';

                  return (
                    <TableRow key={index} hover sx={{ backgroundColor: isAlert ? '#fff5f5' : undefined }}>
                      <TableCell sx={{ fontSize: '0.82rem', fontFamily: 'monospace', color: 'text.secondary', whiteSpace: 'nowrap' }}>
                        {log.timestamp}
                      </TableCell>
                      <TableCell sx={{ fontFamily: 'monospace', fontWeight: 700, whiteSpace: 'nowrap' }}>
                        {log.roomCode}
                      </TableCell>
                      <TableCell sx={{ fontFamily: 'monospace', fontWeight: 800, whiteSpace: 'nowrap' }}>
                        {log.studentId}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>
                        {log.studentName}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={log.eventType}
                          size="small"
                          sx={{
                            fontWeight: 700,
                            backgroundColor: isAlert ? '#fee2e2' : log.eventType === 'SUBMITTED' ? '#dbeafe' : '#f1f5f9',
                            color: isAlert ? '#991b1b' : log.eventType === 'SUBMITTED' ? '#1e40af' : '#334155',
                            border: `1px solid ${isAlert ? '#fca5a5' : log.eventType === 'SUBMITTED' ? '#93c5fd' : '#cbd5e1'}`,
                          }}
                        />
                      </TableCell>
                      <TableCell sx={{ fontSize: '0.85rem', color: '#334155' }}>
                        {log.details || '-'}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      {/* MOBILE / TABLET CARD VIEW */}
      <Box sx={{ display: { xs: 'block', md: 'none' } }}>
        {loading && logs.length === 0 ? (
          <Stack spacing={1.5}>
            {[...Array(4)].map((_, idx) => (
              <Paper key={idx} variant="outlined" sx={{ p: 2, borderRadius: 3 }}>
                <Skeleton variant="text" width="50%" height={20} />
                <Skeleton variant="text" width="70%" height={24} />
                <Skeleton variant="text" width="90%" height={18} />
              </Paper>
            ))}
          </Stack>
        ) : logs.length === 0 ? (
          <Paper variant="outlined" sx={{ p: 4, textAlign: 'center', borderRadius: 3, color: 'text.secondary' }}>
            <ShieldAlert className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              ยังไม่มีประวัติเหตุการณ์ความปลอดภัย
            </Typography>
          </Paper>
        ) : (
          <Stack spacing={1.5}>
            {paginatedLogs.map((log, index) => {
              const isAlert =
                log.eventType === 'LEFT_FULLSCREEN' ||
                log.eventType === 'TAB_SWITCH' ||
                log.eventType === 'BLUR' ||
                log.eventType === 'EXIT_PIN_FAILED';

              return (
                <Paper
                  key={index}
                  variant="outlined"
                  sx={{
                    p: 2,
                    borderRadius: 3,
                    backgroundColor: isAlert ? '#fff5f5' : '#ffffff',
                    borderColor: isAlert ? '#fecaca' : '#e2e8f0',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                    <Chip
                      label={log.roomCode}
                      size="small"
                      sx={{ fontFamily: 'monospace', fontWeight: 700, backgroundColor: '#f1f5f9', fontSize: '0.72rem' }}
                    />
                    <Chip
                      label={log.eventType}
                      size="small"
                      color={isAlert ? 'error' : log.eventType === 'SUBMITTED' ? 'primary' : 'default'}
                      sx={{ fontWeight: 700, fontSize: '0.7rem' }}
                    />
                  </Box>

                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'text.primary', mb: 0.5 }}>
                    {log.studentName} ({log.studentId})
                  </Typography>

                  {log.details && (
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 1, backgroundColor: '#f8fafc', p: 1, borderRadius: 1.5, border: '1px solid #f1f5f9' }}>
                      {log.details}
                    </Typography>
                  )}

                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, fontSize: '0.72rem', color: 'text.secondary', fontFamily: 'monospace' }}>
                    <Clock className="w-3 h-3 text-slate-400" />
                    <span>{log.timestamp}</span>
                  </Box>
                </Paper>
              );
            })}
          </Stack>
        )}
      </Box>

      {/* PAGINATION TOOLBAR FOR LOGS */}
      {totalLogs > 0 && (
        <Paper
          elevation={0}
          variant="outlined"
          sx={{
            p: { xs: 1.5, sm: 2 },
            borderRadius: 3,
            backgroundColor: '#ffffff',
            borderColor: '#e2e8f0',
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600, fontSize: '0.85rem' }}>
            แสดง {totalLogs === 0 ? 0 : (logPage - 1) * logLimit + 1} -{' '}
            {isAllLogs ? totalLogs : Math.min(logPage * logLimit, totalLogs)} จากทั้งหมด{' '}
            <strong style={{ color: '#0f172a' }}>{totalLogs}</strong> รายการ
          </Typography>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', justifyContent: 'center' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700 }}>
                แสดงทีละ:
              </Typography>
              <Select
                size="small"
                value={logPageSize}
                onChange={(e) => setLogPageSize(e.target.value)}
                sx={{ height: 32, fontSize: '0.8rem', fontWeight: 700, borderRadius: 2 }}
              >
                <MenuItem value={25}>25 รายการ</MenuItem>
                <MenuItem value={50}>50 รายการ</MenuItem>
                <MenuItem value={100}>100 รายการ</MenuItem>
                <MenuItem value="ALL">ทั้งหมด ({totalLogs})</MenuItem>
              </Select>
            </Box>

            {!isAllLogs && totalLogPages > 1 && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Button
                  size="small"
                  variant="outlined"
                  disabled={logPage === 1}
                  onClick={() => setLogPage((p) => Math.max(1, p - 1))}
                  startIcon={<ChevronLeft className="w-4 h-4" />}
                  sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2, px: 1.2, height: 32 }}
                >
                  ก่อนหน้า
                </Button>

                <Box sx={{ px: 1.5, py: 0.5, borderRadius: 2, backgroundColor: '#f1f5f9', fontWeight: 800, fontSize: '0.8rem', fontFamily: 'monospace' }}>
                  {logPage} / {totalLogPages}
                </Box>

                <Button
                  size="small"
                  variant="outlined"
                  disabled={logPage === totalLogPages}
                  onClick={() => setLogPage((p) => Math.min(totalLogPages, p + 1))}
                  endIcon={<ChevronRight className="w-4 h-4" />}
                  sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2, px: 1.2, height: 32 }}
                >
                  ถัดไป
                </Button>
              </Box>
            )}
          </Box>
        </Paper>
      )}
    </Stack>
  );
}
