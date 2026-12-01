// AETHER luxury-fantasy theme system. Real CSS variables; no framework.
export const DEFAULT_APPEARANCE = {
  theme: 'mystic-purple',
  launcher: 'arcane-classic',
  accent: '',
  background: 'default',
  glowIntensity: 55,
  animationIntensity: 45,
  glassBlur: 20,
  frame: 'gold',
  fontPairing: 'cinzel-jakarta',
  density: 'comfortable',
  reducedMotion: false,
  favorites: ['mystic-purple', 'arcane-classic'],
  customPresets: [],
  // Navigation & gestures (existing persistence extended)
  leftEdgeSwipe: true,
  rightEdgeSwipe: true,
  edgeWidth: 24,
  swipeSensitivity: 35,
  pushMode: true,
  hapticFeedback: true,
  soundFeedback: false,
  pushVsOverlay: 'overlay',
};

export const THEMES = [
  { id: 'dark-void', name: 'Dark Void', mode: 'dark', bg: '#07060D', surface: '#0F0C1D', accent: '#D4AF37', secondary: '#38BDF8', violet: '#7C3AED', text: '#F8FAFC', muted: '#94A3B8' },
  { id: 'mystic-purple', name: 'Mystic Purple', mode: 'dark', bg: '#07060D', surface: '#120E24', accent: '#D4AF37', secondary: '#38BDF8', violet: '#7C3AED', text: '#F8FAFC', muted: '#94A3B8' },
  { id: 'shadow-realm', name: 'Shadow Realm', mode: 'dark', bg: '#06070C', surface: '#10121B', accent: '#C7A94A', secondary: '#7C3AED', violet: '#6D28D9', text: '#F8FAFC', muted: '#94A3B8' },
  { id: 'cosmic-galaxy', name: 'Cosmic Galaxy', mode: 'dark', bg: '#070A18', surface: '#11162A', accent: '#E2C36B', secondary: '#38BDF8', violet: '#7C3AED', text: '#F8FAFC', muted: '#94A3B8' },
  { id: 'dark-sakura', name: 'Dark Sakura', mode: 'dark', bg: '#100A12', surface: '#1D1320', accent: '#F3E5AB', secondary: '#F472B6', violet: '#7C3AED', text: '#FFF7FB', muted: '#C4A8B8' },
  { id: 'inferno', name: 'Inferno', mode: 'dark', bg: '#100809', surface: '#1F1012', accent: '#F3C36B', secondary: '#FB7185', violet: '#7C3AED', text: '#FFF7F5', muted: '#C7A59D' },
  { id: 'moonlight', name: 'Moonlight', mode: 'dark', bg: '#070A12', surface: '#101827', accent: '#E2C36B', secondary: '#BFDBFE', violet: '#7C3AED', text: '#F8FAFC', muted: '#94A3B8' },
  { id: 'dragon-realm', name: 'Dragon Realm', mode: 'dark', bg: '#0B0906', surface: '#19130C', accent: '#D4AF37', secondary: '#22C55E', violet: '#7C3AED', text: '#F8FAFC', muted: '#A69A7A' },
  { id: 'crystal-abyss', name: 'Crystal Abyss', mode: 'dark', bg: '#061014', surface: '#0D1C22', accent: '#F3E5AB', secondary: '#38BDF8', violet: '#7C3AED', text: '#F8FAFC', muted: '#8FB3C2' },
  { id: 'eclipse', name: 'Eclipse', mode: 'dark', bg: '#050507', surface: '#0E0E14', accent: '#F3E5AB', secondary: '#A78BFA', violet: '#7C3AED', text: '#F8FAFC', muted: '#94A3B8' },
  { id: 'celestial-dawn', name: 'Celestial Dawn', mode: 'light', bg: '#F8FAFC', surface: '#FFFFFF', accent: '#9A6B00', secondary: '#0284C7', violet: '#7C3AED', text: '#0F172A', muted: '#64748B' },
  { id: 'crystal-bloom', name: 'Crystal Bloom', mode: 'light', bg: '#F8FAFC', surface: '#FFFFFF', accent: '#7C3AED', secondary: '#0EA5E9', violet: '#7C3AED', text: '#0F172A', muted: '#64748B' },
  { id: 'sakura-dream', name: 'Sakura Dream', mode: 'light', bg: '#FFF7FB', surface: '#FFFFFF', accent: '#9D174D', secondary: '#F472B6', violet: '#7C3AED', text: '#3F1D32', muted: '#8A6175' },
  { id: 'angelic-sky', name: 'Angelic Sky', mode: 'light', bg: '#F0F9FF', surface: '#FFFFFF', accent: '#0369A1', secondary: '#7C3AED', violet: '#7C3AED', text: '#0C4A6E', muted: '#52738A' },
  { id: 'frozen-kingdom', name: 'Frozen Kingdom', mode: 'light', bg: '#F0F9FF', surface: '#FFFFFF', accent: '#0F766E', secondary: '#38BDF8', violet: '#7C3AED', text: '#0F172A', muted: '#64748B' },
  { id: 'golden-fantasy', name: 'Golden Fantasy', mode: 'light', bg: '#FFFBEB', surface: '#FFFFFF', accent: '#92400E', secondary: '#D97706', violet: '#7C3AED', text: '#451A03', muted: '#78654A' },
  { id: 'enchanted-forest', name: 'Enchanted Forest', mode: 'light', bg: '#F0FDF4', surface: '#FFFFFF', accent: '#166534', secondary: '#0F766E', violet: '#7C3AED', text: '#052E16', muted: '#4D6A58' },
  { id: 'aurora-light', name: 'Aurora Light', mode: 'light', bg: '#F5F3FF', surface: '#FFFFFF', accent: '#6D28D9', secondary: '#0D9488', violet: '#7C3AED', text: '#1E1B4B', muted: '#6B658A' },
  { id: 'fairy-garden', name: 'Fairy Garden', mode: 'light', bg: '#FDF4FF', surface: '#FFFFFF', accent: '#A21CAF', secondary: '#10B981', violet: '#7C3AED', text: '#4A1D5C', muted: '#7A5A82' },
  { id: 'moonlit-garden', name: 'Moonlit Garden', mode: 'light', bg: '#F8FAFC', surface: '#FFFFFF', accent: '#4F46E5', secondary: '#22C55E', violet: '#7C3AED', text: '#1E1B4B', muted: '#64748B' },
];

export const LAUNCHERS = [
  { id: 'arcane-classic', name: 'Arcane Classic', kind: 'classic' },
  { id: 'jarvis-edith-command-hud', name: 'JARVIS / EDITH Command HUD', kind: 'hud' },
  { id: 'bento-grid-os', name: 'Bento Grid OS', kind: 'bento' },
  { id: 'zen-minimalist-sanctuary', name: 'Zen Minimalist Sanctuary', kind: 'zen' },
  { id: 'dual-screen-architect', name: 'Dual-Screen Architect', kind: 'dual' },
  { id: 'grimoire-spellbook', name: 'Grimoire Spellbook', kind: 'grimoire' },
  { id: 'cyberpunk-terminal-hud', name: 'Cyberpunk Terminal HUD', kind: 'terminal' },
  { id: 'floating-dock-os', name: 'Floating Dock OS', kind: 'dock' },
  { id: 'radial-wheel-launcher', name: 'Radial Wheel Launcher', kind: 'radial' },
  { id: 'kanban-project-board', name: 'Kanban & Project Board', kind: 'kanban' },
  { id: 'voice-first-companion', name: 'Voice-First Companion', kind: 'voice' },
  { id: 'split-studio-multitasker', name: 'Split-Studio Multitasker', kind: 'split' },
  { id: 'mobile-thumb-arc-launcher', name: 'Mobile Thumb-Arc Launcher', kind: 'thumb' },
  { id: 'constellation-node-map', name: 'Constellation Node Map', kind: 'constellation' },
  { id: 'executive-ceo-dashboard', name: 'Executive CEO Dashboard', kind: 'executive' },
  { id: 'creator-gallery-canvas', name: 'Creator & Gallery Canvas', kind: 'creator' },
  { id: 'academy-study-desk', name: 'Academy & Study Desk', kind: 'academy' },
  { id: 'tactical-cyber-war-room', name: 'Tactical Cyber War-Room', kind: 'warroom' },
  { id: 'gaming-rpg-guild-interface', name: 'Gaming RPG Guild Interface', kind: 'guild' },
  { id: 'compact-pocket-widget-mode', name: 'Compact Pocket Widget Mode', kind: 'pocket' },
];

const KEY = 'aether.appearance';
export function loadAppearance() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    return { ...DEFAULT_APPEARANCE, ...(saved || {}), favorites: saved?.favorites || DEFAULT_APPEARANCE.favorites, customPresets: saved?.customPresets || [] };
  } catch { return { ...DEFAULT_APPEARANCE }; }
}
export function saveAppearance(next) { try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {} }

export function applyAppearance(state) {
  const a = { ...DEFAULT_APPEARANCE, ...(state || {}) };
  const root = document.documentElement;
  const theme = THEMES.find((t) => t.id === a.theme) || THEMES[1] || THEMES[0];
  const launcher = LAUNCHERS.find((l) => l.id === a.launcher) || LAUNCHERS[0];
  const accent = a.accent || theme.accent;
  root.setAttribute('data-theme', theme.id);
  root.setAttribute('data-theme-mode', theme.mode);
  root.setAttribute('data-launcher', launcher.kind);
  a.launcherKind = launcher.kind;
  a.pushMode = a.pushVsOverlay === 'push';
  root.setAttribute('data-density', a.density);
  root.setAttribute('data-frame', a.frame);
  root.setAttribute('data-background', a.background);
  root.setAttribute('data-font-pairing', a.fontPairing);
  root.setAttribute('data-reduced-motion', a.reducedMotion ? 'true' : 'false');
  root.style.setProperty('--void-obsidian', theme.bg);
  root.style.setProperty('--midnight-velvet', theme.surface);
  root.style.setProperty('--bg', theme.bg);
  root.style.setProperty('--surface', theme.surface);
  root.style.setProperty('--surface-2', theme.surface);
  root.style.setProperty('--text', theme.text);
  root.style.setProperty('--text-primary', theme.text);
  root.style.setProperty('--muted', theme.muted);
  root.style.setProperty('--text-secondary', theme.muted);
  root.style.setProperty('--accent', accent);
  root.style.setProperty('--accent-strong', accent);
  root.style.setProperty('--accent-soft', `color-mix(in srgb, ${accent} 18%, transparent)`);
  root.style.setProperty('--secondary-accent', theme.secondary);
  root.style.setProperty('--ethereal-cyan', theme.secondary);
  root.style.setProperty('--mystic-violet', theme.violet);
  root.style.setProperty('--glass-blur', `${a.glassBlur}px`);
  root.style.setProperty('--glow-intensity', String(a.glowIntensity / 100));
  root.style.setProperty('--animation-intensity', String(a.animationIntensity / 100));
  root.style.colorScheme = theme.mode;
  return a;
}

export function persistAppearance(next) { const applied = applyAppearance(next); saveAppearance(applied); window.dispatchEvent(new CustomEvent('aether:appearance', { detail: applied })); return applied; }
