import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { PageHeader, GlassCard } from '../components/GlassCard.jsx';
import { listLibrary, addLibraryItem, removeLibraryItem, searchLibrary, listFolders, readFileAsDataURL } from '../services/libraryService.js';
import { notify } from '../services/notify.js';

// Library module (Project 2 §9). Local-first uploads; Project 3 real storage.
export default function Library() {
  const [items, setItems] = useState(listLibrary);
  const [q, setQ] = useState('');
  const [folder, setFolder] = useState('All');
  const refresh = () => setItems(listLibrary());

  const shown = (q.trim() ? searchLibrary(q) : items).filter((i) => folder === 'All' || i.folder === folder);
  const folders = listFolders();

  async function onUpload(e) {
    const files = Array.from(e.target.files || []);
    for (const f of files) {
      const dataUrl = await readFileAsDataURL(f);
      addLibraryItem({ name: f.name, type: f.type, size: f.size, dataUrl, kind: f.type.startsWith('image/') ? 'image' : 'file', folder });
    }
    refresh(); notify(`${files.length} uploaded`, 'success'); e.target.value = '';
  }

  function download(it) {
    const a = document.createElement('a'); a.href = it.dataUrl; a.download = it.name; a.click();
  }

  return (
    <div className="page page-transition">
      <PageHeader icon="library" title="Library" subtitle="Files, images, prompts, exports, assets."
        note="Project 2 · local-first; Project 3 adds real storage"
        action={<label className="btn btn-primary btn-sm" style={{ cursor: 'pointer' }}><Icon name="upload" size={15} /> Upload<input type="file" multiple hidden onChange={onUpload} /></label>} />

      <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
        <input className="input" style={{ maxWidth: 260 }} placeholder="Search files…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input" style={{ maxWidth: 180 }} value={folder} onChange={(e) => setFolder(e.target.value)}>
          <option value="All">All folders</option>{folders.map((f) => <option key={f}>{f}</option>)}
        </select>
      </div>

      {shown.length === 0 ? <GlassCard><p className="muted">Koi file nahi. Upload karein. (No fake data.)</p></GlassCard> : (
        <div className="grid">
          {shown.map((it) => (
            <GlassCard key={it.id}>
              {it.kind === 'image' ? <img src={it.dataUrl} alt={it.name} style={{ width: '100%', height: 110, objectFit: 'cover', borderRadius: 10, marginBottom: 8 }} />
                : <div style={{ height: 110, display: 'grid', placeItems: 'center', border: '1px solid var(--border)', borderRadius: 10, marginBottom: 8 }}><Icon name="library" size={26} /></div>}
              <h3 style={{ fontSize: '.9rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.name}</h3>
              <p className="muted" style={{ fontSize: '.74rem' }}>{(it.size / 1024).toFixed(1)} KB · {it.folder}</p>
              <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                <button className="btn btn-outline btn-sm" onClick={() => download(it)}><Icon name="download" size={13} /> Download</button>
                <button className="btn btn-outline btn-sm" style={{ color: 'var(--danger)' }} onClick={() => { removeLibraryItem(it.id); refresh(); }}>Delete</button>
              </div>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}
