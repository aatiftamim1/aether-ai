// AETHER AI sidebar — chat-first. Every capability runs inside the chat;
// the sidebar only holds conversation history and saved artifacts.
//
//   AETHER AI
//   New Chat · Search Chats
//   (Recent conversations)
//   (Saved images / files)
//   Settings · Themes · Owner Admin (config only)

export const NAVIGATION = [
  { id: 'new-chat', label: 'New Chat', icon: 'plus', route: 'home', action: 'new-chat' },
  { id: 'search-chats', label: 'Search Chats', icon: 'search', route: 'search-chats' },
  { type: 'separator' },
  {
    type: 'group', label: 'CONFIG', children: [
      { id: 'themes', label: 'Themes', icon: 'palette', route: 'themes' },
      { id: 'settings', label: 'Settings', icon: 'settings', route: 'settings' },
      { id: 'owner-admin', label: 'Owner Admin', icon: 'crown', route: 'owner-admin' },
    ],
  },
];

export const PAGE_TITLES = {
  home: 'Home', 'search-chats': 'Search Chats',
  themes: 'Themes', settings: 'Settings', 'owner-admin': 'Owner Admin',
};

// Every navigable route (for mobile bottom-nav-free fallbacks / links)
export const ROUTES = Object.keys(PAGE_TITLES);

export const MODELS = ['Aether Pro', 'Aether Core', 'Aether Light', 'Aether Vision'];
