import { useState } from 'react';
import { supabaseConfigured, supabasePing } from '../services/supabase.js';

// Honest Supabase status. NOT proof of production. No keys shown.
export default function SupabaseStatus() {
  const [state, setState] = useState({ checked: false, ok: false, reason: '' });

  async function check() {
    const r = await supabasePing();
    setState({ checked: true, ok: r.ok, reason: r.reason });
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '12px 0', borderTop: '1px solid var(--border)' }}>
      <div>
        <div style={{ fontWeight: 500, fontSize: '.9rem' }}>Supabase (Project 3)</div>
        <div className="muted" style={{ fontSize: '.78rem' }}>
          {supabaseConfigured() ? 'configured (publishable key)' : 'not configured'}
          {state.checked ? ` · ${state.ok ? 'reachable' : 'not reachable'}: ${state.reason}` : ''}
        </div>
        <div className="muted" style={{ fontSize: '.72rem' }}>publishable key only · RLS enforced · service-role never client · not production-verified</div>
      </div>
      <button className="btn btn-outline btn-sm" onClick={check}>Check connection</button>
    </div>
  );
}
