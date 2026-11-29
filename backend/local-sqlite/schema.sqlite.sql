-- AETHER Project 3 — SQLITE-compatible schema for local real backend (node:sqlite).
-- NOT production. No RLS/auth here (local). Supabase Postgres version: supabase/migrations/0001_init.sql.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL DEFAULT 'New Chat',
  pinned INTEGER NOT NULL DEFAULT 0,
  archived INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL, content TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_messages_conv ON messages(conversation_id);

CREATE TABLE IF NOT EXISTS agents (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL, avatar TEXT, personality TEXT, instructions TEXT,
  model TEXT, voice TEXT, memory_enabled INTEGER NOT NULL DEFAULT 1,
  tools TEXT NOT NULL DEFAULT '[]', is_default INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, instructions TEXT, notes TEXT,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS saved (
  id TEXT PRIMARY KEY, conversation_id TEXT, message_id TEXT, content TEXT, title TEXT, created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS library (
  id TEXT PRIMARY KEY, name TEXT, type TEXT, size INTEGER, kind TEXT, folder TEXT, created_at INTEGER NOT NULL
);
