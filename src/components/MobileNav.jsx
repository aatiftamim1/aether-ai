import { memo } from 'react';
import Icon from './Icon.jsx';

// thumb-first 5-tab dock for < 768px. Every tab navigates to a real route.
function MobileNav({ activeRoute, onNavigate, onNewChat }) {
  const tabs = [
    { id: 'home', label: 'Home', icon: 'home', route: 'home' },
    { id: 'explore', label: 'Explore', icon: 'compass', route: 'explore' },
    { id: 'new', label: 'New Chat', icon: 'plus', action: 'new-chat' },
    { id: 'saved', label: 'Saved', icon: 'bookmark', route: 'saved' },
    { id: 'profile', label: 'Profile', icon: 'user', route: 'settings' },
  ];

  return (
    <nav className="mobile-nav" aria-label="Primary mobile navigation">
      {tabs.map((tab) => {
        if (tab.action === 'new-chat') {
          return (
            <button key={tab.id} type="button" className="mobile-nav-new" aria-label={tab.label} title={tab.label} onClick={onNewChat}>
              <Icon name={tab.icon} size={22} />
            </button>
          );
        }
        const active = activeRoute === tab.route;
        return (
          <button
            key={tab.id}
            type="button"
            className={`mobile-nav-tab ${active ? 'active' : ''}`}
            aria-current={active ? 'page' : undefined}
            onClick={() => onNavigate({ route: tab.route })}
          >
            <Icon name={tab.icon} size={19} />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

export default memo(MobileNav);
