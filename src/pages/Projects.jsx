import { useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { PageHeader, GlassCard } from '../components/GlassCard.jsx';
import {
  listProjects, createProject, updateProject, renameProject, setInstructions, setNotes,
  duplicateProject, deleteProject, addProjectFile, removeProjectFile, getProjectFileUrl,
} from '../services/projectService.js';
import { createConversation } from '../services/chatService.js';
import { notify } from '../services/notify.js';

// Projects module (Project 2 §4). Local-first; Project 3 server persistence.
export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [openId, setOpenId] = useState(() => { try { return new URLSearchParams((location.hash.split('?')[1] || '')).get('project'); } catch { return null; } });
  const [loadError, setLoadError] = useState('');
  const refresh = async () => { const rows = await listProjects(); setProjects(rows); return rows; };
  const open = projects.find((p) => p.id === openId);
  useEffect(() => { refresh().catch((e) => setLoadError(e?.message || 'Unable to load projects.')); }, []);

  async function add() {
    try { await createProject({ name: 'New Project' }); await refresh(); notify('Project created', 'success'); }
    catch (e) { setLoadError(e?.message || 'Unable to create project.'); }
  }

  return (
    <div className="page page-transition">
      <PageHeader icon="folder" title="Projects" subtitle="Project instructions, files, conversations, notes, memory."
        note="Cloud project files require reviewed migration 0007 · local demo stores metadata only"
        action={<button className="btn btn-primary btn-sm" onClick={add}><Icon name="plus" size={15} /> New Project</button>} />

      {loadError ? <p className="muted">{loadError}</p> : null}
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
            <input className="input" value={open.name} onChange={(e) => { void renameProject(open.id, e.target.value).then(refresh).catch((err) => setLoadError(err?.message || 'Unable to rename project.')); }} /></div>
          <div className="field"><label>Project instructions</label>
            <textarea className="textarea" value={open.instructions} onChange={(e) => { void setInstructions(open.id, e.target.value).then(refresh).catch((err) => setLoadError(err?.message || 'Unable to save instructions.')); }} placeholder="How should Aether behave in this project?" /></div>
          <div className="field"><label>Notes</label>
            <textarea className="textarea" value={open.notes} onChange={(e) => { void setNotes(open.id, e.target.value).then(refresh).catch((err) => setLoadError(err?.message || 'Unable to save notes.')); }} /></div>

          <div className="field"><label>Project files (local)</label>
            <input type="file" multiple onChange={async (e) => {
              const files = Array.from(e.target.files || []);
              try { for (const f of files) await addProjectFile(open.id, f); await refresh(); notify(files.length + ' file(s) added', 'success'); } catch (err) { setLoadError(err?.message || 'Unable to add project files.'); } e.target.value = '';
            }} />
            <div className="chat-list" style={{ marginTop: 8 }}>
              {(open.files || []).map((f) => (
                <div key={f.id} className="chat-row" style={{ cursor: 'default' }}>
                  <Icon name="library" size={14} className="row-icon" /><span className="chat-title">{f.name}</span>
                  {f.storagePath ? <button className="mini-btn" title="Download project file" onClick={async () => { try { const url = await getProjectFileUrl(open.id, f.id); if (!url) throw new Error('File URL is unavailable.'); const a = document.createElement('a'); a.href = url; a.download = f.name; a.rel = 'noopener'; a.click(); } catch (err) { notify(err?.message || 'Unable to download project file.', 'error'); } }}><Icon name="download" size={13} /></button> : null}
                  <button className="mini-btn" onClick={async () => { try { await removeProjectFile(open.id, f.id); await refresh(); } catch (err) { setLoadError(err?.message || 'Unable to remove project file.'); } }} aria-label="Remove"><Icon name="trash" size={13} /></button>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
            <button className="btn btn-primary btn-sm" onClick={async () => {
              try {
                const conversation = await createConversation({ title: `${open.name} chat`, projectId: open.id });
                notify('Conversation created for this project', 'success');
                location.hash = `#/home?chat=${encodeURIComponent(conversation.id)}`;
              } catch (err) { setLoadError(err?.message || 'Unable to start a project chat.'); }
            }}>
              <Icon name="message" size={13} /> Chat about this project
            </button>
            <button className="btn btn-outline btn-sm" onClick={async () => { try { await duplicateProject(open.id); await refresh(); notify('Project duplicated', 'success'); } catch (err) { setLoadError(err?.message || 'Unable to duplicate project.'); } }}>Duplicate</button>
            <button className="btn btn-outline btn-sm" style={{ color: 'var(--danger)' }} onClick={async () => { try { await deleteProject(open.id); setOpenId(null); await refresh(); notify('Project deleted', 'success'); } catch (err) { setLoadError(err?.message || 'Unable to delete project.'); } }}>Delete</button>
          </div>
        </GlassCard>
      ) : null}
    </div>
  );
}
