import { PageHeader, GlassCard } from '../components/GlassCard.jsx';
import { BUSINESS_STATS } from '../data/mockData.js';

// NOTE: real revenue/profit are NEVER fabricated. Numbers are zeroed demo
// placeholders; real data is wired in Project 3.
export default function Business() {
  return (
    <div className="page page-transition">
      <PageHeader icon="chart" title="Business & Earnings" subtitle="Subscriptions, credits, marketplace, analytics."
        note="No fabricated revenue · connect real data in Project 3" />
      <div className="grid" style={{ marginBottom: 18 }}>
        {BUSINESS_STATS.map((s) => (
          <GlassCard key={s.label} className="stat">
            <span className="stat-label">{s.label}</span>
            <span className="stat-value">{s.value}</span>
            <span className="badge">{s.note}</span>
          </GlassCard>
        ))}
      </div>
      <GlassCard>
        <h3 style={{ marginBottom: 8 }}>Business Agent</h3>
        <p className="card-desc">Market research, digital-product drafting, marketing content, sales analysis, customer support, recommendations. Requires approval for financial actions. (Frontend structure.)</p>
      </GlassCard>
    </div>
  );
}
