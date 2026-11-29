import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../services/supabase.js';
import { resolveOwner } from '../services/ownerService.js';

/**
 * useOwner — resolve owner status for the current authenticated user.
 * states: loading | signed-out | non-owner | owner | error. NOT security alone;
 * backend/RLS + has_owner() enforce. Re-runs on auth state change.
 */
export function useOwner() {
  const [state, setState] = useState({ status: 'loading', isOwner: false, reason: '' });

  const refresh = useCallback(async () => {
    const r = await resolveOwner();
    if (!r.ok) {
      // signed-out vs session-error vs permission-denied vs RPC-error; always safe not-owner
      const signedOut = r.reason === 'not authenticated' || r.reason === 'supabase not configured';
      setState({ status: signedOut ? 'signed-out' : 'error', isOwner: false, reason: r.reason });
      return;
    }
    setState({ status: r.isOwner ? 'owner' : 'non-owner', isOwner: r.isOwner, reason: r.reason });
  }, []);

  useEffect(() => {
    let active = true;
    refresh();
    let off = () => {};
    if (supabase) {
      const { data } = supabase.auth.onAuthStateChange(() => { if (active) refresh(); });
      off = () => data?.subscription?.unsubscribe?.();
    }
    return () => { active = false; off(); };
  }, [refresh]);

  return { ...state, refresh };
}
