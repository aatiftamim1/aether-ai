import { describe, expect, it } from 'vitest';
import { NAVIGATION, PAGE_TITLES } from './navigation.js';

describe('sidebar navigation', () => {
  it('maps every visible navigation destination to a registered page', () => {
    const items = NAVIGATION.flatMap((entry) =>
      entry.type === 'group' ? entry.children : entry.type ? [] : [entry]
    );

    for (const item of items) {
      if (item.action === 'new-chat') continue;
      expect(PAGE_TITLES[item.route], `Missing page title for sidebar item: ${item.label}`).toBeTruthy();
    }
  });

  it('keeps every sidebar route unique so each menu item has one destination', () => {
    const items = NAVIGATION.flatMap((entry) =>
      entry.type === 'group' ? entry.children : entry.type ? [] : [entry]
    ).filter((item) => !item.action);
    const routes = items.map((item) => item.route);
    expect(new Set(routes).size).toBe(routes.length);
  });
});
