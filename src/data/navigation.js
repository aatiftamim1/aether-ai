// AETHER AI sidebar — final structure. Every module lives here, never on Home.
//
//   AETHER AI
//   New Chat · Search Chats
//   MAIN      Home · Explore · AI Agents · Projects
//   STUDIO    Software Studio · Image Studio · Cyber Lab · Business & Earnings
//   PERSONAL  Library · History · Saved · Themes · Settings
//   Profile

export const NAVIGATION = [
  { id: 'new-chat', label: 'New Chat', icon: 'plus', route: 'home', action: 'new-chat' },
  { id: 'search-chats', label: 'Search Chats', icon: 'search', route: 'search-chats' },
  { type: 'separator' },
  {
    type: 'group', label: 'MAIN', children: [
      { id: 'home', label: 'Home', icon: 'home', route: 'home' },
      { id: 'explore', label: 'Explore', icon: 'compass', route: 'explore' },
      { id: 'agents', label: 'AI Agents', icon: 'bot', route: 'agents' },
      { id: 'projects', label: 'Projects', icon: 'folder', route: 'projects' },
    ],
  },
  {
    type: 'group', label: 'STUDIO', children: [
      { id: 'software-studio', label: 'Software Studio', icon: 'code', route: 'software-studio' },
      { id: 'image-studio', label: 'Image Studio', icon: 'image', route: 'image-studio' },
      { id: 'cyber-lab', label: 'Cyber Lab', icon: 'shield', route: 'cyber-lab' },
      { id: 'business', label: 'Business & Earnings', icon: 'chart', route: 'business' },
    ],
  },
  {
    type: 'group', label: 'PERSONAL', children: [
      { id: 'library', label: 'Library', icon: 'library', route: 'library' },
      { id: 'history', label: 'History', icon: 'history', route: 'history' },
      { id: 'saved', label: 'Saved', icon: 'bookmark', route: 'saved' },
      { id: 'themes', label: 'Themes', icon: 'palette', route: 'themes' },
      { id: 'settings', label: 'Settings', icon: 'settings', route: 'settings' },
    ],
  },
];

export const PAGE_TITLES = {
  home: 'Home', 'search-chats': 'Search Chats', explore: 'Explore', agents: 'AI Agents',
  projects: 'Projects', 'software-studio': 'Software Studio', 'image-studio': 'Image Studio',
  'cyber-lab': 'Cyber Lab', business: 'Business & Earnings', library: 'Library',
  history: 'History', saved: 'Saved', themes: 'Themes', settings: 'Settings',
};

// Every navigable route (for mobile bottom-nav-free fallbacks / links)
export const ROUTES = Object.keys(PAGE_TITLES);

export const MODELS = ['Aether Pro', 'Aether Core', 'Aether Light', 'Aether Vision'];

export const PINNED_CHATS = ['Product launch ideas', 'Fantasy worldbuilding', 'Q3 business plan'];
export const RECENT_CHATS = ['Design tokens review', 'Midnight palette', 'Mobile layout', 'Glow effects', 'Theme gallery'];
export const CHAT_FOLDERS = ['Work', 'Personal', 'Research', 'Inspiration'];
