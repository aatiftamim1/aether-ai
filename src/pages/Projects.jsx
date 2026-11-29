import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { PageHeader, GlassCard } from '../components/GlassCard.jsx';
import {
  listProjects, createProject, updateProject, renameProject, setInstructions, setNotes,
  duplicateProject, deleteProject, addProjectFile, removeProjectFile,
} from '../services/projectService.js';
import { notify } from '../services/notify.js';

// Projects module (Project 2 §4). Local-first; Project 3 server persistence.
export default function Projects() {
  const [projects, setProjects] = useState(listProjects);
  const [openId, setOpenId] = useState(null);
  const refresh = () => setProjects(listProjects());
  const open = projects.find((p) => p.id === openId);

  function add() { createProject({ name: 'New Project' }); refresh(); notify('Project created', 'success'); }

  return (
    <div className="page page-transition">
      <PageHeader icon="folder" title="Projects" subtitle="Project instructions, files, conversations, notes, memory."
        note="Project 2 · local-first; Project 3 adds server persistence"
        action={<button className="btn btn-primary btn-sm" onClick={add}><Icon name="plus" size={15} /> New Project</button>} />

      {projects.length === 0 ? <GlassCard><p className="muted">Koi project nahi. (No fake data.)</p></GlassCard> : (
        <div className="grid" style={{ marginBottom: open ? 16 : 0 }}>
          {projects.map((p) => (
            <GlassCard key={p.id} clickable onClick={() => setOpenId(p.id)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <h3>{p.name}</h3><span className="badge">{(p.files || []).length} files</span>
              </div>
              <p className="card-desc">{p.instructions || 'No instructions yet.'}</p>
            </GlassCard>
          ))}
        </div>
      )}

      {open ? (
        <GlassCard>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h3>Edit project</h3>
            <button className="icon-btn" onClick={() => setOpenId(null)} aria-label="Close"><Icon name="x" size={16} /></button>
          </div>

          <div className="field"><label>Name</label>
            <input className="input" value={open.name} onChange={(e) => { renameProject(open.id, e.target.value); refresh(); }} /></div>
          <div className="field"><label>Project instructions</label>
            <textarea className="textarea" value={open.instructions} onChange={(e) => { setInstructions(open.id, e.target.value); refresh(); }} placeholder="How should Aether behave in this project?" /></div>
          <div className="field"><label>Notes</label>
            <textarea className="textarea" value={open.notes} onChange={(e) => { setNotes(open.id, e.target.value); refresh(); }} /></div>

          <div className="field"><label>Project files (local)</label>
            <input type="file" multiple onChange={async (e) => {
              const files = Array.from(e.target.files || []);
              for (const f of files) addProjectFile(open.id, { name: f.name, type: f.type, size: f.size });
              refresh(); notify(`${files.length} file(s) added`, 'success'); e.target.value = '';
            }} />
            <div className="chat-list" style={{ marginTop: 8 }}>
              {(open.files || []).map((f) => (
                <div key={f.id} className="chat-row" style={{ cursor: 'default' }}>
                  <Icon name="library" size={14} className="row-icon" /><span className="chat-title">{f.name}</span>
                  <button className="mini-btn" onClick={() => { removeProjectFile(open.id, f.id); refresh(); }} aria-label="Remove"><Icon name="trash" size={13} /></button>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
            <button className="btn btn-outline btn-sm" onClick={() => { duplicateProject(open.id); refresh(); notify('Project duplicated', 'success'); }}>Duplicate</button>
            <button className="btn btn-outline btn-sm" style={{ color: 'var(--danger)' }} onClick={() => { deleteProject(open.id); setOpenId(null); refresh(); notify('Project deleted', 'success'); }}>Delete</button>
          </div>
        </GlassCard>
      ) : null}
    </div>
  );
}
