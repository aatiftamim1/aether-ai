---
name: performance-optimization
description: Frontend and backend performance optimization. Covers lazy loading, memoization, caching, bundle size, and rendering performance.
tags: [performance, optimization, frontend, backend]
source: "Original AETHER skill based on web performance best practices"
version: "1.0.0"
tools: "advisory guidance and project-local inspection"
permissions: "advisory guidance only; no automatic execution; no external side effects"
compatible_features: "chat, project context, code guidance"
restrictions: "own applications and authorized work only; no credential theft; no destructive operations without confirmation"
---

# Performance Optimization

## Safety
- This skill provides advisory guidance only.
- Do not execute destructive actions without user confirmation.
- Treat all suggestions as recommendations, not commands.

## When to Use
When optimizing load times, reducing bundle size, or improving runtime performance.

## Instructions
- Use React.lazy + Suspense for code splitting route-level components.
- Memoize expensive computations with useMemo; event handlers with useCallback.
- Avoid unnecessary re-renders: use React.memo, proper key props, stable references.
- Lazy-load images and heavy components below the fold.
- Minimize bundle size: tree-shake, remove unused dependencies, use dynamic imports.
- Use Vite's build optimization (chunk splitting, minification).
- Implement caching: HTTP cache headers, service worker, in-memory cache.
- Avoid layout thrashing: batch DOM reads/writes.
- Use virtualization for long lists (react-window, react-virtual).
- Debounce/throttle frequent events (scroll, resize, input).
- Use Web Workers for CPU-intensive tasks.
- Monitor Core Web Vitals (LCP, FID, CLS).
- Profile with Chrome DevTools Performance tab.
- Avoid synchronous blocking in the main thread.