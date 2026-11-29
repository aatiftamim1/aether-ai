// Theme helpers: randomness, distinctness, color math, custom-theme injection.

export function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

/** Ensure no two themes share the same palette signature. */
export function distinctSignature(t) {
  const s = (t.swatches || []).join('|').toLowerCase();
  const v = t.vars
    ? ['--bg', '--accent', '--surface', '--text'].map((k) => t.vars[k] || '').join('|').toLowerCase()
    : '';
  return `${(t.mode || '').toLowerCase()}::${s}::${v}`;
}

export function areAllDistinct(themes) {
  const seen = new Set();
  for (const t of themes) {
    const sig = distinctSignature(t);
    if (seen.has(sig)) return false;
    seen.add(sig);
  }
  return true;
}

/** hex (#rgb/#rrggbb) -> [r,g,b]; falls back to black. */
export function hexToRgb(hex) {
  let h = String(hex || '').trim().replace(/^#/, '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) return [0, 0, 0];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export function rgba(hex, alpha) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** CSS var block for a custom theme. */
export function customThemeCss(t) {
  const v = t.vars || {};
  const accent = v['--accent'] || '#a855f7';
  const accentStrong = v['--accent-strong'] || accent;
  const bg = v['--bg'] || (t.mode === 'light' ? '#faf7ff' : '#070414');
  const surface = v['--surface'] || (t.mode === 'light' ? '#ffffff' : '#140a2a');
  const text = v['--text'] || (t.mode === 'light' ? '#1e1433' : '#f3eefe');
  const muted = v['--muted'] || (t.mode === 'light' ? '#6b5b8a' : '#b8a9d6');
  const border = v['--border'] || rgba(accent, 0.28);
  const onAccent = readableOn(accent);
  const lines = [
    `--bg: ${bg}`, `--bg-grad-a: ${bg}`, `--bg-grad-b: ${surface}`, `--bg-grad-c: ${bg}`,
    `--surface: ${surface}`, `--surface-2: ${surface}`,
    `--glass: ${t.mode === 'light' ? 'rgba(255,255,255,.72)' : rgba(surface, 0.55)}`,
    `--glass-strong: ${t.mode === 'light' ? 'rgba(255,255,255,.9)' : rgba(surface, 0.8)}`,
    `--border: ${border}`, `--border-strong: ${rgba(accent, 0.5)}`,
    `--accent: ${accent}`, `--accent-strong: ${accentStrong}`,
    `--accent-soft: ${rgba(accent, 0.16)}`, `--lavender: ${v['--lavender'] || lighten(accent)}`,
    `--glow: ${rgba(accent, 0.45)}`, `--glow-soft: ${rgba(accent, 0.18)}`,
    `--text: ${text}`, `--muted: ${muted}`,
    `--sidebar-bg: ${rgba(bg, 0.8)}`, `--input-bg: ${t.mode === 'light' ? 'rgba(255,255,255,.8)' : rgba(surface, 0.6)}`,
    `--on-accent: ${onAccent}`,
    ...Object.entries(v)
      .filter(([k]) => k.startsWith('--') && !['--bg','--surface','--accent','--accent-strong','--text','--muted','--border'].includes(k))
      .map(([k, val]) => `${k}: ${val}`),
  ];
  return `[data-theme="${t.id}"] {\n  ${lines.join(';\n  ')};\n}`;
}

function readableOn(hex) {
  const [r, g, b] = hexToRgb(hex);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.6 ? '#111114' : '#ffffff';
}

function lighten(hex) {
  const [r, g, b] = hexToRgb(hex);
  const mix = (c) => Math.round(c + (255 - c) * 0.45);
  return `#${[mix(r), mix(g), mix(b)].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}
