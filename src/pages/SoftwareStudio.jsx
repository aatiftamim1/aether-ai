import { useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { PageHeader, GlassCard } from '../components/GlassCard.jsx';
import { uploadLibraryFile } from '../services/libraryService.js';
import { notify } from '../services/notify.js';
import { supabaseConfigured } from '../services/supabase.js';
import { streamChat } from '../services/llm.js';
import { parseGeneratedProject } from '../services/projectGenerator.js';
import { downloadZip } from '../services/zip.js';

const storageKey = (mode) => `aether.softwareStudio.${mode}`;
const WEBSITE_STARTER = [
  { name: 'index.html', language: 'html', content: '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>New Website</title></head><body><main><p>YOUR NEXT IDEA</p><h1>Build something remarkable.</h1><p>Replace this copy with your website content.</p><a href="#contact">Get started</a></main></body></html>' },
  { name: 'styles.css', language: 'css', content: 'body { margin:0; font:16px system-ui; background:#080716; color:#f8fafc; } main { min-height:100vh; display:grid; align-content:center; gap:1rem; padding:clamp(2rem,8vw,8rem); } h1 { max-width:12ch; font-size:clamp(3rem,9vw,7rem); line-height:.95; } a { color:#f0c76b; }' },
  { name: 'app.js', language: 'js', content: 'document.querySelector("a")?.addEventListener("click", (event) => { if (event.currentTarget.getAttribute("href") === "#contact") { event.preventDefault(); alert("Replace this with your real contact flow."); } });' },
];
const APP_STARTER = [
  { name: 'index.html', language: 'html', content: '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AETHER App</title></head><body><div id="app"><header><strong>AETHER APP</strong><button id="toggle">Toggle panel</button></header><section><h1>Your app workspace</h1><p>Start building your product interface here.</p><div class="panel" id="panel">Interactive panel</div></section></div></body></html>' },
  { name: 'styles.css', language: 'css', content: 'body { margin:0; font:16px system-ui; background:#090716; color:#f8fafc; } header { display:flex; justify-content:space-between; padding:1rem 2rem; border-bottom:1px solid #ffffff20; } section { padding:clamp(1rem,5vw,4rem); } .panel { padding:2rem; border:1px solid #ffffff30; border-radius:1.5rem; background:#ffffff0a; } button { min-height:44px; border-radius:999px; padding:0 1rem; }' },
  { name: 'app.js', language: 'js', content: 'const panel = document.querySelector("#panel"); document.querySelector("#toggle")?.addEventListener("click", () => { panel.hidden = !panel.hidden; });' },
];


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

export default function SoftwareStudio({ mode = 'software' }) {
  const config = mode === 'website' ? { title: 'Website Builder', subtitle: 'Build and preview a responsive website with the existing real editor.', starter: WEBSITE_STARTER } : mode === 'app' ? { title: 'App Builder', subtitle: 'Create and preview an interactive app interface in the browser.', starter: APP_STARTER } : { title: 'Software Studio', subtitle: 'A real in-browser editor with live HTML/CSS/JS preview.', starter: STARTER_FILES };
  const STORAGE_KEY = storageKey(mode);
  const [files, setFiles] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved?.files?.length) return saved.files;
    } catch { /* ignore */ }
    return config.starter.map((file) => ({ id: uid(), ...file }));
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
  const [projectPrompt, setProjectPrompt] = useState('');
  const [projectBusy, setProjectBusy] = useState(false);
  const [projectError, setProjectError] = useState('');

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

  // Whole-project generation. The response is validated as bounded JSON before
  // any current file is replaced; invalid output leaves the editor untouched.
  async function generateProject() {
    if (projectBusy || !projectPrompt.trim()) return;
    if (!window.confirm('Generate a new project and replace the current files? Export or snapshot first if you need them.')) return;
    setProjectBusy(true);
    setProjectError('');
    try {
      const kind = mode === 'website' ? 'responsive marketing website' : mode === 'app' ? 'interactive web application' : 'small software project';
      const request = 'Create a complete ' + kind + ' as a static, runnable project.\n\n'
        + 'Return ONLY a JSON object in this exact shape:\n'
        + '{"title":"...","files":[{"name":"index.html","content":"..."}]}\n\n'
        + 'Rules:\n'
        + '- Include index.html as the entry point.\n'
        + '- Use 2 to 8 files. Separate CSS and JavaScript when useful.\n'
        + '- No build tools, npm packages or external secrets.\n'
        + '- Use CSS, inline SVG or emoji for visuals; no placeholder images.\n'
        + '- Every file must be complete and directly runnable in a browser.\n'
        + '- Do not wrap the JSON in markdown or prose.\n\n'
        + 'User request:\n' + projectPrompt.trim();
      let streamed = '';
      const full = await streamChat({
        messages: [{ role: 'user', content: request }],
        onToken: (_chunk, soFar) => { streamed = soFar; },
      });
      const generatedProject = parseGeneratedProject(full || streamed);
      const generated = generatedProject.files.map((file) => ({ id: uid(), name: file.name, language: file.language, content: file.content }));
      setFiles(generated);
      setActiveId(generated[0]?.id || null);
      setPreview(buildPreview(generated));
      setProjectPrompt('');
      notify('Generated ' + generated.length + ' files for ' + generatedProject.title, 'success');
    } catch (error) {
      setProjectError(error?.message || 'Project generation failed; files unchanged.');
    } finally {
      setProjectBusy(false);
    }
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
      const canSyncToLibrary = supabaseConfigured();
      if (canSyncToLibrary) await uploadLibraryFile(file, { folder: 'Software Studio', kind: 'file' });
      if (canSyncToLibrary && typeof window !== 'undefined') window.dispatchEvent(new Event('aether:library-changed'));
      if (canSyncToLibrary) notify('Preview exported to Library', 'success');
      else notify('Preview saved in Software Studio; not synced to Library because Supabase is not configured.', 'info');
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
      <PageHeader icon="code" title={config.title} subtitle={config.subtitle}
        note="Runs entirely in the browser · export or save to Library"
        action={
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button className="btn btn-primary btn-sm" onClick={runPreview}><Icon name="send" size={14} /> Preview</button>
            <button className="btn btn-outline btn-sm" onClick={exportProject}><Icon name="download" size={14} /> Export HTML</button>
            <button className="btn btn-outline btn-sm" onClick={() => downloadZip(files, 'aether-project.zip')}><Icon name="download" size={14} /> Export files</button>
            <button className="btn btn-outline btn-sm" onClick={saveToLibrary} disabled={saving}><Icon name="library" size={14} /> {saving ? 'Saving…' : 'Save to Library'}</button>
            <button className="btn btn-ghost btn-sm" onClick={snapshot}><Icon name="bookmark" size={14} /> Snapshot</button>
          </div>
        } />

      <GlassCard style={{ marginBottom: 14 }}>
        <div className="dashboard-section-head">
          <div>
            <h3>Generate a complete project</h3>
            <p className="muted">Real AI output through the secure edge. Files are replaced only when valid project JSON is returned.</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
          <input
            className="input" style={{ flex: '1 1 280px' }} value={projectPrompt}
            onChange={(event) => setProjectPrompt(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void generateProject(); } }}
            placeholder="Describe the website or app to build…" disabled={projectBusy}
            aria-label="Project generation prompt"
          />
          <button className="btn btn-primary btn-sm" type="button" onClick={() => void generateProject()} disabled={projectBusy || !projectPrompt.trim()}>
            <Icon name="wand" size={14} /> {projectBusy ? 'Generating…' : 'Generate project'}
          </button>
        </div>
        {projectError ? <p role="alert" className="muted" style={{ color: 'var(--danger)', fontSize: '.8rem', marginTop: 8 }}>{projectError}</p> : null}
        <p className="muted" style={{ fontSize: '.72rem', marginTop: 6 }}>Asks for confirmation before replacing files. Snapshots and Export stay available.</p>
      </GlassCard>

      <div className="split">
        <GlassCard style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            {files.map((file) => (
              <span key={file.id} className={`chip ${file.id === activeId ? 'on' : ''}`}>
                <button type="button" style={{ background: 'transparent', border: 0, color: 'inherit', font: 'inherit', padding: 0 }} onClick={() => setActiveId(file.id)} title={file.name} aria-label={`Select ${file.name}`}>{file.name}</button>
                <button type="button" className="mini-btn" style={{ marginLeft: 4, padding: 0 }} onClick={() => removeFile(file.id)} aria-label={`Delete ${file.name}`}>×</button>
              </span>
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
