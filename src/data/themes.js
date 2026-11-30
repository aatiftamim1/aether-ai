// AETHER AI — exactly 20 theme presets.
// id must match the CSS `[data-theme="id"]` block in styles/themes.css.
// swatches are used only to render the preview in the theme gallery.

export const THEMES = [
  // ---- Dark Themes (1–10) ----
  { id: 'dark-void', name: 'Dark Void', mode: 'dark', swatches: ['#050507', '#0b0b12', '#8b5cf6', '#c4b5fd'] },
  { id: 'mystic-purple', name: 'Aether Mystic', mode: 'dark', swatches: ['#07060d', '#0f0c1d', '#d4af37', '#38bdf8'] },
  { id: 'shadow-realm', name: 'Shadow Realm', mode: 'dark', swatches: ['#000000', '#0a0a0d', '#7c3aed', '#a1a1aa'] },
  { id: 'cosmic-galaxy', name: 'Cosmic Galaxy', mode: 'dark', swatches: ['#04060f', '#0b1024', '#8b5cf6', '#38bdf8'] },
  { id: 'dark-sakura', name: 'Dark Sakura', mode: 'dark', swatches: ['#0a0510', '#1a0f1f', '#f472b6', '#c084fc'] },
  { id: 'inferno', name: 'Inferno', mode: 'dark', swatches: ['#0a0503', '#1a0d08', '#ef4444', '#f97316'] },
  { id: 'moonlight', name: 'Moonlight', mode: 'dark', swatches: ['#05070d', '#0d1424', '#c7d2fe', '#93c5fd'] },
  { id: 'dragon-realm', name: 'Dragon Realm', mode: 'dark', swatches: ['#080604', '#16100a', '#d4af37', '#f97316'] },
  { id: 'crystal-abyss', name: 'Crystal Abyss', mode: 'dark', swatches: ['#040a12', '#0a1a2a', '#22d3ee', '#a5f3fc'] },
  { id: 'eclipse', name: 'Eclipse', mode: 'dark', swatches: ['#070707', '#111114', '#a1a1aa', '#fbbf24'] },

  // ---- Light Themes (11–20) ----
  { id: 'celestial-dawn', name: 'Celestial Dawn', mode: 'light', swatches: ['#faf7ff', '#ffffff', '#8b5cf6', '#c4b5fd'] },
  { id: 'crystal-bloom', name: 'Crystal Bloom', mode: 'light', swatches: ['#fdf2ff', '#ffffff', '#a855f7', '#f0abfc'] },
  { id: 'sakura-dream', name: 'Sakura Dream', mode: 'light', swatches: ['#fff5f8', '#ffffff', '#ec4899', '#f9a8d4'] },
  { id: 'angelic-sky', name: 'Angelic Sky', mode: 'light', swatches: ['#f0f7ff', '#ffffff', '#3b82f6', '#bfdbfe'] },
  { id: 'frozen-kingdom', name: 'Frozen Kingdom', mode: 'light', swatches: ['#f0f9ff', '#ffffff', '#0ea5e9', '#bae6fd'] },
  { id: 'golden-fantasy', name: 'Golden Fantasy', mode: 'light', swatches: ['#fffbeb', '#ffffff', '#d4af37', '#fde68a'] },
  { id: 'enchanted-forest', name: 'Enchanted Forest', mode: 'light', swatches: ['#f0fdf4', '#ffffff', '#16a34a', '#bbf7d0'] },
  { id: 'aurora-light', name: 'Aurora Light', mode: 'light', swatches: ['#f0fdfa', '#ffffff', '#14b8a6', '#a78bfa'] },
  { id: 'fairy-garden', name: 'Fairy Garden', mode: 'light', swatches: ['#fdf4ff', '#ffffff', '#d946ef', '#bbf7d0'] },
  { id: 'moonlit-garden', name: 'Moonlit Garden', mode: 'light', swatches: ['#f5f7fb', '#ffffff', '#6366f1', '#c7d2fe'] },

  // ---- Extra (additive; NOT counted in the core exactly-20). Source note:
  // inspired by Dribbble "Ai Motion Visual (wip)" by Lalit theosm
  // https://dribbble.com/tags/ai-animation . Palette is an AETHER-style
  // approximation; original artwork not pulled (Dribbble not fetchable). ----
  { id: 'ai-motion-visual', name: 'Ai Motion Visual (wip)', mode: 'dark', swatches: ['#05070a', '#0c1020', '#8b5cf6', '#22d3ee'], source: 'Dribbble: Ai Motion Visual (wip) by Lalit theosm', inspired: true },
];

export const DEFAULT_THEME = 'mystic-purple';
