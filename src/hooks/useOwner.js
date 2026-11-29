import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../services/supabase.js';
import { resolveOwner } from '../services/ownerService.js';

/**
 * useOwner — resolve owner status for the current authenticated user.
 * states: loading | signed-out | non-owner | owner | error. NOT security alone;
 * backend/RLS + has_owner() enforce.
 *
 * Auth callbacks only schedule the refresh. Supabase requests run after the
 * callback returns to avoid re-entering the auth lock. Request IDs prevent an
 * older session check from overwriting a newer auth state.
 */
export function useOwner() {
  const [state, setState] = useState({ status: 'loading', isOwner: false, reason: '' });
  const requestId = useRef(0);

  const refresh = useCallback(async () => {
    const request = ++requestId.current;
    const r = await resolveOwner();

    // Ignore stale responses (e.g. a previous session finishing after logout).
    if (request !== requestId.current) return;

    if (!r.ok) {
      const signedOut = r.reason === 'not authenticated' || r.reason === 'supabase not configured';
      setState({ status: signedOut ? 'signed-out' : 'error', isOwner: false, reason: r.reason });
      return;
    }
    setState({ status: r.isOwner ? 'owner' : 'non-owner', isOwner: r.isOwner, reason: r.reason });
  }, []);

  useEffect(() => {
    let active = true;
    let refreshTimer;

    // Initial check runs outside the auth-state callback.
    refresh();

    let off = () => {};
    if (supabase) {
      const { data } = supabase.auth.onAuthStateChange(() => {
        if (!active) return;

        // Immediately invalidate an in-flight result and hide owner-only UI
        // until the new session has been checked.
        requestId.current += 1;
        setState({ status: 'loading', isOwner: false, reason: '' });

        if (refreshTimer) clearTimeout(refreshTimer);
        // Supabase advises deferring further client calls until its auth callback exits.
        refreshTimer = setTimeout(() => {
          if (active) refresh();
        }, 0);
      });
      off = () => data?.subscription?.unsubscribe?.();
    }

    return () => {
      active = false;
      if (refreshTimer) clearTimeout(refreshTimer);
      // Invalidate any request still in flight when this hook unmounts.
      requestId.current += 1;
      off();
    };
  }, [refresh]);

  return { ...state, refresh };
}
