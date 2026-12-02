import React from 'react';
import { Box, Typography, Stack, Chip, ButtonBase } from '@mui/material';
import {
  ShieldCheck,
  Home,
  Monitor,
  Users,
  BarChart3,
  Settings,
  BookOpen,
  Sliders,
} from 'lucide-react';

export default function AdminSidebar({ currentTab, onSelectTab, onOpenSettings, onOpenGuide }) {
  const navItems = [
    { id: 'dashboard', label: 'แดชบอร์ดคุมสอบ', icon: Home },
    { id: 'rooms', label: 'จัดการห้องสอบ', icon: Monitor },
    { id: 'students', label: 'ควบคุมนักศึกษา', icon: Users },
    { id: 'reports', label: 'รายงานและสถิติ', icon: BarChart3 },
    { id: 'settings', label: 'ตั้งค่าระบบ', icon: Settings },
  ];

  const isNavActive = (id) => {
    if (id === 'rooms' && currentTab === 'exams') return true;
    return currentTab === id;
  };

  return (
    <Box
      component="aside"
      aria-label="แถบเมนูหลักผู้ดูแลระบบ"
      sx={{
        width: 264,
        height: '100%',
        minHeight: '100vh',
        flexShrink: 0,
        backgroundColor: '#0f172a',
        color: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        borderRight: '1px solid #1e293b',
        p: 2.5,
        overflowX: 'hidden',
        overflowY: 'auto',
        '&::-webkit-scrollbar': { width: '5px' },
        '&::-webkit-scrollbar-thumb': { backgroundColor: '#334155', borderRadius: '4px' },
      }}
    >
      {/* Top Brand & Primary Navigation */}
      <Box>
        {/* Brand Header */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 4, px: 1, pt: 0.5 }}>
          <Box
            aria-hidden="true"
            sx={{
              width: 42,
              height: 42,
              borderRadius: 3,
              backgroundColor: '#1d4ed8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              flexShrink: 0,
              boxShadow: '0 4px 12px rgba(29, 78, 216, 0.35)',
            }}
          >
            <ShieldCheck className="w-5 h-5" />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography
                variant="subtitle1"
                sx={{
                  fontWeight: 800,
                  color: '#ffffff',
                  lineHeight: 1.2,
                  letterSpacing: '-0.01em',
                }}
              >
                SAMMLocker
              </Typography>
              <Chip
                label="PWA"
                size="small"
                sx={{
                  height: 20,
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  backgroundColor: '#1e3a8a',
                  color: '#dbeafe',
                  border: '1px solid #3b82f6',
                }}
              />
            </Box>
            <Typography
              variant="caption"
              sx={{ color: '#cbd5e1', fontSize: '0.78rem', display: 'block', mt: 0.25 }}
            >
              ระบบคุมสอบออนไลน์
            </Typography>
          </Box>
        </Box>

        {/* Section Label */}
        <Typography
          variant="caption"
          sx={{
            display: 'block',
            px: 1.5,
            mb: 1.25,
            color: '#94a3b8',
            fontWeight: 700,
            fontSize: '0.75rem',
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
          }}
        >
          เมนูหลัก
        </Typography>

        {/* Navigation Items */}
        <Box component="nav" aria-label="เมนูหลักผู้ดูแลระบบ">
          <Stack spacing={0.75}>
            {navItems.map((item) => {
              const IconComp = item.icon;
              const isActive = isNavActive(item.id);
              return (
                <ButtonBase
                  key={item.id}
                  component="button"
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  sx={{
                    width: '100%',
                    minHeight: 44,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'flex-start',
                    gap: 1.5,
                    px: 1.75,
                    py: 1.15,
                    borderRadius: '12px',
                    textAlign: 'left',
                    transition: 'background-color 0.15s ease, color 0.15s ease',
                    color: isActive ? '#ffffff' : '#e2e8f0',
                    background: isActive
                      ? 'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)'
                      : 'transparent',
                    boxShadow: isActive ? '0 6px 16px rgba(37, 99, 235, 0.35)' : 'none',
                    '&:hover': {
                      color: '#ffffff',
                      background: isActive
                        ? 'linear-gradient(135deg, #1d4ed8 0%, #4338ca 100%)'
                        : 'rgba(255, 255, 255, 0.08)',
                    },
                    '&:focus-visible': {
                      outline: '3px solid #93c5fd',
                      outlineOffset: '2px',
                    },
                  }}
                >
                  <Box
                    aria-hidden="true"
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      color: isActive ? '#ffffff' : '#cbd5e1',
                    }}
                  >
                    <IconComp className="w-5 h-5" />
                  </Box>
                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: isActive ? 800 : 600,
                      fontSize: '0.92rem',
                      color: 'inherit',
                    }}
                  >
                    {item.label}
                  </Typography>
                </ButtonBase>
              );
            })}
          </Stack>
        </Box>
      </Box>

      {/* Bottom Utility Actions & System Status */}
      <Box sx={{ pt: 2.5, mt: 3, borderTop: '1px solid #1e293b' }}>
        <Stack spacing={0.5} sx={{ mb: 2 }}>
          <ButtonBase
            component="button"
            type="button"
            onClick={onOpenGuide || onOpenSettings}
            sx={{
              width: '100%',
              minHeight: 40,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-start',
              gap: 1.5,
              px: 1.5,
              py: 1,
              borderRadius: 2,
              color: '#cbd5e1',
              '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.08)', color: '#ffffff' },
              '&:focus-visible': { outline: '3px solid #93c5fd', outlineOffset: '2px' },
            }}
          >
            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.85rem', color: 'inherit' }}>
              คู่มือการใช้งาน
            </Typography>
          </ButtonBase>

          <ButtonBase
            component="button"
            type="button"
            onClick={onOpenSettings}
            sx={{
              width: '100%',
              minHeight: 40,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-start',
              gap: 1.5,
              px: 1.5,
              py: 1,
              borderRadius: 2,
              color: '#cbd5e1',
              '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.08)', color: '#ffffff' },
              '&:focus-visible': { outline: '3px solid #93c5fd', outlineOffset: '2px' },
            }}
          >
            <Sliders className="w-4 h-4 shrink-0" aria-hidden="true" />
            <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.85rem', color: 'inherit' }}>
              ตั้งค่าการเชื่อมต่อ API
            </Typography>
          </ButtonBase>
        </Stack>

        {/* System Status Box */}
        <Box
          sx={{
            p: 1.75,
            borderRadius: '12px',
            backgroundColor: '#1e293b',
            border: '1px solid #334155',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box
              aria-hidden="true"
              sx={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                backgroundColor: '#4ade80',
                flexShrink: 0,
              }}
            />
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#86efac', fontSize: '0.8rem' }}>
              ระบบพร้อมใช้งาน
            </Typography>
          </Box>
          <Typography variant="caption" sx={{ color: '#cbd5e1', fontSize: '0.75rem', display: 'block', mt: 0.4 }}>
            มาตรฐานการเข้าถึง WCAG AA
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}
