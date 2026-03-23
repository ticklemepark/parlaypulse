/**
 * Format a dollar amount for display.
 * Positive values get a "+" prefix and green treatment downstream.
 */
export function formatCurrency(amount: number | null, showSign = false): string {
  if (amount === null || amount === undefined) return '--';
  const abs = Math.abs(amount);
  const formatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(abs);
  if (showSign) {
    return amount >= 0 ? `+${formatted}` : `-${formatted}`;
  }
  return amount < 0 ? `-${formatted}` : formatted;
}

/**
 * Format a win rate as a percentage string.
 */
export function formatWinRate(wins: number, total: number): string {
  if (total === 0) return '0%';
  return `${Math.round((wins / total) * 100)}%`;
}

/**
 * Format ROI as a percentage string.
 */
export function formatROI(profit: number, wagered: number): string {
  if (wagered === 0) return '0%';
  const roi = (profit / wagered) * 100;
  return `${roi >= 0 ? '+' : ''}${roi.toFixed(1)}%`;
}

/**
 * Relative time label (e.g. "2h ago", "3d ago").
 */
export function timeAgo(date: string | Date): string {
  const now = Date.now();
  const then = new Date(date).getTime();
  const diff = Math.floor((now - then) / 1000);

  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/**
 * Short number format (e.g. 1200 -> "1.2K").
 */
export function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

/**
 * Sport emoji map.
 */
export const SPORT_EMOJI: Record<string, string> = {
  nba: '🏀',
  nfl: '🏈',
  mlb: '⚾',
  nhl: '🏒',
  nba_2k: '🎮',
  default: '🏆',
};

export function sportEmoji(sport: string): string {
  return SPORT_EMOJI[sport.toLowerCase()] ?? SPORT_EMOJI.default;
}
