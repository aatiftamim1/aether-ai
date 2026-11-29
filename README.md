# AETHER AI — Luxury Fantasy UI/UX (Project 1)

**PROJECT 1 of 3** in the AETHER AI platform. This repository is **frontend-only**:
complete UI/UX design + visual structure. **No backend, no database, no real AI,
no image/security integrations, no payments.** (Those are Project 2 — Functions &
Modules — and Project 3 — Backend & Database.) Nothing here is a separate app;
it's a connected part of the same AETHER AI platform.

Built with **Vite + React + pnpm**. Zero extra design dependencies.

## Run

```sh
pnpm install
pnpm dev        # http://localhost:5173
pnpm build      # production build -> dist/
pnpm preview    # preview the build
```

## Design philosophy

Minimal · Clean · Elegant · Premium · Magical · Futuristic · Responsive.
Luxury-fantasy language: midnight-black backgrounds, deep-purple surfaces,
electric-violet accents, soft-lavender glow, crystal-inspired elements, subtle
cosmic gradients, premium glassmorphism, glowing borders, cinematic artwork.
Effects stay subtle; **readability always wins**. Honors `prefers-reduced-motion`.

## Main dashboard (conversation-first, ChatGPT-clean)

Home contains **only**: minimal top nav · AI greeting (until a conversation
starts) · chat area · user messages · AI response area · bottom chat input.
**No** tool cards, stats, project/agent cards, or permanent right panel. When a
conversation starts, the greeting disappears. (AI replies here are clearly
labeled **demo placeholders**; real streaming arrives in Project 2. No backend.)

## Chat input (premium floating, rounded glass + purple glow)

Controls: text · **attachment** · **image generation** · **web search** ·
**voice input** · **model selector** · **send orb** (magical energy). Compact.

## Sidebar (collapsible/expandable · mobile drawer)

**AETHER AI** · **New Chat** (top) · **Search Chats** · filter · **Pinned** ·
**Recent history** · **Folders** · expandable groups · **Profile** + Settings ·
**Upgrade plan**.

```
MAIN      Home · Explore · AI Agents · Projects
STUDIO    Software Studio · Image Studio · Cyber Lab · Business & Earnings
PERSONAL  Library · History · Saved · Themes · Settings
```

(Also reachable: New Chat, Search Chats.) Every module has its own page; nothing
is dumped on Home.

## Top navigation (minimal)

Sidebar toggle · current page title · model selector (where appropriate) ·
Share · More-options menu.

## Layouts

Desktop: fixed/collapsible sidebar + flexible chat; chat dominates; no permanent
right widget panel. Mobile (<880px): full-screen chat, compact header, sidebar
**drawer**, floating input, touch targets, mobile history; no clutter. Tablet,
Android, iPhone supported.

## 20 Themes (exactly)

Persisted to `localStorage`. Selecting one changes background, sidebar, chat
surfaces, buttons, borders, accents, and glow. Gallery on the **Themes** page.

**Dark (1–10):** Dark Void · Mystic Purple · Shadow Realm · Cosmic Galaxy ·
Dark Sakura · Inferno · Moonlight · Dragon Realm · Crystal Abyss · Eclipse.
**Light (11–20):** Celestial Dawn · Crystal Bloom · Sakura Dream · Angelic Sky ·
Frozen Kingdom · Golden Fantasy · Enchanted Forest · Aurora Light · Fairy Garden ·
Moonlit Garden.

## Animation (subtle premium)

Page transitions · sidebar animation · glowing active states · limited magical
particles · elegant loading (typing dots + skeleton + spinner) · smooth message
appearance · subtle crystal sheen · orb pulse. `prefers-reduced-motion` honored.

## Design system

Tokens: `src/styles/tokens.css`. Themes: `src/styles/themes.css`.
Base / layout / components / animations in `src/styles/`.
Reusable components in `src/components/` (Buttons via `.btn`, Inputs, GlassCard,
Dropdown, Modal, Tooltip, nav, chat, etc.).

## Structure

```
src/
  main.jsx  App.jsx
  styles/   tokens themes base layout components animations
  components/ Icon GlassCard PageHeader Dropdown Modal Sidebar TopBar ChatInput Message Particles
  pages/    Home SearchChats Explore Agents Projects SoftwareStudio Business
            CyberLab ImageStudio Library History Saved Themes Settings
  data/     themes.js navigation.js mockData.js   (demo data, NOT a backend)
```

## Honesty

This is **Project 1 scope**. All "data" is illustrative frontend demo; **no real
revenue/profit, security findings, AI output, or persistence** is produced.
Business numbers are zeroed placeholders; Cyber Lab is authorized-defensive
structure only; Software Studio is visual structure. Nothing is fabricated.

## Next

Project 2 (Functions & Modules) wires real AI chat, tools, modules, theming
controls to this UI without redesigning it; Project 3 (Backend & Database) adds
PostgreSQL/Supabase, auth, RLS, APIs, storage, payments, jobs, and connects it.
