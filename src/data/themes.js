// AETHER AI — exactly 20 luxury fantasy theme presets.
// id must match the CSS `[data-theme="id"]` block in styles/themes.css.
// swatches are used only to render the preview in the theme gallery.

export const THEMES = [
  // ---- Dark Themes (1–10) ----
  { id: 'dark-void', name: 'Dark Void', mode: 'dark', swatches: ['#07060d', '#0f0c1d', '#a78bfa', '#38bdf8'] },
  { id: 'mystic-purple', name: 'Aether Mystic', mode: 'dark', swatches: ['#07060d', '#0f0c1d', '#d4af37', '#38bdf8'] },
  { id: 'shadow-realm', name: 'Shadow Realm', mode: 'dark', swatches: ['#06060b', '#0f0c1d', '#8b5cf6', '#94a3b8'] },
  { id: 'cosmic-galaxy', name: 'Cosmic Galaxy', mode: 'dark', swatches: ['#07060d', '#0b1230', '#38bdf8', '#e9d5ff'] },
  { id: 'dark-sakura', name: 'Dark Sakura', mode: 'dark', swatches: ['#0d0714', '#1a0f1f', '#f472b6', '#c084fc'] },
  { id: 'inferno', name: 'Inferno', mode: 'dark', swatches: ['#0c0705', '#1a0d08', '#f59e0b', '#fca5a5'] },
  { id: 'moonlight', name: 'Moonlight', mode: 'dark', swatches: ['#070a12', '#0f1628', '#e2e8f0', '#93c5fd'] },
  { id: 'dragon-realm', name: 'Dragon Realm', mode: 'dark', swatches: ['#080604', '#16100a', '#d4af37', '#fde68a'] },
  { id: 'crystal-abyss', name: 'Crystal Abyss', mode: 'dark', swatches: ['#040a12', '#0a1a2a', '#22d3ee', '#a5f3fc'] },
  { id: 'eclipse', name: 'Eclipse', mode: 'dark', swatches: ['#070707', '#111114', '#fbbf24', '#a1a1aa'] },

  // ---- Light Themes (11–20) ----
  { id: 'celestial-dawn', name: 'Celestial Dawn', mode: 'light', swatches: ['#f7f4ec', '#ffffff', '#a16207', '#c4b5fd'] },
  { id: 'crystal-bloom', name: 'Crystal Bloom', mode: 'light', swatches: ['#fdf2fa', '#ffffff', '#c026d3', '#f0abfc'] },
  { id: 'sakura-dream', name: 'Sakura Dream', mode: 'light', swatches: ['#fff5f8', '#ffffff', '#db2777', '#f9a8d4'] },
  { id: 'angelic-sky', name: 'Angelic Sky', mode: 'light', swatches: ['#f0f7ff', '#ffffff', '#2563eb', '#bfdbfe'] },
  { id: 'frozen-kingdom', name: 'Frozen Kingdom', mode: 'light', swatches: ['#f0f9ff', '#ffffff', '#0284c7', '#bae6fd'] },
  { id: 'golden-fantasy', name: 'Golden Fantasy', mode: 'light', swatches: ['#fffbeb', '#ffffff', '#b8860b', '#fde68a'] },
  { id: 'enchanted-forest', name: 'Enchanted Forest', mode: 'light', swatches: ['#f0fdf4', '#ffffff', '#15803d', '#bbf7d0'] },
  { id: 'aurora-light', name: 'Aurora Light', mode: 'light', swatches: ['#f0fdfa', '#ffffff', '#0f766e', '#5eead4'] },
  { id: 'fairy-garden', name: 'Fairy Garden', mode: 'light', swatches: ['#fdf4ff', '#ffffff', '#a21caf', '#f0abfc'] },
  { id: 'moonlit-garden', name: 'Moonlit Garden', mode: 'light', swatches: ['#f5f7fb', '#ffffff', '#4f46e5', '#c7d2fe'] },

  // ---- Extra (additive; NOT counted in the core exactly-20). Source note:
  // inspired by Dribbble "Ai Motion Visual (wip)" by Lalit theosm
  // https://dribbble.com/tags/ai-animation . Palette is an AETHER-style
  // approximation; original artwork not pulled (Dribbble not fetchable). ----
  { id: 'ai-motion-visual', name: 'Ai Motion Visual (wip)', mode: 'dark', swatches: ['#05070a', '#0c1020', '#22d3ee', '#d946ef'], source: 'Dribbble: Ai Motion Visual (wip) by Lalit theosm', inspired: true },
];

export const DEFAULT_THEME = 'mystic-purple';
