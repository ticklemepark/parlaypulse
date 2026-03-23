import { formatCurrency, formatWinRate, formatROI, timeAgo, formatCount, sportEmoji } from '@/lib/utils';

describe('formatCurrency', () => {
  it('formats positive amounts', () => {
    expect(formatCurrency(125.5)).toBe('$125.50');
  });

  it('formats negative amounts', () => {
    expect(formatCurrency(-50)).toBe('-$50.00');
  });

  it('returns -- for null', () => {
    expect(formatCurrency(null)).toBe('--');
  });

  it('shows + sign when requested', () => {
    expect(formatCurrency(100, true)).toBe('+$100.00');
  });
});

describe('formatWinRate', () => {
  it('calculates win rate correctly', () => {
    expect(formatWinRate(7, 10)).toBe('70%');
  });

  it('returns 0% when no total', () => {
    expect(formatWinRate(0, 0)).toBe('0%');
  });
});

describe('formatROI', () => {
  it('shows positive ROI with +', () => {
    expect(formatROI(50, 100)).toBe('+50.0%');
  });

  it('shows negative ROI', () => {
    expect(formatROI(-25, 100)).toBe('-25.0%');
  });
});

describe('formatCount', () => {
  it('formats thousands', () => {
    expect(formatCount(1500)).toBe('1.5K');
  });

  it('formats millions', () => {
    expect(formatCount(2_400_000)).toBe('2.4M');
  });

  it('returns small numbers as-is', () => {
    expect(formatCount(42)).toBe('42');
  });
});

describe('sportEmoji', () => {
  it('returns NBA emoji', () => {
    expect(sportEmoji('nba')).toBe('🏀');
  });

  it('returns default for unknown sport', () => {
    expect(sportEmoji('cricket')).toBe('🏆');
  });
});
