import { describe, expect, it } from 'vitest';
import {
  PLUGIN_CATALOG, installPlugin, isInstalled, normalizePluginState, pluginStatus,
  requiredConfigMissing, setPluginEnabled, uninstallPlugin, updatePluginConfig,
} from './pluginService.js';

describe('plugin registry', () => {
  it('drops unknown plugins, duplicate ids and secret-looking config', () => {
    const state = normalizePluginState({
      installed: [
        { id: 'github', config: { owner: 'me', repo: 'repo', token: 'should-not-survive' } },
        { id: 'github', config: { owner: 'second' } },
        { id: 'does-not-exist' },
        null,
      ],
    });
    expect(state.installed).toHaveLength(1);
    expect(state.installed[0].config).toEqual({ owner: 'me', repo: 'repo' });
    expect(state.installed[0].enabled).toBe(true);
  });

  it('installs, toggles and uninstalls without mutating the input state', () => {
    const empty = normalizePluginState(null);
    const installed = installPlugin(empty, 'github');
    expect(empty.installed).toHaveLength(0);
    expect(isInstalled(installed, 'github')).toBe(true);
    expect(installPlugin(installed, 'github').installed).toHaveLength(1);

    const disabled = setPluginEnabled(installed, 'github', false);
    expect(disabled.installed[0].enabled).toBe(false);
    expect(installed.installed[0].enabled).toBe(true);
    expect(uninstallPlugin(disabled, 'github').installed).toHaveLength(0);
    expect(() => installPlugin(empty, 'nope')).toThrow(/Unknown plugin/);
  });

  it('stores only declared non-secret fields', () => {
    const state = installPlugin(normalizePluginState(null), 'openai-compatible');
    const configured = updatePluginConfig(state, 'openai-compatible', {
      baseUrl: '  https://api.example.com/v1  ',
      model: 'example-model',
      unknown: 'ignored',
    });
    const config = configured.installed[0].config;
    expect(config.baseUrl).toBe('https://api.example.com/v1');
    expect(config.model).toBe('example-model');
    expect(config.unknown).toBeUndefined();
    expect(() => updatePluginConfig(state, 'openai-compatible', { apiKey: 'x' })).toThrow(/Secrets are never stored/);
    expect(() => updatePluginConfig(normalizePluginState(null), 'github', {})).toThrow(/Install this plugin/);
  });

  it('reports configuration gaps and honest status labels', () => {
    const github = PLUGIN_CATALOG.find((plugin) => plugin.id === 'github');
    expect(requiredConfigMissing(github, {})).toEqual(['Repository owner', 'Repository name']);
    expect(requiredConfigMissing(github, { owner: 'me' })).toEqual(['Repository name']);

    const aether = PLUGIN_CATALOG.find((plugin) => plugin.id === 'aether-ai');
    expect(pluginStatus(aether, { signedIn: false, supabaseReady: true }).state).toBe('needs-signin');
    expect(pluginStatus(aether, { signedIn: true, supabaseReady: true }).state).toBe('connected');
    expect(pluginStatus(github, { installed: true, config: {} }).state).toBe('needs-config');
    expect(pluginStatus(github, { installed: true, config: { owner: 'me', repo: 'r' } }).state).toBe('needs-credential');
  });
});
