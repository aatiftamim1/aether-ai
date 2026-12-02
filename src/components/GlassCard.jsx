import Icon from './Icon.jsx';

export function GlassCard({ children, className = '', clickable = false, onClick, ...rest }) {
  return (
    <div
      className={`card glass ${clickable ? 'clickable' : ''} ${className}`}
      onClick={onClick}
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : undefined}
      onKeyDown={clickable ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick?.(e); } } : undefined}
      {...rest}
    >
      {children}
    </div>
  );
}

export function PageHeader({ title, subtitle, icon, action, note }) {
  return (
    <header className="page-head">
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {icon ? <Icon name={icon} size={22} /> : null}
            {title}
          </h1>
          {subtitle ? <p className="page-sub">{subtitle}</p> : null}
          {note ? <span className="note-pill"><Icon name="sparkles" size={13} /> {note}</span> : null}
        </div>
        {action ? <div style={{ flexShrink: 0 }}>{action}</div> : null}
      </div>
    </header>
  );
}
