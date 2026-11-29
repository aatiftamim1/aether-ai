import Icon from '../components/Icon.jsx';
import { PageHeader, GlassCard } from '../components/GlassCard.jsx';
import { STUDIO_TOOLS } from '../data/mockData.js';

// Visual structure only. No real code execution / no backend in Project 1.
export default function SoftwareStudio() {
  return (
    <div className="page page-transition">
      <PageHeader icon="code" title="Software Studio" subtitle="AI software builder — file explorer, editor, preview."
        note="Visual structure only · real builds in Project 2/3"
        action={<button className="btn btn-primary btn-sm" disabled title="Software project creation is not implemented in this build"><Icon name="sparkles" size={15} /> New Project</button>} />

      <div className="split">
        <GlassCard>
          <div className="editor">
            <div className="editor-bar">
              <span className="editor-dots"><i /><i /><i /></span> preview.html
            </div>
            <div className="editor-body">
              {`<section class="hero">\n  <h1>AETHER AI</h1>\n  <p>Luxury fantasy UI</p>\n</section>`}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
            <button className="btn btn-ghost btn-sm" disabled title="Export is not implemented in this build"><Icon name="download" size={14} /> Export</button>
            <button className="btn btn-outline btn-sm" disabled title="Version history is not implemented in this build">Version history</button>
            <button className="btn btn-primary btn-sm" disabled title="Live preview is not implemented in this build">Live preview</button>
          </div>
        </GlassCard>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <GlassCard>
            <h3 style={{ marginBottom: 8 }}>File explorer</h3>
            <div className="file-tree">
              <div>▾ src</div><div style={{ paddingLeft: 14 }}>App.jsx</div><div style={{ paddingLeft: 14 }}>styles.css</div>
              <div>▸ components</div><div>index.html</div><div>README.md</div>
            </div>
          </GlassCard>
          <GlassCard>
            <h3 style={{ marginBottom: 8 }}>Tools</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {STUDIO_TOOLS.map((t) => <span key={t} className="badge">{t}</span>)}
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
