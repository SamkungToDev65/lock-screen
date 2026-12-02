import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#1d4ed8', // Contrast 6.70:1 on #ffffff (WCAG AA/AAA)
      light: '#dbeafe',
      dark: '#1e40af',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#0f172a', // Deep Slate (17.4:1 on #ffffff)
      light: '#334155',
      dark: '#020617',
      contrastText: '#ffffff',
    },
    error: {
      main: '#b91c1c', // Contrast 6.47:1 with #ffffff (WCAG AA)
      light: '#fee2e2',
      dark: '#991b1b',
      contrastText: '#ffffff',
    },
    warning: {
      main: '#b45309', // Contrast 5.02:1 with #ffffff (WCAG AA)
      light: '#fef3c7',
      dark: '#92400e',
      contrastText: '#ffffff',
    },
    success: {
      main: '#15803d', // Contrast 5.02:1 with #ffffff (WCAG AA)
      light: '#dcfce7',
      dark: '#166534',
      contrastText: '#ffffff',
    },
    info: {
      main: '#0369a1', // Contrast 5.93:1 with #ffffff (WCAG AA)
      light: '#e0f2fe',
      dark: '#075985',
      contrastText: '#ffffff',
    },
    background: {
      default: '#f8fafc',
      paper: '#ffffff',
    },
    text: {
      primary: '#0f172a', // 17.4:1 on #ffffff
      secondary: '#475569', // 7.58:1 on #ffffff (WCAG AAA)
    },
    divider: '#e2e8f0',
  },
  typography: {
    fontFamily: ['Sarabun', 'Prompt', 'Inter', 'system-ui', 'sans-serif'].join(','),
    h1: { fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.25 },
    h2: { fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.3 },
    h3: { fontWeight: 700, letterSpacing: '-0.01em', lineHeight: 1.35 },
    h4: { fontWeight: 700, letterSpacing: '-0.01em', lineHeight: 1.35 },
    h5: { fontWeight: 700, lineHeight: 1.4 },
    h6: { fontWeight: 700, lineHeight: 1.4 },
    subtitle1: { fontWeight: 700, fontSize: '1rem', lineHeight: 1.5 },
    subtitle2: { fontWeight: 700, fontSize: '0.9rem', lineHeight: 1.5 },
    body1: { fontSize: '0.95rem', lineHeight: 1.65 },
    body2: { fontSize: '0.875rem', lineHeight: 1.6 },
    caption: { fontSize: '0.8125rem', lineHeight: 1.5 },
    button: {
      textTransform: 'none',
      fontWeight: 700,
      letterSpacing: '0.005em',
      fontSize: '0.875rem',
    },
  },
  shape: {
    borderRadius: 12,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          minHeight: 40,
          padding: '8px 18px',
          boxShadow: 'none',
          transition: 'background-color 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease',
          '&:hover': {
            boxShadow: '0 2px 8px rgba(15, 23, 42, 0.08)',
          },
          '&:focus-visible': {
            outline: '3px solid #1d4ed8',
            outlineOffset: '2px',
          },
        },
        sizeSmall: {
          minHeight: 36,
          padding: '6px 14px',
          fontSize: '0.8125rem',
        },
        containedPrimary: {
          backgroundColor: '#1d4ed8',
          '&:hover': {
            backgroundColor: '#1e40af',
            boxShadow: '0 4px 12px rgba(29, 78, 216, 0.25)',
          },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          minWidth: 38,
          minHeight: 38,
          borderRadius: 10,
          '&:focus-visible': {
            outline: '3px solid #1d4ed8',
            outlineOffset: '2px',
          },
        },
        sizeSmall: {
          minWidth: 36,
          minHeight: 36,
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 16,
          border: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        rounded: {
          borderRadius: 16,
        },
        elevation1: {
          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.05)',
        },
        elevation2: {
          boxShadow: '0 6px 18px -4px rgba(15, 23, 42, 0.08)',
        },
        elevation3: {
          boxShadow: '0 12px 28px -6px rgba(15, 23, 42, 0.12)',
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 18,
          boxShadow: '0 24px 48px -12px rgba(15, 23, 42, 0.22)',
          border: '1px solid #e2e8f0',
          overflow: 'hidden',
        },
      },
    },
    MuiTextField: {
      defaultProps: {
        variant: 'outlined',
      },
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 10,
            backgroundColor: '#ffffff',
            transition: 'border-color 0.15s ease',
            '& fieldset': {
              borderColor: '#cbd5e1',
            },
            '&:hover fieldset': {
              borderColor: '#64748b',
            },
            '&.Mui-focused fieldset': {
              borderColor: '#1d4ed8',
              borderWidth: 2,
            },
          },
        },
      },
    },
    MuiSelect: {
      styleOverrides: {
        outlined: {
          borderRadius: 10,
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          fontWeight: 700,
          fontSize: '0.8125rem',
        },
        sizeSmall: {
          height: 28,
          fontSize: '0.8125rem',
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          fontWeight: 700,
          fontSize: '0.8125rem',
          backgroundColor: '#f8fafc',
          color: '#334155',
          borderBottom: '2px solid #e2e8f0',
          padding: '14px 16px',
          whiteSpace: 'nowrap',
        },
        body: {
          fontSize: '0.875rem',
          color: '#0f172a',
          borderBottom: '1px solid #f1f5f9',
          padding: '14px 16px',
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          minHeight: 48,
          fontSize: '0.9rem',
          fontWeight: 700,
          '&:focus-visible': {
            outline: '3px solid #1d4ed8',
            outlineOffset: '-3px',
            borderRadius: 8,
          },
        },
      },
    },
  },
});
