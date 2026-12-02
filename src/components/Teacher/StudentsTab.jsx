import React, { useState, useEffect, useMemo } from 'react';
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
  TextField,
  Select,
  MenuItem,
  Stack,
  Divider,
  Skeleton,
  Avatar,
} from '@mui/material';
import {
  Users,
  RotateCcw,
  CheckCircle,
  CheckCircle2,
  Search,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

/** Student sessions across rooms: filter, search, paginate, reset / force-submit. */
export default function StudentsTab({ students, rooms, loading, onReset, onForceSubmit }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRoomFilter, setSelectedRoomFilter] = useState('ALL');

  // Pagination State for Students (Tab 1)
  const [studentPageSize, setStudentPageSize] = useState(25);
  const [studentPage, setStudentPage] = useState(1);

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const matchRoom = selectedRoomFilter === 'ALL' || s.roomCode.toUpperCase() === selectedRoomFilter.toUpperCase();
      const matchQuery =
        (s.studentName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (s.studentId || '').toLowerCase().includes(searchQuery.toLowerCase());
      return matchRoom && matchQuery;
    });
  }, [students, selectedRoomFilter, searchQuery]);

  // Reset student page when filter or search changes
  useEffect(() => {
    setStudentPage(1);
  }, [selectedRoomFilter, searchQuery, studentPageSize]);

  const totalFilteredStudents = filteredStudents.length;
  const isAllStudents = studentPageSize === 'ALL';
  const studentLimit = isAllStudents ? totalFilteredStudents : Number(studentPageSize);
  const totalStudentPages = isAllStudents ? 1 : Math.max(1, Math.ceil(totalFilteredStudents / studentLimit));

  const paginatedStudents = useMemo(() => {
    if (isAllStudents) return filteredStudents;
    const start = (studentPage - 1) * studentLimit;
    return filteredStudents.slice(start, start + studentLimit);
  }, [filteredStudents, studentPage, studentLimit, isAllStudents]);

  return (
    <Stack spacing={3}>
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2, alignItems: { xs: 'stretch', sm: 'center' }, justifyContent: 'space-between' }}>
        <Typography variant="h6" sx={{ fontWeight: 700, fontSize: { xs: '1rem', sm: '1.25rem' } }}>
          ควบคุมและติดตามเซสชันนักศึกษา ({filteredStudents.length} คน)
        </Typography>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems="center" sx={{ width: { xs: '100%', sm: 'auto' } }}>
          {/* Room Filter */}
          <Select
            size="small"
            value={selectedRoomFilter}
            onChange={(e) => setSelectedRoomFilter(e.target.value)}
            inputProps={{ 'aria-label': 'กรองตามห้องสอบ' }}
            sx={{ minWidth: 180, width: { xs: '100%', sm: 'auto' }, fontSize: '0.875rem', fontWeight: 600 }}
          >
            <MenuItem value="ALL">ห้องสอบทั้งหมด</MenuItem>
            {rooms.map((r) => (
              <MenuItem key={r.roomCode} value={r.roomCode}>
                {r.roomCode} - {r.title}
              </MenuItem>
            ))}
          </Select>

          {/* Search */}
          <TextField
            size="small"
            placeholder="ค้นหารหัส หรือ ชื่อ..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            inputProps={{ 'aria-label': 'ค้นหารหัสหรือชื่อนักศึกษา' }}
            InputProps={{
              startAdornment: <Search className="w-4 h-4 text-slate-500 mr-1.5" aria-hidden="true" />,
            }}
            sx={{ width: { xs: '100%', sm: 240 } }}
          />
        </Stack>
      </Box>

      {/* DESKTOP TABLE VIEW */}
      <Box sx={{ display: { xs: 'none', md: 'block' } }}>
        <TableContainer component={Paper} elevation={1} sx={{ borderRadius: 3.5, border: '1px solid #e2e8f0' }}>
          <Table aria-label="ตารางควบคุมเซสชันนักศึกษา">
            <TableHead>
              <TableRow>
                <TableCell scope="col">ห้องสอบ</TableCell>
                <TableCell scope="col">รหัสนักศึกษา</TableCell>
                <TableCell scope="col">ชื่อ - นามสกุล</TableCell>
                <TableCell scope="col">สถานะ</TableCell>
                <TableCell scope="col" sx={{ textAlign: 'center' }}>หลุดจอ</TableCell>
                <TableCell scope="col">เข้าสอบเมื่อ</TableCell>
                <TableCell scope="col" sx={{ textAlign: 'center' }}>คำสั่งควบคุม</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading && students.length === 0 ? (
                [...Array(5)].map((_, idx) => (
                  <TableRow key={`skeleton-student-tab-${idx}`}>
                    <TableCell><Skeleton variant="rounded" width={70} height={24} sx={{ borderRadius: 1.5 }} /></TableCell>
                    <TableCell><Skeleton variant="text" width={85} height={24} sx={{ borderRadius: 1 }} /></TableCell>
                    <TableCell><Skeleton variant="text" width={140} height={24} sx={{ borderRadius: 1 }} /></TableCell>
                    <TableCell><Skeleton variant="rounded" width={80} height={24} sx={{ borderRadius: 2 }} /></TableCell>
                    <TableCell sx={{ textAlign: 'center' }}><Skeleton variant="rounded" width={36} height={22} sx={{ borderRadius: 2, mx: 'auto' }} /></TableCell>
                    <TableCell><Skeleton variant="text" width={90} height={20} sx={{ borderRadius: 1 }} /></TableCell>
                    <TableCell sx={{ textAlign: 'center' }}>
                      <Stack direction="row" spacing={1} justifyContent="center">
                        <Skeleton variant="rounded" width={80} height={28} sx={{ borderRadius: 1.5 }} />
                        <Skeleton variant="rounded" width={80} height={28} sx={{ borderRadius: 1.5 }} />
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))
              ) : filteredStudents.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} sx={{ textAlign: 'center', py: 7, color: 'text.secondary' }}>
                    ไม่พบข้อมูลนักศึกษาตามเงื่อนไขที่เลือก
                  </TableCell>
                </TableRow>
              ) : (
                paginatedStudents.map((s) => (
                  <TableRow key={s.studentId + s.roomCode} hover>
                    <TableCell sx={{ fontFamily: 'monospace', fontWeight: 700, whiteSpace: 'nowrap' }}>
                      {s.roomCode}
                    </TableCell>
                    <TableCell sx={{ fontFamily: 'monospace', fontWeight: 800, color: 'text.primary', whiteSpace: 'nowrap' }}>
                      {s.studentId}
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>
                      {s.studentName}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={
                          s.status === 'ACTIVE'
                            ? 'ปกติ (ในจอ)'
                            : s.status === 'LEFT_FULLSCREEN'
                            ? 'หลุดเต็มจอ'
                            : s.status === 'TAB_SWITCH' || s.status === 'BLUR'
                            ? 'สลับแท็บ / ยุบจอ'
                            : s.status === 'SUBMITTED'
                            ? 'ส่งข้อสอบแล้ว'
                            : s.status
                        }
                        size="small"
                        sx={{
                          fontWeight: 700,
                          backgroundColor:
                            s.status === 'ACTIVE' ? '#dcfce7' : s.status === 'SUBMITTED' ? '#dbeafe' : '#fee2e2',
                          color:
                            s.status === 'ACTIVE' ? '#166534' : s.status === 'SUBMITTED' ? '#1e40af' : '#991b1b',
                          border: `1px solid ${
                            s.status === 'ACTIVE' ? '#86efac' : s.status === 'SUBMITTED' ? '#93c5fd' : '#fca5a5'
                          }`,
                        }}
                      />
                    </TableCell>
                    <TableCell sx={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                      {s.violations > 0 ? (
                        <Chip
                          label={`${s.violations} ครั้ง`}
                          size="small"
                          sx={{
                            fontWeight: 800,
                            fontFamily: 'monospace',
                            backgroundColor: '#fee2e2',
                            color: '#991b1b',
                            border: '1px solid #fca5a5',
                          }}
                        />
                      ) : (
                        <Typography component="span" sx={{ color: '#475569', fontFamily: 'monospace', fontSize: '0.85rem', fontWeight: 600 }}>
                          0 ครั้ง
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell sx={{ fontSize: '0.82rem', fontFamily: 'monospace', color: 'text.secondary', whiteSpace: 'nowrap' }}>
                      {s.joinedAt || '-'}
                    </TableCell>
                    <TableCell sx={{ textAlign: 'center' }}>
                      <Stack direction="row" spacing={1} justifyContent="center">
                        <Button
                          size="small"
                          variant="outlined"
                          color="warning"
                          onClick={() => onReset(s.roomCode, s.studentId)}
                          startIcon={<RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />}
                        >
                          ล้างเตือน
                        </Button>
                        <Button
                          size="small"
                          variant="contained"
                          color="primary"
                          disabled={s.status === 'SUBMITTED'}
                          onClick={() => onForceSubmit(s.roomCode, s.studentId)}
                          startIcon={<CheckCircle className="w-3.5 h-3.5" aria-hidden="true" />}
                        >
                          ส่งข้อสอบแทน
                        </Button>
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
        {loading && students.length === 0 ? (
          <Stack spacing={1.5}>
            {[...Array(4)].map((_, idx) => (
              <Paper key={idx} variant="outlined" sx={{ p: 2, borderRadius: 3 }}>
                <Skeleton variant="text" width="60%" height={24} />
                <Skeleton variant="text" width="40%" height={18} />
                <Skeleton variant="rectangular" height={36} sx={{ mt: 1.5, borderRadius: 2 }} />
              </Paper>
            ))}
          </Stack>
        ) : filteredStudents.length === 0 ? (
          <Paper variant="outlined" sx={{ p: 4, textAlign: 'center', borderRadius: 3, color: 'text.secondary' }}>
            <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              ไม่พบข้อมูลนักศึกษาตามเงื่อนไขที่เลือก
            </Typography>
          </Paper>
        ) : (
          <Stack spacing={1.5}>
            {paginatedStudents.map((s) => {
              const isViolation = s.violations > 0;
              return (
                <Paper
                  key={s.studentId + s.roomCode}
                  variant="outlined"
                  sx={{
                    p: 2,
                    borderRadius: 3,
                    backgroundColor: isViolation ? '#fff5f5' : '#ffffff',
                    borderColor: isViolation ? '#fecaca' : '#e2e8f0',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                    <Chip
                      label={`ห้อง: ${s.roomCode}`}
                      size="small"
                      sx={{ fontFamily: 'monospace', fontWeight: 700, backgroundColor: '#f1f5f9', fontSize: '0.72rem' }}
                    />
                    <Chip
                      icon={
                        s.status === 'ACTIVE'
                          ? <CheckCircle className="w-3 h-3" />
                          : s.status === 'SUBMITTED'
                          ? <CheckCircle2 className="w-3 h-3" />
                          : <AlertTriangle className="w-3 h-3" />
                      }
                      label={
                        s.status === 'ACTIVE'
                          ? 'ปกติ (ในจอ)'
                          : s.status === 'LEFT_FULLSCREEN'
                          ? 'หลุด Fullscreen'
                          : s.status === 'TAB_SWITCH' || s.status === 'BLUR'
                          ? 'สลับแท็บ / ยุบจอ'
                          : s.status === 'SUBMITTED'
                          ? 'ส่งแล้ว'
                          : s.status
                      }
                      size="small"
                      color={
                        s.status === 'ACTIVE'
                          ? 'success'
                          : s.status === 'SUBMITTED'
                          ? 'primary'
                          : 'error'
                      }
                      sx={{ fontWeight: 700, fontSize: '0.7rem' }}
                    />
                  </Box>

                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
                    <Avatar sx={{ width: 36, height: 36, fontSize: '0.85rem', fontWeight: 800, backgroundColor: '#dbeafe', color: '#1d4ed8' }}>
                      {s.studentName ? s.studentName.charAt(0) : 'S'}
                    </Avatar>
                    <Box>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                        {s.studentName}
                      </Typography>
                      <Typography variant="caption" sx={{ fontFamily: 'monospace', fontWeight: 700, color: 'text.secondary' }}>
                        รหัส: {s.studentId}
                      </Typography>
                    </Box>
                  </Box>

                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.75rem', color: 'text.secondary', mb: 1.5 }}>
                    <Box>
                      <span>หลุดจอ: </span>
                      {s.violations > 0 ? (
                        <Chip
                          label={`${s.violations} ครั้ง`}
                          size="small"
                          color="error"
                          sx={{ fontWeight: 800, fontFamily: 'monospace', height: 20, fontSize: '0.7rem' }}
                        />
                      ) : (
                        <span className="font-mono text-slate-400">0</span>
                      )}
                    </Box>
                    <span>เข้าสอบ: {s.joinedAt || '-'}</span>
                  </Box>

                  <Divider sx={{ mb: 1.5 }} />

                  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
                    <Button
                      size="small"
                      variant="outlined"
                      color="warning"
                      onClick={() => onReset(s.roomCode, s.studentId)}
                      startIcon={<RotateCcw className="w-3.5 h-3.5" />}
                      sx={{ fontSize: '0.75rem', fontWeight: 700, py: 0.8 }}
                    >
                      ล้างเตือน
                    </Button>
                    <Button
                      size="small"
                      variant="contained"
                      color="primary"
                      disabled={s.status === 'SUBMITTED'}
                      onClick={() => onForceSubmit(s.roomCode, s.studentId)}
                      startIcon={<CheckCircle className="w-3.5 h-3.5" />}
                      sx={{ fontSize: '0.75rem', fontWeight: 700, py: 0.8 }}
                    >
                      ส่งข้อสอบแทน
                    </Button>
                  </Box>
                </Paper>
              );
            })}
          </Stack>
        )}
      </Box>

      {/* PAGINATION TOOLBAR FOR STUDENTS */}
      {totalFilteredStudents > 0 && (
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
            แสดง {totalFilteredStudents === 0 ? 0 : (studentPage - 1) * studentLimit + 1} -{' '}
            {isAllStudents ? totalFilteredStudents : Math.min(studentPage * studentLimit, totalFilteredStudents)} จากทั้งหมด{' '}
            <strong style={{ color: '#0f172a' }}>{totalFilteredStudents}</strong> คน
          </Typography>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', justifyContent: 'center' }}>
            {/* Page size selector */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700 }}>
                แสดงทีละ:
              </Typography>
              <Select
                size="small"
                value={studentPageSize}
                onChange={(e) => setStudentPageSize(e.target.value)}
                sx={{ height: 32, fontSize: '0.8rem', fontWeight: 700, borderRadius: 2 }}
              >
                <MenuItem value={25}>25 คน</MenuItem>
                <MenuItem value={50}>50 คน</MenuItem>
                <MenuItem value={100}>100 คน</MenuItem>
                <MenuItem value="ALL">ทั้งหมด ({totalFilteredStudents})</MenuItem>
              </Select>
            </Box>

            {/* Page Navigation */}
            {!isAllStudents && totalStudentPages > 1 && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Button
                  size="small"
                  variant="outlined"
                  disabled={studentPage === 1}
                  onClick={() => setStudentPage((p) => Math.max(1, p - 1))}
                  startIcon={<ChevronLeft className="w-4 h-4" />}
                  sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2, px: 1.2, height: 32 }}
                >
                  ก่อนหน้า
                </Button>

                <Box sx={{ px: 1.5, py: 0.5, borderRadius: 2, backgroundColor: '#f1f5f9', fontWeight: 800, fontSize: '0.8rem', fontFamily: 'monospace' }}>
                  {studentPage} / {totalStudentPages}
                </Box>

                <Button
                  size="small"
                  variant="outlined"
                  disabled={studentPage === totalStudentPages}
                  onClick={() => setStudentPage((p) => Math.min(totalStudentPages, p + 1))}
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
