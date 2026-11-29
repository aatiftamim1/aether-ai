/**
 * AETHER AI — Project 3 LOCAL backend (Node 26 + node:sqlite). REAL local server.
 * NOT production. NOT deployed. NOT tested against real PostgreSQL/Supabase.
 * No secrets. No real auth. Safe local demo API + real persistence.
 *
 * Run:  node server.mjs   -> http://127.0.0.1:8787
 * Health: GET /health
 */
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const PORT = Number(process.env.PORT || 8787);
const db = new DatabaseSync(process.env.DB_PATH || 'aether-project3.db');

db.exec(`
CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY, title TEXT NOT NULL DEFAULT 'New Chat',
  pinned INTEGER NOT NULL DEFAULT 0, archived INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY, conversation_id TEXT NOT NULL,
  role TEXT NOT NULL, content TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL,
  FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_messages_conv ON messages(conversation_id);
`);

// safe migration for DBs created before `archived` existed
try { db.exec("ALTER TABLE conversations ADD COLUMN archived INTEGER NOT NULL DEFAULT 0"); } catch { /* already has it */ }

// apply SQLite-compatible schema (real tables + functions backend)
try { db.exec(readFileSync(new URL('./schema.sqlite.sql', import.meta.url), 'utf8')); } catch (e) { console.error('schema apply error', e.message); }

const uid = (p) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const now = () => Date.now();

function send(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': process.env.CORS_ORIGIN || 'http://localhost:5173',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  });
  res.end(body);
}

async function readBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  if (!chunks.length) return {};
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return {}; }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  if (req.method === 'OPTIONS') { send(res, 204, {}); return; }

  // ---- health ----
  if (req.method === 'GET' && path === '/health') { send(res, 200, { ok: true, service: 'aether-project3-local', db: 'node:sqlite', production: false }); return; }

  // ---- conversations ----
  if (req.method === 'GET' && path === '/api/conversations') {
    const rows = db.prepare('SELECT * FROM conversations ORDER BY updated_at DESC').all();
    send(res, 200, { ok: true, data: rows }); return;
  }
  if (req.method === 'POST' && path === '/api/conversations') {
    const b = await readBody(req); const id = uid('chat'); const t = now();
    db.prepare('INSERT INTO conversations (id,title,pinned,created_at,updated_at) VALUES (?,?,?,?,?)')
      .run(id, String(b.title || 'New Chat'), 0, t, t);
    send(res, 201, { ok: true, data: { id, title: b.title || 'New Chat', pinned: 0, created_at: t, updated_at: t } }); return;
  }

  // ---- messages ----
  let m = path.match(/^\/api\/conversations\/([^/]+)\/messages$/);
  if (m && req.method === 'GET') {
    const rows = db.prepare('SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC').all(m[1]);
    send(res, 200, { ok: true, data: rows }); return;
  }
  if (m && req.method === 'POST') {
    const b = await readBody(req); const id = uid('msg'); const t = now();
    db.prepare('INSERT INTO messages (id,conversation_id,role,content,created_at) VALUES (?,?,?,?,?)')
      .run(id, m[1], String(b.role || 'user'), String(b.content || ''), t);
    db.prepare('UPDATE conversations SET updated_at = ? WHERE id = ?').run(t, m[1]);
    send(res, 201, { ok: true, data: { id, conversation_id: m[1], role: b.role || 'user', content: b.content || '', created_at: t } }); return;
  }

  // ---- PATCH conversation (rename/pin/archive) ----
  m = path.match(/^\/api\/conversations\/([^/]+)$/);
  if (m && req.method === 'PATCH') {
    const b = await readBody(req); const id = m[1];
    const sets = []; const vals = [];
    if (b.title != null) { sets.push('title = ?'); vals.push(String(b.title)); }
    if (b.pinned != null) { sets.push('pinned = ?'); vals.push(b.pinned ? 1 : 0); }
    if (b.archived != null) { sets.push('archived = ?'); vals.push(b.archived ? 1 : 0); }
    sets.push('updated_at = ?'); vals.push(now()); vals.push(id);
    if (sets.length > 1) db.prepare(`UPDATE conversations SET ${sets.join(', ')} WHERE id = ?`).run(...vals);
    const row = db.prepare('SELECT * FROM conversations WHERE id = ?').get(id);
    send(res, row ? 200 : 404, { ok: !!row, data: row || null }); return;
  }
  // ---- DELETE conversation ----
  if (m && req.method === 'DELETE') {
    db.prepare('DELETE FROM conversations WHERE id = ?').run(m[1]);
    send(res, 200, { ok: true }); return;
  }

  // ---- PATCH message content ----
  m = path.match(/^\/api\/conversations\/([^/]+)\/messages\/([^/]+)$/);
  if (m && req.method === 'PATCH') {
    const b = await readBody(req);
    db.prepare('UPDATE messages SET content = ? WHERE id = ? AND conversation_id = ?').run(String(b.content ?? ''), m[2], m[1]);
    send(res, 200, { ok: true }); return;
  }
  // ---- DELETE message ----
  if (m && req.method === 'DELETE') {
    db.prepare('DELETE FROM messages WHERE id = ? AND conversation_id = ?').run(m[2], m[1]);
    send(res, 200, { ok: true }); return;
  }

  // ---- search conversations ----
  if (req.method === 'GET' && path === '/api/conversations/search') {
    const q = '%' + (url.searchParams.get('q') || '') + '%';
    const rows = db.prepare('SELECT * FROM conversations WHERE title LIKE ? ORDER BY updated_at DESC').all(q);
    send(res, 200, { ok: true, data: rows }); return;
  }

  // ---- generic tables introspection ----
  if (req.method === 'GET' && path === '/api/schema') {
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all().map((t) => t.name);
    send(res, 200, { ok: true, tables, production: false }); return;
  }

  // ---- agents CRUD (real, not demo) ----
  if (req.method === 'GET' && path === '/api/agents') { send(res, 200, { ok: true, data: db.prepare('SELECT * FROM agents ORDER BY updated_at DESC').all() }); return; }
  if (req.method === 'POST' && path === '/api/agents') {
    const b = await readBody(req); const id = uid('agent'); const t = now();
    db.prepare('INSERT INTO agents (id,name,avatar,personality,instructions,model,voice,memory_enabled,tools,is_default,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(id, String(b.name || 'Agent'), b.avatar || null, b.personality || null, b.instructions || null, b.model || null, b.voice || null, b.memoryEnabled === false ? 0 : 1, JSON.stringify(b.tools || []), b.isDefault ? 1 : 0, t, t);
    send(res, 201, { ok: true, data: db.prepare('SELECT * FROM agents WHERE id = ?').get(id) }); return;
  }
  m = path.match(/^\/api\/agents\/([^/]+)$/);
  if (m && req.method === 'DELETE') { db.prepare('DELETE FROM agents WHERE id = ?').run(m[1]); send(res, 200, { ok: true }); return; }

  // ---- projects CRUD (real) ----
  if (req.method === 'GET' && path === '/api/projects') { send(res, 200, { ok: true, data: db.prepare('SELECT * FROM projects ORDER BY updated_at DESC').all() }); return; }
  if (req.method === 'POST' && path === '/api/projects') {
    const b = await readBody(req); const id = uid('proj'); const t = now();
    db.prepare('INSERT INTO projects (id,name,instructions,notes,created_at,updated_at) VALUES (?,?,?,?,?,?)').run(id, String(b.name || 'Project'), b.instructions || null, b.notes || null, t, t);
    send(res, 201, { ok: true, data: db.prepare('SELECT * FROM projects WHERE id = ?').get(id) }); return;
  }

  send(res, 404, { ok: false, error: 'not found' });
});

server.listen(PORT, '127.0.0.1', () => console.log(`AETHER Project3 LOCAL backend (not production) on http://127.0.0.1:${PORT}`));
