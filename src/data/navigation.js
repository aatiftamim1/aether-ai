// AETHER AI navigation — organized groups; every item opens a real page.
// The chat itself stays the primary workspace.
//
//   New Chat · Search Chats
//   CORE / STUDIOS / COMMERCE / ARCHIVES / CONFIG

export const NAVIGATION = [
  { id: 'new-chat', label: 'New Chat', icon: 'plus', route: 'home', action: 'new-chat' },
  { id: 'search-chats', label: 'Search Chats', icon: 'search', route: 'search-chats' },
  { id: 'chat', label: 'Chat', icon: 'message', route: 'chat' },
  { type: 'separator' },
  {
    type: 'group', label: 'CORE', children: [
      { id: 'dashboard', label: 'Dashboard', icon: 'grid', route: 'dashboard' },
      { id: 'home', label: 'Home', icon: 'home', route: 'home' },
      { id: 'explore', label: 'Explore Tools', icon: 'compass', route: 'explore' },
      { id: 'agents', label: 'AI Agents', icon: 'bot', route: 'agents' },
      { id: 'projects', label: 'Projects', icon: 'folder', route: 'projects' },
    ],
  },
  {
    type: 'group', label: 'STUDIOS', children: [
      { id: 'software-studio', label: 'Software Studio', icon: 'code', route: 'software-studio' },
      { id: 'website-builder', label: 'Website Builder', icon: 'globe', route: 'website-builder' },
      { id: 'app-builder', label: 'App Builder', icon: 'layout', route: 'app-builder' },
      { id: 'backend-builder', label: 'Backend Builder', icon: 'database', route: 'backend-builder' },
      { id: 'image-studio', label: 'Image & Media', icon: 'image', route: 'image-studio' },
      { id: 'cyber-lab', label: 'Cyber Lab', icon: 'shield', route: 'cyber-lab' },
    ],
  },
  {
    type: 'group', label: 'COMMERCE', children: [
      { id: 'marketplace', label: 'Marketplace', icon: 'store', route: 'marketplace' },
      { id: 'business', label: 'Business & Earnings', icon: 'chart', route: 'business' },
      { id: 'library', label: 'Library', icon: 'library', route: 'library' },
      { id: 'saved', label: 'Saved', icon: 'bookmark', route: 'saved' },
    ],
  },
  {
    type: 'group', label: 'ARCHIVES', children: [
      { id: 'history', label: 'History', icon: 'history', route: 'history' },
    ],
  },
  {
    type: 'group', label: 'CONFIG', children: [
      { id: 'themes', label: 'Themes & Launchers', icon: 'sparkles', route: 'themes' },
      { id: 'skills', label: 'Skills', icon: 'sparkles', route: 'skills' },
      { id: 'settings', label: 'Settings', icon: 'settings', route: 'settings' },
      { id: 'launcher', label: 'Launcher', icon: 'sparks', route: 'launcher' },
      { id: 'owner-admin', label: 'Owner Admin', icon: 'crown', route: 'owner-admin' },
    ],
  },
];

export const PAGE_TITLES = {
  home: 'Home',
  dashboard: 'Dashboard',
  chat: 'Chat',
  'website-builder': 'Website Builder',
  'app-builder': 'App Builder',
  'backend-builder': 'Backend Builder',
  marketplace: 'Marketplace',
  'search-chats': 'Search Chats',
  explore: 'Explore Tools',
  agents: 'AI Agents',
  projects: 'Projects',
  'software-studio': 'Software Studio',
  'image-studio': 'Image & Media',
  'cyber-lab': 'Cyber Lab',
  business: 'Business & Earnings',
  library: 'Library',
  saved: 'Saved',
  history: 'History',
  skills: 'Skills',
  themes: 'Themes & Launchers',
  settings: 'Settings',
  'owner-admin': 'Owner Admin',
};

// Every navigable route (for mobile bottom nav and fallback links).
export const ROUTES = Object.keys(PAGE_TITLES);

export const MODELS = ['Aether Pro', 'Aether Core', 'Aether Light', 'Aether Vision'];
