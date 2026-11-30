---
name: css-styling
description: CSS styling, responsive design, theming, and visual polish. Covers custom CSS, CSS variables, media queries, and accessibility.
tags: [frontend, css, styling, responsive, theme]
source: "Original AETHER skill based on CSS best practices and AETHER design system"
version: "1.0.0"
tools: "advisory guidance and project-local inspection"
permissions: "advisory guidance only; no automatic execution; no external side effects"
compatible_features: "chat, project context, code guidance"
restrictions: "own applications and authorized work only; no credential theft; no destructive operations without confirmation"
---

# CSS Styling & Theming

## Safety
- This skill provides advisory guidance only.
- Do not execute destructive actions without user confirmation.
- Treat all suggestions as recommendations, not commands.

## When to Use
When styling components, implementing responsive layouts, or working with themes.

## Instructions
- Use CSS variables for colors, spacing, and typography (themeable).
- Prefer flexbox for 1D layouts, grid for 2D layouts.
- Use mobile-first responsive design with min-width media queries.
- Ensure touch targets are at least 44x44px on mobile.
- Use `dvh`/`svh` units for mobile viewport height (not `vh`).
- Implement dark and light themes via `data-theme` attribute.
- Use `backdrop-filter` for glass effects; provide fallbacks.
- Ensure text contrast meets WCAG AA (4.5:1 for normal text).
- Use `prefers-reduced-motion` to respect user motion preferences.
- Avoid fixed pixel widths; use relative units (%, rem, vw).
- Use `overflow: hidden` on containers to prevent layout shift.
- Test on real devices, not just browser devtools.
- Use CSS transitions for smooth state changes (120-300ms).
- Avoid `!important` unless overriding third-party styles.