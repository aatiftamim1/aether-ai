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
    if (busy || !input.trim()) return;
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
        <h3>{tool.name}</h3><button className="btn btn-outline btn-sm" onClick={onBack}>← Back</button>
      </div>
      <p className="muted" style={{ fontSize: '.85rem', marginBottom: 10 }}>{tool.desc}</p>
      <div className="field">
        <textarea className="textarea" value={input} onChange={(e) => setInput(e.target.value)} placeholder={tool.kind === 'math' ? 'e.g. (2 + 3) * 4' : 'Your input…'} />
      </div>
      <button className="btn btn-primary btn-sm" onClick={run} disabled={busy || !input.trim()}>
        {busy ? 'Working…' : 'Run'}
      </button>
      {image?.imageDataUrl ? (
        <div style={{ marginTop: 12 }}>
          <img src={image.imageDataUrl} alt={input} style={{ display: 'block', width: '100%', maxHeight: 520, objectFit: 'contain', borderRadius: 12 }} />
          <p className="muted" style={{ fontSize: '.72rem', marginTop: 6 }}>{image.model}{typeof image.cost === 'number' ? ` · reported cost $${image.cost.toFixed(4)}` : ''}</p>
        </div>
      ) : null}
      {output ? <div className="card glass" style={{ padding: 12, marginTop: 12, whiteSpace: 'pre-wrap', fontSize: '.88rem' }}>{output}</div> : null}
    </GlassCard>
  );
}

export default function Explore() {
  const [open, setOpen] = useState(null);
  return (
    <div className="page page-transition">
      <PageHeader icon="compass" title="Explore" subtitle="AI tools directory — each tool runs on the secure backend."
        note="Text tools use the chat Edge Function · images use the image Edge Function · math runs locally" />
      {open ? <ToolPanel tool={open} onBack={() => setOpen(null)} /> : (
        <div className="grid">
          {EXPLORE_TOOLS.map((t) => (
            <GlassCard key={t.id} clickable onClick={() => setOpen(t)}>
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
