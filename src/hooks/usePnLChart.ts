import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { TimePeriod } from '@/constants/config';

export interface ChartDataPoint {
  x: number;       // Unix timestamp (ms) — Victory Native expects numeric x
  y: number;       // Cumulative P&L at this point
  periodPnl: number; // P&L for just this bucket (shown on scrub)
}

export interface PnLSummary {
  totalPnl: number;
  bestBucket: number;
  worstBucket: number;
}

function buildChartData(
  raw: { bucket: string; period_pnl: number; cum_pnl: number }[]
): { points: ChartDataPoint[]; summary: PnLSummary } {
  if (raw.length === 0) {
    return {
      points: [],
      summary: { totalPnl: 0, bestBucket: 0, worstBucket: 0 },
    };
  }

  const points: ChartDataPoint[] = raw.map(row => ({
    x: new Date(row.bucket).getTime(),
    y: Number(row.cum_pnl),
    periodPnl: Number(row.period_pnl),
  }));

  const periodPnls = raw.map(r => Number(r.period_pnl));

  return {
    points,
    summary: {
      totalPnl: points[points.length - 1].y,
      bestBucket: Math.max(...periodPnls),
      worstBucket: Math.min(...periodPnls),
    },
  };
}

export function usePnLChart(userId: string | null | undefined, period: TimePeriod) {
  return useQuery({
    queryKey: ['pnl', userId, period],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_pnl_timeseries', {
        p_user_id: userId!,
        p_interval: period,
      });
      if (error) throw error;
      return buildChartData(data ?? []);
    },
    enabled: !!userId,
    staleTime: 5 * 60 * 1000,
  });
}
