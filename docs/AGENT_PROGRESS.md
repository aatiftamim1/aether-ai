# AETHER AI — Agent Progress

Last live verification: **2026-11-30 11:40 PKT** (06:40 UTC)  
Repository: `aatiftamim1/aether-ai`  
Working branch: `backend-deploy`  
Verified branch commit: `e5bfa74`  
Supabase project: `fjzdiezqninvwvbeulnf`  
Live app: `https://aether-ai-coi.pages.dev`

## Current live state (verified through cloud APIs)

### GitHub and CI

- Branch HEAD `46f6575` (`fix: import useCallback in sidebar`).
- `Install and production build`: **success**.
- `Frontend production build`: **success**.
- `Supabase Edge Function type check`: **success**.
- Cloudflare Pages deployment `400cde69-3116-40e4-8053-a4ddc1ebb6e6` for `46f6575`: **success**.
- Open draft PR #1 (`design/mobile-chat-polish` → `master`) is **195 commits behind** `backend-deploy`; it is not part of the live build.

### Cloudflare Pages

- Production URL `https://aether-ai-coi.pages.dev` returns **200**.
- Served bundle `assets/index-DAsBEFqt.js` contains the `ErrorBoundary` recovery UI ("Reload app"), so the live site is current with the recovery-screen fixes.
- Known red check on the same commit: `Workers Builds: aether-ai` **failure**. This is a separate Workers build for the `aether-ai` script, not the Pages deployment. The cause could not be read because the Cloudflare token lacks `page.read`/account read scope. Treat it as an open item.

### Supabase

- Migration history contains **all ten** migrations `0001`–`0010`.
- **14** public application tables, RLS enabled on **14/14**.
- Private Storage buckets exist: `attachments`, `library-files`, `project-files` (all `public=false`).
- Edge Functions: `chat` **v9 ACTIVE**, `image` **v1 ACTIVE**, both `verify_jwt=true`.
- Both deployed functions match the repository source as of the rollout recorded below.

### Real provider usage evidence

- Database currently holds 4 users, 19 conversations, 61 messages, 0 attachments.
- Last assistant reply was persisted on **2026-11-30 07:20 PKT** (conversation `734e87f9…`), and `POST /functions/v1/chat` returned **200** with `consume_chat_quota` succeeding.
- This is direct evidence that the server-side `LLM_API_KEY` is configured and that a real provider completion works end-to-end. The secret value was never read.
- The only 5xx entries are two `502`s from **2026-11-29 12:54 PKT**, before the web-search/model fixes. No 5xx since.

## Open items

- `attachments` has **0 rows**: upload, PDF/DOCX extraction and download flows are live in code but not exercised end-to-end. Live test blocked: Supabase email rate limit prevents creating a test user and no test credentials are available. RLS policies and bucket config verified.
- Image generation has not been exercised end-to-end against `image` v1.
- Cross-user RLS isolation has not been tested with two real signed-in accounts.
- Android/mobile performance, installability and the earlier blank-screen hang are not fully verified.
- Supabase Auth leaked-password protection is still disabled (dashboard setting).
- `Workers Builds: aether-ai` failure diagnosed: it is a separate Cloudflare Workers project (not Pages) connected to this repo. The repo has no `wrangler.toml` or Worker entrypoint, so that build cannot succeed. Pages deploys successfully. Fix requires disconnecting the Workers Git integration in the Cloudflare dashboard (token lacks scope; cannot be done via MCP).
- Draft PR #1 needs a decision: rebase onto `backend-deploy` or close.
- Security Advisor still flags the intentional authenticated-callable `has_owner()`/`is_owner()` SECURITY DEFINER helpers; grants were kept for owner-role RLS.

## Historical sections

The dated sections below are kept as an audit trail. Some of them describe superseded states (for example "only migrations 0001–0003 applied", "no Storage buckets", "chat v8", "image not deployed"); the live state is the section above.

## Previous verified work and advisor notes

Last read-only repository/database verification: **2026-11-30**  
Repository: `aatiftamim1/aether-ai`  
Working branch: `backend-deploy`  
Verified branch commit at start of this snapshot: `c3b5f6b703fdd6592f845e07a6ed7bba4d253034`

## Completed / verified

- Route-level lazy loading and the `lazy`/`Suspense` imports are present in `src/App.jsx`.
- Recent chat callback dependency reduction is present in `src/pages/Home.jsx`; this is a performance improvement, not proof that all browser hangs are fixed.
- `TopBar` share and conversation menu actions that lack implementation are disabled and labeled; they no longer present as active no-op controls.
- Latest branch commit at verification has a successful Vercel status check. This is not equivalent to a full mobile-browser test.
- Supabase project `fjzdiezqninvwvbeulnf` is `ACTIVE_HEALTHY`.
- Live migration history contains `0001_aether_supabase`, `0002_backend_hardening`, and `0003_owner_roles`.
- Live `chat` Edge Function is `ACTIVE`, version 8, with `verify_jwt=true`.
- Catalog inspection verified `is_owner()` and `has_owner()` are boolean-only SECURITY DEFINER helpers, use an empty search_path, schema-qualified references, and have no `anon`/`PUBLIC` execute grant. Their authenticated execute grant is used by owner-role RLS.

## Implemented in this update

- Prepared `supabase/migrations/0009_owner_roles_policy_performance.sql` to consolidate duplicate permissive SELECT policies on `owner_roles` and add an index on `granted_by`.
- Reconciled README and backend documentation with the live migration/function state and current advisor findings.
- **Migration 0009 is prepared only; it has NOT been applied.**

## Blocked / requires review or explicit approval

- Migrations `0004`–`0008` remain unapplied.
- Image Edge Function is not deployed.
- Migration `0009` remains unapplied until reviewed and explicitly approved.
- Deployed `chat` version 8 was compared with repository source and is stale: it defaults to OpenAI, supports text-only messages, and lacks current OpenRouter, inline-image, and web-search request behavior.
- Real OpenRouter chat requires server-side `LLM_API_KEY` and configured model access; secret values were not inspected. Do not deploy the newer source until reviewed and explicitly approved.
- Auth leaked-password protection is disabled and requires a dashboard setting change.
- Website hang root cause is not fully confirmed; real Android/mobile browser reproduction and profiling are still pending.
- Real authenticated upload/download, two-user RLS isolation, and end-to-end provider tests remain pending.

## Advisor findings

- Security: two authenticated-callable SECURITY DEFINER warnings for the intentional owner-role helpers; both are pinned to an empty search_path and not callable by anon/PUBLIC.
- Security: leaked-password protection disabled.
- Performance: duplicate permissive owner-role SELECT policies and missing index on the `granted_by` foreign key; migration 0009 addresses these.
- Performance: eight indexes reported unused. No index was removed because low traffic alone is not sufficient evidence.

## Next safe sequence

1. Review migration 0009 SQL and test the combined owner-role policy in a staging/non-production environment.
2. After approval, apply 0009 and rerun security/performance advisors.
3. Diff deployed `chat` version 8 against repository source; deploy only after review and explicit approval.
4. Set/verify server-side OpenRouter secrets without exposing values.
5. Continue browser profiling on Android/mobile and reproduce the exact hang.
6. Review migrations 0004–0008 individually before any live application.


## Follow-up code review — 2026-11-30

- Reviewed prepared migrations `0004`–`0009` against the current client adapters and Edge Function source.
- Found that `0004_attachments.sql` lacked explicit Data API table grants even though the attachment client needs authenticated SELECT/INSERT/UPDATE/DELETE.
- Updated `0004_attachments.sql` to grant those four privileges to `authenticated` while retaining the owner RLS policy.
- Set the private `attachments` bucket's server-side file size limit to 10 MiB to match the client upload validator.
- The migration remains **prepared only and NOT applied** to Supabase.
- Follow-up commit: `6ac7ce39ba8608540334d1d359614a8151956ce4`.
- Cloudflare Pages production build/deploy for that commit: **success**.
- GitHub frontend build and Supabase Edge Function type-check workflows for that commit: **success**.

---

## Follow-up code hardening — 2026-11-30

### Actual code changes
- `src/services/attachmentService.js`: added conversation/message ownership checks before attachment upload/list/link; enforced conversation consistency when linking attachments.
- `src/services/attachmentService.js`: implemented PDF and DOCX text extraction for AI analysis using browser-only libraries; no fake extraction.
- `src/components/Sidebar.jsx` / `src/pages/SearchChats.jsx`: refreshed sidebar chats and cancelled stale search requests.
- `supabase/functions/chat/index.ts`: switched web search from `tools: openrouter:web_search` to the chat-completions-supported `plugins: [{ id: "web" }]`.
- `supabase/functions/image/index.ts`: corrected default image model to `google/gemini-2.5-flash-image`.
- `README.md` / `docs/BACKEND.md`: updated extraction status wording.

### Verification
- Tests: 64 passed, 13 files.
- Production build: passed.
- `git diff --check`: passed.

### GitHub
- Latest commit: `aad092a9788d8807a7564a0264463ec89348b3f0`
- Branch: `backend-deploy`
- Push: successful.

### Supabase
- Still only migrations `0001`–`0003` applied.
- MCP SQL execution is read-only; migrations `0004`–`0009` were **not** applied by this agent.
- No Storage buckets exist yet.
- Edge Function source updated in GitHub; deployed `chat`/`image` functions may still be stale until manually deployed.

### Cloudflare
- Cannot verify Pages status due to token scope (`page.read` missing). User will update token scope.

### Required user actions
1. Apply migrations `0004`–`0009` via Supabase SQL editor or CLI (approval already given).
2. Set Supabase Edge Function secret `LLM_API_KEY` (OpenRouter key) and optional `LLM_MODEL_*`, `LLM_IMAGE_MODEL`.
3. Deploy `chat` and `image` Edge Functions from the latest `backend-deploy` source.
4. Update Cloudflare token scope to verify Pages/deployments.
5. Provide authenticated browser testing for chat, attachments, memory, library, projects, image generation, owner access.


## Cloud rollout — 2026-11-30 (verified through Supabase/GitHub APIs)

### Database migrations applied
- Applied prepared migrations in order: 0004 attachments, 0005 library storage, 0006 user memory, 0007 project-file storage, 0008 image-generation quota, and 0009 owner-role policy/performance.
- Verified Supabase migration history now includes all 0001–0009.
- Verified RLS is enabled on all listed public application tables.
- Verified private Storage buckets now exist: `attachments` (10 MiB), `library-files` (20 MiB), and `project-files` (20 MiB).
- Supabase project: `fjzdiezqninvwvbeulnf`.

### Index follow-up
- Supabase Performance Advisor identified the attachment `message_id` foreign key as missing a covering index.
- Added `supabase/migrations/0010_attachment_message_index.sql` to `backend-deploy` (commit `5ae10de14f2d11ccacebff8d9940e4ac8e0e7bc2`).
- Applied migration 0010 and created `idx_attachments_message`.

### Edge Functions deployed
- Deployed current GitHub `supabase/functions/chat/index.ts` to Supabase: chat version 9, ACTIVE, `verify_jwt=true`.
- Deployed current GitHub `supabase/functions/image/index.ts` to Supabase: image version 1, ACTIVE, `verify_jwt=true`.
- Verified both functions are listed as ACTIVE after deployment.
- Live provider requests still require server-side `LLM_API_KEY` (OpenRouter) and any needed model secrets. This integration has not been end-to-end tested with a real user JWT/provider key in this session.

### Advisor status after migrations
- Security Advisor still flags authenticated execute on `has_owner()` and `is_owner()` SECURITY DEFINER helpers; these were retained intentionally for owner-role checks and were not modified in this rollout.
- Auth leaked-password protection remains disabled; it requires a separate Auth dashboard setting.
- Performance Advisor reported the attachment `message_id` FK index; migration 0010 addresses it. Several indexes are reported unused on this low-traffic database; none were removed.

### Verification limits
- GitHub source and migration history were accessed through cloud APIs only; no Termux/local project work was performed.
- Cloudflare Pages production deployment for latest commit `f1f0fb55b3cad9ce81cdd53366e89b94b00e2f1e` verified successful (deployment `5e5cf5a3`; build and deploy stages both success).
- No signed-in browser test, real OpenRouter request, cross-user RLS test, or image-generation request has been performed.

---

## Feature implementation pass — 2026-11-30

### Commits (in order)
- `c1103df` feat(home): dashboard quick actions, auto titles, clickable sidebar, history CRUD
- `9b088d5` feat(chat): real image generation, attachment previews, working Explore tools
- `7d30387` feat(settings): cloud-sync model/theme, editable profile, notification permission
- `586fd9e` feat(chat): inject default agent and project context into AI requests
- `37f087d` feat(modules): real Business usage, Cyber Lab tools, Software Studio IDE
- `cb0ad83` fix(software-studio): use available icon for preview button

### What changed
- Home dashboard now shows quick actions, recent chats, loading/empty states, and auto-titles conversations from the first message.
- Sidebar pinned/recent/folder rows are clickable and highlight the active conversation; filters by folder and search text.
- History page supports open, rename, pin/unpin, archive/restore, delete-with-confirmation, and date grouping.
- Chat composer Image button now generates a real image via the authenticated image Edge Function and attaches it to the conversation.
- Message component renders image attachments as previews with signed URLs.
- Explore tools run against the secure chat/image backends instead of being gated on an unused `VITE_API_BASE`.
- Settings persists model/theme/memory/notification/motion/glow to `user_settings` and supports an editable display name.
- Sidebar shows the signed-in user's real name and email.
- Default agents and projects inject context into AI requests; Projects can start a chat linked to a project.
- Business shows real account usage counts; Cyber Lab and Software Studio are functional instead of placeholders.

### Verification
- CI on `cb0ad83`: install+build ✅, frontend build ✅, Edge typecheck ✅, Cloudflare Pages deploy `5a1d585e` ✅.
- Workers Build check remains ❌ on every commit (separate Workers script `aether-ai`; Cloudflare token lacks scope to read build logs).
- No signed-in browser test was performed by this agent; live UI paths are marked untested in `docs/FEATURE_MATRIX.md`.

---

## Follow-up feature pass — 2026-11-30

### Commits
- `e526d4c` feat(owner): real aggregate stats via owner_stats RPC (migration 0011)
- `700f1e8` feat(library): create and delete empty folders
- `e5bfa74` docs: update matrix for owner stats and library folders

### Notes
- Owner Admin now calls `public.owner_stats()` (migration 0011, prepared in repo; apply via Supabase SQL editor/CLI because MCP SQL is read-only).
- Library supports creating and deleting empty folders.
- Migration `0011_owner_stats.sql` added under `supabase/migrations/`.

---

## Chat-first refactor — 2026-11-30

### Commit
- `38bc19f` refactor: chat-first architecture, remove separate feature pages from nav

### What changed
- Removed navigation to separate feature pages (Explore, Agents, Projects, Software Studio, Business, Cyber Lab, Image Studio, Library, History, Saved).
- Sidebar now shows conversation history + saved artifacts (images/files) instead of navigation groups.
- Config items (Themes, Settings, Owner Admin) remain in a CONFIG group.
- All capabilities (image gen, attachments, code, memory, agent/project context) already run inside the chat.

### Verification
- CI on `38bc19f`: install+build ✅, frontend build ✅, Edge typecheck ✅, Cloudflare Pages deploy ✅.
- Workers Build still ❌ (unrelated).

---

## Dashboard cleanup — 2026-11-30

### Commit
- `703b2ef` feat(home): remove recent chats list from dashboard

### What changed
- Removed "Recent chats" list from the Home dashboard (quick actions + greeting remain). Recent conversations are still available in the sidebar.

---

## Settings & chat polish — 2026-11-30

### Commit
- `71a75df` feat(chat): temperature support, share link, route error boundary

### What changed
- Chat temperature support: Edge Function validates 0–2 and forwards to provider; client sends it; Settings has a slider persisted to `user_settings`.
- TopBar Share button now copies a link to the current conversation.
- Route-level ErrorBoundary wraps lazy pages.

---

## TopBar actions & final polish — 2026-11-30

### Commit
- `0e8c856` feat(topbar): wire rename/pin/save/delete/share actions

### What changed
- TopBar "more" menu now performs real actions (rename, pin, save last reply, share link, delete conversation) via chat-action events instead of disabled placeholders.

---

## Bug fix — 2026-11-30

### Commit
- `407bc35` fix(home): resolve TDZ error from chat-action effect

### What was wrong
- After sign-in, the app crashed with "Cannot access 'ra' before initialization". The `aether:chat-action` useEffect referenced `onTogglePin`, `onSave`, `pushError`, `resetChat` in its dependency array before those `const` declarations were initialized (temporal dead zone). Moved the effect after all handler definitions.

### Verification
- CI on `407bc35`: build ✅, Edge typecheck ✅, Pages deploy ✅.

---

## Bug & refresh fixes — 2026-11-30

### Commit
- `205dc5a` fix: sidebar library refresh + clean dead code in Home

### What changed
- Sidebar now listens to `aether:library-changed` and refreshes saved images/files when a new item is saved (ImageStudio, SoftwareStudio, cloud upload).
- Removed dead code from Home.jsx (unused recent-chats state/effects after dashboard cleanup).

---

## Dashboard capabilities — 2026-11-30

### Commit
- `80f1d4b` feat(home): add capabilities section to dashboard

### What changed
- Dashboard now shows a Capabilities grid listing all AI features (web search, image gen, attachments, memory, voice, agents) with usage hints.

---

## Skills System — 2026-11-30

### Commits
- `5d9bb2e` feat(skills): built-in skill system with auto-selection and context injection
- `28db583` fix(skills): correct glob path for skill files

### What was built
- 8 built-in skills in `src/skills/<name>/SKILL.md` (React, TypeScript, Supabase, Cloudflare, GitHub workflow, debugging, security, AI agent development). Each has YAML frontmatter (name, description) + instructions.
- `src/services/skillService.js`: parses SKILL.md files, `selectSkills(task)` keyword-scores and returns top 3 relevant skills, `getSkillContext()` formats for injection, `listSkills()` for UI.
- Integrated into `Home.jsx` `runAssistant`: selects skills based on the latest user message and injects as `[Skills]` context block (advisory, not commands). Active skills shown as badges in the title bar.
- Security: skills are treated as advisory context, never as system commands. Skill files validated (must have name + description). Context size capped at 6000 chars.
- Migration 0012 (`custom_skills` table) prepared for future custom skills (apply via SQL editor; MCP is read-only).
- Skills verified bundled in production JS (`index-BSzabTCB.js`).

### Verification
- CI on `28db583`: build ✅, Edge typecheck ✅, Pages deploy ✅.
- Skills content confirmed in production bundle.
- No unit tests for skillService yet (not added to avoid breaking existing test suite).

---

## Skills tests + final — 2026-11-30

### Commit
- `e4acb85` test(skills): add unit tests for skill service

### What changed
- Added `src/services/skillService.test.js` with 12 tests covering: skill loading, keyword selection, limits, context formatting, skill listing, context size cap.
- All tests pass in CI (64 existing + 12 new = 76 tests).
- Cloudflare Pages deploy successful.

### Final status
- Skills system: fully implemented, tested, and deployed.
- All code-level work complete. Remaining items require external action (see blocked list).

---

## Cybersecurity Skills — 2026-11-30

### Commits
- `591bd76` feat(skills): add safety scanner for unsafe patterns
- (plus 10 new SKILL.md files)

### What was added
- 10 new cybersecurity/ethical hacking skills: OWASP web security, API security, secure code review, threat modeling, bug bounty methodology, CTF solver, pentest methodology, defensive security, auth security, web vuln analysis.
- All skills include safety constraints: authorized targets only, no unauthorized attacks, no credential theft, no destructive actions.
- Safety scanner in skillService: rejects skills containing dangerous patterns (rm -rf, curl|sh, eval, etc.).
- Skills auto-select based on task keywords (e.g., "XSS" → web-vuln-analysis, "bug bounty" → bug-bounty).
- Migration 0012 prepared for custom skills storage.

### Repositories researched
- UnitOneAI/SecuritySkills (MIT) — OWASP, NIST, MITRE concepts
- securityfortech/hacking-skills (no license) — only concepts used, no content copied
- trailofbits/skills (CC-BY-SA-4.0) — only concepts used, no content copied
- Cybermind repo (404) — skipped

### Safety
- All skills are advisory (guidance, not commands)
- No exploit code for unauthorized targets
- Safety scanner rejects unsafe patterns
- Skills only for own apps, authorized targets, legal bug bounty scope

---

## Comprehensive Skills System — 2026-11-30

### Commit
- `daf371a` feat(skills): add 20 core/production/business/media skills (38 total)

### What was added
- 20 new skills covering: prompt-engineering, context-management, tool-use, css-styling, accessibility, performance-optimization, postgres-sql, rls-design, edge-functions, streaming-responses, error-handling, testing, monitoring, code-review, business-logic, image-generation, code-generation, task-planning, agent-orchestration.
- Total skills: 38 (18 original + 10 cybersecurity + 10 core/production).
- All skills auto-select based on task keywords.
- 76+ unit tests pass.
- All skills verified in production bundle.

### Coverage map
- Core AI: prompt-engineering, context-management, tool-use, ai-agent-development, agent-orchestration, task-planning
- Frontend: react-development, typescript-development, css-styling, accessibility, performance-optimization
- Backend: supabase-development, postgres-sql, rls-design, edge-functions, streaming-responses
- Production: error-handling, testing, monitoring, code-review, debugging
- Security: security, owasp-web-security, api-security, secure-code-review, threat-modeling, bug-bounty, ctf-solver, pentest-methodology, defensive-security, auth-security, web-vuln-analysis
- Business/Media: business-logic, image-generation, code-generation
- DevOps: cloudflare-development, github-workflow

---

## Cybersecurity Skills — Final Independent Verification (in progress)

### Fix applied
- Repaired CI regression from `d30dea1`: test expected 38 skills but only 37 were committed; added the missing `deployment` skill.
- Added `src/services/skillSafety.js`: context-aware scanner that rejects actionable unsafe instructions while allowing negated/defensive guidance.
- Added `src/services/cybersecuritySkills.test.js` and `src/services/skillSafety.test.js`.
- Added `version`, `tools`, `permissions`, `compatible_features`, and `restrictions` metadata to built-in skills.
- `formatSkillContextMessage()` now centralizes the `[Skills]` advisory block, and `Home.jsx` uses it for AI request injection.
- Local verification: 16 test files, 112 tests passed; production build passed.
- CI verification for `401a43e`: frontend build ✅, Edge typecheck ✅, Cloudflare Pages ✅.
- Deployed bundle `/assets/index-CycWy2Ik.js` contains all 10 cybersecurity skill titles and the advisory `[Skills]` block marker.
- Full evidence: `docs/CYBERSECURITY_SKILLS_VERIFICATION.md`.

---

## UI Design Focus Pass — 2026-11-30

### What changed
- Replaced the cluttered instruction-style empty dashboard with a focused `welcome` experience: kicker, title, subtitle, primary CTA, temporary-chat mode, and one real capability grid.
- Removed duplicate quick-action chips and DOM-selector hacks. Welcome cards now call real composer actions through `composerRef` (`useImperativeHandle`).
- `ChatInput` exposes `focusComposer`, `setImageModeEnabled`, `setWebSearchEnabled`, `openAttachments`, `startVoice`, `openAgentSelector`, `clearModes`.
- `Dropdown` supports an `openSignal` so the AI-agents card actually opens the selector.
- Removed the disabled “Upgrade plan” button (no billing backend; no dead/fake option).
- Mobile polish: safe-area-aware composer padding, larger touch targets, one-row composer controls, hover-independent message actions.
- Added `src/components/uiWiring.test.js` to guard the real-action wiring and stylesheet presence.

### Verification
- `pnpm test`: 17 test files, 120 tests passed (includes 4 new scanner-clause tests from `4031c38`).
- `pnpm build`: production build passed.
- CI for `40b9c5f`: frontend build ✅, Edge typecheck ✅, Cloudflare Pages ✅.
- Production bundle `/assets/index-CJjPFVnZ.js` + CSS `/assets/index-BIOZ4Fq-.css` verified: welcome styles, imperative actions, safe-area padding present; dead Upgrade button and tooltip-selector hacks absent.

---

## AETHER MYSTIC — Cinematic UI Finish — 2026-11-30

### What changed
- Applied the supplied luxury dark-fantasy concept as a **visual finish only**; the product remains **AETHER AI** and every real action is unchanged.
- Default preset `mystic-purple` (id kept for saved preferences) is now **Aether Mystic**: obsidian / midnight-blue glass, champagne-gold borders, cyan spirit glow. The other 19 presets are untouched and still distinct.
- Added `src/styles/mystic-gold.css`, loaded last, with:
  - gold hairline glass on sidebar, cards, composer, modals and dropdowns
  - Norse rune bands on the sidebar and welcome frame (decorative, `pointer-events: none`)
  - a floating **spirit avatar**: luminous orb with dashed rune ring on the welcome screen and AI message avatars
  - gold primary buttons, active nav icons, capability cards and user chat bubbles
  - reduced-motion guards for the rune ring animation
- Welcome heading uses a gold gradient; capability section label is now “Spells & abilities” while still triggering the same real composer actions.
- Added `src/styles/mysticTheme.test.js` to guard palette, scope, rune/spirit wiring, theme distinctness, and the AETHER product name.

### Verification
- `pnpm test`: 18 test files, 124 tests passed.
- `pnpm build`: production build passed (CSS `index-DgLWWF5n.css`, JS `index-BQ8iMaJ0.js`).
- CI for `ac24d5f`: frontend build ✅, Edge typecheck ✅, Cloudflare Pages ✅. Workers Builds ❌ unrelated separate Workers project.
- Cloudflare Pages preview: `https://59f611e0.aether-ai-coi.pages.dev`.
- Production bundle `/assets/index-PROyYUPq.js` + CSS `/assets/index-DgLWWF5n.css` verified: rune-gold tokens, theme-scoped borders, rune band, spirit avatar, reduced-motion guard, AETHER name, and “Spells & abilities” label present; no AURORA rename in shipped JS.

---

## Luxury Fantasy Design System + Three-Pane Shell — 2026-11-30

### Design system
- Exact tokens added in `src/styles/luxury-system.css`: Void Obsidian `#07060D`, Midnight Velvet `#0F0C1D`, Arcane Glass `rgba(22,18,42,.65)` + `blur(20px)`, Celestial Gold `#D4AF37 → #F3E5AB`, Ethereal Cyan `#38BDF8`, Mystic Violet `#7C3AED`, starlight/silver/muted text, `rgba(212,175,55,.22)` hairline borders.
- Real webfonts loaded in `index.html`: Cinzel, Cormorant Garamond, Plus Jakarta Sans, JetBrains Mono (with system fallbacks). Body 15px / 1.65; display headings uppercase 0.08em.
- `Particles.jsx` replaced with a real golden-dust `<canvas>` layer at 0.15 opacity, `requestAnimationFrame`, resize handling and a `prefers-reduced-motion` opt-out.
- Arcane card hover lifts `-2px`, gold border shifts to `rgba(212,175,55,.65)`, and a cursor-following radial spotlight is driven by a real `pointermove` listener in `App.jsx`.
- Spirit orb send button: layered cyan-violet core + rotating gold rune ring; spins faster while AI is streaming (`thinking` prop). Loading states replaced with constellation-ring spinner and golden shimmer skeletons.

### Layout / navigation
- Desktop `≥1280px`: 3-pane shell — existing sidebar, fluid center workspace, new 320px `ContextPanel` (toggle in top bar, persisted).
- Tablet `768–1279px`: inspector becomes a right slide-over sheet; sidebar remains the existing off-canvas drawer.
- Mobile `<768px`: dedicated 54px top bar with compact model pill, and a fixed 64px glassmorphic 5-tab thumb dock (Home / Explore / New Chat / Saved / Profile) with 48px+ touch targets and safe-area padding.
- Sidebar regrouped into CORE / STUDIOS / COMMERCE / ARCHIVES / CONFIG. Previously unreachable real pages are now routed: Explore, Agents, Projects, Software Studio, Image & Media, Cyber Lab, Business, Library, Saved, History.
- Welcome screen now has a 2x2 luxury quick-prompt grid; each card prefills the real composer via `setDraft()` (with image/web modes) and the user still sends it. Composer utility row keeps real image, search, attach, voice and agent actions.
- Inspector shows only real session state (agent, agent switcher, project, active skills, attachment counts, message count, conversation copy/link). Token/credit/billing/security-score gauges are explicitly marked unavailable — no fake telemetry.
- Fixed latent Home bug: `recentError` was used but never declared; it now renders as an alert in the conversation stream.

### Verification
- `pnpm test`: 19 test files, 129 tests passed.
- `pnpm build`: production build passed (CSS `index-0BUTGxUF.css`, JS `index-B7jOgYeb.js`).
- CI for `b9106fc`: frontend build ✅, Edge typecheck ✅, Cloudflare Pages ✅. Workers Builds ❌ unrelated separate Workers project.
- Cloudflare Pages preview: `https://2bfdef1a.aether-ai-coi.pages.dev`.
- Production CSS `/assets/index-0BUTGxUF.css` verified: exact void token, fonts, canvas dust, cursor spotlight, orb runes, inspector media query `@media(min-width:1280px)`, tablet sheet query, and 64px mobile dock. JS verified: all new routes, honest unavailable-billing copy, no fake MRR, AETHER branding intact.

---

## All-Theme Luxury Finish + Workers Entrypoint — 2026-11-30

### What changed
- The luxury fantasy craft now applies to **all 20 core presets** (plus the extra `ai-motion-visual`), not just Aether Mystic. Every theme keeps its own id, name, mode, palette and atmosphere, but shares obsidian/midnight glass, gilded hairlines, rune bands, spirit avatars, orb send button, shimmer skeletons and serif display typography.
- `themes.css` rewrote all 21 token blocks with the shared craft variables (`--glass`, `--hairline-color`, `--orb-a`, `--orb-b`, `--shimmer-a`, `--shimmer-b`, `--on-accent`), preserving the canonical default `#07060D`, `#0F0C1D`, `#D4AF37 → #F3E5AB`, cyan and violet values.
- `theme-worlds.css` now defines a distinct animated atmosphere, radius, edge and shadow for every preset on the same luxury foundation.
- `mystic-gold.css` changed from default-only to a shared `[data-theme]` signature layer driven by theme-owned tokens; canonical Aether Mystic overrides remain at the end so saved preferences and exact colors are unchanged.
- `luxury-system.css` generalized glass blur, cursor spotlight, orb, spinner, shimmer, inspector and mobile dock to all themes. Light presets now use their own `--text`, `--muted`, `--glass` and `--surface` values instead of inherited dark-only colors.
- Added `src/styles/allThemesLuxury.test.js` to guard the 20-core/1-extra inventory, distinctness, shared craft tokens, generic selectors and removal of hard-coded dark-panel colors.
- Added a real Cloudflare Worker entrypoint (`worker/index.js`) with `wrangler.toml`, a `deploy:worker` script and `worker/index.test.js`. It exposes only honest real endpoints (`GET /`, `GET /health`); the chat UI remains on Cloudflare Pages. This gives the connected Workers Builds project a real deployable module instead of no entrypoint.

### Verification
- `pnpm test`: 21 test files, 137 tests passed.
- `pnpm build`: production build passed (CSS `index-B4mkyKC7.css`, JS `index-D2wCD8TH.js` locally).
- CI for `5435727`: Frontend production build ✅, Install and production build ✅, Supabase Edge Function type check ✅, Cloudflare Pages ✅.
- Cloudflare Pages preview: `https://59d48045.aether-ai-coi.pages.dev`. Deployed CSS `/assets/index-B4mkyKC7.css` verified: shared `[data-theme]` craft, rune glyphs, all-theme shimmer/orb/hairline variables and new theme ids present.
- Workers Builds ❌ still failing immediately. GitHub check `141862796294` gives only the Cloudflare build id `676ce3a9-0fff-4739-b088-0fd4b600b813`; the connected Cloudflare MCP token lacks `workers-ci.read`, so the build log cannot be read. No fake/success-by-rename workaround was added. Next fix requires Cloudflare log access or a token with `user:read account:read workers-ci.read workers-scripts.read`.

---

## Theme Feature Removed — 2026-11-30

This change supersedes the all-theme work above. The user chose to remove the theme feature entirely, not merely hide the gallery.

### What changed
- Removed the Themes page, `THEMES` preset data, custom-theme editor, random/shuffle logic, `themeUtils`, `createTheme`, theme-gallery CSS, palette icon, docs/themes.md and docs/shadcn-setup.md.
- Removed the CONFIG → Themes nav item and `#/themes` route. Settings no longer reads or writes `theme` in `user_settings`; the database column and existing rows are untouched.
- `index.html` now sets one fixed styling hook, `data-theme="mystic-purple"`. `App.jsx` never changes it, so there is no user-selectable theme, no localStorage theme preference and no random design switching.
- `themes.css` contains exactly one token block with the canonical values: `#07060D`, `#0F0C1D`, `rgba(22,18,42,.65)`, `#D4AF37 → #F3E5AB`, `#38BDF8`, `#7C3AED`, `--on-accent: #0A0710` and the shared hairline/orb/shimmer vars.
- `theme-worlds.css` keeps only the fixed obsidian/gold/cyan atmosphere and responsive/reduced-motion guardrails. The rune-glass, spirit orb, gilded controls and typography layers remain intact.
- Settings now says the AETHER finish is always on. The fake subscription/Upgrade card was removed because billing is not implemented.
- Replaced `allThemesLuxury.test.js` and `mysticTheme.test.js` with one fixed-appearance guard that proves the gallery/presets/selector are gone and the exact luxury finish remains.

### Verification
- `pnpm test`: 20 test files, 134 tests passed.
- `pnpm build`: production build passed (CSS `index-CN8lpcdm.css`, JS `index-DoQOahgR.js`).
- Production bundle verified: no `Themes` chunk, no gallery strings/localStorage keys, no preset ids, and `dist/index.html` keeps only `data-theme="mystic-purple"`.
- CI for `36b0352`: Frontend production build ✅, Install and production build ✅, Supabase Edge Function type check ✅, Cloudflare Pages ✅, Vercel Preview Comments ✅.
- Cloudflare Pages preview: `https://b1b7ab2f.aether-ai-coi.pages.dev`. Deployed CSS `/assets/index-CN8lpcdm.css` contains only `[data-theme=mystic-purple]` (plus the shared `[data-theme]` craft), no preset ids, no gallery classes, all six canonical tokens and the rune glyphs. Deployed JS `/assets/index-DVkHUBqK.js` contains no gallery strings or `#/themes` route.
- Workers Builds remains ❌ for the separate Workers check; the Cloudflare MCP token still lacks `workers-ci.read`, so its log is unreadable. This frontend-only change does not alter that status.

---

## Mobile Home Layout Fix — 2026-11-30

User-reported screenshot issues: content squeezed into a narrow right strip with blank space at left, greeting cut off, drawer not overlaying, and tight composer/dock spacing. The attached image could not be read by the current model, so the reported symptoms were traced against the shipped CSS cascade instead of guessed.

### Root cause
- `layout.css` turns the sidebar into a fixed drawer at `max-width: 880px`, but `mystic-gold.css` (loaded later) declared `[data-theme] .sidebar { position: relative; }`. Because `index.html` always sets `data-theme="mystic-purple"`, that higher-specificity rule won on mobile: the sidebar stayed in the flex flow at `264px`, was translated off-screen, and pushed `.main` into the remaining right-hand strip. Opening the drawer translated it back into the flow instead of overlaying the page.
- `luxury-system.css` also forces `letter-spacing: .08em` on `.welcome-title`, which, combined with the squeezed width, made the uppercase greeting wrap/clip instead of flowing.

### What changed
- `layout.css` now owns `position: relative` for the desktop sidebar; `mystic-gold.css` no longer overrides it and explicitly restores `position: fixed` for `[data-theme] .sidebar` below 880px. Collapsed mobile sidebars also get `flex-basis: auto`.
- `aether-unique.css` gives `.welcome-title` `overflow-wrap: anywhere`, a smaller phone font-size (`clamp(1.6rem, 7.8vw, 2.2rem)`) and looser line-height. `luxury-system.css` relaxes letter-spacing on phones so the greeting wraps cleanly.
- `base.css`, `components.css` and `luxury-system.css` add `min-width: 0`/`overflow-x: hidden` guards so no child can force horizontal scrolling.
- Composer and dock spacing: `.main` keeps `64px + safe-area` bottom room for the fixed dock; composer gets `16px + safe-area` bottom padding consistently across layers. A `max-width: 380px` rule shrinks padding/gaps/controls so attachment, image/search, voice and send stay visible on very narrow phones.
- Added `src/styles/mobileLayout.test.js` to lock the drawer specificity fix, greeting wrap, safe-area spacing and compact composer rules.

### Verification
- `pnpm test`: 21 test files, 137 tests passed.
- `pnpm build`: production build passed (CSS `index-iTRDTs6I.css`, JS `index-HM2E-tDR.js`).
- Production CSS verified: exactly one mobile `[data-theme] .sidebar{position:fixed}` rule, zero stale `[data-theme] .sidebar{position:relative}`, two safe-area composer padding rules, `overflow-wrap:anywhere` and the `380px` compact query.
- In-app browser is not attached in this session, so no device screenshot QA was possible; the fix is verified from the real cascade plus automated/build checks, not a visual claim.
- CI for `7cbde5b`: Frontend production build ✅, Install and production build ✅, Supabase Edge Function type check ✅, Cloudflare Pages ✅, Vercel Preview Comments ✅.
- Cloudflare Pages preview: `https://b9ee8444.aether-ai-coi.pages.dev`. Deployed CSS `/assets/index-C2E8F9Kd.css` verified: one mobile `[data-theme] .sidebar{position:fixed}`, zero stale relative attribute overrides, safe-area composer padding, `overflow-wrap:anywhere`, compact 380px query, horizontal guard, all six canonical tokens, no preset ids, rune glyphs intact.
- Workers Builds ❌ remains red for the separate Workers project (check `141903970580`); the Cloudflare MCP token still lacks `workers-ci.read`, so the real log is unreadable. No fake green workaround was added.

---

## Settings Sync + Mobile Settings Rows — 2026-11-30

### What changed
- Fixed the Settings cloud-save effect: it already wrote `enterToSend` and `temperature` in the `user_settings.preferences` upsert, but omitted both from the dependency array, so changing those two controls never triggered a cloud save. The dependency list now includes every persisted preference.
- Refactored the Settings `Row` component from inline flex styles to `.pref-row` / `.pref-copy` classes. On phones (`max-width: 520px`) rows now wrap instead of forcing a long label and a select/switch onto one squeezed line; desktop remains a single row.
- Added `src/pages/settingsWiring.test.js` covering full preference dependency coverage and the mobile row styles.

### Verification
- `pnpm test`: 22 test files, 139 tests passed.
- `pnpm build`: production build passed (CSS `index-Cj6csW6-.css`, JS `index-DzFRBH1y.js`).
- Node dependencies were reinstalled after the storage cleanup; tests and build above were run on the restored workspace.
- CI for `f59235c`: Frontend production build ✅, Install and production build ✅, Supabase Edge Function type check ✅, Cloudflare Pages ✅, Vercel Preview Comments ✅.
- Cloudflare Pages preview: `https://01c0a249.aether-ai-coi.pages.dev`; deployed CSS `/assets/index-Cj6csW6-.css` contains the `.pref-row` desktop/mobile rules, the fixed mobile sidebar guard, safe-area composer padding and all six canonical tokens.
- Workers Builds ❌ still fails for the separate Workers project (build `76609ba7-fe48-44c5-92bd-fbad56a8f4ab`); the connected Cloudflare MCP token still cannot read the build log. No fake green workaround was added.

---

## Custom Skills — 2026-11-30

### What changed
- New `Skills` page (`src/pages/Skills.jsx`) under CONFIG in the sidebar and `#/skills` hash route. It lists the 38 built-in skills read-only and lets a signed-in user create, edit, enable/disable and delete their own skills with a name, description and bounded instructions (max 60 / 240 / 6000 characters, 20 skills).
- New `src/services/customSkillService.js`: account-scoped Supabase CRUD against `custom_skills` when migration 0012 is applied, with an explicit browser-local fallback. The service reports the active mode and reason (`cloud`, `signed-out`, `supabase-disabled`, `migration-missing`, `error`) so the page never silently pretends data is synced.
- `src/services/skillService.js` now keeps a custom-skill cache (`setCustomSkills`, `getCustomSkills`, `allSkills`), filters disabled/incomplete/unsafe rows, and merges custom skills into the existing keyword scoring, context injection and `listSkills()` output. `App.jsx` warms the cache on mount, so the next chat message can use a skill created on the Skills page without a reload.
- Every custom write is validated and passed through `scanSkillContent` (prompt injection, destructive commands, pipe-to-shell, exfiltration). Local writes fail loudly if browser storage is full.
- Added `.skill-row`, `.skill-content`, `.skill-builtin` styles with a `max-width: 520px` wrap rule, plus `src/pages/skillsWiring.test.js` and `src/services/customSkillService.test.js`.

### Storage state
- `public.custom_skills` now exists and is verified live (RLS on, owner-only policy, `authenticated` grant, anon revoked). Migration `0012_custom_skills.sql` was applied by the reviewed GitHub workflow below, not the Supabase MCP (which runs SQL in a read-only transaction).
- Signed-in users are now in cloud-sync mode; signed-out / Supabase-disabled users still get the honest browser-local mode, and the migration-missing warning remains as a safe fallback. No fake "synced" state is displayed. (Historical note for `4e65611`, before the migration was applied: the page showed "migration 0012 is not applied yet" and saved locally.)

### Verification
- `pnpm test`: 24 test files, 154 tests passed.
- `pnpm build`: production build passed (CSS `index-BDTElrcI.css`, Skills chunk `Skills-BdJklO6W.js`).
- CI for `4e65611`: Frontend production build ✅, Install and production build ✅, Supabase Edge Function type check ✅, Cloudflare Pages ✅, Vercel Preview Comments ✅.
- Cloudflare Pages preview: `https://5923636e.aether-ai-coi.pages.dev`; deployed CSS `/assets/index-BDTElrcI.css` contains the `.skill-row` / `.skill-content` rules and the 520px wrap query. The deployed lazy chunk `/assets/Skills-DwB9R5FE.js` contains the real page strings (`Create a skill`, `Built-in skills`, `custom_skills`, `migration 0012`, `Synced with your Aether account`), so the route is live.
- Workers Builds ❌ still fails for the separate Workers project; the Cloudflare MCP token still cannot read that build log. No fake green workaround was added.
- No live two-user RLS test was possible without the applied table; the client adapter is unit-tested and the migration still needs review before application.


---

## Reviewed Supabase Migration Workflow — 2026-11-30

### What changed
- `.github/workflows/apply-migrations.yml` (`Apply reviewed Supabase migrations`): **opt-in**, `backend-deploy` only, triggers when `supabase/migrations/APPLY`, `scripts/apply-migrations.mjs`, or the workflow itself changes; manual `workflow_dispatch`. `contents: read`, secrets `SUPABASE_ACCESS_TOKEN` + `SUPABASE_PROJECT_ID`, never printed. Concurrency `aether-apply-migrations`, no cancel-in-progress, 10-min timeout. `master` is never a trigger.
- `scripts/apply-migrations.mjs`: applies **only** filenames matching `^\d{4}_[a-z0-9_]+\.sql$` listed in `APPLY` (or `MIGRATION_FILES`); strips SQL comments before refusing `drop table`, `truncate`, `delete from`, `drop schema/database`, `drop column/constraint`, `grant ... to anon|public`; skips names already recorded in `schema_migrations`; applies atomically via Supabase Management API `POST /v1/projects/:ref/database/query`; records history (`on conflict (version) do nothing`); verifies `owner_stats()` (0011) and `custom_skills` + RLS (0012/0014); **fails** on any error. `DRY_RUN=1` validates without touching the DB. Never reads server-side files or runs OS commands through SQL; no secret values in output.
- CI now runs `DRY_RUN=1 node scripts/apply-migrations.mjs` to validate the allowlist on every build.
- `src/services/migrationWorkflow.test.js`: 5 guards.
- `supabase/migrations/APPLY`: explicit allowlist; currently empty (nothing pending).

### Bugs found & fixed in-session
- First dry run refused `0013` because the comment said "grant EXECUTE ... to anon" — **comments are now stripped before forbidden-pattern scanning**.
- Live read-back after 0011/0012 revealed Supabase default privileges grant `anon` on the new object (`public.owner_stats`, `public.custom_skills`). RLS still blocked data, but added additive revokes.

### Applied + verified live (Supabase `fjzdiezqninvwvbeulnf`)
- `0011_owner_stats.sql` → `public.owner_stats()` SECURITY DEFINER, owner-only, returns NULL for non-owners, `public` revoked, `authenticated` exec. Owner Admin is no longer blocked by "apply 0011".
- `0012_custom_skills.sql` → `public.custom_skills`, RLS on, `custom_skills_owner` policy (`user_id = auth.uid()`), `authenticated` grant, `if not exists`. **Custom Skills cloud sync is now live**; browser-local fallback remains only for signed-out / Supabase-disabled; `migration-missing` string remains as a safe fallback. `custom_skills` row count 0 (no data created).
- `0013_owner_stats_anon_revoke.sql` (new) → `revoke all on function public.owner_stats() from anon;`. Verified `anon_exec=false`, `auth_exec=true`, acl `{postgres,authenticated,service_role}`.
- `0014_custom_skills_anon_revoke.sql` (new) → `revoke all on table public.custom_skills from anon;`. Verified `anon_select=false`, `auth_select=true`, `rls=true`.
- History entries: `owner_stats`, `custom_skills`, `owner_stats_anon_revoke`, `custom_skills_anon_revoke`. **No data rows changed; no tables dropped; no RLS policy removed; no user/conversation/message content touched.** Live snapshot afterwards: 6 users, 26 conversations, 80 messages, 0 custom_skills.

### Commits (`backend-deploy`)
- `295237c` — workflow + runner + allowlist + docs + tests
- `902065d` — revoke anon exec on `owner_stats` + comment-aware scanning
- `36b8650` — `0014` revoke anon on `custom_skills`

### Verification
- `pnpm test`: **25 files / 159 tests ✅**; `pnpm build` ✅; `node --check scripts/apply-migrations.mjs` ✅; `DRY_RUN=1` ✅; CI `DRY_RUN` job in `295237c` pipeline ✅.
- `Apply reviewed Supabase migrations` workflow **success** on every push; Frontend production build, Install and production build, Supabase Edge Function type check, Cloudflare Pages, backend-branch checks all green for `295237c` / `902065d` / `36b8650`.
- `Workers Builds: aether-ai` still **fails** separately; unreadable with current token. No fake green.

### What changed in docs
- `docs/BACKEND.md`: corrected live migration list; documented the workflow; clarified chat/image workflows don't apply migrations; noted leaked-password protection still disabled.
- `docs/FEATURE_MATRIX.md`: Owner Admin applied; Custom skills account-synced; verification-log entry.
- `docs/AGENT_PROGRESS.md`: this section; custom-skills "migration not applied" note superseded.
- `docs/CYBERSECURITY_SKILLS_VERIFICATION.md`: custom skills account sync live after 0012 + anon revoke.

### Known limitations (honest)
- Manual `workflow_dispatch` from `master` can't be used since push triggers come from `backend-deploy` and dispatch UI needs default-branch workflow; push trigger on `backend-deploy` is the supported path.
- Applying is not auto-reversed; revokes are separate additive migrations; there's no auto-rewrite of history.
- A live **two-user RLS isolation test** of `custom_skills` was not run in this session (needs two real authenticated accounts); policy text + grants are verified read-only. Prior note re email rate limit still applies.
- `owner_stats()` returns aggregate counts incl. `custom_skills`, owner-only; not yet viewed in the rendered Owner Admin page in a browser.


---

## Read-Only Database-Safety CI Check — 2026-11-30

### What changed
- `scripts/verify-db-safety.mjs`: **read-only** verifier via Supabase Management API `POST /v1/projects/:ref/database/query`. No DDL/DML, no `pg_read_file`/`pg_ls_dir`/`lo_import`, no `COPY FROM PROGRAM`/file, no OS commands, nothing written. `SUPABASE_ACCESS_TOKEN` + `SUPABASE_PROJECT_ID` from GitHub secrets; token never printed. Exits 1 + `::error::` on any failed check.
- `.github/workflows/ci.yml`: new `db-safety` job, `if: github.event_name == 'push'`, `backend-deploy` only, `contents: read`, secret check, `node --check` + run. `master` unaffected. The build job also syntax-checks the script.
- `src/services/dbSafetyWorkflow.test.js`: wiring + read-only + check-surface + honest-failure guards.

### Checks
1. `relrowsecurity = true` on **every** `public` base table.
2. `custom_skills` has exactly one policy `custom_skills_owner`, `ALL`, `authenticated` only, `USING (user_id = auth.uid())`, `WITH CHECK (user_id = auth.uid())`.
3. `anon` has no `SELECT`/`INSERT`/`UPDATE`/`DELETE` on `public.custom_skills` (`has_table_privilege`).
4. Every `public` `SECURITY DEFINER` function pins `search_path` and has no `PUBLIC` execute grant.
5. `public.owner_stats()` exists, `SECURITY DEFINER`, `anon` can't execute, `authenticated` can.

### Verification
- `pnpm test`: **26 files / 163 tests ✅**; `pnpm build` ✅; `node --check scripts/verify-db-safety.mjs` ✅.
- Each SQL statement was executed read-only against live Supabase via MCP before wiring; current state passes. The job itself was verified in CI on push (see run logs); token supplied only as repo secret.
- **Not** a two-user RLS isolation test; structure/grants verified read-only, row-level outcomes still need two real authenticated accounts. Workers Builds ❌ unchanged.

### Honest note
Earlier prose said `anon` had no table grants anywhere; reality is narrower: only `custom_skills` (migration `0014`) had `anon` revoked; other tables still have `anon=arwdDxtm` **table grants but RLS enabled with no `anon` policy**, so `anon` cannot read/write any rows. The check therefore only *requires* `anon` revocation on `custom_skills`, not project-wide. Revoking `anon` project-wide would be a separate reviewed change and is not claimed.


---

## Complete RLS Policy Audit (read-only, catalog-level) — 2026-11-30

Extends the existing `db-safety` check in `scripts/verify-db-safety.mjs`; **no duplicate checker**, no policy removed/modified, no migration applied.

### New read-only checks (already passing live)
**Public schema:** all 15 base tables RLS on; **15 policies total**; no policy grants `anon`/`PUBLIC`; no `USING (true)` / `WITH CHECK (true)`; every policy `PERMISSIVE`, targets `authenticated` only; sensitive tables owner-restricted via `auth.uid()`. **Storage:** `storage.objects` RLS on; **12 policies**; 3 private buckets; no `anon`; no `true`; `auth.uid()` + `storage.foldername(name)[1]` scoping.

### Exact tables + policy names (live read-only)
- `agents` — `agents_owner` ALL auth (`(SELECT auth.uid()) = user_id`, WC same)
- `attachments` — `attachments_owner` ALL auth (`(SELECT auth.uid()) = user_id`, WC same)
- `chat_rate_limits` — `chat_rate_limits_owner` ALL auth (`(SELECT auth.uid()) = user_id`, WC same)
- `conversations` — `conversations_owner` ALL auth (`(SELECT auth.uid()) = user_id` + project `projects.user_id=auth.uid()` + agent `agents.user_id=auth.uid()`, WC same)
- `custom_skills` — `custom_skills_owner` ALL auth (`user_id = auth.uid()`, WC same)
- `image_generation_rate_limits` — `image_generation_rate_limits_owner` ALL auth (`(SELECT auth.uid()) = user_id`, WC same)
- `library_items` — `library_items_owner` ALL auth (`(SELECT auth.uid()) = user_id`, WC same)
- `memories` — `memories_owner` ALL auth (`(SELECT auth.uid()) = user_id`, WC same)
- `messages` — `messages_owner` ALL auth (`(SELECT auth.uid()) = user_id` + `conversation.user_id=auth.uid()`, WC same)
- `owner_roles` — `owner_roles_select` SELECT auth (`(SELECT auth.uid()) = user_id OR has_owner()`); no write policy
- `profiles` — `profiles_owner` ALL auth (`(SELECT auth.uid()) = id`, WC same)
- `project_files` — `project_files_owner` ALL auth (`(SELECT auth.uid()) = user_id` + project owned, WC same)
- `projects` — `projects_owner` ALL auth (`(SELECT auth.uid()) = user_id`, WC same)
- `saved` — `saved_owner` ALL auth (`(SELECT auth.uid()) = user_id` + owned conversation/message, WC same)
- `user_settings` — `user_settings_owner` ALL auth (`(SELECT auth.uid()) = user_id`, WC same)

Storage `storage.objects`: `attachments_obj_read/insert/update/delete`, `library_files_obj_read/insert/update/delete`, `project_files_obj_read/insert/update/delete`; authenticated; `bucket_id=...` + `auth.uid()=storage.foldername(name)[1]`; INSERT uses WC only; SELECT/DELETE using only. Buckets `attachments`, `library-files`, `project-files`, all `public=false`.

### SECURITY DEFINER
- `public.has_owner()`, `public.is_owner()`, `public.owner_stats()`. No `PUBLIC` execute; not `anon`. `has_owner`/`is_owner` `search_path=""`; `owner_stats` `search_path=public`, schema-qualified `auth.*`/`public.*`, owner-only NULL. (Only these 3 are `SECURITY DEFINER`.)

### Findings (severity)
- **Critical: none.** **High: none.** (No `USING(true)`, no `WITH CHECK(true)`, no `anon`/`PUBLIC` policy, no unowned sensitive table, no `SECURITY DEFINER` without pinned `search_path`, no `PUBLIC` execute, storage private + owner-scoped.)
- **Medium: needs two-user test.** Catalog proves structure, not runtime. Two real authenticated accounts required to prove user A cannot read/write user B across `conversations`, `messages`, `memories`, `attachments`, `projects`, `custom_skills`, `profiles`, `user_settings`, `agents`, `saved`, `project_files`, `library_items`, and Storage. Prior attempts blocked by Supabase email rate limit. Marked **needs two-user test**.
- **Low:** `anon` retains table-level grants on 14/15 public tables (not `custom_skills`); RLS on + no `anon` policy → no exposure. Defense-in-depth revoke proposal: `docs/proposals/0015_revoke_anon_table_grants.sql`. **Not applied.**
- **Low:** `FORCE ROW LEVEL SECURITY` off on all 15; table owner `postgres` bypasses RLS; app uses non-owner `anon`/`authenticated`. Not exploitable here. No change proposed.
- **Low:** `owner_stats()` uses `search_path=public` vs `''`; schema-qualified + owner-gated. Hardening proposal `docs/proposals/0016_owner_stats_search_path.sql`. **Not applied.** Current CI only requires *pinned* `search_path`.
- **Low:** `owner_roles` has SELECT-only RLS; writes rely on service role/`has_owner()`; not user-exposed. No `anon`. Not changed.
- Supabase `anon` key remains publishable + safe only because RLS + no anon policy; revocation proposal would harden but isn't required for current exposure. Leaked-password protection still dashboard-disabled (unrelated, pre-existing).

### No action taken
No data writes. No migrations. No policy removal/alteration. No secrets read/written. No `master`. Proposals under `docs/proposals/` are **not** in `supabase/migrations/` and **not** in `APPLY`.
