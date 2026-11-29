import { useEffect, useState } from 'react';
import { supabase, supabaseConfigured } from '../services/supabase.js';

const inputStyle = {
  width: '100%', boxSizing: 'border-box', padding: '13px 14px', borderRadius: 12,
  border: '1px solid var(--border, rgba(255,255,255,.14))',
  background: 'var(--surface, rgba(20,20,32,.7))', color: 'var(--text, #fff)',
  outline: 'none', font: 'inherit',
};

export function AuthGate({ children }) {
  const [session, setSession] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (!supabaseConfigured() || !supabase) {
      setChecking(false);
      return undefined;
    }
    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) console.error('Unable to restore AETHER session:', error.message);
      setSession(data?.session || null);
      setChecking(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setChecking(false);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  if (!supabaseConfigured()) return children;
  if (checking) {
    return <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'var(--text, #fff)' }}>AETHER secure session loading…</div>;
  }
  if (!session) return <AuthPanel />;
  return children;
}

export default function AuthPanel() {
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    setError('');
    try {
      if (!supabase) throw new Error('Supabase configuration is missing.');
      if (mode === 'reset') {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim());
        if (resetError) throw resetError;
        setMessage('If this email is registered, a password reset link will be sent.');
      } else if (mode === 'signup') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (signUpError) throw signUpError;
        if (!data.session) setMessage('Account created. Check your email to confirm your address, then sign in.');
        else setMessage('Account created successfully.');
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) throw signInError;
      }
    } catch (err) {
      setError(err?.message || 'Authentication failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const title = mode === 'signup' ? 'Create your AETHER account' : mode === 'reset' ? 'Reset password' : 'Welcome back';
  return (
    <main style={{
      minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 20,
      background: 'radial-gradient(ellipse at 50% 0%, rgba(126,91,255,.20), transparent 55%), var(--app-bg, #090812)',
      color: 'var(--text, #fff)',
    }}>
      <section style={{
        width: 'min(100%, 430px)', padding: 28, borderRadius: 24,
        border: '1px solid var(--border, rgba(255,255,255,.14))',
        background: 'var(--panel, rgba(18,16,32,.88))',
        boxShadow: '0 24px 90px rgba(0,0,0,.35)', backdropFilter: 'blur(22px)',
      }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{ fontSize: 34, marginBottom: 8 }}>✧</div>
          <div style={{ letterSpacing: '.22em', fontSize: 12, opacity: .7 }}>AETHER AI</div>
          <h1 style={{ fontSize: 25, margin: '12px 0 6px' }}>{title}</h1>
          <p style={{ margin: 0, opacity: .68, fontSize: 13 }}>Secure sign-in · Your conversations stay private</p>
        </div>
        <form onSubmit={submit} style={{ display: 'grid', gap: 12 }}>
          <label style={{ display: 'grid', gap: 6, fontSize: 13 }}>
            Email address
            <input style={inputStyle} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </label>
          {mode !== 'reset' ? (
            <label style={{ display: 'grid', gap: 6, fontSize: 13 }}>
              Password
              <input style={inputStyle} type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" />
            </label>
          ) : null}
          {error ? <p role="alert" style={{ color: 'var(--danger, #ff7777)', fontSize: 13, margin: 0 }}>{error}</p> : null}
          {message ? <p role="status" style={{ color: 'var(--accent, #b5a1ff)', fontSize: 13, margin: 0 }}>{message}</p> : null}
          <button disabled={busy} type="submit" style={{
            ...inputStyle, cursor: busy ? 'wait' : 'pointer', fontWeight: 700,
            border: 0, background: 'linear-gradient(110deg, #7658e8, #b16ee8)',
            color: '#fff', opacity: busy ? .7 : 1,
          }}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : mode === 'reset' ? 'Send reset link' : 'Sign in'}</button>
        </form>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 14, flexWrap: 'wrap', marginTop: 18, fontSize: 13 }}>
          {mode !== 'signin' ? <button type="button" onClick={() => { setMode('signin'); setError(''); setMessage(''); }} style={linkStyle}>Sign in</button> : null}
          {mode !== 'signup' ? <button type="button" onClick={() => { setMode('signup'); setError(''); setMessage(''); }} style={linkStyle}>Create account</button> : null}
          {mode !== 'reset' ? <button type="button" onClick={() => { setMode('reset'); setError(''); setMessage(''); }} style={linkStyle}>Forgot password?</button> : null}
        </div>
      </section>
    </main>
  );
}

const linkStyle = {
  padding: 0, border: 0, background: 'transparent', color: 'var(--accent, #b5a1ff)',
  cursor: 'pointer', font: 'inherit',
};
