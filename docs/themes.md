# AETHER AI — Themes

**Exactly 20 premium presets** (10 dark + 10 light), `[data-theme="id"]`, persisted.
Themes change background, sidebar, surfaces, buttons, borders, accents, glow.
Created in-app (NOT dependent on shadcn); gallery on the **Themes** page.

## Built-in 20 (src/data/themes.js + src/styles/themes.css)
Dark: Dark Void · Mystic Purple · Shadow Realm · Cosmic Galaxy · Dark Sakura ·
Inferno · Moonlight · Dragon Realm · Crystal Abyss · Eclipse.
Light: Celestial Dawn · Crystal Bloom · Sakura Dream · Angelic Sky ·
Frozen Kingdom · Golden Fantasy · Enchanted Forest · Aurora Light · Fairy Garden ·
Moonlit Garden.

## Creating themes "wahin se" (from shadcn restructure / those libraries)
These are NOT sourced from Animmaster / Skiper UI / Vengeance UI automatically:

- **Animmaster Lib**: paid pack; no theme registry; manual after purchase.
- **Skiper UI**: shadcn registry `/r/*` **401** without pro/auth; components, not full app themes.
- **Vengeance UI**: open source shadcn registry; components ship `:root`/`.dark` CSS-var
  baselines, not a 20-app-theme pack. Pull components on a readable-fs machine
  (`npx shadcn@latest add @vengeanceui/...`); then map vars per below.
- shadcn CLI itself can't run in this sandbox (`EACCES scandir /data/user/0`).

## shadcn + Tailwind restructure theme mapping
Keep exactly-20 requirement: a shadcn theme is just CSS vars; you can express each
AETHER preset in shadcn names. **Collision fix required first:** rename AETHER
`--muted` (muted text) -> `--text-muted`, so shadcn `--muted` (muted bg) +
`--muted-foreground` (text) can be used; shadcn `--accent` (hover bg) vs AETHER
`--accent` (brand) — map explicitly. See `src/lib/createTheme.js` `toShadcnVars()`.

```css
[data-theme="mystic-purple"] {
  --background: var(--bg);
  --foreground: var(--text);
  --card: var(--surface); --card-foreground: var(--text);
  --popover: var(--glass-strong); --popover-foreground: var(--text);
  --primary: var(--accent); --primary-foreground: var(--on-accent);
  --secondary: var(--surface-2); --secondary-foreground: var(--text);
  --muted: var(--surface-2); --muted-foreground: var(--text-muted);
  --accent: var(--accent-soft); --accent-foreground: var(--text); /* NOT brand */
  --border: var(--border); --input: var(--border); --ring: var(--accent); --radius: .75rem;
}
```

## Runtime authoring (additive; doesn't change built-in 20)
```js
import { createTheme, toShadcnVars } from '@/lib/createTheme';
const t = createTheme({ id:'my-void', name:'My Void', mode:'dark', vars:{ '--accent':'#22d3ee' } });
document.documentElement.insertAdjacentHTML('beforeend', `<style>${t.css}</style>`);
document.documentElement.dataset.theme = 'my-void';
```

## CLI (readable filesystem; then re-apply AETHER tokens + reduced-motion)
See docs/shadcn-setup.md. `npx shadcn@latest add theme` (shadcn v4 theme presets),
where supported; re-map AETHER `[data-theme]` afterwards; `pnpm build`.
