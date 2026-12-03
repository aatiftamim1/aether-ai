import { useCallback, useEffect, useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { deriveConversationTitle } from '../services/chatService.js';

const modules = [
  { name: 'Chat', path: '#/chat', desc: 'AI conversations', icon: 'message' },
  { name: 'Agents', path: '#/agents', desc: 'AI agents', icon: 'bot' },
  { name: 'Software Studio', path: '#/software-studio', desc: 'Code generation', icon: 'code' },
  { name: 'Website Builder', path: '#/website-builder', desc: 'Build websites', icon: 'globe' },
  { name: 'App Builder', path: '#/app-builder', desc: 'Prototype apps', icon: 'layout' },
  { name: 'Projects', path: '#/projects', desc: 'Manage projects', icon: 'folder' },
  { name: 'Business', path: '#/business', desc: 'Earnings and plans', icon: 'chart' },
  { name: 'Marketplace', path: '#/marketplace', desc: 'Plugins', icon: 'store' },
  { name: 'Themes', path: '#/themes', desc: 'Realms and palettes', icon: 'sparkles' },
  { name: 'Cyber Lab', path: '#/cyber-lab', desc: 'Security tools', icon: 'shield' },
  { name: 'Explore', path: '#/explore', desc: 'AI tools', icon: 'compass' },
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
