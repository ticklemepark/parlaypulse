import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { CONFIG } from '@/constants/config';
import type { Profile } from '@/types/profile';

/**
 * Debounced search over the profiles table.
 *
 * PostgREST doesn't expose pg_trgm operators directly, so we use ilike for
 * the JS client. The full trigram similarity ordering runs in Postgres when
 * using the Supabase RPC `search_profiles` function (to be added in a future
 * migration). ilike is a correct functional approximation for now.
 */
export function useSearch() {
  const [inputValue, setInputValue] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(inputValue.trim());
    }, CONFIG.SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [inputValue]);

  const searchQuery = useQuery<Profile[]>({
    queryKey: ['search', debouncedQuery],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .or(
          `username.ilike.%${debouncedQuery}%,display_name.ilike.%${debouncedQuery}%`
        )
        .order('username')
        .limit(CONFIG.SEARCH_RESULT_LIMIT);
      if (error) throw error;
      return data ?? [];
    },
    enabled: debouncedQuery.length >= 2,
    staleTime: 30 * 1000,
  });

  const isQueryActive = debouncedQuery.length >= 2;

  return {
    inputValue,
    setInputValue,
    results: searchQuery.data ?? [],
    isLoading: searchQuery.isFetching && isQueryActive,
    isError: searchQuery.isError,
    isEmpty: isQueryActive && !searchQuery.isFetching && (searchQuery.data?.length ?? 0) === 0,
    // True when the input is cleared — caller should show suggested users
    showSuggested: !isQueryActive,
  };
}
