import { useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { PageHeader, GlassCard } from '../components/GlassCard.jsx';
import {
  listLibraryItems, addLibraryItem, removeLibraryItem, readFileAsDataURL,
  uploadLibraryFile, getLibraryFileUrl, deleteLibraryFile,
} from '../services/libraryService.js';
import { supabaseConfigured } from '../services/supabase.js';
import { notify } from '../services/notify.js';

export default function Library() {
  const [items, setItems] = useState([]);
  const [q, setQ] = useState('');
  const [folder, setFolder] = useState('All');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [newFolder, setNewFolder] = useState('');
  const [customFolders, setCustomFolders] = useState(() => {
    try { return JSON.parse(localStorage.getItem('aether.libraryFolders') || '[]'); } catch { return []; }
  });
  const [busyItemId, setBusyItemId] = useState('');

  async function refresh() {
    setLoading(true);
    setLoadError('');
    try {
      const rows = await listLibraryItems();
      const enriched = supabaseConfigured()
        ? await Promise.all(rows.map(async (item) => {
          if (item.type?.startsWith('image/') && item.storage_path) {
            try { return { ...item, previewUrl: await getLibraryFileUrl(item) }; }
            catch { return item; }
          }
          return item;
        }))
        : rows;
      setItems(enriched);
    } catch (error) {
      setLoadError(error?.message || 'Could not load Library.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { refresh(); }, []);

  const folders = ['General', ...customFolders, ...Array.from(new Set(items.map((item) => item.folder).filter(Boolean)))].filter((value, index, all) => all.indexOf(value) === index);

  function addFolder() {
    const name = newFolder.trim();
    if (!name || folders.includes(name)) { setNewFolder(''); return; }
    const next = [...customFolders, name];
    setCustomFolders(next);
    try { localStorage.setItem('aether.libraryFolders', JSON.stringify(next)); } catch { /* ignore */ }
    setFolder(name);
    setNewFolder('');
  }

  function removeFolder(name) {
    if (items.some((item) => item.folder === name)) { notify('Folder is not empty', 'error'); return; }
    const next = customFolders.filter((f) => f !== name);
    setCustomFolders(next);
    try { localStorage.setItem('aether.libraryFolders', JSON.stringify(next)); } catch { /* ignore */ }
    if (folder === name) setFolder('All');
  }
  const query = q.trim().toLowerCase();
  const shown = items.filter((item) =>
    (folder === 'All' || item.folder === folder) &&
    (!query || String(item.name || '').toLowerCase().includes(query) || String(item.folder || '').toLowerCase().includes(query))
  );

  async function onUpload(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const targetFolder = folder === 'All' ? 'General' : folder;
    let uploaded = 0;
    setBusyItemId('upload');
    try {
      for (const file of files) {
        if (supabaseConfigured()) {
          await uploadLibraryFile(file, { folder: targetFolder });
        } else {
          const dataUrl = await readFileAsDataURL(file);
          addLibraryItem({
            name: file.name, type: file.type, size: file.size, dataUrl,
            kind: file.type.startsWith('image/') ? 'image' : 'file', folder: targetFolder,
          });
        }
        uploaded += 1;
      }
      await refresh();
      if (uploaded) notify(`${uploaded} file(s) uploaded`, 'success');
    } catch (error) {
      await refresh();
      notify(error?.message || 'Upload failed', 'error');
    } finally {
      setBusyItemId('');
      e.target.value = '';
    }
  }

  async function download(item) {
    setBusyItemId(`download:${item.id}`);
    try {
      const url = await getLibraryFileUrl(item);
      if (!url) throw new Error('File URL is unavailable.');
      const a = document.createElement('a');
      a.href = url;
      a.download = item.name;
      a.rel = 'noopener';
      a.click();
    } catch (error) {
      notify(error?.message || 'Download failed', 'error');
    } finally {
      setBusyItemId('');
    }
  }

  async function remove(item) {
    if (!window.confirm(`Delete "${item.name}" from Library? This cannot be undone.`)) return;
    setBusyItemId(`delete:${item.id}`);
    try {
      if (supabaseConfigured()) await deleteLibraryFile(item.id);
      else removeLibraryItem(item.id);
      await refresh();
      notify('Library item deleted', 'success');
    } catch (error) {
      notify(error?.message || 'Delete failed', 'error');
    } finally {
      setBusyItemId('');
    }
  }

  return (
    <div className="page page-transition">
      <PageHeader icon="library" title="Library" subtitle="Files, images, prompts, exports, assets."
        note={supabaseConfigured() ? 'Private account storage · Supabase' : 'Local-only demo storage'}
        action={<label className={`btn btn-primary btn-sm${busyItemId === 'upload' ? ' disabled' : ''}`} style={{ cursor: busyItemId === 'upload' ? 'wait' : 'pointer', opacity: busyItemId === 'upload' ? 0.7 : 1 }} aria-busy={busyItemId === 'upload'}><Icon name="upload" size={15} /> {busyItemId === 'upload' ? 'Uploading…' : 'Upload'}<input type="file" multiple hidden disabled={busyItemId === 'upload'} onChange={onUpload} /></label>} />

      <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
        <input className="input" style={{ maxWidth: 260 }} placeholder="Search files…" aria-label="Search files" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input" style={{ maxWidth: 180 }} aria-label="Filter by folder" value={folder} onChange={(e) => setFolder(e.target.value)}>
          <option value="All">All folders</option>{folders.map((f) => <option key={f}>{f}</option>)}
        </select>
        <input className="input" style={{ maxWidth: 160 }} placeholder="New folder name" aria-label="New folder name" value={newFolder} onChange={(e) => setNewFolder(e.target.value)} />
        <button type="button" className="btn btn-outline btn-sm" onClick={addFolder} disabled={!newFolder.trim()}>Create folder</button>
        {folder !== 'All' && customFolders.includes(folder) ? (
          <button type="button" className="btn btn-outline btn-sm" style={{ color: 'var(--danger)' }} onClick={() => removeFolder(folder)}>Delete folder</button>
        ) : null}
      </div>

      <div aria-live="polite" className="sr-only">{loading ? 'Loading Library' : loadError ? loadError : ''}</div>
      {loadError ? <GlassCard><p className="muted" role="status">{loadError}</p><button type="button" className="btn btn-outline btn-sm" onClick={refresh}>Retry</button></GlassCard>
        : loading ? <GlassCard><p className="muted" role="status">Loading Library…</p></GlassCard>
          : shown.length === 0 ? <GlassCard><p className="muted">No files yet. Upload to get started.</p></GlassCard> : (
            <div className="grid">
              {shown.map((item) => (
                <GlassCard key={item.id}>
                  {item.kind === 'image' ? <img src={item.dataUrl || item.previewUrl} alt={item.name} style={{ width: '100%', height: 110, objectFit: 'cover', borderRadius: 10, marginBottom: 8 }} />
                    : <div style={{ height: 110, display: 'grid', placeItems: 'center', border: '1px solid var(--border)', borderRadius: 10, marginBottom: 8 }}><Icon name="library" size={26} /></div>}
                  <h3 style={{ fontSize: '.9rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</h3>
                  <p className="muted" style={{ fontSize: '.74rem' }}>{(Number(item.size || 0) / 1024).toFixed(1)} KB · {item.folder}</p>
                  <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                    <button type="button" className="btn btn-outline btn-sm" aria-label={`Download ${item.name}`} disabled={!!busyItemId} onClick={() => download(item)}><Icon name="download" size={13} /> {busyItemId === `download:${item.id}` ? 'Downloading…' : 'Download'}</button>
                    <button type="button" className="btn btn-outline btn-sm" aria-label={`Delete ${item.name}`} style={{ color: 'var(--danger)' }} disabled={!!busyItemId} onClick={() => remove(item)}>{busyItemId === `delete:${item.id}` ? 'Deleting…' : 'Delete'}</button>
                  </div>
                </GlassCard>
              ))}
            </div>
          )}
    </div>
  );
}
