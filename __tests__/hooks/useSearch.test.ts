import { renderHook, act, waitFor } from '@testing-library/react-native';
import { useSearch } from '@/hooks/useSearch';
import { CONFIG } from '@/constants/config';

// Mock Supabase
jest.mock('@/lib/supabase', () => ({
  supabase: {
    from: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      or: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      limit: jest.fn().mockResolvedValue({ data: [], error: null }),
    })),
  },
}));

// Mock TanStack Query — wrap hook in a provider
import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

function makeWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client }, children);
}

describe('useSearch', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('starts with empty input and showSuggested=true', () => {
    const { result } = renderHook(() => useSearch(), { wrapper: makeWrapper() });
    expect(result.current.inputValue).toBe('');
    expect(result.current.showSuggested).toBe(true);
    expect(result.current.results).toEqual([]);
  });

  it('debounces the query by SEARCH_DEBOUNCE_MS', async () => {
    const { result } = renderHook(() => useSearch(), { wrapper: makeWrapper() });

    act(() => {
      result.current.setInputValue('ja');
    });

    // Before debounce fires, query is not active yet
    expect(result.current.showSuggested).toBe(false);

    // Fast-forward past debounce
    act(() => {
      jest.advanceTimersByTime(CONFIG.SEARCH_DEBOUNCE_MS + 10);
    });

    await waitFor(() => {
      expect(result.current.showSuggested).toBe(false);
    });
  });

  it('sets showSuggested=true when input is cleared', () => {
    const { result } = renderHook(() => useSearch(), { wrapper: makeWrapper() });

    act(() => {
      result.current.setInputValue('ja');
      jest.advanceTimersByTime(CONFIG.SEARCH_DEBOUNCE_MS + 10);
    });

    act(() => {
      result.current.setInputValue('');
      jest.advanceTimersByTime(CONFIG.SEARCH_DEBOUNCE_MS + 10);
    });

    expect(result.current.showSuggested).toBe(true);
  });

  it('does not search for single character input', () => {
    const { result } = renderHook(() => useSearch(), { wrapper: makeWrapper() });

    act(() => {
      result.current.setInputValue('a');
      jest.advanceTimersByTime(CONFIG.SEARCH_DEBOUNCE_MS + 10);
    });

    // query is enabled only for length >= 2
    expect(result.current.showSuggested).toBe(true);
  });
});
