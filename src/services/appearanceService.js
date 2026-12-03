successfully downloaded text file (SHA: e31b00cc80b39c7be41e92bcbdb26ebc71c2b0a9)
// AETHER luxury-fantasy theme system. Real CSS variables; no framework.
export const DEFAULT_APPEARANCE = {
  theme: 'mystic-purple',
  launcher: 'classic-arcane-sidebar',
  accent: '',
  background: 'default',
  customBackground: '',
  glowIntensity: 55,
  animationIntensity: 45,
  animationSpeed: 1,
  realm: 'dark',
  presentation: 'luxury',
  particleType: 'theme',
  particleIntensity: 55,
  glassBlur: 20,
  frame: 'gold',
  fontPairing: 'cinzel-jakarta',
  density: 'comfortable',
  reducedMotion: false,
  favorites: ['mystic-purple', 'classic-arcane-sidebar'],
  customPresets: [],
  // Navigation & gestures (existing persistence extended)
  leftEdgeSwipe: true,
  rightEdgeSwipe: true,
  edgeWidth: 24,
  swipeSensitivity: 35,
  pushMode: false,
  hapticFeedback: true,
  soundFeedback: false,
  pushVsOverlay: 'overlay',
};

export const THEMES = [
  { id: 'dark-void', name: 'Dark Void', mode: 'dark', bg: '#050508', surface: '#0F0C1D', accent: '#D4AF37', secondary: '#FACC15', violet: '#7C3AED', text: '#F8FAFC', muted: '#94A3B8', glow: '#D4AF37', particle: 'gold' },
  { id: 'mystic-purple', name: 'Mystic Purple', mode: 'dark', bg: '#0C071A', surface: '#120E24', accent: '#D4AF37', secondary: '#9333EA', violet: '#9333EA', text: '#F8FAFC', muted: '#C4B5FD', glow: '#9333EA', particle: 'violet' },
  { id: 'shadow-realm', name: 'Shadow Realm', mode: 'dark', bg: '#07080C', surface: '#111827', accent: '#E2E8F0', secondary: '#94A3B8', violet: '#64748B', text: '#F8FAFC', muted: '#94A3B8', glow: '#E2E8F0', particle: 'silver' },
  { id: 'cosmic-galaxy', name: 'Cosmic Galaxy', mode: 'dark', bg: '#050716', surface: '#0B1224', accent: '#38BDF8', secondary: '#E879F9', violet: '#7C3AED', text: '#F8FAFC', muted: '#94A3B8', glow: '#38BDF8', particle: 'nebula' },
  { id: 'dark-sakura', name: 'Dark Sakura', mode: 'dark', bg: '#12060D', surface: '#1D1320', accent: '#FB7185', secondary: '#FACC15', violet: '#7C3AED', text: '#FFF7FB', muted: '#E8B4C4', glow: '#FB7185', particle: 'sakura' },
  { id: 'inferno', name: 'Inferno', mode: 'dark', bg: '#120504', surface: '#1F1012', accent: '#F97316', secondary: '#FACC15', violet: '#EF4444', text: '#FFF7F5', muted: '#FDBA74', glow: '#F97316', particle: 'ember' },
  { id: 'moonlight', name: 'Moonlight', mode: 'dark', bg: '#070D1A', surface: '#0F172A', accent: '#F1F5F9', secondary: '#93C5FD', violet: '#7C3AED', text: '#F8FAFC', muted: '#CBD5E1', glow: '#BFDBFE', particle: 'star' },
  { id: 'dragon-realm', name: 'Dragon Realm', mode: 'dark', bg: '#0D0705', surface: '#19130C', accent: '#FACC15', secondary: '#EF4444', violet: '#7C3AED', text: '#F8FAFC', muted: '#D6C9A8', glow: '#FACC15', particle: 'ember' },
  { id: 'crystal-abyss', name: 'Crystal Abyss', mode: 'dark', bg: '#040F14', surface: '#0A1C22', accent: '#2DD4BF', secondary: '#22D3EE', violet: '#0EA5E9', text: '#F8FAFC', muted: '#99D6E4', glow: '#2DD4BF', particle: 'crystal' },
  { id: 'eclipse', name: 'Eclipse', mode: 'dark', bg: '#060508', surface: '#111018', accent: '#F59E0B', secondary: '#FBBF24', violet: '#7C3AED', text: '#F8FAFC', muted: '#94A3B8', glow: '#F59E0B', particle: 'gold' },
  { id: 'celestial-dawn', name: 'Celestial Dawn', mode: 'light', bg: '#FAF7F2', surface: '#FFFFFF', accent: '#B45309', secondary: '#F59E0B', violet: '#D97706', text: '#0F172A', muted: '#64748B', glow: '#F59E0B', particle: 'gold' },
  { id: 'crystal-bloom', name: 'Crystal Bloom', mode: 'light', bg: '#F5F3FF', surface: '#FFFFFF', accent: '#7C3AED', secondary: '#A78BFA', violet: '#7C3AED', text: '#1E1B4B', muted: '#6B658A', glow: '#C4B5FD', particle: 'crystal' },
  { id: 'sakura-dream', name: 'Sakura Dream', mode: 'light', bg: '#FFF5F7', surface: '#FFFFFF', accent: '#E11D48', secondary: '#F472B6', violet: '#BE185D', text: '#4C1D2F', muted: '#8A6175', glow: '#F9A8D4', particle: 'sakura' },
  { id: 'angelic-sky', name: 'Angelic Sky', mode: 'light', bg: '#F0F9FF', surface: '#FFFFFF', accent: '#0284C7', secondary: '#FACC15', violet: '#7C3AED', text: '#0C4A6E', muted: '#52738A', glow: '#BAE6FD', particle: 'star' },
  { id: 'frozen-kingdom', name: 'Frozen Kingdom', mode: 'light', bg: '#F0FAFC', surface: '#FFFFFF', accent: '#0891B2', secondary: '#CBD5E1', violet: '#0EA5E9', text: '#0F172A', muted: '#64748B', glow: '#A5F3FC', particle: 'crystal' },
  { id: 'golden-fantasy', name: 'Golden Fantasy', mode: 'light', bg: '#FEFCE8', surface: '#FFFFFF', accent: '#CA8A04', secondary: '#FACC15', violet: '#B45309', text: '#451A03', muted: '#78654A', glow: '#FDE68A', particle: 'gold' },
  { id: 'enchanted-forest', name: 'Enchanted Forest', mode: 'light', bg: '#F2FAF5', surface: '#FFFFFF', accent: '#059669', secondary: '#FACC15', violet: '#047857', text: '#052E16', muted: '#4D6A58', glow: '#86EFAC', particle: 'fairy' },
  { id: 'aurora-light', name: 'Aurora Light', mode: 'light', bg: '#F2FBF9', surface: '#FFFFFF', accent: '#10B981', secondary: '#8B5CF6', violet: '#8B5CF6', text: '#134E4A', muted: '#4F766E', glow: '#A7F3D0', particle: 'aurora' },
  { id: 'fairy-garden', name: 'Fairy Garden', mode: 'light', bg: '#FDF4FF', surface: '#FFFFFF', accent: '#C026D3', secondary: '#FACC15', violet: '#C026D3', text: '#4A1D5C', muted: '#7A5A82', glow: '#F5D0FE', particle: 'fairy' },
  { id: 'moonlit-garden', name: 'Moonlit Garden', mode: 'light', bg: '#F1F5F9', surface: '#FFFFFF', accent: '#4F46E5', secondary: '#CBD5E1', violet: '#4F46E5', text: '#1E1B4B', muted: '#64748B', glow: '#C7D2FE', particle: 'star' },
];

export const LAUNCHERS = [
  { id: 'classic-arcane-sidebar', name: 'Classic Arcane Sidebar Layout', kind: 'classic' },
  { id: 'jarvis-edith-holographic-hud', name: 'JARVIS / EDITH Holographic HUD', kind: 'hud' },
  { id: 'bento-grid-dashboard', name: 'Bento Grid Dashboard Launcher', kind: 'bento' },
  { id: 'zen-sanctuary-orb', name: 'Zen Sanctuary Orb Layout', kind: 'zen' },
  { id: 'dual-pane-split-architect', name: 'Dual-Pane Split Architect Layout', kind: 'dual' },
  { id: 'open-grimoire-book', name: 'Open Grimoire Book Layout', kind: 'grimoire' },
  { id: 'cyberpunk-command-deck', name: 'Cyberpunk Command Deck Layout', kind: 'terminal' },
  { id: 'floating-macos-dock', name: 'Floating macOS Dock Layout', kind: 'dock' },
  { id: 'radial-wheel-launcher', name: 'Radial Wheel Launcher', kind: 'radial' },
  { id: 'kanban-board-launcher', name: 'Kanban Board Launcher', kind: 'kanban' },
  { id: 'voice-aura-stage', name: 'Voice & Aura Stage Launcher', kind: 'voice' },
  { id: 'triple-pane-studio', name: 'Triple-Pane Studio Layout', kind: 'split' },
  { id: 'mobile-thumb-arc', name: 'Mobile Thumb-Arc Layout', kind: 'thumb' },
  { id: 'constellation-node-map', name: 'Constellation Node Map Layout', kind: 'constellation' },
  { id: 'executive-command-center', name: 'Executive Command Center Layout', kind: 'executive' },
  { id: 'masonry-gallery-canvas', name: 'Masonry Gallery Canvas Layout', kind: 'creator' },
  { id: 'split-study-reference-desk', name: 'Split Study & Reference Desk Layout', kind: 'academy' },
  { id: 'tactical-cyber-war-room', name: 'Tactical Cyber War-Room Layout', kind: 'warroom' },
  { id: 'rpg-guild-quest', name: 'RPG Guild & Quest Layout', kind: 'guild' },
  { id: 'compact-pocket-window', name: 'Compact Pocket Window Layout', kind: 'pocket' },
];

export const REALMS = [
  { id: 'dark', name: 'Dark Fantasy', secondary: null, glow: null },
  { id: 'divine', name: 'Divine Fantasy', secondary: '#FFE9A8', glow: '#F6E7B0' },
  { id: 'cyber', name: 'Cyber Fantasy', secondary: '#22D3EE', glow: '#22D3EE' },
  { id: 'hybrid', name: 'Hybrid Universe', secondary: '#67E8F9', glow: '#FACC15' },
];

export const PALETTE_MODES = [
  { id: 'luxury-dark', name: 'Luxury Dark', tone: 'dark', presentation: 'luxury' },
  { id: 'luxury-light', name: 'Luxury Light', tone: 'light', presentation: 'luxury' },
  { id: 'color-dark', name: 'Color Dark', tone: 'dark', presentation: 'color' },
  { id: 'color-light', name: 'Color Light', tone: 'light', presentation: 'color' },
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
  const realm = REALMS.find((r) => r.id === a.realm) || REALMS[0];
  const secondary = realm.secondary || theme.secondary;
  const glowColor = realm.glow || theme.glow || (a.accent || theme.accent);
  const accent = a.accent || theme.accent;
  root.setAttribute('data-theme', theme.id);
  root.setAttribute('data-theme-art', theme.id);
  root.setAttribute('data-theme-mode', theme.mode);
  root.setAttribute('data-launcher', launcher.kind);
  root.setAttribute('data-realm', realm.id);
  root.setAttribute('data-presentation', a.presentation === 'color' ? 'color' : 'luxury');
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
  root.style.setProperty('--secondary-accent', secondary);
  root.style.setProperty('--ethereal-cyan', secondary);
  root.style.setProperty('--mystic-violet', theme.violet);
  root.style.setProperty('--orb-b', secondary);
  root.style.setProperty('--glow-color', glowColor);
  root.style.setProperty('--glow', `color-mix(in srgb, ${glowColor} 32%, transparent)`);
  root.style.setProperty('--glow-soft', `color-mix(in srgb, ${glowColor} 16%, transparent)`);
  root.setAttribute('data-particle', theme.particle || 'gold');
  root.style.setProperty('--glass-blur', `${a.glassBlur}px`);
  root.style.setProperty('--glow-intensity', String(a.glowIntensity / 100));
  root.style.setProperty('--animation-intensity', String(a.animationIntensity / 100));
  root.style.setProperty('--animation-speed', String(a.animationSpeed));
  root.style.setProperty('--particle-intensity', String((Number(a.particleIntensity) || 0) / 100));
  root.setAttribute('data-particle', a.particleType === 'theme' ? theme.particle : a.particleType);
  root.setAttribute('data-particle-intensity', String(a.particleIntensity));
  root.setAttribute('data-animation-speed', String(a.animationSpeed));
  root.style.colorScheme = theme.mode;
  return a;
}

export function persistAppearance(next) { const applied = applyAppearance(next); saveAppearance(applied); window.dispatchEvent(new CustomEvent('aether:appearance', { detail: applied })); return applied; }
