import { renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { usePnLChart } from '@/hooks/usePnLChart';

const MOCK_ROWS = [
  { bucket: '2026-03-17T00:00:00Z', period_pnl: 50,  cum_pnl: 50  },
  { bucket: '2026-03-18T00:00:00Z', period_pnl: -20, cum_pnl: 30  },
  { bucket: '2026-03-19T00:00:00Z', period_pnl: 100, cum_pnl: 130 },
];

jest.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: jest.fn().mockResolvedValue({ data: MOCK_ROWS, error: null }),
  },
}));

function makeWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client }, children);
}

describe('usePnLChart', () => {
  it('is disabled when no userId', () => {
    const { result } = renderHook(() => usePnLChart(null, '7d'), {
      wrapper: makeWrapper(),
    });
    expect(result.current.isPending).toBe(true);
  });

  it('transforms raw rows into chart points', async () => {
    const { result } = renderHook(() => usePnLChart('user-1', '7d'), {
      wrapper: makeWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const { points, summary } = result.current.data!;
    expect(points).toHaveLength(3);

    // x values are Unix timestamps
    expect(points[0].x).toBe(new Date('2026-03-17T00:00:00Z').getTime());

    // y is cumulative P&L
    expect(points[2].y).toBe(130);

    // summary
    expect(summary.totalPnl).toBe(130);
    expect(summary.bestBucket).toBe(100);
    expect(summary.worstBucket).toBe(-20);
  });

  it('returns empty points and zero summary for no data', async () => {
    const { supabase } = require('@/lib/supabase');
    supabase.rpc.mockResolvedValueOnce({ data: [], error: null });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: React.ReactNode }) =>
      React.createElement(QueryClientProvider, { client }, children);

    const { result } = renderHook(() => usePnLChart('user-2', '7d'), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data!.points).toHaveLength(0);
    expect(result.current.data!.summary.totalPnl).toBe(0);
  });
});
