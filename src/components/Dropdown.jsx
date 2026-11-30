import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';

export default function Dropdown({
  trigger, children, align = 'right', className = '', triggerClass = 'dropdown-trigger', label, openSignal = 0,
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // Optional external trigger (used by the welcome-screen capability cards).
  useEffect(() => {
    if (openSignal > 0) setOpen(true);
  }, [openSignal]);

  useEffect(() => {
    function onDoc(e) { if (ref.current && !ref.current.contains(e.target)) setOpen(false); }
    function onEsc(e) { if (e.key === 'Escape') setOpen(false); }
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onEsc);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onEsc); };
  }, []);

  return (
    <div className={`dropdown ${className}`} ref={ref}>
      <button
        type="button" className={triggerClass} onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu" aria-expanded={open} aria-label={label}
      >
        {trigger}
      </button>
      {open ? (
        <div className={`dropdown-menu ${align === 'left' ? 'left' : ''}`} role="menu" onClick={() => setOpen(false)}>
          {typeof children === 'function' ? children(() => setOpen(false)) : children}
        </div>
      ) : null}
    </div>
  );
}

export function DropdownItem({ icon, children, active, onClick, danger, disabled = false, title }) {
  return (
    <button type="button" role="menuitem" className={`dropdown-item ${active ? 'active' : ''}`}
      style={danger ? { color: 'var(--danger)' } : undefined} onClick={onClick} disabled={disabled} title={title}>
      {icon ? <Icon name={icon} size={16} /> : null}
      {children}
    </button>
  );
}

export function DropdownSep() { return <div className="dropdown-sep" />; }
