import React, { useState } from 'react';
import {
  Box,
  Typography,
  Stack,
  IconButton,
  Avatar,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Divider,
  ButtonBase,
  Tooltip,
} from '@mui/material';
import {
  HelpCircle,
  ChevronDown,
  LogOut,
  Settings,
  Menu as MenuIcon,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import SyncStatus from './SyncStatus';

export default function AdminTopbar({
  title = 'แดชบอร์ดคุมสอบ',
  onOpenSettings,
  onOpenGuide,
  onToggleMobileSidebar,
}) {
  const { user, logout } = useAuth();
  const [anchorEl, setAnchorEl] = useState(null);
  const menuOpen = Boolean(anchorEl);

  const handleMenuOpen = (e) => setAnchorEl(e.currentTarget);
  const handleMenuClose = () => setAnchorEl(null);

  const handleLogout = () => {
    handleMenuClose();
    logout();
  };

  return (
    <Box
      component="header"
      sx={{
        height: 68,
        px: { xs: 2, sm: 3.5 },
        backgroundColor: '#ffffff',
        borderBottom: '1px solid #e2e8f0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 2,
        position: 'sticky',
        top: 0,
        zIndex: 20,
      }}
    >
      {/* Left: Mobile Menu Trigger + Page Title */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
        <IconButton
          onClick={onToggleMobileSidebar}
          sx={{
            display: { xs: 'inline-flex', md: 'none' },
            border: '1px solid #cbd5e1',
            color: '#0f172a',
          }}
          aria-label="เปิดเมนูนำทาง"
        >
          <MenuIcon className="w-5 h-5" aria-hidden="true" />
        </IconButton>
        <Typography
          component="h1"
          variant="h6"
          noWrap
          sx={{
            fontWeight: 800,
            color: 'text.primary',
            fontSize: { xs: '1rem', sm: '1.15rem' },
          }}
        >
          {title}
        </Typography>
      </Box>

      {/* Right Controls */}
      <Stack direction="row" spacing={1.5} alignItems="center">
        <SyncStatus />

        {/* Help / User Guide */}
        <Tooltip title="คู่มือการใช้งาน" arrow>
          <IconButton
            onClick={onOpenGuide || onOpenSettings}
            aria-label="เปิดคู่มือการใช้งาน"
            sx={{
              border: '1px solid #cbd5e1',
              backgroundColor: '#f8fafc',
              color: '#334155',
              '&:hover': { backgroundColor: '#f1f5f9', borderColor: '#94a3b8' },
            }}
          >
            <HelpCircle className="w-5 h-5" aria-hidden="true" />
          </IconButton>
        </Tooltip>

        {/* User Account Menu Trigger */}
        {user && (
          <>
            <ButtonBase
              component="button"
              type="button"
              onClick={handleMenuOpen}
              aria-label={`บัญชีผู้ใช้ ${user.name}`}
              aria-haspopup="menu"
              aria-expanded={menuOpen ? 'true' : undefined}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.25,
                p: 0.75,
                pr: { xs: 0.75, sm: 1.5 },
                borderRadius: '12px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#f8fafc',
                textAlign: 'left',
                transition: 'background-color 0.15s ease, border-color 0.15s ease',
                '&:hover': { backgroundColor: '#f1f5f9', borderColor: '#94a3b8' },
                '&:focus-visible': { outline: '3px solid #1d4ed8', outlineOffset: '2px' },
              }}
            >
              <Avatar
                src={user.avatar}
                alt={user.name}
                sx={{
                  width: 34,
                  height: 34,
                  backgroundColor: '#1d4ed8',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '0.875rem',
                }}
              >
                {user.name ? user.name.charAt(0) : 'T'}
              </Avatar>

              <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
                <Typography
                  variant="body2"
                  sx={{ fontWeight: 700, color: 'text.primary', lineHeight: 1.2, fontSize: '0.85rem' }}
                >
                  {user.name}
                </Typography>
                <Typography
                  variant="caption"
                  sx={{ color: 'text.secondary', fontSize: '0.75rem', display: 'block' }}
                >
                  {user.role}
                </Typography>
              </Box>

              <ChevronDown
                className="w-4 h-4 text-slate-600 hidden sm:block"
                aria-hidden="true"
              />
            </ButtonBase>

            <Menu
              anchorEl={anchorEl}
              open={menuOpen}
              onClose={handleMenuClose}
              PaperProps={{
                elevation: 3,
                sx: { minWidth: 240, borderRadius: 3, mt: 1, p: 0.5, border: '1px solid #e2e8f0' },
              }}
            >
              <Box sx={{ px: 2, py: 1.5 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary' }}>
                  {user.name}
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                  {user.email}
                </Typography>
                {user.department && (
                  <Typography
                    variant="caption"
                    sx={{ color: 'primary.main', fontWeight: 700, mt: 0.5, display: 'block' }}
                  >
                    {user.department}
                  </Typography>
                )}
              </Box>
              <Divider />
              <MenuItem
                onClick={() => {
                  handleMenuClose();
                  onOpenSettings();
                }}
                sx={{ py: 1.25, borderRadius: 1.5 }}
              >
                <ListItemIcon>
                  <Settings className="w-4 h-4" aria-hidden="true" />
                </ListItemIcon>
                <ListItemText primary="ตั้งค่าระบบ / การเชื่อมต่อ API" />
              </MenuItem>
              <Divider />
              <MenuItem
                onClick={handleLogout}
                sx={{ py: 1.25, borderRadius: 1.5, color: 'error.main' }}
              >
                <ListItemIcon sx={{ color: 'error.main' }}>
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                </ListItemIcon>
                <ListItemText primary="ออกจากระบบ" />
              </MenuItem>
            </Menu>
          </>
        )}
      </Stack>
    </Box>
  );
}
