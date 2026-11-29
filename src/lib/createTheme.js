/**
 * createTheme — build an AETHER theme + its shadcn-compatible mapping.
 *
 * AETHER themes are CSS-variable presets on `[data-theme="id"]`.
 * There are EXACTLY 20 built-in presets (see data/themes.js + styles/themes.css);
 * this helper lets you author additional *user* themes at runtime without
 * changing the built-in 20 — but note the product requirement is "exactly 20"
 * presets in the Themes gallery, so custom themes are additive/local only.
 *
 * `toShadcnVars()` emits the shadcn CSS-variable names so the SAME AETHER
 * tokens can drive shadcn-style components after the shadcn + Tailwind
 * restructure (see docs/shadcn-setup.md + docs/themes.md). It does NOT mutate
 * anything; safe to call any time.
 *
 * IMPORTANT collision note: AETHER `--muted` is muted TEXT; shadcn `--muted`
 * is muted BACKGROUND (+ `--muted-foreground` = text). And shadcn `--accent`
 * is hover background, AETHER `--accent` is brand accent. The shadcn output
 * below maps names explicitly and reads AETHER `--text-muted` for muted text.
 * In the current (non-shadcn) app we keep AETHER `--muted`; in the shadcn
 * restructure, rename AETHER `--muted` -> `--text-muted`.
 */

export const AETHER_TOKENS = [
  '--bg', '--bg-grad-a', '--bg-grad-b', '--bg-grad-c',
  '--surface', '--surface-2', '--glass', '--glass-strong',
  '--border', '--border-strong', '--accent', '--accent-strong', '--accent-soft',
  '--lavender', '--glow', '--glow-soft', '--text', '--muted',
  '--sidebar-bg', '--input-bg', '--button-text', '--on-accent', '--danger',
];

export function createTheme({ id, name, mode = 'dark', swatches = [], vars = {} }) {
  if (!id || !name) throw new Error('createTheme: id and name are required');
  const css = `[data-theme="${id}"] {\n` +
    Object.entries(vars).map(([k, v]) => `  ${k.startsWith('--') ? k : '--' + k}: ${v};`).join('\n') +
    `\n}`;
  return { id, name, mode, swatches, vars, css };
}

/** Map AETHER vars -> shadcn CSS-variable names (string output, not applied). */
export function toShadcnVars(aether = {}) {
  // A(k, fallback): explicit value > CSS var(k) > explicit fallback.
  const A = (k, fallback) =>
    aether[k] != null ? aether[k] : (fallback != null ? fallback : `var(${k})`);
  // AETHER muted TEXT (--muted) vs shadcn muted BG (--muted): keep separate.
  const textMuted = aether['--text-muted'] ?? aether['--muted'] ?? 'var(--text-muted)';
  const mutedBg = aether['--muted-bg'] ?? A('--surface-2');
  return {
    '--background': A('--bg'),
    '--foreground': A('--text'),
    '--card': A('--surface'),
    '--card-foreground': A('--text'),
    '--popover': A('--glass-strong', A('--surface')),
    '--popover-foreground': A('--text'),
    '--primary': A('--accent'),
    '--primary-foreground': A('--on-accent', '#fff'),
    '--secondary': A('--surface-2'),
    '--secondary-foreground': A('--text'),
    '--muted': mutedBg,                              // shadcn muted BACKGROUND
    '--muted-foreground': textMuted,                 // shadcn muted TEXT
    '--accent': A('--accent-soft', A('--surface-2')), // shadcn hover bg (NOT brand)
    '--accent-foreground': A('--text'),
    '--destructive': A('--danger', '#ef4444'),
    '--destructive-foreground': '#fff',
    '--border': A('--border'),
    '--input': A('--border', A('--input-bg')),
    '--ring': A('--accent'),
    '--radius': '0.75rem',
    // sidebar
    '--sidebar': A('--sidebar-bg', A('--surface')),
    '--sidebar-foreground': A('--text'),
    '--sidebar-primary': A('--accent'),
    '--sidebar-primary-foreground': A('--on-accent', '#fff'),
    '--sidebar-accent': A('--accent-soft', A('--surface-2')),
    '--sidebar-accent-foreground': A('--text'),
    '--sidebar-border': A('--border'),
    '--sidebar-ring': A('--accent'),
  };
}
