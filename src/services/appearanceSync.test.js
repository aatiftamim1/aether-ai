import { describe, expect, it } from 'vitest';
import { shouldPullRemote } from './appearanceSync.js';

describe('appearance account sync', () => {
  it('pulls only a newer, valid cloud theme', () => {
    expect(shouldPullRemote({ updatedAt: 10 }, { theme: 'mystic-purple', updatedAt: 11 })).toBe(true);
    expect(shouldPullRemote({ updatedAt: 11 }, { theme: 'mystic-purple', updatedAt: 11 })).toBe(false);
    expect(shouldPullRemote({ updatedAt: 12 }, { theme: 'mystic-purple', updatedAt: 11 })).toBe(false);
  });

  it('rejects unknown themes and missing timestamps', () => {
    expect(shouldPullRemote({ updatedAt: 1 }, { theme: 'not-a-theme', updatedAt: 99 })).toBe(false);
    expect(shouldPullRemote({ updatedAt: 1 }, { theme: 'mystic-purple' })).toBe(false);
    expect(shouldPullRemote({ updatedAt: 1 }, null)).toBe(false);
  });
});
