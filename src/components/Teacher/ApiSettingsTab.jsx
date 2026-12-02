import React, { useState } from 'react';
import {
  Box,
  Typography,
  Card,
  Button,
  Chip,
  TextField,
  Alert,
  Stack,
} from '@mui/material';
import { getGasUrl, setGasUrl, testGasConnection } from '../../services/api';

/** API endpoint configuration and connectivity test. */
export default function ApiSettingsTab() {
  // Google Apps Script state
  const [gasUrlInput, setGasUrlInput] = useState(getGasUrl());
  const [gasTestStatus, setGasTestStatus] = useState({ type: '', message: '' });
  const [gasTesting, setGasTesting] = useState(false);

  const handleTestGas = async () => {
    setGasTesting(true);
    setGasTestStatus({ type: 'info', message: 'กำลังทดสอบเชื่อมต่อไปยังเซิร์ฟเวอร์...' });
    try {
      await testGasConnection(gasUrlInput);
      setGasTestStatus({ type: 'success', message: 'เชื่อมต่อสำเร็จ! API ตอบรับปกติ พร้อมบันทึกข้อมูลเรียบร้อย' });
      setGasUrl(gasUrlInput);
    } catch (err) {
      setGasTestStatus({ type: 'error', message: err.message || 'เชื่อมต่อไม่สำเร็จ' });
    } finally {
      setGasTesting(false);
    }
  };

  return (
    <Card elevation={1} sx={{ borderRadius: 3, border: '1px solid #e2e8f0', p: { xs: 2.5, md: 4 } }}>
      <Stack spacing={3} maxWidth="md">
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.primary' }}>
            การเชื่อมต่อเซิร์ฟเวอร์ฐานข้อมูล MariaDB (REST API)
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
            กำหนด URL ของ REST API Endpoint บนเซิร์ฟเวอร์ เพื่อเชื่อมต่อและบันทึกข้อมูลเรียลไทม์
          </Typography>
        </Box>

        <Box sx={{ p: 2.5, backgroundColor: '#f8fafc', borderRadius: 2.5, border: '1px solid #e2e8f0' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>
            เซิร์ฟเวอร์เป้าหมายปัจจุบัน:
          </Typography>
          <Typography variant="body2" sx={{ fontFamily: 'monospace', color: 'primary.main', wordBreak: 'break-all', fontWeight: 600 }}>
            https://dashboard.bcnlp.ac.th/api/SammLocker/index.php
          </Typography>
          <Chip
            label="MariaDB 5.5 / PHP 7.4"
            size="small"
            sx={{
              mt: 1.5,
              fontWeight: 700,
              backgroundColor: '#dcfce7',
              color: '#166534',
              border: '1px solid #86efac',
            }}
          />
        </Box>

        <Box>
          <Typography
            component="label"
            htmlFor="api-endpoint-url"
            variant="subtitle2"
            sx={{ fontWeight: 700, mb: 1, display: 'block' }}
          >
            API Endpoint URL:
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            <TextField
              id="api-endpoint-url"
              fullWidth
              size="small"
              placeholder="https://dashboard.bcnlp.ac.th/api/SammLocker/index.php"
              value={gasUrlInput}
              onChange={(e) => setGasUrlInput(e.target.value)}
            />
            <Button
              variant="contained"
              onClick={handleTestGas}
              disabled={gasTesting || !gasUrlInput.trim()}
              sx={{ whiteSpace: 'nowrap', px: 3, fontWeight: 700 }}
            >
              {gasTesting ? 'กำลังทดสอบ...' : 'ทดสอบและบันทึก'}
            </Button>
          </Stack>
        </Box>

        {gasTestStatus.message && (
          <Alert severity={gasTestStatus.type || 'info'} sx={{ borderRadius: 2 }}>
            {gasTestStatus.message}
          </Alert>
        )}
      </Stack>
    </Card>
  );
}
