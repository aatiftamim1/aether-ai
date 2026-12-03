
import { useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { listProjects } from '../services/projectService.js';
import { listConversations } from '../services/chatService.js';
import { listLibraryItems } from '../services/libraryService.js';

const ACTIONS = [
  { title: 'Software Studio', description: 'Write, edit and preview code', icon: 'code', route: 'software-studio' },
  { title: 'Website Builder', description: 'Create a responsive website', icon: 'globe', route: 'website-builder' },
  { title: 'App Builder', description: 'Prototype an interactive app', icon: 'layout', route: 'app-builder' },
  { title: 'Image Studio', description: 'Create and manage artwork', icon: 'image', route: 'image-studio' },
  { title: 'AI Agents', description: 'Choose or configure an agent', icon: 'bot', route: 'agents' },
  { title: 'Backend Builder', description: 'Design a schema proposal', icon: 'database', route: 'backend-builder' },
  { title: 'Cyber Lab', description: 'Open authorized security tools', icon: 'shield', route: 'cyber-lab' },
  { title: 'Marketplace', description: 'Install integrations and plugins', icon: 'store', route: 'marketplace' },
  { title: 'Projects', description: 'Organize files and work', icon: 'folder', route: 'projects' },
];

export default function Dashboard({ onStartChat }) {
  const [prompt, setPrompt] = useState('');
  const [data, setData] = useState({ projects: [], conversations: [], creations: [] });
  const [loading, setLoading] = useState(true);
  const [loadErrors, setLoadErrors] = useState([]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([listProjects(), listConversations(), listLibraryItems()]).then((results) => {
      if (!active) return;
      const errors = [];
      const projects = results[0].status === 'fulfilled' ? results[0].value : (errors.push('projects'), []);
      const conversations = results[1].status === 'fulfilled' ? results[1].value : (errors.push('conversations'), []);
      const creations = results[2].status === 'fulfilled' ? results[2].value : (errors.push('library'), []);
      setData({
        projects: [...projects].sort((a,b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0)).slice(0,4),
        conversations: [...conversations].filter((c) => !c.archived && !c.temporary).sort((a,b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0)).slice(0,5),
        creations: [...creations].slice(0,4),
      });
      setLoadErrors(errors);
      setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const submit = (event) => {
    event?.preventDefault?.();
    const value = prompt.trim();
    if (!value) return;
    onStartChat?.(value);
  };

  return (
    <div className="page page-transition dashboard">
      <section className="dashboard-hero">
        <div className="dashboard-hero-glow" aria-hidden="true" />
        <span className="dashboard-kicker"><Icon name="sparkles" size={14}/> AETHER INTELLIGENCE</span>
        <h1>What shall we <span>create</span> today?</h1>
        <p>Your AI workspace for ideas, projects and creation.</p>
        <form className="dashboard-prompt" onSubmit={submit}>
          <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={2} aria-label="Ask AETHER AI" placeholder="Ask anything or describe what you want to build…" onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(e); } }} />
          <div className="dashboard-prompt-actions">
            <span className="dashboard-prompt-hint"><Icon name="paperclip" size={14}/> Attachments available in Chat</span>
            <button className="btn btn-primary" type="submit" disabled={!prompt.trim()}><Icon name="arrow-up" size={16}/> Start Chat</button>
          </div>
        </form>
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section-head"><div><h2>Quick launch</h2><p>Open a workspace directly.</p></div></div>
        <div className="dashboard-actions">
          {ACTIONS.map((action) => <a key={action.route} className="dashboard-action card" href={`#/${action.route}`}>
            <span className="dashboard-action-icon"><Icon name={action.icon} size={19}/></span>
            <strong>{action.title}</strong><small>{action.description}</small><Icon className="dashboard-action-arrow" name="arrow-up-right" size={15}/>
          </a>)}
        </div>
      </section>

      <div className="dashboard-lower">
        <section className="dashboard-section dashboard-list-panel">
          <div className="dashboard-section-head"><div><h2>Recent projects</h2><p>Your actual saved projects.</p></div><a href="#/projects">View all</a></div>
          {loading ? <p className="dashboard-empty">Loading projects…</p> : data.projects.length ? data.projects.map((project) => <a className="dashboard-list-row" key={project.id} href={`#/projects?project=${encodeURIComponent(project.id)}`}><span className="dashboard-list-icon"><Icon name="folder" size={16}/></span><span><strong>{project.name}</strong><small>{(project.files || []).length} files</small></span><Icon name="chevron-right" size={15}/></a>) : <p className="dashboard-empty">No projects yet. Create one in Projects to see it here.</p>}
        </section>
        <section className="dashboard-section dashboard-list-panel">
          <div className="dashboard-section-head"><div><h2>Recent chats</h2><p>Continue a conversation.</p></div><a href="#/history">History</a></div>
          {loading ? <p className="dashboard-empty">Loading chats…</p> : data.conversations.length ? data.conversations.map((chat) => <a className="dashboard-list-row" key={chat.id} href={`#/chat?chat=${encodeURIComponent(chat.id)}`}><span className="dashboard-list-icon"><Icon name="message" size={16}/></span><span><strong>{chat.title || 'New Chat'}</strong><small>{chat.pinned ? 'Pinned' : 'Conversation'}</small></span><Icon name="chevron-right" size={15}/></a>) : <p className="dashboard-empty">No saved conversations yet.</p>}
        </section>
      </div>

      <section className="dashboard-section dashboard-list-panel">
        <div className="dashboard-section-head"><div><h2>Recent creations</h2><p>Files and images from your Library.</p></div><a href="#/library">Open Library</a></div>
        {loading ? <p className="dashboard-empty">Loading Library…</p> : data.creations.length ? <div className="dashboard-creations">{data.creations.map((item) => <a className="dashboard-creation" key={item.id} href="#/library"><span className="dashboard-list-icon"><Icon name={item.kind === 'image' ? 'image' : 'file'} size={16}/></span><strong>{item.name || 'Saved item'}</strong><small>{item.kind || item.type || 'Library item'}</small></a>)}</div> : <p className="dashboard-empty">No saved creations yet.</p>}
      </section>
      {loadErrors.length ? <p className="dashboard-data-note" role="status">Some recent data could not be loaded. Open the relevant section to retry.</p> : null}
    </div>
  );
}
