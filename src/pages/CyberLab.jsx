import Icon from '../components/Icon.jsx';
import { PageHeader, GlassCard } from '../components/GlassCard.jsx';
import { CYBER_TOOLS } from '../data/mockData.js';

// Defensive, authorized-only security structure. No active scanning here.
export default function CyberLab() {
  return (
    <div className="page page-transition">
      <PageHeader icon="shield" title="Cyber Lab" subtitle="Defensive security & authorized vulnerability assessment."
        note="Authorization + scope required · no unauthorized testing" />
      <GlassCard style={{ marginBottom: 16, display: 'flex', gap: 10, alignItems: 'flex-start' }}>
        <Icon name="lock" size={18} />
        <p className="card-desc">Cyber Lab runs only on assets you own or are explicitly authorized to test. Safe defaults, isolated execution, audit logs. No unauthorized access, credential theft, destructive attacks, or malware.</p>
      </GlassCard>
      <div className="grid">
        {CYBER_TOOLS.map((t) => (
          <GlassCard key={t} clickable><h3>{t}</h3><p className="card-desc">Frontend placeholder · no scanning in Project 1.</p></GlassCard>
        ))}
      </div>
    </div>
  );
}
