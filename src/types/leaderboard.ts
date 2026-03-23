import type { TimePeriod } from '@/constants/config';

export interface LeaderboardEntry {
  user_id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  is_verified: boolean;

  profit_24h: number;
  wins_24h: number;
  total_24h: number;

  profit_7d: number;
  wins_7d: number;
  total_7d: number;

  profit_30d: number;
  wins_30d: number;
  total_30d: number;

  profit_all: number;
  wins_all: number;
  total_all: number;
}

export type LeaderboardPeriodKey = 'profit_24h' | 'profit_7d' | 'profit_30d' | 'profit_all';

export const PERIOD_PROFIT_KEY: Record<TimePeriod, LeaderboardPeriodKey> = {
  '24h': 'profit_24h',
  '7d': 'profit_7d',
  '30d': 'profit_30d',
  'all': 'profit_all',
};
