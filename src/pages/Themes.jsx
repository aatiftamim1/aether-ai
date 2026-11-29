import { useMemo, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { PageHeader } from '../components/GlassCard.jsx';
import { THEMES } from '../data/themes.js';
import { areAllDistinct } from '../lib/themeUtils.js';

const DEFAULT_CUSTOM = { accent: '#a855f7', accentStrong: '#8b5cf6', bg: '#070414', surface: '#140a2a', text: '#f3eefe', muted: '#b8a9d6' };

function ThemeCard({ t, active, onPick, onRemove }) {
  const [bg, side, accent, lav] = t.swatches || [];
  return (
    <div className={`theme-card ${active ? 'active' : ''}`}>
      <button style={{ all: 'unset', cursor: 'pointer', display: 'block', width: '100%' }} onClick={() => onPick(t.id)} aria-pressed={active}>
        <div className="theme-preview" style={{ background: `linear-gradient(160deg, ${bg}, ${side})` }}>
          <span className="tp-side" style={{ background: side, borderRight: `1px solid ${accent}` }} />
          <span className="tp-bar" style={{ background: `linear-gradient(90deg, ${accent}, ${lav})` }} />
          <span className="tp-orb" style={{ background: accent, boxShadow: `0 0 10px ${accent}` }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="theme-name">{t.name}</span>
          {active ? <Icon name="check" size={16} /> : null}
        </div>
        <div className="theme-mode">{t.mode === 'dark' ? 'Dark' : 'Light'}{t.custom ? ' · custom' : ''}</div>
        <div className="swatches">{(t.swatches || []).map((s, i) => <span key={i} className="swatch" style={{ background: s }} />)}</div>
      </button>
      {t.custom && onRemove ? (
        <button className="mini-btn" style={{ marginTop: 8 }} onClick={() => onRemove(t.id)} aria-label="Remove custom theme"><Icon name="trash" size={14} /> Remove</button>
      ) : null}
    </div>
  );
}

function ColorField({ label, value, onChange }) {
  return (
    <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, fontSize: '.82rem', color: 'var(--muted)' }}>
      {label}
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} style={{ width: 34, height: 28, padding: 0, border: '1px solid var(--border)', borderRadius: 6, background: 'none' }} />
        <code style={{ fontSize: '.74rem' }}>{value}</code>
      </span>
    </label>
  );
}

function CustomThemeEditor({ onAdd }) {
  const [name, setName] = useState('My Custom Theme');
  const [mode, setMode] = useState('dark');
  const [c, setC] = useState(DEFAULT_CUSTOM);
  const set = (k) => (v) => setC((s) => ({ ...s, [k]: v }));

  // light/dark sensible resets
  function pickMode(m) {
    setMode(m);
    setC(m === 'light'
      ? { accent: '#8b5cf6', accentStrong: '#7c3aed', bg: '#faf7ff', surface: '#ffffff', text: '#1e1433', muted: '#6b5b8a' }
      : { ...DEFAULT_CUSTOM });
  }

  function submit(e) {
    e.preventDefault();
    onAdd({
      id: 'custom-' + Date.now(),
      name: name.trim() || 'Custom Theme',
      mode, custom: true,
      swatches: [c.bg, c.surface, c.accent, c.muted],
      vars: {
        '--accent': c.accent, '--accent-strong': c.accentStrong,
        '--bg': c.bg, '--surface': c.surface, '--text': c.text, '--muted': c.muted,
      },
    });
  }

  return (
    <form onSubmit={submit} className="card glass" style={{ padding: 16, marginTop: 16 }}>
      <h3 style={{ marginBottom: 4 }}>Khud se customise karein</h3>
      <p className="muted" style={{ fontSize: '.8rem', marginBottom: 12 }}>Apna theme banayein, save karein, apply karein. Built-in 20 kabhi nahi badlenge.</p>

      <div className="field"><label>Theme name</label>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>

      <div className="segmented" style={{ marginBottom: 12 }}>
        <button type="button" className={mode === 'dark' ? 'active' : ''} onClick={() => pickMode('dark')}>Dark</button>
        <button type="button" className={mode === 'light' ? 'active' : ''} onClick={() => pickMode('light')}>Light</button>
      </div>

      <div style={{ display: 'grid', gap: 10, marginBottom: 12 }}>
        <ColorField label="Accent" value={c.accent} onChange={set('accent')} />
        <ColorField label="Accent strong" value={c.accentStrong} onChange={set('accentStrong')} />
        <ColorField label="Background" value={c.bg} onChange={set('bg')} />
        <ColorField label="Surface" value={c.surface} onChange={set('surface')} />
        <ColorField label="Text" value={c.text} onChange={set('text')} />
        <ColorField label="Muted text" value={c.muted} onChange={set('muted')} />
      </div>

      <button type="submit" className="btn btn-primary btn-sm"><Icon name="sparkles" size={14} /> Save & Apply custom theme</button>
    </form>
  );
}

export default function Themes({
  theme, onThemeChange, customThemes = [], onAddCustom, onRemoveCustom,
  randomEachTime = false, onRandomEachTimeChange, onShuffle, totalThemes,
}) {
  const dark = THEMES.filter((t) => t.mode === 'dark');
  const light = THEMES.filter((t) => t.mode === 'light');

  const distinct = useMemo(() => areAllDistinct([...THEMES, ...customThemes]), [customThemes]);
  const customMarked = customThemes.map((t) => ({ ...t, custom: true }));

  return (
    <div className="page page-transition">
      <PageHeader
        icon="palette" title="Themes"
        subtitle={`${THEMES.length} premium presets + khud custom. Har theme alag design; khud customise karein.`}
        note={`${THEMES.length} built-in${customMarked.length ? ` + ${customMarked.length} custom` : ''} · all distinct${distinct ? '' : ' (check!)'}`}
      />

      {/* har bar alag + shuffle + khud customise */}
      <div className="card glass" style={{ padding: 14, marginBottom: 18, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 10, fontSize: '.88rem' }}>
          <button type="button" className={`switch ${randomEachTime ? 'on' : ''}`} onClick={() => onRandomEachTimeChange?.(!randomEachTime)} aria-pressed={randomEachTime} />
          <span><b>Har bar alag design</b> <span className="muted">— har open/shuffle par random theme</span></span>
        </label>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onShuffle}><Icon name="refresh" size={14} /> Shuffle / Surprise me</button>
      </div>

      <h2 style={{ margin: '4px 0 14px' }}>Dark Themes <span className="badge">{dark.length}</span></h2>
      <div className="theme-grid" style={{ marginBottom: 28 }}>{dark.map((t) => <ThemeCard key={t.id} t={t} active={t.id === theme} onPick={onThemeChange} />)}</div>

      <h2 style={{ margin: '4px 0 14px' }}>Light Themes <span className="badge">{light.length}</span></h2>
      <div className="theme-grid" style={{ marginBottom: 28 }}>{light.map((t) => <ThemeCard key={t.id} t={t} active={t.id === theme} onPick={onThemeChange} />)}</div>

      <h2 style={{ margin: '4px 0 14px' }}>Your Custom Themes <span className="badge">{customMarked.length}</span></h2>
      {customMarked.length ? (
        <div className="theme-grid" style={{ marginBottom: 8 }}>
          {customMarked.map((t) => <ThemeCard key={t.id} t={t} active={t.id === theme} onPick={onThemeChange} onRemove={onRemoveCustom} />)}
        </div>
      ) : <p className="muted" style={{ marginBottom: 8 }}>Abhi koi custom theme nahi.</p>}

      <CustomThemeEditor onAdd={onAddCustom} />
    </div>
  );
}
