import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { GlassCard, PageHeader } from '../components/GlassCard.jsx';
import { THEMES, LAUNCHERS, loadAppearance, persistAppearance, DEFAULT_APPEARANCE } from '../services/appearanceService.js';
import { THEME_ARTWORK } from '../data/themeArtwork.js';

function Toggle({ label, on, onChange }) { return <label className="switch-row"><span>{label}</span><button type="button" className={`switch ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => onChange(!on)} /></label>; }

async function optimizeBackground(file) {
  if (!file || !file.type.startsWith('image/')) throw new Error('Choose an image file.');
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / bitmap.width, 1000 / bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Image optimization is not supported in this browser.');
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  const data = canvas.toDataURL('image/webp', 0.76);
  if (data.length > 1_100_000) throw new Error('This image is still too large after optimization. Try a smaller image.');
  return data;
}

export default function Themes() {
  const [a, setA] = useState(loadAppearance);
  const [query, setQuery] = useState('');
  const [modeFilter, setModeFilter] = useState('all');
  const [presetName, setPresetName] = useState('');
  const fileRef = useRef(null);

  useEffect(() => { const on = (e) => setA(e.detail || loadAppearance()); window.addEventListener('aether:appearance', on); return () => window.removeEventListener('aether:appearance', on); }, []);
  const update = (patch) => setA((cur) => persistAppearance({ ...cur, ...patch }));
  const theme = THEMES.find((t) => t.id === a.theme) || THEMES[1] || THEMES[0];
  const launcher = LAUNCHERS.find((l) => l.id === a.launcher) || LAUNCHERS[0];
  const filteredThemes = useMemo(() => THEMES.filter((t) => `${t.name} ${t.mode}`.toLowerCase().includes(query.toLowerCase()) && (modeFilter === 'all' || t.mode === modeFilter)), [query, modeFilter]);

  function toggleFavorite(kind, id) {
    const key = kind === 'theme' ? 'mystic-purple' : 'arcane-classic';
    const current = Array.isArray(a.favorites) ? a.favorites : [key];
    update({ favorites: current.includes(id) ? current.filter((x) => x !== id) : [...current, id] });
  }

  function savePreset() {
    const name = presetName.trim(); if (!name) return;
    const preset = { name, createdAt: new Date().toISOString(), appearance: { ...a } };
    update({ customPresets: [...(a.customPresets || []), preset] }); setPresetName('');
  }
  function exportPreset() {
    const blob = new Blob([JSON.stringify({ name: presetName || 'aether-preset', appearance: a }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = 'aether-preset.json'; link.click(); URL.revokeObjectURL(url);
  }
  function importPreset(file) {
    if (!file) return;
    file.text().then((text) => { const parsed = JSON.parse(text); if (parsed.appearance) update(parsed.appearance); }).catch(() => {});
  }

  return (
    <div className="page page-transition appearance-page">
      <PageHeader icon="sparkles" title="Themes & Launchers" subtitle="Luxury fantasy, real CSS variables, real workspace layouts." note="20 dark + 20 light themes • 20 launchers • live customizer" action={<button className="btn btn-outline btn-sm" onClick={() => persistAppearance(DEFAULT_APPEARANCE)}>Reset</button>} />

      <GlassCard className="appearance-grid" style={{ marginBottom: 14 }}>
        <div className="appearance-preview" data-preview-theme={a.theme} data-preview-launcher={launcher.kind}>
          <div className="preview-top"><span>AETHER AI</span><span>{theme.name}</span></div>
          <div className="preview-card"><strong>Mystic preview</strong><p>Preview of the active theme atmosphere and workspace frame.</p><button className="btn btn-primary btn-sm" type="button">Crystal action</button></div>
        </div>
        <div className="preview-info"><strong>{launcher.name}</strong><p>Active workspace: <code>{launcher.kind}</code>. Session state is preserved on switch.</p></div>
      </GlassCard>

      <section className="theme-gallery-section">
        <div className="theme-gallery-heading">
          <div><h3>Theme gallery</h3><p className="muted">Choose a palette with its own atmosphere and wallpaper.</p></div>
          <div className="theme-mode-filters" role="group" aria-label="Filter themes">
            {['all', 'light', 'dark'].map((mode) => <button key={mode} type="button" className={modeFilter === mode ? 'active' : ''} aria-pressed={modeFilter === mode} onClick={() => setModeFilter(mode)}>{mode === 'all' ? 'All' : mode === 'light' ? 'Light' : 'Dark'}</button>)}
          </div>
        </div>
        <div className="theme-gallery">
          {filteredThemes.map((t) => (
            <article key={t.id} className={`theme-card ${a.theme === t.id ? 'active' : ''}`} style={{ '--theme-bg': t.bg, '--theme-surface': t.surface, '--theme-accent': t.accent, '--theme-secondary': t.secondary }}>
              <button type="button" className="theme-apply-main" onClick={() => update({ theme: t.id, accent: '' })} aria-pressed={a.theme === t.id}>
                <span className="theme-art-preview" style={{ '--theme-art-image': THEME_ARTWORK[t.id] ? `url("${THEME_ARTWORK[t.id]}")` : 'none' }}>
                  <span className="theme-art-swatches"><i style={{ background: t.accent }} /><i style={{ background: t.secondary }} /><i style={{ background: t.violet }} /></span>
                  <span className="theme-art-label">{t.mode === 'dark' ? 'Dark atmosphere' : 'Light atmosphere'}</span>
                </span>
                <span className="theme-card-copy"><strong>{t.name}</strong><small>{t.mode === 'dark' ? 'Dark theme' : 'Light theme'}</small></span>
              </button>
              <span className="theme-actions"><button type="button" className="mini-btn" aria-label={`Favorite ${t.name}`} onClick={() => toggleFavorite('theme', t.id)}><Icon name="star" size={13} /></button><button type="button" className="btn btn-ghost btn-sm" onClick={() => update({ theme: t.id, accent: '' })}>Apply</button></span>
            </article>
          ))}
        </div>
      </section>

      <GlassCard style={{ marginBottom: 14 }}>
        <h3>Live customizer</h3>
        <div className="field"><label>Theme gallery search</label><input className="input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search themes…" /></div>
        <div className="form-grid-2">
          <label className="field">Custom accent <input type="color" className="input" value={a.accent || theme.accent} onChange={(e) => update({ accent: e.target.value })} /></label>
          <label className="field">Background atmosphere <select className="input" value={a.background} onChange={(e) => update({ background: e.target.value })}><option value="default">Theme artwork</option><option value="aurora">Aurora overlay</option><option value="starlight">Starlight overlay</option><option value="none">No artwork</option></select></label>
          <label className="field">Custom background artwork <input className="input" type="file" accept="image/*" onChange={async (e) => { const file = e.target.files?.[0]; if (!file) return; try { update({ customBackground: await optimizeBackground(file) }); } catch (error) { window.alert(error?.message || 'Could not load background image.'); } e.target.value = ''; }} /></label>
          <div className="form-actions"><button className="btn btn-outline btn-sm" type="button" disabled={!a.customBackground} onClick={() => update({ customBackground: '' })}>Reset custom background</button></div>
          <label className="field">Glow intensity <input type="range" min="0" max="100" value={a.glowIntensity} onChange={(e) => update({ glowIntensity: Number(e.target.value) })} /></label>
          <label className="field">Animation intensity <input type="range" min="0" max="100" value={a.animationIntensity} onChange={(e) => update({ animationIntensity: Number(e.target.value) })} /></label>
          <label className="field">Animation speed <input type="range" min="0.1" max="3" step="0.1" value={a.animationSpeed ?? 1} onChange={(e) => update({ animationSpeed: Number(e.target.value) })} /></label>
          <label className="field">Particle type <select className="input" value={a.particleType ?? 'theme'} onChange={(e) => update({ particleType: e.target.value })}><option value="theme">Theme default</option><option value="gold">Golden dust</option><option value="violet">Amethyst sparks</option><option value="silver">Silver mist</option><option value="nebula">Nebula</option><option value="sakura">Sakura petals</option><option value="ember">Embers</option><option value="star">Starlight</option><option value="crystal">Crystal rays</option><option value="fairy">Fireflies</option><option value="aurora">Aurora</option><option value="none">None</option></select></label>
          <label className="field">Particle intensity <input type="range" min="0" max="100" value={a.particleIntensity ?? 55} onChange={(e) => update({ particleIntensity: Number(e.target.value) })} /></label>
          <label className="field">Glass blur <input type="range" min="0" max="32" value={a.glassBlur} onChange={(e) => update({ glassBlur: Number(e.target.value) })} /></label>
          <label className="field">Corner / frame <select className="input" value={a.frame} onChange={(e) => update({ frame: e.target.value })}><option value="gold">Gold</option><option value="crystal">Crystal</option><option value="square">Square</option><option value="soft">Soft</option></select></label>
          <label className="field">Font pairing <select className="input" value={a.fontPairing} onChange={(e) => update({ fontPairing: e.target.value })}><option value="cinzel-jakarta">Cinzel + Jakarta</option><option value="cormorant-inter">Cormorant + Inter-style</option><option value="mono">JetBrains + Jakarta</option></select></label>
          <label className="field">UI density <select className="input" value={a.density} onChange={(e) => update({ density: e.target.value })}><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select></label>
        </div>
        <Toggle label="Reduced motion" on={a.reducedMotion} onChange={(v) => update({ reducedMotion: v })} />
        <div className="form-actions"><button className="btn btn-primary btn-sm" type="button" onClick={() => persistAppearance(a)}><Icon name="check" size={14} /> Apply</button></div>
      </GlassCard>

      <GlassCard style={{ marginBottom: 14 }}>
        <h3>Navigation & gestures</h3>
        <Toggle label="Left edge push-to-open sidebar" on={a.leftEdgeSwipe} onChange={(v) => update({ leftEdgeSwipe: v })} />
        <Toggle label="Right edge push-to-open panel" on={a.rightEdgeSwipe} onChange={(v) => update({ rightEdgeSwipe: v })} />
        <Toggle label="Push mode (vs overlay)" on={a.pushVsOverlay === 'push'} onChange={(v) => update({ pushVsOverlay: v ? 'push' : 'overlay', pushMode: v })} />
        <Toggle label="Haptic feedback where supported" on={a.hapticFeedback} onChange={(v) => update({ hapticFeedback: v })} />
        <Toggle label="Sound feedback where supported" on={a.soundFeedback} onChange={(v) => update({ soundFeedback: v })} />
        <label className="field">Edge trigger width <input type="range" min="8" max="80" value={a.edgeWidth} onChange={(e) => update({ edgeWidth: Number(e.target.value) })} /><span className="muted">{a.edgeWidth}px</span></label>
        <label className="field">Swipe sensitivity <input type="range" min="10" max="100" value={a.swipeSensitivity} onChange={(e) => update({ swipeSensitivity: Number(e.target.value) })} /><span className="muted">{a.swipeSensitivity}%</span></label>
      </GlassCard>

      <section className="theme-gallery-section">
        <div className="theme-gallery-heading">
          <div><h3>Theme gallery</h3><p className="muted">Choose a palette with its own atmosphere and wallpaper.</p></div>
          <div className="theme-mode-filters" role="group" aria-label="Filter themes">
            {['all', 'light', 'dark'].map((mode) => <button key={mode} type="button" className={modeFilter === mode ? 'active' : ''} aria-pressed={modeFilter === mode} onClick={() => setModeFilter(mode)}>{mode === 'all' ? 'All' : mode === 'light' ? 'Light' : 'Dark'}</button>)}
          </div>
        </div>
        <div className="theme-gallery">
          {filteredThemes.map((t) => (
            <article key={t.id} className={`theme-card ${a.theme === t.id ? 'active' : ''}`} style={{ '--theme-bg': t.bg, '--theme-surface': t.surface, '--theme-accent': t.accent, '--theme-secondary': t.secondary }}>
              <button type="button" className="theme-apply-main" onClick={() => update({ theme: t.id, accent: '' })} aria-pressed={a.theme === t.id}>
                <span className="theme-art-preview" style={{ '--theme-art-image': THEME_ARTWORK[t.id] ? `url("${THEME_ARTWORK[t.id]}")` : 'none' }}>
                  <span className="theme-art-swatches"><i style={{ background: t.accent }} /><i style={{ background: t.secondary }} /><i style={{ background: t.violet }} /></span>
                  <span className="theme-art-label">{t.mode === 'dark' ? 'Dark atmosphere' : 'Light atmosphere'}</span>
                </span>
                <span className="theme-card-copy"><strong>{t.name}</strong><small>{t.mode === 'dark' ? 'Dark theme' : 'Light theme'}</small></span>
              </button>
              <span className="theme-actions"><button type="button" className="mini-btn" aria-label={`Favorite ${t.name}`} onClick={() => toggleFavorite('theme', t.id)}><Icon name="star" size={13} /></button><button type="button" className="btn btn-ghost btn-sm" onClick={() => update({ theme: t.id, accent: '' })}>Apply</button></span>
            </article>
          ))}
        </div>
      </section>

      <section style={{ marginTop: 18 }}>
        <h3>20 workspace launchers</h3>
        <div className="launcher-gallery">
          {LAUNCHERS.map((l) => (
            <article key={l.id} className={`launcher-card ${a.launcher === l.id ? 'active' : ''}`}>
              <button type="button" className="launcher-apply-main" onClick={() => update({ launcher: l.id })} aria-pressed={a.launcher === l.id}>
                <strong>{l.name}</strong><small><code>{l.kind}</code></small>
                <span className="launcher-layout" aria-hidden="true"><i /><i /><i /></span>
              </button>
              <span className="launcher-actions"><button type="button" className="mini-btn" aria-label={`Favorite ${l.name}`} onClick={() => toggleFavorite('launcher', l.id)}><Icon name="star" size={13} /></button><button type="button" className="btn btn-ghost btn-sm" onClick={() => update({ launcher: l.id })}>Apply</button></span>
            </article>
          ))}
        </div>
      </section>

      <GlassCard style={{ marginTop: 18 }}>
        <h3>Custom presets</h3>
        <div className="form-actions"><input className="input" style={{ maxWidth: 240 }} value={presetName} onChange={(e) => setPresetName(e.target.value)} placeholder="Preset name" /><button className="btn btn-primary btn-sm" type="button" onClick={savePreset}>Save custom preset</button><button className="btn btn-outline btn-sm" type="button" onClick={exportPreset}>Export preset</button><button className="btn btn-outline btn-sm" type="button" onClick={() => fileRef.current?.click()}>Import</button><input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => importPreset(e.target.files?.[0])} /></div>
        <div className="theme-actions">{(a.customPresets || []).map((p) => <button key={p.createdAt + p.name} className="badge" type="button" onClick={() => update(p.appearance)}>{p.name}</button>)}</div>
      </GlassCard>
    </div>
  );
}
