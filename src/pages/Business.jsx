import { useEffect, useMemo, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { PageHeader, GlassCard } from '../components/GlassCard.jsx';
import { listConversations } from '../services/chatService.js';
import { listLibraryItems } from '../services/libraryService.js';
import { listProjects } from '../services/projectService.js';
import { listMemories } from '../services/memoryService.js';
import { supabaseConfigured } from '../services/supabase.js';
import { loadPreferences, mergePreferences } from '../services/userSettings.js';
import { createEntry, normalizeEntries, summarizeLedger, toCsv } from '../services/businessLedger.js';
import { createPlan, normalizePlans, PLAN_STATUSES } from '../services/businessPlans.js';
import { notify } from '../services/notify.js';

function today() { return new Date().toISOString().slice(0, 10); }
function emptyForm() { return { kind: 'income', label: '', amount: '', currency: 'USD', date: today(), note: '' }; }

function formatMoney(amount, currency) {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(amount);
  } catch {
    return currency + ' ' + Number(amount).toFixed(2);
  }
}

export default function Business() {
  const [stats, setStats] = useState({ conversations: 0, messages: 0, library: 0, projects: 0, memories: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [ledger, setLedger] = useState([]);
  const [ledgerState, setLedgerState] = useState('loading');
  const [ledgerError, setLedgerError] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [plans, setPlans] = useState([]);
  const [planForm, setPlanForm] = useState({ name: '', goal: '', budget: '', currency: 'USD', status: 'idea', note: '' });
  const [planSaving, setPlanSaving] = useState(false);
  const [planError, setPlanError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const [conversations, library, projects, memories] = await Promise.all([
          listConversations().catch(() => []),
          listLibraryItems().catch(() => []),
          listProjects().catch(() => []),
          listMemories().catch(() => []),
        ]);
        if (active) {
          const hasMessageCounts = conversations.some((item) => Array.isArray(item.messages));
          setStats({
            conversations: conversations.length,
            messages: hasMessageCounts ? conversations.reduce((sum, item) => sum + (item.messages?.length || 0), 0) : null,
            library: library.length,
            projects: projects.length,
            memories: memories.length,
          });
        }
      } catch (loadError) {
        if (active) setError(loadError?.message || 'Unable to load usage data.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const context = await loadPreferences();
        if (!active) return;
        if (!context.userId) {
          setLedgerState('signed-out');
          return;
        }
        const stored = context.preferences?.business?.entries;
        setLedger(normalizeEntries(stored));
        setPlans(normalizePlans(context.preferences?.business?.plans));
        setLedgerState('ready');
      } catch (loadError) {
        if (!active) return;
        setLedgerError(loadError?.message || 'Could not load your ledger.');
        setLedgerState('error');
      }
    })();
    return () => { active = false; };
  }, []);

  const summary = useMemo(() => summarizeLedger(ledger), [ledger]);

  function setField(key, value) { setForm((current) => ({ ...current, [key]: value })); }

  async function persist(next, message) {
    setSaving(true);
    setLedgerError('');
    try {
      await mergePreferences({ business: { entries: next, plans } });
      setLedger(next);
      notify(message, 'success');
      return true;
    } catch (saveError) {
      setLedgerError(saveError?.message || 'Could not save the ledger.');
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function addEntry(event) {
    event.preventDefault();
    let entry;
    try { entry = createEntry(form); }
    catch (validationError) { setLedgerError(validationError.message); return; }
    const next = normalizeEntries([entry, ...ledger]);
    const saved = await persist(next, 'Business entry saved to your account');
    if (saved) setForm({ ...emptyForm(), currency: entry.currency });
  }

  async function removeEntry(id) {
    if (!window.confirm('Delete this ledger entry from your account?')) return;
    await persist(ledger.filter((entry) => entry.id !== id), 'Entry deleted');
  }

  function setPlanField(key, value) { setPlanForm((current) => ({ ...current, [key]: value })); }

  async function persistPlans(next, message) {
    setPlanSaving(true);
    setPlanError('');
    try {
      await mergePreferences({ business: { plans: next, entries: ledger } });
      setPlans(next);
      notify(message, 'success');
      return true;
    } catch (saveError) {
      setPlanError(saveError?.message || 'Could not save the plan.');
      return false;
    } finally {
      setPlanSaving(false);
    }
  }

  async function addPlan(event) {
    event.preventDefault();
    let plan;
    try { plan = createPlan(planForm); }
    catch (validationError) { setPlanError(validationError.message); return; }
    const next = normalizePlans([plan, ...plans]);
    const saved = await persistPlans(next, 'Business plan saved to your account');
    if (saved) setPlanForm({ name: '', goal: '', budget: '', currency: plan.currency, status: 'idea', note: '' });
  }

  async function removePlan(id) {
    if (!window.confirm('Delete this business plan from your account?')) return;
    await persistPlans(plans.filter((plan) => plan.id !== id), 'Plan deleted');
  }

  async function setPlanStatus(id, status) {
    const next = normalizePlans(plans.map((plan) => plan.id === id ? { ...plan, status, updatedAt: new Date().toISOString() } : plan));
    await persistPlans(next, 'Plan status updated');
  }

  function exportLedger() {
    if (!ledger.length) return;
    const blob = new Blob([toCsv(ledger)], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'aether-business-ledger.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="page page-transition">
      <PageHeader icon="chart" title="Business & Earnings" subtitle="Your real usage, plus a private ledger you control."
        note="Manual records only · no payment provider is connected · nothing is fabricated" />

      <GlassCard style={{ marginBottom: 18 }}>
        <h3 style={{ marginBottom: 8 }}>Your account usage</h3>
        {loading ? <p className="muted">Loading usage…</p>
          : error ? <p className="muted" style={{ color: 'var(--danger)' }}>{error}</p>
            : (
              <div className="grid" style={{ marginTop: 8 }}>
                <GlassCard className="stat"><span className="stat-label">Conversations</span><span className="stat-value">{stats.conversations}</span></GlassCard>
                <GlassCard className="stat"><span className="stat-label">Messages</span><span className="stat-value">{stats.messages === null ? '—' : stats.messages}</span><span className="muted" style={{ fontSize: '.72rem' }}>{stats.messages === null ? 'Cloud message counts unavailable' : ''}</span></GlassCard>
                <GlassCard className="stat"><span className="stat-label">Library items</span><span className="stat-value">{stats.library}</span></GlassCard>
                <GlassCard className="stat"><span className="stat-label">Projects</span><span className="stat-value">{stats.projects}</span></GlassCard>
                <GlassCard className="stat"><span className="stat-label">Memories</span><span className="stat-value">{stats.memories}</span></GlassCard>
              </div>
            )}
      </GlassCard>

      <GlassCard style={{ marginBottom: 18 }}>
        <div className="dashboard-section-head">
          <div><h3>Earnings ledger</h3><p className="muted">Stored in your Supabase account with per-user RLS. Export any time.</p></div>
          <button type="button" className="btn btn-outline btn-sm" onClick={exportLedger} disabled={!ledger.length}><Icon name="download" size={14} /> Export CSV</button>
        </div>

        {ledgerState === 'loading' ? <p className="muted">Loading your ledger…</p> : null}
        {ledgerState === 'signed-out' ? <p className="muted" role="status">Sign in to record and keep business entries. Nothing is stored locally or faked.</p> : null}
        {ledgerState === 'error' ? <p className="muted" role="alert" style={{ color: 'var(--danger)' }}>{ledgerError}</p> : null}

        {ledgerState === 'ready' ? (
          <>
            {Object.keys(summary.byCurrency).length ? (
              <div className="grid" style={{ marginTop: 8 }}>
                {Object.entries(summary.byCurrency).map(([currency, totals]) => (
                  <GlassCard className="stat" key={currency}>
                    <span className="stat-label">{currency} net</span>
                    <span className="stat-value">{formatMoney(totals.net, currency)}</span>
                    <span className="muted" style={{ fontSize: '.72rem' }}>Income {formatMoney(totals.income, currency)} · Expenses {formatMoney(totals.expenses, currency)} · {totals.count} entries</span>
                  </GlassCard>
                ))}
              </div>
            ) : <p className="muted" style={{ marginTop: 8 }}>No entries yet. Add your first income or expense below.</p>}

            <form onSubmit={addEntry} style={{ marginTop: 14 }}>
              <div className="form-grid-2">
                <label className="field">Type
                  <select className="input" value={form.kind} onChange={(e) => setField('kind', e.target.value)}>
                    <option value="income">Income</option>
                    <option value="expense">Expense</option>
                  </select>
                </label>
                <label className="field">Label
                  <input className="input" required maxLength={120} value={form.label} onChange={(e) => setField('label', e.target.value)} placeholder="Client retainer, hosting…" />
                </label>
                <label className="field">Amount
                  <input className="input" type="number" min="0.01" step="0.01" required value={form.amount} onChange={(e) => setField('amount', e.target.value)} placeholder="0.00" />
                </label>
                <label className="field">Currency
                  <input className="input" maxLength={3} value={form.currency} onChange={(e) => setField('currency', e.target.value.toUpperCase())} placeholder="USD" />
                </label>
                <label className="field">Date
                  <input className="input" type="date" required value={form.date} onChange={(e) => setField('date', e.target.value)} />
                </label>
              </div>
              <label className="field">Note
                <textarea className="textarea" maxLength={300} rows={2} value={form.note} onChange={(e) => setField('note', e.target.value)} placeholder="Optional context" />
              </label>
              {ledgerError ? <p role="alert" className="muted" style={{ color: 'var(--danger)', fontSize: '.8rem' }}>{ledgerError}</p> : null}
              <button className="btn btn-primary btn-sm" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Add entry'}</button>
            </form>

            {ledger.length ? (
              <div className="chat-list" style={{ marginTop: 14 }}>
                {ledger.map((entry) => (
                  <div key={entry.id} className="chat-row" style={{ cursor: 'default' }}>
                    <span className="badge">{entry.kind === 'income' ? 'Income' : 'Expense'}</span>
                    <span className="chat-title">{entry.label}</span>
                    <span className="muted" style={{ fontSize: '.78rem' }}>{formatMoney(entry.amount, entry.currency)} · {entry.date}</span>
                    <button type="button" className="btn btn-ghost btn-sm" aria-label={'Delete ' + entry.label} onClick={() => removeEntry(entry.id)}><Icon name="trash" size={14} /></button>
                  </div>
                ))}
              </div>
            ) : null}
          </>
        ) : null}
      </GlassCard>

      <GlassCard style={{ marginBottom: 18 }}>
        <div className="dashboard-section-head">
          <div><h3>Business plans</h3><p className="muted">Saved planning projects in your account. No fabricated projections.</p></div>
        </div>
        {ledgerState === 'loading' ? <p className="muted">Loading plans…</p> : null}
        {ledgerState === 'signed-out' ? <p className="muted" role="status">Sign in to save business plans.</p> : null}
        {ledgerState === 'ready' ? (
          <>
            <form onSubmit={addPlan} style={{ marginTop: 8 }}>
              <div className="form-grid-2">
                <label className="field">Plan name
                  <input className="input" required maxLength={120} value={planForm.name} onChange={(e) => setPlanField('name', e.target.value)} placeholder="Launch freelance service" />
                </label>
                <label className="field">Status
                  <select className="input" value={planForm.status} onChange={(e) => setPlanField('status', e.target.value)}>
                    {PLAN_STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                  </select>
                </label>
                <label className="field">Budget (optional)
                  <input className="input" type="number" min="0" step="0.01" value={planForm.budget} onChange={(e) => setPlanField('budget', e.target.value)} placeholder="0.00" />
                </label>
                <label className="field">Currency
                  <input className="input" maxLength={3} value={planForm.currency} onChange={(e) => setPlanField('currency', e.target.value.toUpperCase())} placeholder="USD" />
                </label>
              </div>
              <label className="field">Goal
                <textarea className="textarea" maxLength={500} rows={2} value={planForm.goal} onChange={(e) => setPlanField('goal', e.target.value)} placeholder="What this plan should achieve" />
              </label>
              <label className="field">Notes
                <textarea className="textarea" maxLength={600} rows={2} value={planForm.note} onChange={(e) => setPlanField('note', e.target.value)} placeholder="Optional details" />
              </label>
              {planError ? <p role="alert" className="muted" style={{ color: 'var(--danger)', fontSize: '.8rem' }}>{planError}</p> : null}
              <button className="btn btn-primary btn-sm" type="submit" disabled={planSaving}>{planSaving ? 'Saving…' : 'Save plan'}</button>
            </form>

            {plans.length ? (
              <div className="chat-list" style={{ marginTop: 14 }}>
                {plans.map((plan) => (
                  <div key={plan.id} className="chat-row" style={{ cursor: 'default', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                        <span className="badge">{plan.status}</span>
                        <strong>{plan.name}</strong>
                        {plan.budget !== null ? <span className="muted" style={{ fontSize: '.76rem' }}>{formatMoney(plan.budget, plan.currency)}</span> : null}
                      </div>
                      {plan.goal ? <p className="muted" style={{ fontSize: '.8rem', marginTop: 4 }}>{plan.goal}</p> : null}
                      {plan.note ? <p className="muted" style={{ fontSize: '.74rem', marginTop: 2 }}>{plan.note}</p> : null}
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <select className="input" style={{ width: 110, padding: '4px 8px' }} value={plan.status} aria-label={'Status for ' + plan.name} onChange={(e) => void setPlanStatus(plan.id, e.target.value)}>
                        {PLAN_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                      <button type="button" className="btn btn-ghost btn-sm" aria-label={'Delete plan ' + plan.name} onClick={() => void removePlan(plan.id)}><Icon name="trash" size={14} /></button>
                    </div>
                  </div>
                ))}
              </div>
            ) : <p className="muted" style={{ marginTop: 10 }}>No plans yet. Add a plan to track goals and budgets.</p>}
          </>
        ) : null}
      </GlassCard>

      <GlassCard>
        <h3 style={{ marginBottom: 8 }}>Revenue & subscriptions</h3>
        <p className="card-desc">
          Live MRR, subscription and credit metrics are not shown because no payment provider or billing backend is configured.
          The ledger above is a manual record you own; it is not a verified transaction feed.
        </p>
        <p className="muted" style={{ fontSize: '.76rem', marginTop: 8 }}>
          {supabaseConfigured() ? 'Supabase is configured. Billing tables and payment webhooks are not part of this build.' : 'Supabase is not configured.'}
        </p>
      </GlassCard>
    </div>
  );
}
