# AETHER AI — Feature Matrix

> Architecture note: chat-first. All capabilities run inside the chat (Home). Separate feature pages were removed from navigation; saved artifacts (images/files) appear in the sidebar.

Last updated: **2026-11-30**
Branch: `backend-deploy`
Status values: `Not inspected` · `In progress` · `Implemented` · `Tested` · `Blocked`

Legend for "Verified": `build` = CI/Cloudflare build passed; `db` = checked against live Supabase;
`live` = exercised by a real signed-in request; `—` = not yet verified.

## 1. Home / Dashboard

| Item | Status | Notes |
| --- | --- | --- |
| Home route and layout | Implemented | `src/pages/Home.jsx`, route `#/home` |
| Quick actions | Implemented | Welcome capability cards call real composer actions via `composerRef` |
| Default AI model | Implemented | Persisted in localStorage and synced to user_settings |
| Default modules | Implemented | Capabilities grid on welcome screen with direct actions |
| Recent chats on dashboard | Removed | Removed per user request; available in sidebar |
| New chat shortcut | Implemented | `chatKey` remount + `#/home` |
| Dashboard loading state | Implemented | Opening state + recent loading |
| Dashboard empty state | Implemented | Focused welcome layout + 2x2 real quick-prompt cards, utility row, spirit avatar and rune-gold frame |
| Auto conversation title | Implemented | Derived from first user message |

## 2. New Chat

| Item | Status | Notes |
| --- | --- | --- |
| Create conversation | Tested | `createConversation`; live rows exist in Supabase |
| Send / receive message | Tested | Real assistant reply persisted 2026-11-30 |
| Conversation title | Implemented | Auto-title + inline rename |
| Model selection | Implemented | Persisted in localStorage + user_settings |
| Chat settings | Implemented | Temperature slider in Settings, applied to requests |
| Reset / conversation state | Implemented | `New Chat` remounts Home |
| Temporary chat | Implemented | In-memory only, no DB writes |

## 3. Chat History

| Item | Status | Notes |
| --- | --- | --- |
| Load past conversations | Implemented | `listConversations` (cloud + local fallback) |
| Open conversation | Implemented | `#/home?chat=<id>` |
| Rename | Implemented | Title chip on Home; no History UI |
| Delete with confirmation | Implemented | History + message delete confirm |
| Search / filter | Implemented | SearchChats + Sidebar filter |
| Supabase sync | Implemented | RLS-scoped queries |
| Persistence after refresh | Tested | Messages reload from Supabase |
| Sidebar chat rows clickable | Implemented | Rows open conversations; active highlight |

## 4. AI / Default Model

| Item | Status | Notes |
| --- | --- | --- |
| Default model selection | Implemented | Persisted in localStorage + user_settings |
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
| Image generation (chat composer) | Implemented | Generates via image Edge Function and attaches result |
| File upload / attachments | Implemented | Private bucket + metadata + PDF/DOCX text; 0 rows so untested |
| Library | Implemented | Upload/download/delete, folders, private bucket |
| Memory | Implemented | CRUD + context injection; toggle in Settings |
| Projects | Implemented | CRUD, instructions/notes, files |
| AI Agents | Implemented | CRUD + default agent; selectable in chat composer |
| Explore tools | Implemented | Text/image/math/voice tools use secure backends |
| Voice input | Implemented | Browser SpeechRecognition only |
| Cyber Lab | Implemented | Password strength, SHA-256, JWT decode, URL safety |
| Software Studio | Implemented | Real editor, live preview, export, snapshots |
| Business & Earnings | Implemented | Real account usage; revenue explicitly blocked |
| Owner Admin | Implemented | Owner gate + real aggregate stats via migration 0011 (applied + verified) |

## 6. Settings

| Item | Status | Notes |
| --- | --- | --- |
| General settings | Implemented | Local + cloud settings, temp, enter-to-send, notifications |
| Theme / appearance | Removed as a feature | Fixed Aether Mystic luxury finish only; no gallery, presets, custom themes or selector |
| Default model | Implemented | Persisted in `aether.model` locally and `user_settings.preferences.model` when signed in |
| Chat preferences | Implemented | Enter-to-send toggle, persisted |
| Account / profile | Implemented | Editable display name in Supabase auth metadata |
| Privacy / security | Implemented | Clear local data; sign out |
| Save + reload behavior | Implemented | Model/memory/notif/motion/glow synced; theme sync removed |

## 7. Sidebar / Navigation

| Item | Status | Notes |
| --- | --- | --- |
| Every nav item | Implemented | `NAVIGATION` → routes |
| Expand / collapse | Implemented | Persisted in localStorage |
| Mobile responsive | Implemented | Fixed overlay drawer + scrim; no desktop sidebar squeeze; greeting wraps and composer/dock spacing is safe-area aware |
| Active page state | Implemented | `aria-current` on nav items |
| Broken links / buttons | Implemented | Sidebar rows and folders now functional |
| Navigation errors | Implemented | Route-level ErrorBoundary added |

## 8. Database / Storage

| Item | Status | Notes |
| --- | --- | --- |
| Tables + RLS | Tested | 15/15 public base tables RLS enabled; full catalog audit in `docs/RLS_POLICY_AUDIT.md` |
| User isolation | Implemented | Owner-scoped policies; not two-user tested |
| Chat persistence | Tested | Live rows |
| Attachments | Implemented | Bucket `attachments`, 0 rows |
| Library files | Implemented | Bucket `library-files`, 0 rows |
| Memory | Implemented | `memories` table |
| Projects | Implemented | `projects`, `project_files` |
| Storage permissions | Implemented | All buckets private; policies per owner |

## 9. Skills System

| Item | Status | Notes |
| --- | --- | --- |
| Built-in skills (38) | Implemented | 8 original + 10 cybersecurity + 20 core/production/business/media skills |
| SKILL.md format | Implemented | Frontmatter: name, description, tags, source, version, tools, permissions, compatible_features, restrictions + advisory body |
| Skill loader | Implemented | `selectSkills()` keyword scoring, top 3 selection |
| Auto-selection by task | Implemented | Based on latest user message; verified per cybersecurity skill |
| Context injection | Implemented | `[Skills]` advisory block in first user message; full skill body injected, not just badges |
| Active skills display | Implemented | Badges in title bar |
| Custom skills | Implemented | `Skills` page: create/edit/enable/delete, scanner-validated, merged into chat selection; account-synced (migration 0012 applied); honest browser-local fallback when signed-out or Supabase unavailable |
| Security scanner | Implemented | Context-aware detection of destructive commands, pipe-to-shell, encoded payloads, prompt injection, secret exfiltration, unauthorized testing |
| Cybersecurity scope controls | Implemented | Own apps, authorized systems, and legal bug bounty scope only; no credential theft or destructive actions |
| Advisory-only enforcement | Implemented | Context explicitly says guidance, not commands; capped at 6000 chars |

## Verification log

- `2026-11-30` — Full public + Storage RLS policy audit: 15/15 public tables RLS on; no anon/PUBLIC policies or literal-true predicates; all sensitive owner predicates and 12 private Storage policies catalog-verified. Severity: Critical none, High none, Medium two-user runtime test pending, Low defense-in-depth proposals not applied. Details: `docs/RLS_POLICY_AUDIT.md`; proposals `docs/proposals/0015_revoke_anon_table_grants.sql` and `0016_owner_stats_search_path.sql` remain review-only. CI regression coverage added. No policy or data changes.

- `2026-11-30` — Reviewed Supabase migration workflow shipped (`295237c`, `902065d`, `36b8650`): `.github/workflows/apply-migrations.yml` + `scripts/apply-migrations.mjs` apply only `supabase/migrations/APPLY`, backend-deploy only, secrets `SUPABASE_ACCESS_TOKEN`/`SUPABASE_PROJECT_ID`, no token output, comment-aware destructive-pattern refusal, skip-if-recorded, post-apply verification. Applied + verified: `0011 owner_stats`, `0012 custom_skills`, `0013 owner_stats_anon_revoke`, `0014 custom_skills_anon_revoke`. 159/159 tests, build ✅, CI ✅, migration workflow ✅. Workers Builds ❌ unchanged.
- `2026-11-30` — Custom skills shipped at `4e65611`: new `Skills` page + `customSkillService` + chat merge. 154/154 tests, build ✅, CI ✅, Pages ✅ (`5923636e`). Browser-local until migration 0012 is applied; no fake cloud claim.

- `2026-11-30` — Settings sync fix at `f59235c`: Enter-to-send and Temperature now trigger cloud saves; Settings rows stack on phones. 139/139 tests, build ✅, CI ✅, Pages ✅ (`01c0a249`). Workers Builds ❌ unchanged.

- `2026-11-30` — Mobile Home layout fix at `7cbde5b`: removed the `[data-theme] .sidebar` desktop-position override that kept the sidebar in flow on phones; greeting wraps, compact composer controls stay visible, dock spacing uses safe-area. 137/137 tests, build ✅, CI ✅, Pages ✅ (`b9ee8444`). Workers Builds ❌ unchanged (log access still blocked).

- `2026-11-30` — Theme feature removed at `36b0352`: gallery/presets/custom themes/selector deleted; fixed Aether Mystic finish only. 134/134 tests, build ✅, CI ✅, Pages ✅ (`b1b7ab2f`), no theme chunks/preset ids in deployed bundle. Workers Builds ❌ unchanged (log access still blocked).

- `2026-11-30` — All-theme luxury finish at `5435727`: 20 core presets + 1 extra share glass/rune/orb/shimmer craft with distinct palettes; real Worker entrypoint added. 137/137 tests, build ✅, Pages ✅. Workers Builds ❌ pending log access.

- `2026-11-30` — Luxury design system + 3-pane shell: exact tokens, real fonts, canvas dust, spirit orb send, inspector, mobile thumb dock, 10 new real routes. 129/129 tests, build ✅, Pages ✅ at `b9106fc`.

- `2026-11-30` — Aether Mystic cinematic finish: obsidian/midnight glass, rune-gold edges, cyan spirit avatar, 19 other presets untouched. 124/124 tests, build ✅, Pages ✅ at `ac24d5f`.

- `2026-11-30` — UI focus pass at `40b9c5f`: welcome screen rebuilt with action-first capability cards, dead Upgrade button removed, mobile safe-area/touch safeguards added. 120/120 tests, build ✅, Pages ✅.
- `2026-11-30` — Cybersecurity skills independently verified at `401a43e`: 10/10 SKILL.md files, 112/112 tests, CI ✅, Pages bundle ✅. Evidence: `docs/CYBERSECURITY_SKILLS_VERIFICATION.md`.
- `2026-11-30` — Inventory created from `backend-deploy` @ `e3852a0`.
- `2026-11-30` — Home/dashboard, chat history, image generation, Explore, Settings, Software Studio, Cyber Lab, Business implemented. Latest verified commit `cb0ad83`; Cloudflare Pages deploy `5a1d585e` success. Workers Build check remains red.
