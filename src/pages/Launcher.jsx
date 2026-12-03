import { useCallback, useEffect, useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';

const modules = [
  { name: 'Chat', path: '#/chat', desc: 'AI conversations with streaming responses', icon: 'message' },
  { name: 'Agents', path: '#/agents', desc: 'Create and manage custom AI agents', icon: 'bot' },
  { name: 'Software Studio', path: '#/software-studio', desc: 'Code generation and editing', icon: 'code' },
  { name: 'Website Builder', path: '#/website-builder', desc: 'Build responsive websites', icon: 'globe' },
  { name: 'App Builder', path: '#/app-builder', desc: 'Prototype interactive applications', icon: 'layout' },
  { name: 'Projects', path: '#/projects', desc: 'Organize and manage projects', icon: 'folder' },
  { name: 'Business', path: '#/business', desc: 'Earnings ledger and business plans', icon: 'chart' },
  { name: 'Marketplace', path: '#/marketplace', desc: 'Plugins and integrations', icon: 'store' },
  { name: 'Themes', path: '#/themes', desc: 'Realms, palettes and launcher styles', icon: 'sparkles' },
  { name: 'Cyber Lab', path: '#/cyber-lab', desc: 'Security tools and analysis', icon: 'shield' },
  { name: 'Explore', path: '#/explore', desc: 'AI tools and utilities', icon: 'compass' },
];

export default function Launcher() {
  return (
    <div className="page launcher">
      <h1>AETHER AI Launcher</h1>
      <p>Premium launcher with AI core and module grid</p>
      <div className="grid">
        {modules.map(m => (
          <a key={m.name} href={m.path} className="card">
            <Icon name={m.icon} size={24} />
            <div>
              <strong>{m.name}</strong>
              <p>{m.desc}</p>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
