import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { PageHeader, GlassCard } from '../components/GlassCard.jsx';
import { EXPLORE_TOOLS, solveMath } from '../services/tools.js';
import { streamChat } from '../services/llm.js';
import { generateImage } from '../services/imageService.js';

// Explore — AI tools directory. Text tools use the authenticated chat Edge
// Function, image tool uses the authenticated image Edge Function, and the
// math tool runs locally with a safe parser (no eval).
function ToolPanel({ tool, onBack }) {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [image, setImage] = useState(null);
  const [busy, setBusy] = useState(false);

  async function run() {
    if (busy || (!input.trim() && tool.kind !== 'voice')) return;
    setBusy(true); setOutput(''); setImage(null);
    try {
      if (tool.kind === 'math') {
        const result = solveMath(input);
        setOutput(result.error ? `Error: ${result.error}` : `= ${result.result}`);
        return;
      }
      if (tool.kind === 'image') {
        const result = await generateImage({ prompt: input, aspectRatio: '1:1' });
        setImage(result);
        return;
      }
      if (tool.kind === 'voice') {
        setOutput('Voice input is available in the chat composer (microphone button). Speech-to-text uses your browser’s built-in recognition.');
        return;
      }
      await streamChat({ messages: [{ role: 'user', content: `${tool.name}: ${input}` }], onToken: (_chunk, full) => setOutput(full) });
    } catch (error) {
      setOutput(`[Error] ${error?.message || 'Request failed.'}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <GlassCard>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h3>{tool.name}</h3><button type="button" className="btn btn-outline btn-sm" onClick={onBack}>← Back</button>
      </div>
      <p className="muted" style={{ fontSize: '.85rem', marginBottom: 10 }}>{tool.desc}</p>
      {tool.note ? <p className="muted" style={{ fontSize: '.74rem', marginBottom: 10 }}>{tool.note}</p> : null}
      <div className="field">
        <textarea className="textarea" aria-label={`${tool.name} input`} value={input} onChange={(e) => setInput(e.target.value)} placeholder={tool.kind === 'math' ? 'e.g. (2 + 3) * 4' : tool.kind === 'voice' ? 'Optional: ask about voice input…' : 'Your input…'} />
      </div>
      <button type="button" className="btn btn-primary btn-sm" aria-busy={busy} onClick={run} disabled={busy || (!input.trim() && tool.kind !== 'voice')}>
        {busy ? 'Working…' : tool.kind === 'voice' ? 'Show guidance' : 'Run'}
      </button>
      {image?.imageDataUrl ? (
        <div style={{ marginTop: 12 }}>
          <img src={image.imageDataUrl} alt={input || `${tool.name} result`} style={{ display: 'block', width: '100%', maxHeight: 520, objectFit: 'contain', borderRadius: 12 }} />
          <p className="muted" style={{ fontSize: '.72rem', marginTop: 6 }}>{image.model}{typeof image.cost === 'number' ? ` · reported cost $${image.cost.toFixed(4)}` : ''}</p>
        </div>
      ) : null}
      {output ? <div className="card glass" role="status" aria-live="polite" style={{ padding: 12, marginTop: 12, whiteSpace: 'pre-wrap', fontSize: '.88rem' }}>{output}</div> : null}
    </GlassCard>
  );
}

export default function Explore() {
  const [open, setOpen] = useState(null);
  return (
    <div className="page page-transition">
      <PageHeader icon="compass" title="Explore" subtitle="AI tools directory — capabilities depend on configured backend services."
        note="Text/image tools require configured backend services · math runs locally · no fake outputs" />
      {open ? <ToolPanel tool={open} onBack={() => setOpen(null)} /> : (
        <div className="grid">
          {EXPLORE_TOOLS.map((t) => (
            <GlassCard key={t.id} clickable aria-label={`Open ${t.name}`} onClick={() => setOpen(t)}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <Icon name="sparkles" size={16} /><h3>{t.name}</h3>
              </div>
              <p className="card-desc">{t.desc}</p>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}
