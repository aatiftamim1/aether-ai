import { useEffect, useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { PageHeader, GlassCard } from '../components/GlassCard.jsx';
import {
  listProjects, createProject, updateProject,
  duplicateProject, deleteProject, addProjectFile, removeProjectFile, getProjectFileUrl,
} from '../services/projectService.js';
import { createConversation } from '../services/chatService.js';
import { supabaseConfigured } from '../services/supabase.js';
import { notify } from '../services/notify.js';

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [openId, setOpenId] = useState(() => { try { return new URLSearchParams((location.hash.split('?')[1] || '')).get('project'); } catch { return null; } });
  const [draft, setDraft] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const saveTimer = useRef(null);
  const saveSeq = useRef(0);

  async function refresh(selectId = openId) {
    const rows = await listProjects();
    setProjects(rows);
    if (selectId) {
      const next = rows.find((p) => p.id === selectId);
      if (next) setDraft((current) => (current?.id === selectId ? { ...current, files: next.files || [] } : current));
    }
    return rows;
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    listProjects()
      .then((rows) => { if (active) { setProjects(rows); setLoadError(''); } })
      .catch((e) => { if (active) setLoadError(e?.message || 'Unable to load projects.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; if (saveTimer.current) clearTimeout(saveTimer.current); };
  }, []);

  function openProject(project) {
    if (saveTimer.current) { clearTimeout(saveTimer.current); saveTimer.current = null; }
    setOpenId(project.id);
    setDraft({ id: project.id, name: project.name || '', instructions: project.instructions || '', notes: project.notes || '', files: project.files || [] });
    setLoadError('');
  }

  function closeProject() {
    if (saveTimer.current) { clearTimeout(saveTimer.current); saveTimer.current = null; }
    setOpenId(null);
    setDraft(null);
  }

  function scheduleSave(nextDraft) {
    if (!nextDraft?.id) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      const seq = ++saveSeq.current;
      setSaving(true);
      try {
        const saved = await updateProject(nextDraft.id, {
          name: nextDraft.name,
          instructions: nextDraft.instructions,
          notes: nextDraft.notes,
        });
        if (seq !== saveSeq.current) return;
        if (saved) {
          setProjects((current) => current.map((p) => (p.id === saved.id ? { ...p, ...saved, files: p.files || saved.files || [] } : p)));
        }
        setLoadError('');
      } catch (err) {
        if (seq !== saveSeq.current) return;
        setLoadError(err?.message || 'Unable to save project.');
      } finally {
        if (seq === saveSeq.current) setSaving(false);
      }
    }, 500);
  }

  function updateDraft(patch) {
    setDraft((current) => {
      if (!current) return current;
      const next = { ...current, ...patch };
      scheduleSave(next);
      return next;
    });
  }

  async function add() {
    try {
      const project = await createProject({ name: 'New Project' });
      await refresh();
      openProject(project);
      notify('Project created', 'success');
    } catch (e) { setLoadError(e?.message || 'Unable to create project.'); }
  }

  const open = draft && openId === draft.id ? draft : null;

  return (
    <div className="page page-transition">
      <PageHeader icon="folder" title="Projects" subtitle="Project instructions, files, conversations, notes, memory."
        note={supabaseConfigured() ? 'Cloud project files use reviewed Supabase storage when signed in' : 'Local demo mode · project metadata stored in this browser'}
        action={<button className="btn btn-primary btn-sm" onClick={add}><Icon name="plus" size={15} /> New Project</button>} />

      {loadError ? <p className="muted" role="status" aria-live="polite">{loadError}</p> : null}
      {loading ? <GlassCard><p className="muted">Loading projects…</p></GlassCard> : null}
      {!loading && projects.length === 0 ? <GlassCard><p className="muted">No projects yet. Create one when you need project-specific instructions or files.</p></GlassCard> : null}
      {!loading && projects.length > 0 ? (
        <div className="grid" style={{ marginBottom: open ? 16 : 0 }}>
          {projects.map((p) => (
            <GlassCard key={p.id} clickable onClick={() => openProject(p)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <h3>{p.name || 'Untitled Project'}</h3><span className="badge">{(p.files || []).length} files</span>
              </div>
              <p className="card-desc">{p.instructions || 'No instructions yet.'}</p>
            </GlassCard>
          ))}
        </div>
      ) : null}

      {open ? (
        <GlassCard>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8 }}>
            <div>
              <h3>Edit project</h3>
              <p className="muted" style={{ fontSize: '.74rem', marginTop: 2 }} aria-live="polite">{saving ? 'Saving…' : 'Changes save automatically.'}</p>
            </div>
            <button className="icon-btn" onClick={closeProject} aria-label="Close"><Icon name="x" size={16} /></button>
          </div>

          <div className="field"><label>Name</label>
            <input className="input" value={open.name} onChange={(e) => updateDraft({ name: e.target.value })} maxLength={120} /></div>
          <div className="field"><label>Project instructions</label>
            <textarea className="textarea" value={open.instructions} onChange={(e) => updateDraft({ instructions: e.target.value })} placeholder="How should Aether behave in this project?" /></div>
          <div className="field"><label>Notes</label>
            <textarea className="textarea" value={open.notes} onChange={(e) => updateDraft({ notes: e.target.value })} /></div>

          <div className="field"><label>Project files</label>
            <p className="muted" style={{ fontSize: '.74rem', marginBottom: 8 }}>
              {supabaseConfigured() ? 'Files upload to your private Supabase project storage when signed in.' : 'Local demo mode stores file metadata only; cloud file storage requires Supabase setup.'}
            </p>
            <input type="file" multiple disabled={uploading} onChange={async (e) => {
              const files = Array.from(e.target.files || []);
              if (!files.length) return;
              setUploading(true);
              try {
                for (const f of files) await addProjectFile(open.id, f);
                await refresh(open.id);
                notify(files.length + ' file(s) added', 'success');
              } catch (err) { setLoadError(err?.message || 'Unable to add project files.'); }
              finally { setUploading(false); e.target.value = ''; }
            }} />
            <div className="chat-list" style={{ marginTop: 8 }}>
              {(open.files || []).map((f) => (
                <div key={f.id} className="chat-row" style={{ cursor: 'default' }}>
                  <Icon name="library" size={14} className="row-icon" /><span className="chat-title">{f.name}</span>
                  {f.storagePath ? <button className="mini-btn" title="Download project file" onClick={async () => { try { const url = await getProjectFileUrl(open.id, f.id); if (!url) throw new Error('File URL is unavailable.'); const a = document.createElement('a'); a.href = url; a.download = f.name; a.rel = 'noopener'; a.click(); } catch (err) { notify(err?.message || 'Unable to download project file.', 'error'); } }}><Icon name="download" size={13} /></button> : null}
                  <button className="mini-btn" onClick={async () => {
                    if (!window.confirm(`Remove "${f.name}" from this project?`)) return;
                    try { await removeProjectFile(open.id, f.id); await refresh(open.id); } catch (err) { setLoadError(err?.message || 'Unable to remove project file.'); }
                  }} aria-label={`Remove ${f.name}`}><Icon name="trash" size={13} /></button>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
            <button className="btn btn-primary btn-sm" onClick={async () => {
              try {
                const conversation = await createConversation({ title: `${open.name || 'Project'} chat`, projectId: open.id });
                notify('Conversation created for this project', 'success');
                location.hash = `#/home?chat=${encodeURIComponent(conversation.id)}`;
              } catch (err) { setLoadError(err?.message || 'Unable to start a project chat.'); }
            }}>
              <Icon name="message" size={13} /> Chat about this project
            </button>
            <button className="btn btn-outline btn-sm" onClick={async () => { try { await duplicateProject(open.id); await refresh(); notify('Project duplicated', 'success'); } catch (err) { setLoadError(err?.message || 'Unable to duplicate project.'); } }}>Duplicate</button>
            <button className="btn btn-outline btn-sm" style={{ color: 'var(--danger)' }} onClick={async () => {
              if (!window.confirm(`Delete "${open.name || 'this project'}"? This cannot be undone.`)) return;
              try { await deleteProject(open.id); closeProject(); await refresh(null); notify('Project deleted', 'success'); } catch (err) { setLoadError(err?.message || 'Unable to delete project.'); }
            }}>Delete</button>
          </div>
        </GlassCard>
      ) : null}
    </div>
  );
}
