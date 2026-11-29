import Icon from '../components/Icon.jsx';
import { PageHeader, GlassCard } from '../components/GlassCard.jsx';

// Image generation structure only. No real image API in Project 1.
export default function ImageStudio() {
  return (
    <div className="page page-transition">
      <PageHeader icon="image" title="Image Studio" subtitle="Generate, edit, and manage images."
        note="No real image generation in Project 1"
        action={<button className="btn btn-primary btn-sm" disabled title="Image generation is not configured in this build"><Icon name="sparkles" size={15} /> Generate</button>} />
      <GlassCard style={{ marginBottom: 16 }}>
        <div className="field"><label>Prompt</label>
          <textarea className="textarea" placeholder="A luminous crystal castle under a violet nebula…" /></div>
        <button className="btn btn-primary btn-sm" disabled title="Image generation is not configured in this build"><Icon name="sparkles" size={15} /> Generate (demo)</button>
      </GlassCard>
      <div className="grid">
        {['Generation history', 'Variations', 'Gallery', 'Save to Library'].map((t) => (
          <GlassCard key={t} clickable><h3>{t}</h3><p className="card-desc">Coming with image API in Project 2.</p></GlassCard>
        ))}
      </div>
    </div>
  );
}
