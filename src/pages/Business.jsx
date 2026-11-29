import { PageHeader, GlassCard } from '../components/GlassCard.jsx';

// NOTE: real revenue/profit are NEVER fabricated. No fake $0/'demo' numbers.
// No fabricated data; real business metrics require a verified backend. Not connected.
export default function Business() {
  return (
    <div className="page page-transition">
      <PageHeader icon="chart" title="Business & Earnings" subtitle="Subscriptions, credits, marketplace, analytics."
        note="No fabricated revenue · not connected" />
      <GlassCard style={{ marginBottom: 18 }}>
        <h3 style={{ marginBottom: 8 }}>No verified business data</h3>
        <p className="card-desc">
          MRR / revenue / active users / credits are NOT shown because they are not returned by a real verified backend.
          Nothing is fabricated. Connect real subscriptions/payments (with approval + verified webhooks) to show metrics.
        </p>
      </GlassCard>
      <GlassCard>
        <h3 style={{ marginBottom: 8 }}>Business Agent</h3>
        <p className="card-desc">Market research, digital-product drafting, marketing content, sales analysis, customer support, recommendations. Requires approval for financial actions. Real data not connected.</p>
      </GlassCard>
    </div>
  );
}
