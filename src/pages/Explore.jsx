import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { PageHeader, GlassCard } from '../components/GlassCard.jsx';
import { EXPLORE_TOOLS, solveMath } from '../services/tools.js';
import { streamChat } from '../services/llm.js';
import { backendConfigured } from '../services/backend.js';

// Explore — functional AI tools directory (Project 2 §2). Each tool opens its
// own interface. Local-first honest demo; real models in Project 3.
function ToolPanel({ tool, onBack }) {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true); setOutput('');
    if (tool.kind === 'math') {
      const r = solveMath(input); setOutput(r.error ? `Error: ${r.error}` : `= ${r.result}`); setBusy(false); return;
    }
    if (tool.kind === 'backend' || !input.trim()) {
      setOutput(tool.note || 'Enter input.');
      if (!input.trim()) { setBusy(false); return; }
    }
    // honest streaming; real model when Project 3 backend configured
    const messages = [{ role: 'user', content: `${tool.name}: ${input}` }];
    try {
      await streamChat({ messages, onToken: (_c, full) => setOutput(full) });
    } catch (e) { setOutput(`[Error] ${e?.message || e}`); }
    setBusy(false);
  }

  return (
    <GlassCard>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h3>{tool.name}</h3><button className="btn btn-outline btn-sm" onClick={onBack}>← Back</button>
      </div>
      <p className="muted" style={{ fontSize: '.85rem', marginBottom: 10 }}>{tool.desc}</p>
      <div className="field"><textarea className="textarea" value={input} onChange={(e) => setInput(e.target.value)} placeholder={tool.kind === 'math' ? 'e.g. (2 + 3) * 4' : 'Your input…'} /></div>
      <button className="btn btn-primary btn-sm" onClick={run} disabled={busy || (tool.kind === 'backend' && !backendConfigured())}>
        {busy ? 'Working…' : 'Run'}
      </button>
      {tool.kind === 'backend' && !backendConfigured() ? <span className="badge" style={{ marginLeft: 8 }}>needs Project 3</span> : null}
      {output ? <div className="card glass" style={{ padding: 12, marginTop: 12, whiteSpace: 'pre-wrap', fontSize: '.88rem' }}>{output}</div> : null}
    </GlassCard>
  );
}

export default function Explore() {
  const [open, setOpen] = useState(null);
  return (
    <div className="page page-transition">
      <PageHeader icon="compass" title="Explore" subtitle="AI tools directory — har tool ka own interface."
        note="Project 2 · local-first honest demo; real models in Project 3" />
      {open ? <ToolPanel tool={open} onBack={() => setOpen(null)} /> : (
        <div className="grid">
          {EXPLORE_TOOLS.map((t) => (
            <GlassCard key={t.id} clickable onClick={() => setOpen(t)}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <Icon name="sparkles" size={16} /><h3>{t.name}</h3>
              </div>
              <p className="card-desc">{t.desc}</p>
              {t.note ? <span className="badge" style={{ marginTop: 8 }}>{t.note}</span> : null}
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}
