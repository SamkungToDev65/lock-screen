import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Typography,
  Tabs,
  Tab,
  Button,
  IconButton,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
  Tooltip,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Stack,
  Switch,
  FormControlLabel,
  Snackbar,
} from '@mui/material';
import {
  LayoutDashboard,
  DoorOpen,
  Users,
  ShieldAlert,
  Database,
  PlusCircle,
  Edit,
  RefreshCw,
  FileText,
} from 'lucide-react';
import {
  listRooms,
  updateRoom,
  deleteRoom,
  getDashboardData,
  resetStudentViolations,
  forceSubmitStudent,
  clearAuditLogs,
} from '../../services/api';
import GoogleFormSetupDialog from './GoogleFormSetupDialog';
import { isGoogleFormUrl } from '../../utils/googleForm';
import RoomsTab from './RoomsTab';
import StudentsTab from './StudentsTab';
import AuditLogsTab from './AuditLogsTab';
import ApiSettingsTab from './ApiSettingsTab';

export default function AdminPortal({
  initialTab = 0,
  onOpenCreateRoom,
  onOpenQR,
  onOpenProjector,
  onOpenLiveDashboard,
}) {
  const [tabIndex, setTabIndex] = useState(initialTab);

  useEffect(() => {
    if (initialTab !== undefined) {
      setTabIndex(initialTab);
    }
  }, [initialTab]);
  const [rooms, setRooms] = useState([]);
  const [allStudents, setAllStudents] = useState([]);
  const [allLogs, setAllLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  // Edit Room Dialog
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [editFormData, setEditFormData] = useState({
    title: '',
    examUrl: '',
    exitPin: '',
    maxViolations: 3,
    status: 'ACTIVE',
    formAutoUnlock: false,
  });
  const [editError, setEditError] = useState('');

  // Google Form integration dialog
  const [formSetupRoom, setFormSetupRoom] = useState(null);
  const handleFormRoomUpdated = (updated) => {
    setRooms((prev) => prev.map((r) => (r.roomCode === updated.roomCode ? { ...r, ...updated } : r)));
    setFormSetupRoom(updated);
  };

  // Result toast: saved / queued while offline / failed
  const [toast, setToast] = useState(null);
  const notify = (res, okText) => {
    if (res?.queued) {
      setToast({ severity: 'warning', text: 'ไม่มีอินเทอร์เน็ต: ยังไม่ได้บันทึกลงเซิร์ฟเวอร์ ระบบจะส่งให้อัตโนมัติเมื่อกลับมาออนไลน์' });
    } else if (res?.success) {
      setToast({ severity: 'success', text: okText });
    } else {
      setToast({ severity: 'error', text: res?.error || 'ดำเนินการไม่สำเร็จ' });
    }
  };

  const refreshAllData = async () => {
    setLoading(true);
    try {
      const rRes = await listRooms();
      if (rRes.success) setRooms(rRes.rooms);

      const dRes = await getDashboardData('');
      if (dRes.success) {
        setAllStudents(dRes.students || []);
        setAllLogs(dRes.logs || []);
      }
    } catch (e) {
      console.warn('AdminPortal load data error:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshAllData();
  }, []);

  // Open Edit Room
  const handleStartEditRoom = (room) => {
    setEditingRoom(room);
    setEditFormData({
      title: room.title || '',
      examUrl: room.examUrl || '',
      exitPin: room.exitPin || '',
      maxViolations: room.maxViolations || 3,
      status: room.status || 'ACTIVE',
      formAutoUnlock: Boolean(room.formAutoUnlock),
    });
    setEditError('');
    setEditDialogOpen(true);
  };

  const handleSaveEditRoom = async () => {
    if (!editingRoom) return;
    if (!editFormData.exitPin.trim() || editFormData.exitPin.trim().length < 4) {
      setEditError('รหัส Exit PIN ต้องมีอย่างน้อย 4 หลัก');
      return;
    }
    const res = await updateRoom(editingRoom.roomCode, editFormData);
    if (res.success) {
      setEditDialogOpen(false);
      notify(res, 'บันทึกการแก้ไขห้องสอบแล้ว');
      refreshAllData();
    } else {
      setEditError(res.error || 'บันทึกไม่สำเร็จ');
    }
  };

  const handleDeleteRoom = async (roomCode) => {
    if (window.confirm(`คุณแน่ใจหรือไม่ว่าต้องการลบห้องสอบ "${roomCode}"?`)) {
      notify(await deleteRoom(roomCode), `ลบห้องสอบ ${roomCode} แล้ว`);
      refreshAllData();
    }
  };

  // Student Actions
  const handleResetStudent = async (roomCode, studentId) => {
    if (window.confirm(`รีเซ็ตสถานะและล้างจำนวนครั้งที่เตือนของนักศึกษา ${studentId}?`)) {
      notify(await resetStudentViolations(roomCode, studentId), `ล้างการเตือนของ ${studentId} แล้ว`);
      refreshAllData();
    }
  };

  const handleForceSubmit = async (roomCode, studentId) => {
    if (window.confirm(`คุณต้องการบังคับส่งข้อสอบแทนนักศึกษา ${studentId} หรือไม่?`)) {
      notify(await forceSubmitStudent(roomCode, studentId), `ส่งข้อสอบแทน ${studentId} แล้ว`);
      refreshAllData();
    }
  };

  const handleClearLogs = async () => {
    if (window.confirm('คุณต้องการล้างประวัติ Audit Logs ทั้งหมดหรือไม่?')) {
      notify(await clearAuditLogs(), 'ล้างบันทึกเหตุการณ์แล้ว');
      refreshAllData();
    }
  };

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 2.5, sm: 3.5, lg: 4 }, px: { xs: 2, sm: 3, lg: 4 } }}>
      {/* Top Page Header */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', lg: 'row' },
          alignItems: { xs: 'flex-start', lg: 'center' },
          justifyContent: 'space-between',
          gap: 2.5,
          mb: 3.5,
          pb: 3,
          borderBottom: '1px solid #e2e8f0',
        }}
      >
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
            <Typography
              component="h2"
              variant="h5"
              sx={{
                fontWeight: 800,
                color: 'text.primary',
                fontSize: { xs: '1.35rem', sm: '1.65rem' },
              }}
            >
              ศูนย์จัดการระบบหลังบ้าน
            </Typography>
            <Chip
              label="Admin Portal"
              size="small"
              sx={{
                fontWeight: 800,
                backgroundColor: '#dbeafe',
                color: '#1e40af',
                border: '1px solid #93c5fd',
              }}
            />
          </Box>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.75 }}>
            จัดการห้องสอบ ควบคุมเซสชันนักศึกษา ตรวจสอบบันทึกความปลอดภัย และตั้งค่าการเชื่อมต่อฐานข้อมูล
          </Typography>
        </Box>

        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          alignItems={{ xs: 'stretch', sm: 'center' }}
          sx={{ width: { xs: '100%', lg: 'auto' }, flexShrink: 0 }}
        >
          <Button
            variant="outlined"
            color="secondary"
            onClick={onOpenLiveDashboard}
            startIcon={<LayoutDashboard className="w-4 h-4" aria-hidden="true" />}
            sx={{ borderColor: '#cbd5e1', backgroundColor: '#ffffff' }}
          >
            แดชบอร์ดคุมสอบสด
          </Button>
          <Button
            variant="contained"
            color="primary"
            onClick={onOpenCreateRoom}
            startIcon={<PlusCircle className="w-4 h-4" aria-hidden="true" />}
          >
            สร้างห้องสอบใหม่
          </Button>
          <Tooltip title="รีเฟรชข้อมูลทั้งหมด" arrow>
            <IconButton
              onClick={refreshAllData}
              disabled={loading}
              aria-label="รีเฟรชข้อมูลทั้งหมด"
              sx={{ border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#334155', alignSelf: { xs: 'flex-end', sm: 'center' } }}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            </IconButton>
          </Tooltip>
        </Stack>
      </Box>

      {/* Tabs Navigation */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3.5 }}>
        <Tabs
          value={tabIndex}
          onChange={(e, val) => setTabIndex(val)}
          aria-label="แท็บจัดการระบบหลังบ้าน"
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
          sx={{
            '& .MuiTab-root': {
              textTransform: 'none',
              fontWeight: 700,
              fontSize: '0.92rem',
              minHeight: 50,
              px: 2.5,
              whiteSpace: 'nowrap',
            },
          }}
        >
          <Tab icon={<DoorOpen className="w-4 h-4" aria-hidden="true" />} iconPosition="start" label={`จัดการห้องสอบ (${rooms.length})`} />
          <Tab icon={<Users className="w-4 h-4" aria-hidden="true" />} iconPosition="start" label={`ควบคุมนักศึกษา (${allStudents.length})`} />
          <Tab icon={<ShieldAlert className="w-4 h-4" aria-hidden="true" />} iconPosition="start" label={`บันทึกความปลอดภัย (${allLogs.length})`} />
          <Tab icon={<Database className="w-4 h-4" aria-hidden="true" />} iconPosition="start" label="การตั้งค่าเซิร์ฟเวอร์" />
        </Tabs>
      </Box>

      {/* TAB 0: ROOMS MANAGEMENT */}
      {tabIndex === 0 && (
        <RoomsTab
          rooms={rooms}
          loading={loading}
          onOpenCreateRoom={onOpenCreateRoom}
          onOpenQR={onOpenQR}
          onOpenProjector={onOpenProjector}
          onEdit={handleStartEditRoom}
          onDelete={handleDeleteRoom}
          onFormSetup={setFormSetupRoom}
        />
      )}

      {/* TAB 1: STUDENT SESSIONS & CONTROLS */}
      {tabIndex === 1 && (
        <StudentsTab
          students={allStudents}
          rooms={rooms}
          loading={loading}
          onReset={handleResetStudent}
          onForceSubmit={handleForceSubmit}
        />
      )}


      {/* TAB 2: AUDIT LOGS */}
      {tabIndex === 2 && (
        <AuditLogsTab logs={allLogs} rooms={rooms} loading={loading} onClearLogs={handleClearLogs} />
      )}


      {/* TAB 3: MARIADB SERVER API SETTINGS */}
      {tabIndex === 3 && <ApiSettingsTab />}


      {/* Edit Room Dialog */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
          แก้ไขข้อมูลห้องสอบ ({editingRoom?.roomCode})
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            {editError && <Alert severity="error" sx={{ borderRadius: 2 }}>{editError}</Alert>}
            <TextField
              label="ชื่อการสอบ / วิชา"
              fullWidth
              value={editFormData.title}
              onChange={(e) => setEditFormData({ ...editFormData, title: e.target.value })}
            />
            <TextField
              label="URL ของข้อสอบ"
              fullWidth
              value={editFormData.examUrl}
              onChange={(e) => setEditFormData({ ...editFormData, examUrl: e.target.value })}
              helperText="Google Form: ใช้ลิงก์ที่กรอกไว้ล่วงหน้าโดยใส่ {studentId} และ {studentName} เพื่อให้กรอกข้อมูลนักศึกษาอัตโนมัติ"
            />
            {isGoogleFormUrl(editFormData.examUrl) && (
              <Box sx={{ p: 1.5, borderRadius: 2, border: '1px solid #e9d5ff', bgcolor: '#faf5ff' }}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={editFormData.formAutoUnlock}
                      onChange={(e) => setEditFormData({ ...editFormData, formAutoUnlock: e.target.checked })}
                    />
                  }
                  label="ปลดล็อกหน้าจออัตโนมัติเมื่อนักศึกษาส่ง Google Form"
                />
                <Button
                  size="small"
                  onClick={() => { setEditDialogOpen(false); setFormSetupRoom(editingRoom); }}
                  startIcon={<FileText className="w-4 h-4" />}
                  sx={{ fontWeight: 700, color: '#7e22ce' }}
                >
                  ดูวิธีเชื่อมต่อ Google Form
                </Button>
              </Box>
            )}
            <TextField
              label="Exit PIN (รหัสปลดล็อก)"
              fullWidth
              value={editFormData.exitPin}
              onChange={(e) => setEditFormData({ ...editFormData, exitPin: e.target.value })}
            />
            <FormControl fullWidth>
              <InputLabel>สถานะห้องสอบ</InputLabel>
              <Select
                value={editFormData.status}
                label="สถานะห้องสอบ"
                onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value })}
              >
                <MenuItem value="ACTIVE">เปิดใช้งาน (ACTIVE)</MenuItem>
                <MenuItem value="PAUSED">พักชั่วคราว (PAUSED)</MenuItem>
                <MenuItem value="CLOSED">ปิดการสอบ (CLOSED)</MenuItem>
              </Select>
            </FormControl>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, backgroundColor: '#f8fafc', borderTop: '1px solid #e2e8f0' }}>
          <Button onClick={() => setEditDialogOpen(false)} color="inherit">
            ยกเลิก
          </Button>
          <Button onClick={handleSaveEditRoom} variant="contained" color="primary">
            บันทึกการเปลี่ยนแปลง
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={toast?.severity === 'success' ? 3000 : 8000}
        onClose={() => setToast(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        {toast ? (
          <Alert severity={toast.severity} variant="filled" onClose={() => setToast(null)} sx={{ fontWeight: 600 }}>
            {toast.text}
          </Alert>
        ) : <span />}
      </Snackbar>

      <GoogleFormSetupDialog
        open={Boolean(formSetupRoom)}
        room={formSetupRoom}
        onClose={() => setFormSetupRoom(null)}
        onRoomUpdated={handleFormRoomUpdated}
      />
    </Container>
  );
}

