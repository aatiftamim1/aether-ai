import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { PageHeader, GlassCard } from '../components/GlassCard.jsx';
import { BUILTIN_SKILLS } from '../services/skillService.js';
import {
  MAX_CUSTOM_SKILLS,
  MAX_SKILL_CONTENT_CHARS,
  MAX_SKILL_DESCRIPTION_CHARS,
  MAX_SKILL_NAME_CHARS,
  createCustomSkill,
  deleteCustomSkill,
  listCustomSkills,
  updateCustomSkill,
} from '../services/customSkillService.js';

const EMPTY_FORM = { name: '', description: '', content: '' };

const STORAGE_NOTES = {
  cloud: { tone: 'ok', text: 'Synced with your Aether account.' },
  'signed-out': { tone: 'info', text: 'Browser-only: sign in to sync your skills to your account.' },
  'supabase-disabled': { tone: 'info', text: 'Browser-only: Supabase is not configured in this build.' },
  'migration-missing': {
    tone: 'warn',
    text: 'Browser-only: migration 0012 (custom_skills) is not applied yet, so skills stay in this browser. Apply it in the Supabase SQL editor to enable account sync.',
  },
  error: { tone: 'warn', text: 'Skills storage could not be read; the list below may be incomplete.' },
};

export default function Skills() {
  const [items, setItems] = useState([]);
  const [mode, setMode] = useState('local');
  const [reason, setReason] = useState('signed-out');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [openContent, setOpenContent] = useState(null);
  const formRef = useRef(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const result = await listCustomSkills();
      setItems(result.items || []);
      setMode(result.mode);
      setReason(result.reason);
    } catch (err) {
      setError(err?.message || 'Unable to load skills.');
      setReason('error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const storageNote = STORAGE_NOTES[reason] || STORAGE_NOTES['signed-out'];
  const editing = useMemo(() => items.find((item) => item.id === editingId) || null, [items, editingId]);
  const activeCount = items.filter((item) => item.enabled !== false).length;

  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  function startEdit(item) {
    setEditingId(item.id);
    setForm({ name: item.name || '', description: item.description || '', content: item.content || '' });
    setError('');
    setNotice('');
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError('');
  }

  async function onSubmit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (editing) {
        await updateCustomSkill(editing.id, form);
        setNotice(`Updated “${form.name.trim()}”. The next message uses the new version.`);
      } else {
        await createCustomSkill(form);
        setNotice(`Created “${form.name.trim()}”. It is available to the next message.`);
      }
      setEditingId(null);
      setForm(EMPTY_FORM);
      await refresh();
    } catch (err) {
      setError(err?.message || 'The skill could not be saved.');
    } finally {
      setBusy(false);
    }
  }

  async function toggle(item) {
    setError('');
    setNotice('');
    try {
      await updateCustomSkill(item.id, { enabled: item.enabled === false });
      await refresh();
    } catch (err) {
      setError(err?.message || 'The skill could not be updated.');
    }
  }

  async function remove(item) {
    if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
      const ok = window.confirm(`Delete the skill “${item.name}”? This cannot be undone.`);
      if (!ok) return;
    }
    setError('');
    setNotice('');
    try {
      await deleteCustomSkill(item.id);
      setNotice(`Deleted “${item.name}”.`);
      if (editingId === item.id) cancelEdit();
      await refresh();
    } catch (err) {
      setError(err?.message || 'The skill could not be deleted.');
    }
  }

  return (
    <div className="page page-transition">
      <PageHeader
        icon="sparkles"
        title="Skills"
        subtitle="Reusable guidance Aether applies when it matches the conversation."
        note={`${BUILTIN_SKILLS.length} built-in · ${items.length}/${MAX_CUSTOM_SKILLS} custom`}
      />

      <div className={`skill-storage-note ${storageNote.tone}`}>
        <Icon name={mode === 'cloud' ? 'check' : 'lock'} size={14} />
        <span>{storageNote.text}</span>
      </div>

      {error ? <p className="form-error" role="alert">{error}</p> : null}
      {notice ? <p className="form-success" role="status">{notice}</p> : null}

      <GlassCard className="skill-form-card" style={{ marginBottom: 14 }}>
        <h3 style={{ marginBottom: 4 }}>{editing ? `Edit “${editing.name}”` : 'Create a skill'}</h3>
        <p className="muted" style={{ fontSize: '.82rem', marginBottom: 12 }}>
          Write short, specific instructions. Content is scanned for prompt injection and destructive commands before it is saved.
        </p>
        <form ref={formRef} onSubmit={onSubmit} className="skill-form-grid">
          <label className="field" style={{ marginBottom: 0 }}>
            <span className="field-label">Name</span>
            <input
              className="input"
              value={form.name}
              onChange={update('name')}
              maxLength={MAX_SKILL_NAME_CHARS}
              placeholder="e.g. Release checklist"
              disabled={busy}
              required
            />
          </label>
          <label className="field" style={{ marginBottom: 0 }}>
            <span className="field-label">Description</span>
            <input
              className="input"
              value={form.description}
              onChange={update('description')}
              maxLength={MAX_SKILL_DESCRIPTION_CHARS}
              placeholder="When should Aether use this skill?"
              disabled={busy}
              required
            />
          </label>
          <label className="field" style={{ marginBottom: 0 }}>
            <span className="field-label">Instructions</span>
            <textarea
              className="textarea"
              value={form.content}
              onChange={update('content')}
              maxLength={MAX_SKILL_CONTENT_CHARS}
              rows={6}
              placeholder={'1. Verify the change against the acceptance criteria.\n2. Run tests and a production build.\n3. Report exact evidence, never a guess.'}
              disabled={busy}
              required
            />
            <span className="muted" style={{ fontSize: '.72rem', alignSelf: 'flex-end' }}>
              {form.content.length}/{MAX_SKILL_CONTENT_CHARS}
            </span>
          </label>
          <div className="skill-form-actions">
            <button type="submit" className="btn btn-primary" disabled={busy}>
              <Icon name={editing ? 'check' : 'plus'} size={15} />
              {busy ? 'Saving…' : editing ? 'Save changes' : 'Create skill'}
            </button>
            {editing ? (
              <button type="button" className="btn btn-ghost" onClick={cancelEdit} disabled={busy}>Cancel</button>
            ) : (
              <span className="muted" style={{ fontSize: '.74rem' }}>{MAX_CUSTOM_SKILLS - items.length} slot(s) left</span>
            )}
          </div>
        </form>
      </GlassCard>

      <GlassCard style={{ marginBottom: 14 }}>
        <h3 style={{ marginBottom: 8 }}>
          Your skills <span className="badge">{activeCount}/{items.length} active</span>
        </h3>
        {loading ? <p className="muted">Loading…</p> : null}
        {!loading && !items.length ? (
          <p className="muted" style={{ fontSize: '.85rem' }}>No custom skills yet. Create one above — saved data is real, nothing is pre-filled.</p>
        ) : null}
        {items.map((item) => {
          const enabled = item.enabled !== false;
          return (
            <div key={item.id} className="skill-row">
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="skill-title">
                  <strong>{item.name}</strong>
                  <span className={`badge ${enabled ? 'badge-accent' : ''}`}>{enabled ? 'active' : 'disabled'}</span>
                </div>
                <p className="muted" style={{ fontSize: '.8rem', marginTop: 3 }}>{item.description}</p>
                <button
                  type="button"
                  className="skill-peek"
                  aria-expanded={openContent === item.id}
                  onClick={() => setOpenContent((current) => (current === item.id ? null : item.id))}
                >
                  <Icon name={openContent === item.id ? 'chevron-down' : 'chevron-right'} size={13} />
                  {openContent === item.id ? 'Hide instructions' : 'View instructions'}
                </button>
                {openContent === item.id ? <pre className="skill-content">{item.content}</pre> : null}
              </div>
              <div className="skill-actions">
                <button type="button" className="mini-btn" title={enabled ? 'Disable' : 'Enable'} aria-label={enabled ? 'Disable skill' : 'Enable skill'} onClick={() => toggle(item)}>
                  <Icon name={enabled ? 'check' : 'refresh'} size={14} />
                </button>
                <button type="button" className="mini-btn" title="Edit" aria-label="Edit skill" onClick={() => startEdit(item)}>
                  <Icon name="edit" size={14} />
                </button>
                <button type="button" className="mini-btn" title="Delete" aria-label="Delete skill" onClick={() => remove(item)}>
                  <Icon name="trash" size={14} />
                </button>
              </div>
            </div>
          );
        })}
      </GlassCard>

      <GlassCard>
        <h3 style={{ marginBottom: 8 }}>Built-in skills <span className="badge">{BUILTIN_SKILLS.length}</span></h3>
        <p className="muted" style={{ fontSize: '.82rem', marginBottom: 8 }}>
          Shipped with Aether and applied automatically when relevant. Read-only.
        </p>
        <div className="skill-builtins">
          {BUILTIN_SKILLS.map((skill) => (
            <div key={skill.slug} className="skill-builtin">
              <span>{skill.name}</span>
              <span className="muted">{skill.description}</span>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
}
