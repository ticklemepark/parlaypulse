export const CONFIG = {
  // Leaderboard
  LEADERBOARD_REFRESH_INTERVAL_MS: 5 * 60 * 1000,   // 5 min
  LEADERBOARD_PAGE_SIZE: 100,

  // Feed
  FEED_PAGE_SIZE: 20,
  REALTIME_TOAST_DURATION_MS: 4000,

  // Search
  SEARCH_DEBOUNCE_MS: 300,
  SEARCH_RESULT_LIMIT: 20,

  // Bet limits (matches Supabase rate limiting)
  MAX_BETS_PER_DAY: 50,

  // Chart
  CHART_ANIMATION_DURATION_MS: 400,
} as const;

export type TimePeriod = '24h' | '7d' | '30d' | 'all';

export const TIME_PERIOD_LABELS: Record<TimePeriod, string> = {
  '24h': '24H',
  '7d': '7D',
  '30d': '30D',
  'all': 'All',
};
