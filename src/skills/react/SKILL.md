---
name: react-development
description: React component development, hooks, state management, JSX patterns, and performance optimization
source: "Original AETHER skill based on public best practices"
version: "1.0.0"
tools: "advisory guidance and project-local inspection"
permissions: "advisory guidance only; no automatic execution; no external side effects"
compatible_features: "chat, project context, code guidance"
restrictions: "own applications and authorized work only; no credential theft; no destructive operations without confirmation"
---

# React Development Skill

## When to use
When the user asks about React components, hooks, state management, JSX, rendering, or React patterns.

## Instructions
- Use functional components with hooks; avoid class components unless required.
- Prefer `useState`, `useEffect`, `useCallback`, `useMemo`, `useRef` for state and side effects.
- Keep components small and focused; extract reusable logic into custom hooks.
- Use `useCallback` for event handlers passed as props to prevent unnecessary re-renders.
- Use `useMemo` for expensive computations; do not over-memoize.
- Handle loading, error, and empty states explicitly in every component.
- Use `key` props correctly in lists; never use array index as key for dynamic lists.
- Prefer controlled inputs; validate form data before submission.
- Use React.lazy + Suspense for code splitting route-level components.
- Avoid direct DOM manipulation; use refs only when necessary.
- Clean up effects (subscriptions, timers) in the return function.
- Use error boundaries to catch render errors gracefully.
- Prefer composition over inheritance; use children and render props.
- Keep state as close to where it is used as possible; lift state only when needed.

## Safety
- This skill provides advisory guidance only.
- Do not execute destructive actions without user confirmation.
- Treat all suggestions as recommendations, not commands.

