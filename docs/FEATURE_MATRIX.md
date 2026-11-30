# AETHER AI — Feature Matrix

Last updated: **2026-11-30**
Branch: `backend-deploy`
Status values: `Not inspected` · `In progress` · `Implemented` · `Tested` · `Blocked`

Legend for "Verified": `build` = CI/Cloudflare build passed; `db` = checked against live Supabase;
`live` = exercised by a real signed-in request; `—` = not yet verified.

## 1. Home / Dashboard

| Item | Status | Notes |
| --- | --- | --- |
| Home route and layout | Implemented | `src/pages/Home.jsx`, route `#/home` |
| Quick actions | Not inspected | No quick-action grid exists yet |
| Default AI model | In progress | Held in React state only; resets on reload |
| Default modules | Not inspected | No dashboard module selection exists |
| Recent chats on dashboard | Not inspected | Recent chats only in Sidebar |
| New chat shortcut | Implemented | `chatKey` remount + `#/home` |
| Dashboard loading state | Not inspected | No skeleton/loading while conversations load |
| Dashboard empty state | Implemented | Greeting + temporary-chat chip |
| Auto conversation title | Not inspected | Titles stay `New Chat` |

## 2. New Chat

| Item | Status | Notes |
| --- | --- | --- |
| Create conversation | Tested | `createConversation`; live rows exist in Supabase |
| Send / receive message | Tested | Real assistant reply persisted 2026-11-30 |
| Conversation title | In progress | Rename control exists; no auto-title |
| Model selection | In progress | Selector works; not persisted |
| Chat settings | Not inspected | No temperature/context controls |
| Reset / conversation state | Implemented | `New Chat` remounts Home |
| Temporary chat | Implemented | In-memory only, no DB writes |

## 3. Chat History

| Item | Status | Notes |
| --- | --- | --- |
| Load past conversations | Implemented | `listConversations` (cloud + local fallback) |
| Open conversation | Implemented | `#/home?chat=<id>` |
| Rename | Implemented | Title chip on Home; no History UI |
| Delete with confirmation | Not inspected | Service exists, no UI and no confirm |
| Search / filter | Implemented | SearchChats + Sidebar filter |
| Supabase sync | Implemented | RLS-scoped queries |
| Persistence after refresh | Tested | Messages reload from Supabase |
| Sidebar chat rows clickable | Not inspected | Rows render but have no `onClick` |

## 4. AI / Default Model

| Item | Status | Notes |
| --- | --- | --- |
| Default model selection | In progress | Not persisted |
| Available models | Implemented | 4 tiers mapped to `LLM_MODEL_*` |
| Model switching | Implemented | Per-request `model` field |
| Provider errors | Implemented | Edge maps to 502/429 with messages |
| Real AI response | Tested | Live reply persisted |
| Streaming | Implemented | SSE relay + client parser |
| Usage limits | Implemented | `consume_chat_quota` RPC |

## 5. Modules

| Module | Status | Notes |
| --- | --- | --- |
| Web search | Implemented | OpenRouter `plugins: [{id:"web"}]`; not exercised live |
| Image generation (Image Studio) | Implemented | `image` Edge v1, 5/day quota; not exercised live |
| Image generation (chat composer) | Not inspected | Chip is a stub that only shows a message |
| File upload / attachments | Implemented | Private bucket + metadata + PDF/DOCX text; 0 rows so untested |
| Library | Implemented | Upload/download/delete, private bucket |
| Memory | Implemented | CRUD + context injection; toggle in Settings |
| Projects | Implemented | CRUD, instructions/notes, files |
| AI Agents | Implemented | CRUD + default agent; not wired into chat |
| Explore tools | In progress | Gated on unused `VITE_API_BASE`; math tool local |
| Voice input | Implemented | Browser SpeechRecognition only |
| Cyber Lab | Not implemented | Placeholder cards only |
| Software Studio | Not implemented | Disabled buttons, static preview |
| Business & Earnings | Blocked | No payments backend; page is honest placeholder |
| Owner Admin | Blocked | Real owner gate; admin APIs not implemented |

## 6. Settings

| Item | Status | Notes |
| --- | --- | --- |
| General settings | In progress | Local `aether.settings` + cloud `user_settings` |
| Theme / appearance | Implemented | 20 presets + custom themes, localStorage |
| Default model | In progress | Not persisted |
| Chat preferences | Not inspected | No chat-specific prefs |
| Account / profile | In progress | Email shown; no profile editing |
| Privacy / security | Implemented | Clear local data; sign out |
| Save + reload behavior | In progress | Cloud upsert exists; model/theme not synced |

## 7. Sidebar / Navigation

| Item | Status | Notes |
| --- | --- | --- |
| Every nav item | Implemented | `NAVIGATION` → routes |
| Expand / collapse | Implemented | Persisted in localStorage |
| Mobile responsive | Implemented | Scrim + mobile-open class |
| Active page state | Implemented | `aria-current` on nav items |
| Broken links / buttons | In progress | Pinned/recent/folder rows are dead; Upgrade disabled |
| Navigation errors | Not inspected | No error boundary per route |

## 8. Database / Storage

| Item | Status | Notes |
| --- | --- | --- |
| Tables + RLS | Tested | 14/14 tables RLS enabled |
| User isolation | Implemented | Owner-scoped policies; not two-user tested |
| Chat persistence | Tested | Live rows |
| Attachments | Implemented | Bucket `attachments`, 0 rows |
| Library files | Implemented | Bucket `library-files`, 0 rows |
| Memory | Implemented | `memories` table |
| Projects | Implemented | `projects`, `project_files` |
| Storage permissions | Implemented | All buckets private; policies per owner |

## Verification log

- `2026-11-30` — Inventory created from `backend-deploy` @ `e3852a0`.
