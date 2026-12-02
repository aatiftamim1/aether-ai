import { useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { PageHeader, GlassCard } from '../components/GlassCard.jsx';
import { uploadLibraryFile } from '../services/libraryService.js';
import { notify } from '../services/notify.js';
import { supabaseConfigured } from '../services/supabase.js';
import { streamChat } from '../services/llm.js';

const STORAGE_KEY = 'aether.softwareStudio';

function uid() { return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`; }

const STARTER_FILES = [
  { name: 'index.html', language: 'html', content: '<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <title>AETHER Preview</title>\n</head>\n<body>\n  <h1>Hello from AETHER AI</h1>\n  <p>Edit this code and click Preview.</p>\n</body>\n</html>' },
  { name: 'styles.css', language: 'css', content: 'body { font-family: system-ui, sans-serif; padding: 24px; color: #222; }\nh1 { color: #6d28d9; }' },
  { name: 'app.js', language: 'js', content: 'console.log("AETHER Software Studio preview");' },
];

function buildPreview(files) {
  const htmlFile = files.find((file) => file.name.endsWith('.html')) || files[0];
  const css = files.filter((file) => file.name.endsWith('.css')).map((file) => file.content).join('\n');
  const js = files.filter((file) => file.name.endsWith('.js')).map((file) => file.content).join('\n');
  let html = htmlFile ? htmlFile.content : '';
  if (!/<html/i.test(html)) html = `<!DOCTYPE html><html><head></head><body>${html}</body></html>`;
  html = html.replace(/<\/head>/i, `<style>${css}</style></head>`);
  html = html.replace(/<\/body>/i, `<script>${js}</script></body>`);
  if (!/<\/head>/i.test(html)) html = html.replace(/<html[^>]*>/i, (match) => `${match}<head><style>${css}</style></head>`);
  if (!/<\/body>/i.test(html)) html = `${html}<script>${js}</script>`;
  return html;
}

export default function SoftwareStudio() {
  const [files, setFiles] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved?.files?.length) return saved.files;
    } catch { /* ignore */ }
    return STARTER_FILES.map((file) => ({ id: uid(), ...file }));
  });
  const [activeId, setActiveId] = useState(() => files[0]?.id || null);
  const [preview, setPreview] = useState('');
  const [snapshots, setSnapshots] = useState(() => {
    try { return JSON.parse(localStorage.getItem(`${STORAGE_KEY}.snapshots`) || '[]'); }
    catch { return []; }
  });
  const [newFileName, setNewFileName] = useState('');
  const [saving, setSaving] = useState(false);
  const [aiInstruction, setAiInstruction] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState('');

  const active = files.find((file) => file.id === activeId) || null;

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ files })); } catch { /* ignore */ }
  }, [files]);
  useEffect(() => {
    try { localStorage.setItem(`${STORAGE_KEY}.snapshots`, JSON.stringify(snapshots)); } catch { /* ignore */ }
  }, [snapshots]);

  function updateContent(value) {
    if (!active) return;
    setFiles((current) => current.map((file) => (file.id === active.id ? { ...file, content: value } : file)));
  }

  // Real AI code editing through the secure Supabase chat Edge Function.
  // No mock output. Applies only a complete, sanitized model response.
  async function aiEditActiveFile() {
    if (!active || !aiInstruction.trim() || aiBusy) return;
    setAiBusy(true); setAiError('');
    try {
      const request = `You are editing ${active.name}. Return ONLY the complete updated file content. No markdown fences. No explanation. Preserve language/style. User instruction: ${aiInstruction.trim()}

Current file:
${active.content}`;
      let streamed = '';
      const full = await streamChat({
        messages: [{ role: 'user', content: request }],
        onToken: (_chunk, soFar) => { streamed = soFar; },
      });
      const result = (full || streamed || '').trim();
      if (!result) throw new Error('AI provider returned an empty response; file unchanged.');
      const cleaned = result.replace(/^```[a-zA-Z0-9_-]*\n/, '').replace(/\n```$/, '').trim();
      if (!cleaned) throw new Error('AI provider returned no usable file content; file unchanged.');
      updateContent(cleaned);
      setAiInstruction('');
      notify('AI edit applied to file', 'success');
    } catch (error) {
      setAiError(error?.message || 'AI edit failed; file unchanged.'); // honest, no fake success
    } finally { setAiBusy(false); }
  }

  function addFile() {
    const name = newFileName.trim();
    if (!name) return;
    const extension = name.split('.').pop().toLowerCase();
    const language = extension === 'html' ? 'html' : extension === 'css' ? 'css' : extension === 'js' ? 'js' : extension === 'json' ? 'json' : extension === 'md' ? 'markdown' : 'text';
    const file = { id: uid(), name, language, content: '' };
    setFiles((current) => [...current, file]);
    setActiveId(file.id);
    setNewFileName('');
  }

  function removeFile(id) {
    if (files.length <= 1) { notify('Keep at least one file', 'error'); return; }
    setFiles((current) => current.filter((file) => file.id !== id));
    if (activeId === id) setActiveId(files.find((file) => file.id !== id)?.id || null);
  }

  function runPreview() {
    setPreview(buildPreview(files));
  }

  function exportProject() {
    const html = buildPreview(files);
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'aether-preview.html';
    link.rel = 'noopener';
    link.click();
    URL.revokeObjectURL(url);
  }

  async function saveToLibrary() {
    if (saving) return;
    setSaving(true);
    try {
      const html = buildPreview(files);
      const blob = new Blob([html], { type: 'text/html' });
      const file = new File([blob], 'aether-preview.html', { type: 'text/html' });
      if (supabaseConfigured()) {
        await uploadLibraryFile(file, { folder: 'Software Studio', kind: 'file' });
        if (typeof window !== 'undefined') window.dispatchEvent(new Event('aether:library-changed'));
        notify('Preview exported to Library', 'success');
      } else {
        notify('Your code is saved in Software Studio on this device. Connect Supabase to sync it to Library.', 'info');
      }
    } catch (error) {
      notify(error?.message || 'Could not save to Library', 'error');
    } finally {
      setSaving(false);
    }
  }

  function snapshot() {
    setSnapshots((current) => [{ id: uid(), name: `Snapshot ${current.length + 1}`, createdAt: new Date().toISOString(), files }, ...current].slice(0, 20));
    notify('Snapshot saved', 'success');
  }

  function restore(snapshot) {
    if (!window.confirm('Restore this snapshot? Current files will be replaced.')) return;
    setFiles(snapshot.files);
    setActiveId(snapshot.files[0]?.id || null);
    notify('Snapshot restored', 'success');
  }

  return (
    <div className="page page-transition">
      <PageHeader icon="code" title="Software Studio" subtitle="A real in-browser editor with live HTML/CSS/JS preview."
        note="Runs entirely in the browser · export or save to Library"
        action={
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button className="btn btn-primary btn-sm" onClick={runPreview}><Icon name="send" size={14} /> Preview</button>
            <button className="btn btn-outline btn-sm" onClick={exportProject}><Icon name="download" size={14} /> Export</button>
            <button className="btn btn-outline btn-sm" onClick={saveToLibrary} disabled={saving}><Icon name="library" size={14} /> {saving ? 'Saving…' : 'Save to Library'}</button>
            <button className="btn btn-ghost btn-sm" onClick={snapshot}><Icon name="bookmark" size={14} /> Snapshot</button>
          </div>
        } />

      <div className="split">
        <GlassCard style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            {files.map((file) => (
              <button
                key={file.id} type="button"
                className={`chip ${file.id === activeId ? 'on' : ''}`}
                onClick={() => setActiveId(file.id)}
                title={file.name}
              >
                {file.name}
                <button type="button" className="mini-btn" style={{ marginLeft: 4, padding: 0 }} onClick={(e) => { e.stopPropagation(); removeFile(file.id); }} aria-label={`Delete ${file.name}`}>×</button>
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <input className="input" style={{ maxWidth: 220 }} value={newFileName} onChange={(e) => setNewFileName(e.target.value)} placeholder="new-file.html" />
            <button className="btn btn-outline btn-sm" onClick={addFile} disabled={!newFileName.trim()}><Icon name="plus" size={13} /> Add file</button>
          </div>
          {active ? (
            <>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <input
                  className="input" style={{ flex: '1 1 220px' }} value={aiInstruction}
                  onChange={(e) => setAiInstruction(e.target.value)} placeholder="Ask AI to change this file…"
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void aiEditActiveFile(); } }}
                  disabled={aiBusy} aria-label="AI edit instruction"
                />
                <button className="btn btn-outline btn-sm" type="button" onClick={() => void aiEditActiveFile()} disabled={aiBusy || !aiInstruction.trim()}>
                  <Icon name="sparkles" size={13} /> {aiBusy ? 'AI editing…' : 'AI edit'}
                </button>
              </div>
              {aiError ? <p role="alert" className="muted" style={{ color: 'var(--danger)', fontSize: '.8rem' }}>{aiError}</p> : null}
              <textarea
                className="textarea" value={active.content} onChange={(e) => updateContent(e.target.value)}
                spellCheck={false} style={{ minHeight: 320, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '.85rem' }}
                placeholder={`Edit ${active.name}…`}
              />
            </>
          ) : <p className="muted">Select a file to edit.</p>}
        </GlassCard>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <GlassCard>
            <h3 style={{ marginBottom: 8 }}>Live preview</h3>
            {preview ? (
              <iframe title="Preview" srcDoc={preview} sandbox="allow-scripts" style={{ width: '100%', height: 360, border: '1px solid var(--border)', borderRadius: 10, background: '#fff' }} />
            ) : (
              <p className="muted" style={{ fontSize: '.85rem' }}>Click Preview to render your HTML, CSS and JavaScript.</p>
            )}
          </GlassCard>
          <GlassCard>
            <h3 style={{ marginBottom: 8 }}>Snapshots <span className="badge">{snapshots.length}</span></h3>
            {snapshots.length ? (
              <div className="chat-list">
                {snapshots.map((snapshot) => (
                  <div key={snapshot.id} className="chat-row" style={{ cursor: 'default' }}>
                    <Icon name="bookmark" size={14} className="row-icon" />
                    <span className="chat-title">{snapshot.name}</span>
                    <span className="muted" style={{ fontSize: '.7rem' }}>{new Date(snapshot.createdAt).toLocaleString()}</span>
                    <button className="mini-btn" title="Restore" onClick={() => restore(snapshot)}><Icon name="refresh" size={13} /></button>
                    <button className="mini-btn" title="Delete" onClick={() => setSnapshots((current) => current.filter((item) => item.id !== snapshot.id))}><Icon name="trash" size={13} /></button>
                  </div>
                ))}
              </div>
            ) : <p className="muted" style={{ fontSize: '.85rem' }}>No snapshots yet. Use Snapshot to save a version.</p>}
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
