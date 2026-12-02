import React from 'react';
import {
  Box,
  Typography,
  Button,
  IconButton,
  Chip,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  Paper,
  Tooltip,
  Stack,
  Divider,
  Skeleton,
} from '@mui/material';
import {
  DoorOpen,
  PlusCircle,
  Edit,
  Trash2,
  QrCode,
  Tv,
  ExternalLink,
  KeyRound,
  FileText,
} from 'lucide-react';
import { isGoogleFormUrl } from '../../utils/googleForm';

/** Exam rooms list (table on desktop, cards on mobile). */
export default function RoomsTab({ rooms, loading, onOpenCreateRoom, onOpenQR, onOpenProjector, onEdit, onDelete, onFormSetup }) {
  return (
    <Stack spacing={3}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, fontSize: { xs: '1rem', sm: '1.25rem' } }}>
          รายการห้องสอบทั้งหมดในระบบ ({rooms.length} ห้อง)
        </Typography>
        <Button
          variant="contained"
          size="small"
          onClick={onOpenCreateRoom}
          startIcon={<PlusCircle className="w-4 h-4" />}
        >
          เพิ่มห้องสอบ
        </Button>
      </Box>

      {/* DESKTOP TABLE VIEW */}
      <Box sx={{ display: { xs: 'none', md: 'block' } }}>
        <TableContainer component={Paper} elevation={1} sx={{ borderRadius: 3.5, border: '1px solid #e2e8f0' }}>
          <Table aria-label="ตารางรายการห้องสอบทั้งหมด">
            <TableHead>
              <TableRow>
                <TableCell scope="col">รหัสห้องสอบ</TableCell>
                <TableCell scope="col">ชื่อการสอบ / วิชา</TableCell>
                <TableCell scope="col">Exit PIN</TableCell>
                <TableCell scope="col">เกณฑ์เตือน</TableCell>
                <TableCell scope="col">สถานะ</TableCell>
                <TableCell scope="col">สร้างเมื่อ</TableCell>
                <TableCell scope="col" sx={{ textAlign: 'center' }}>เครื่องมือจัดการ</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading && rooms.length === 0 ? (
                [...Array(4)].map((_, idx) => (
                  <TableRow key={`skeleton-room-${idx}`}>
                    <TableCell><Skeleton variant="text" width={80} height={26} sx={{ borderRadius: 1 }} /></TableCell>
                    <TableCell>
                      <Skeleton variant="text" width={180} height={22} sx={{ borderRadius: 1 }} />
                      <Skeleton variant="text" width={110} height={16} sx={{ borderRadius: 1 }} />
                    </TableCell>
                    <TableCell><Skeleton variant="rounded" width={55} height={24} sx={{ borderRadius: 2 }} /></TableCell>
                    <TableCell><Skeleton variant="text" width={50} height={20} sx={{ borderRadius: 1 }} /></TableCell>
                    <TableCell><Skeleton variant="rounded" width={65} height={24} sx={{ borderRadius: 2 }} /></TableCell>
                    <TableCell><Skeleton variant="text" width={100} height={20} sx={{ borderRadius: 1 }} /></TableCell>
                    <TableCell sx={{ textAlign: 'center' }}>
                      <Stack direction="row" spacing={1} justifyContent="center">
                        <Skeleton variant="circular" width={34} height={34} />
                        <Skeleton variant="circular" width={34} height={34} />
                        <Skeleton variant="circular" width={34} height={34} />
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))
              ) : rooms.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} sx={{ textAlign: 'center', py: 7, color: 'text.secondary' }}>
                    ยังไม่มีห้องสอบในระบบ คลิก &quot;เพิ่มห้องสอบ&quot; เพื่อเริ่มต้น
                  </TableCell>
                </TableRow>
              ) : (
                rooms.map((r) => (
                  <TableRow key={r.roomCode} hover>
                    <TableCell sx={{ fontFamily: 'monospace', fontWeight: 800, color: 'primary.main', fontSize: '0.95rem', whiteSpace: 'nowrap' }}>
                      {r.roomCode}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.primary' }}>
                        {r.title}
                      </Typography>
                      <Typography
                        variant="caption"
                        title={r.examUrl || 'ยังไม่ได้ระบุ'}
                        sx={{
                          color: 'text.secondary',
                          display: 'block',
                          maxWidth: 320,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        URL: {r.examUrl || 'ยังไม่ได้ระบุ'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={r.exitPin}
                        size="small"
                        sx={{
                          fontFamily: 'monospace',
                          fontWeight: 800,
                          letterSpacing: 1.5,
                          backgroundColor: '#fef3c7',
                          color: '#78350f',
                          border: '1px solid #f59e0b',
                        }}
                      />
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                      {r.maxViolations || 3} ครั้ง
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={r.status === 'ACTIVE' ? 'เปิดรับข้อสอบ' : r.status === 'PAUSED' ? 'พักชั่วคราว' : 'ปิดแล้ว'}
                        size="small"
                        sx={{
                          fontWeight: 700,
                          backgroundColor: r.status === 'ACTIVE' ? '#dcfce7' : r.status === 'PAUSED' ? '#fef3c7' : '#f1f5f9',
                          color: r.status === 'ACTIVE' ? '#166534' : r.status === 'PAUSED' ? '#92400e' : '#334155',
                          border: `1px solid ${r.status === 'ACTIVE' ? '#86efac' : r.status === 'PAUSED' ? '#fcd34d' : '#cbd5e1'}`,
                        }}
                      />
                    </TableCell>
                    <TableCell sx={{ fontSize: '0.82rem', color: 'text.secondary', fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
                      {r.createdAt || '-'}
                    </TableCell>
                    <TableCell sx={{ textAlign: 'center' }}>
                      <Stack direction="row" spacing={0.5} justifyContent="center">
                        <Tooltip title="เปิด QR Code หน้าห้อง" arrow>
                          <IconButton size="small" color="primary" aria-label={`เปิด QR Code ห้อง ${r.roomCode}`} onClick={() => onOpenQR(r)}>
                            <QrCode className="w-4 h-4" aria-hidden="true" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="ฉายโปรเจกเตอร์" arrow>
                          <IconButton size="small" color="secondary" aria-label={`ฉายโปรเจกเตอร์ ห้อง ${r.roomCode}`} onClick={() => onOpenProjector(r)}>
                            <Tv className="w-4 h-4" aria-hidden="true" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="เชื่อมต่อ Google Form" arrow>
                          <IconButton size="small" sx={{ color: '#6b21a8' }} onClick={() => onFormSetup(r)} aria-label={`เชื่อมต่อ Google Form ห้อง ${r.roomCode}`}>
                            <FileText className="w-4 h-4" aria-hidden="true" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="แก้ไขการตั้งค่าห้องสอบ" arrow>
                          <IconButton size="small" color="info" aria-label={`แก้ไขห้องสอบ ${r.roomCode}`} onClick={() => onEdit(r)}>
                            <Edit className="w-4 h-4" aria-hidden="true" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="ลบห้องสอบนี้" arrow>
                          <IconButton size="small" color="error" aria-label={`ลบห้องสอบ ${r.roomCode}`} onClick={() => onDelete(r.roomCode)}>
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      {/* MOBILE / TABLET CARD VIEW */}
      <Box sx={{ display: { xs: 'block', md: 'none' } }}>
        {loading && rooms.length === 0 ? (
          <Stack spacing={2}>
            {[...Array(3)].map((_, idx) => (
              <Paper key={idx} variant="outlined" sx={{ p: 2, borderRadius: 3 }}>
                <Skeleton variant="text" width="50%" height={26} />
                <Skeleton variant="text" width="80%" height={20} />
                <Skeleton variant="rectangular" height={36} sx={{ mt: 1.5, borderRadius: 2 }} />
              </Paper>
            ))}
          </Stack>
        ) : rooms.length === 0 ? (
          <Paper variant="outlined" sx={{ p: 4, textAlign: 'center', borderRadius: 3, color: 'text.secondary' }}>
            <DoorOpen className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              ยังไม่มีห้องสอบในระบบ
            </Typography>
            <Button
              variant="contained"
              size="small"
              onClick={onOpenCreateRoom}
              startIcon={<PlusCircle className="w-4 h-4" />}
              sx={{ mt: 2 }}
            >
              สร้างห้องสอบห้องแรก
            </Button>
          </Paper>
        ) : (
          <Stack spacing={2}>
            {rooms.map((r) => (
              <Paper
                key={r.roomCode}
                variant="outlined"
                sx={{
                  p: 2,
                  borderRadius: 3,
                  backgroundColor: '#ffffff',
                  borderColor: '#e2e8f0',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography sx={{ fontFamily: 'monospace', fontWeight: 800, color: 'primary.main', fontSize: '1.05rem' }}>
                      {r.roomCode}
                    </Typography>
                    <Chip
                      label={r.status === 'ACTIVE' ? 'เปิดรับข้อสอบ' : r.status === 'PAUSED' ? 'พักชั่วคราว' : 'ปิดแล้ว'}
                      size="small"
                      color={r.status === 'ACTIVE' ? 'success' : 'default'}
                      sx={{ fontWeight: 700, fontSize: '0.72rem' }}
                    />
                  </Box>
                  <Chip
                    icon={<KeyRound className="w-3 h-3" />}
                    label={`PIN: ${r.exitPin}`}
                    size="small"
                    sx={{
                      fontFamily: 'monospace',
                      fontWeight: 800,
                      backgroundColor: '#fef3c7',
                      color: '#92400e',
                      border: '1px solid #fde68a',
                      fontSize: '0.75rem',
                    }}
                  />
                </Box>

                <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'text.primary', mb: 0.5 }}>
                  {r.title}
                </Typography>

                {r.examUrl && (
                  <Typography
                    variant="caption"
                    sx={{
                      color: 'text.secondary',
                      display: 'block',
                      mb: 1.5,
                      wordBreak: 'break-all',
                      backgroundColor: '#f8fafc',
                      p: 1,
                      borderRadius: 1.5,
                      border: '1px solid #f1f5f9',
                    }}
                  >
                    <ExternalLink className="w-3 h-3 inline mr-1 text-slate-400" />
                    {r.examUrl}
                  </Typography>
                )}

                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.75rem', color: 'text.secondary', mb: 1.5 }}>
                  <span>เกณฑ์เตือน: <strong>{r.maxViolations || 3} ครั้ง</strong></span>
                  <span>สร้างเมื่อ: <strong>{r.createdAt ? r.createdAt.substring(0, 10) : '-'}</strong></span>
                </Box>

                <Divider sx={{ mb: 1.5 }} />

                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 1 }}>
                  <Button
                    size="small"
                    variant="outlined"
                    color="primary"
                    onClick={() => onOpenQR(r)}
                    startIcon={<QrCode className="w-3.5 h-3.5" />}
                    sx={{ fontSize: '0.75rem', fontWeight: 700, py: 0.7 }}
                  >
                    QR
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    color="secondary"
                    onClick={() => onOpenProjector(r)}
                    startIcon={<Tv className="w-3.5 h-3.5" />}
                    sx={{ fontSize: '0.75rem', fontWeight: 700, py: 0.7 }}
                  >
                    ฉายจอ
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    color="info"
                    onClick={() => onEdit(r)}
                    startIcon={<Edit className="w-3.5 h-3.5" />}
                    sx={{ fontSize: '0.75rem', fontWeight: 700, py: 0.7 }}
                  >
                    แก้ไข
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    color="error"
                    onClick={() => onDelete(r.roomCode)}
                    startIcon={<Trash2 className="w-3.5 h-3.5" />}
                    sx={{ fontSize: '0.75rem', fontWeight: 700, py: 0.7 }}
                  >
                    ลบ
                  </Button>
                </Box>
                {isGoogleFormUrl(r.examUrl) && (
                  <Button
                    fullWidth
                    size="small"
                    variant="outlined"
                    onClick={() => onFormSetup(r)}
                    startIcon={<FileText className="w-3.5 h-3.5" />}
                    sx={{ mt: 1, fontSize: '0.75rem', fontWeight: 700, py: 0.7, color: '#7e22ce', borderColor: '#d8b4fe' }}
                  >
                    เชื่อมต่อ Google Form {r.formAutoUnlock ? '· ปลดล็อกอัตโนมัติ' : ''}
                  </Button>
                )}
              </Paper>
            ))}
          </Stack>
        )}
      </Box>
    </Stack>
  );
}
