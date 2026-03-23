import { TextStyle } from 'react-native';

export const COLORS = {
  // Brand
  primary: '#6366f1',       // Indigo
  primaryLight: '#818cf8',
  primaryDark: '#4f46e5',

  // Semantic
  success: '#22c55e',       // Green (win / positive P&L)
  error: '#ef4444',         // Red (loss / negative P&L)
  warning: '#f59e0b',       // Amber (pending)

  // Surfaces
  background: '#0f172a',    // Dark navy
  surface: '#1e293b',       // Slightly lighter
  surfaceElevated: '#334155',
  border: '#334155',

  // Text
  text: '#f1f5f9',
  textSecondary: '#94a3b8',
  textMuted: '#64748b',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 40,
} as const;

export const TYPOGRAPHY: Record<string, TextStyle> = {
  h1: { fontSize: 28, fontWeight: '700', letterSpacing: -0.5 },
  h2: { fontSize: 22, fontWeight: '700', letterSpacing: -0.3 },
  h3: { fontSize: 18, fontWeight: '600' },
  body: { fontSize: 15, fontWeight: '400', lineHeight: 22 },
  bodySmall: { fontSize: 13, fontWeight: '400', lineHeight: 18 },
  caption: { fontSize: 11, fontWeight: '400', letterSpacing: 0.3 },
  label: { fontSize: 13, fontWeight: '600', letterSpacing: 0.2 },
  mono: { fontSize: 14, fontFamily: 'monospace' },
};

export const RADIUS = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  full: 9999,
} as const;
