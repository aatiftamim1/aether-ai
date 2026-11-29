import { useEffect, useState } from 'react';
import Icon from './Icon.jsx';
import { onNotify } from '../services/notify.js';

// In-app toast notifications (Project 2 §12). No backend.
export default function Notifications() {
  const [list, setList] = useState([]);
  useEffect(() => {
    let active = true;
    const timers = new Set();
    const unsubscribe = onNotify((n) => {
      if (!active) return;
      setList((l) => [...l, n]);
      const timer = setTimeout(() => {
        if (active) setList((l) => l.filter((x) => x.id !== n.id));
      }, n.ttl || 3200);
      timers.add(timer);
    });
    return () => {
      active = false;
      unsubscribe();
      timers.forEach((timer) => clearTimeout(timer));
    };
  }, []);

  if (!list.length) return null;
  const color = { success: 'var(--accent)', error: 'var(--danger)', info: 'var(--text)' };
  return (
    <div style={{ position: 'fixed', bottom: 18, right: 18, zIndex: 100, display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 'min(360px, 90vw)' }}>
      {list.map((n) => (
        <div key={n.id} className="card glass" style={{ padding: '10px 14px', borderColor: 'var(--border-strong)', display: 'flex', alignItems: 'center', gap: 8, color: color[n.type] || color.info, boxShadow: 'var(--shadow), var(--glow-border)' }}>
          <Icon name={n.type === 'error' ? 'x' : 'check'} size={15} /> <span style={{ color: 'var(--text)', fontSize: '.85rem' }}>{n.message}</span>
        </div>
      ))}
    </div>
  );
}
