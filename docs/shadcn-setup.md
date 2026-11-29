# AETHER AI — shadcn + Tailwind restructure (run where shadcn CLI works)

**Why this isn't applied automatically here:** `pnpm dlx shadcn@latest init` fails in the
AntiGem/Termux sandbox with `EACCES: permission denied, scandir '/data/user/0'`
(root-level dir not readable; shadcn scans upward to fs root). Run on a machine where
that path is readable. Android sandbox otherwise: keep current Vite + custom-CSS app.

## 1) init shadcn + Tailwind (Vite supported)
```sh
cd projects/aether-ai
npx shadcn@latest init -y        # or: pnpm dlx shadcn@latest init -y
# installs Tailwind, adds components.json, `@/` alias, `cn`, base ui, CSS vars
```

## 2) CSS-var collision audit (IMPORTANT for AETHER 20-theme system)
shadcn writes `--background/--foreground/--card/--popover/--primary/--secondary/--muted/
--muted-foreground/--accent/--accent-foreground/--destructive/--border/--input/--ring/
--radius/--sidebar*`. AETHER uses `--accent/--border/--muted/--input-bg/--sidebar-bg/...`
+ `[data-theme="..."]`. Resolve BEFORE merging:
- rename AETHER `--muted` (muted **text**) -> `--text-muted`, keep shadcn `--muted` (muted **bg**);
- scope shadcn vars OR map AETHER tokens onto shadcn names per `[data-theme]`;
- order CSS so `[data-theme]` (specificity) wins; keep `prefers-reduced-motion`.

## 3) add components
### Vengeance UI (open source) — scope @vengeanceui
```sh
npx shadcn@latest add @vengeanceui/flip-text
npx shadcn@latest add @vengeanceui/morph-text
npx shadcn@latest add @vengeanceui/kinetic-text-loader
npx shadcn@latest add @vengeanceui/my-animated-button
npx shadcn@latest add @vengeanceui/pixelated-image-trail
npx shadcn@latest add @vengeanceui/cursor-card
npx shadcn@latest add @vengeanceui/logo-slider
npx shadcn@latest add @vengeanceui/shared-tooltip-avatars
npx shadcn@latest add @vengeanceui/glass-dock
npx shadcn@latest add @vengeanceui/spotlight-navbar
npx shadcn@latest add @vengeanceui/folder-preview
npx shadcn@latest add @vengeanceui/staggered-grid
npx shadcn@latest add @vengeanceui/animated-rays
```
Registry: `https://www.vengenceui.com/r/<name>.json`. GitHub `Ashutoshx7/VengenceUI`.
Docs `/docs/cli`, `/docs/install-nextjs`. Uses GSAP. (flip-text is no-dep TSX + `cn` + Tailwind + `flip-*` CSS.)

### Skiper UI — scope @skiper-ui, Next + Tailwind + Motion.dev
```sh
npx shadcn add @skiper-ui/skiper2     # FREE example (dynamic island)
npx shadcn add @skiper-ui/skiper40    # example from homepage
# Premium components need Skiper pro/login; registry /r/*.json returns 401 otherwise.
```
Docs `skiper-ui.com/docs/quick-start`. Requires `motion` (Motion.dev). **No blanket install; pick names.**

### Animmaster Lib — paid, no CLI/registry
Purchase at `animmasterlib.dev` (`/payment.html`); download components manually; drop into `components/`.
300 PRO components + Animmaster Vite Template. NOT `npm install`. NOT shadcn registry.

## 4) rebuild + verify
```sh
pnpm build
```
Re-apply AETHER tokens/20-themes + reduced-motion after integrating; verify rendered output.
