import { useCallback } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { supabase } from '@/lib/supabase';

/**
 * Thin wrapper around the auth Zustand store + Supabase auth actions.
 * Auth state is populated in the root layout via onAuthStateChange.
 */
export function useAuth() {
  const session = useAuthStore(s => s.session);
  const user = useAuthStore(s => s.user);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    // clearSession is called automatically via onAuthStateChange in root layout
  }, []);

  return {
    session,
    user,
    userId: user?.id ?? null,
    isAuthenticated: !!session,
    signOut,
  };
}
