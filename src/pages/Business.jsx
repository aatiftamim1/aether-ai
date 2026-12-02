import { useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { PageHeader, GlassCard } from '../components/GlassCard.jsx';
import { listConversations } from '../services/chatService.js';
import { listLibraryItems } from '../services/libraryService.js';
import { listProjects } from '../services/projectService.js';
import { listMemories } from '../services/memoryService.js';
import { supabaseConfigured } from '../services/supabase.js';

export default function Business() {
  const [stats, setStats] = useState({ conversations: 0, messages: 0, library: 0, projects: 0, memories: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  return (
    <div className="page page-transition">
      <PageHeader icon="chart" title="Business & Earnings" subtitle="Your real usage plus revenue configuration status."
        note="No fabricated revenue · payments backend not configured" />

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

      <GlassCard>
        <h3 style={{ marginBottom: 8 }}>Revenue & subscriptions</h3>
        <p className="card-desc">
          MRR, revenue, credits and subscription metrics are not shown because no payment provider or billing backend is configured.
          Nothing is fabricated. Connect a verified payment provider with approved webhooks before enabling billing features.
        </p>
        <p className="muted" style={{ fontSize: '.76rem', marginTop: 8 }}>
          {supabaseConfigured() ? 'Supabase is configured, but billing tables and webhooks are not part of this build.' : 'Supabase is not configured.'}
        </p>
      </GlassCard>
    </div>
  );
}
