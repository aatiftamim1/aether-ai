---
name: accessibility
description: Web accessibility (a11y) best practices. Covers ARIA, keyboard navigation, screen readers, color contrast, and WCAG compliance.
tags: [frontend, accessibility, a11y, wcag]
source: "Original AETHER skill based on WCAG 2.1 guidelines (public standard)"
version: "1.0.0"
tools: "advisory guidance and project-local inspection"
permissions: "advisory guidance only; no automatic execution; no external side effects"
compatible_features: "chat, project context, code guidance"
restrictions: "own applications and authorized work only; no credential theft; no destructive operations without confirmation"
---

# Web Accessibility (a11y)

## Safety
- This skill provides advisory guidance only.
- Do not execute destructive actions without user confirmation.
- Treat all suggestions as recommendations, not commands.

## When to Use
When building UI components, reviewing for accessibility, or ensuring WCAG compliance.

## Instructions
- Use semantic HTML elements (button, nav, main, article) instead of divs.
- Provide alt text for images; use empty alt for decorative images.
- Ensure keyboard navigation works for all interactive elements.
- Use ARIA attributes only when semantic HTML is insufficient.
- Manage focus: trap focus in modals, restore focus on close.
- Ensure color contrast meets WCAG AA (4.5:1 normal, 3:1 large text).
- Provide visible focus indicators (outline or box-shadow).
- Use `aria-live` regions for dynamic content updates.
- Label form inputs with `<label>` or `aria-label`.
- Test with screen readers (VoiceOver, NVDA, JAWS).
- Avoid auto-playing media; provide controls.
- Use `role` and `aria-*` only when needed; prefer native elements.
- Ensure skip links for keyboard users.
- Test with keyboard-only navigation (Tab, Enter, Escape, Arrow keys).