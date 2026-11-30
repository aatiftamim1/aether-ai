---
name: typescript-development
description: TypeScript type safety, interfaces, generics, strict mode, and migration from JavaScript
source: "Original AETHER skill based on public best practices"
version: "1.0.0"
tools: "advisory guidance and project-local inspection"
permissions: "advisory guidance only; no automatic execution; no external side effects"
compatible_features: "chat, project context, code guidance"
restrictions: "own applications and authorized work only; no credential theft; no destructive operations without confirmation"
---

# TypeScript Development Skill

## When to use
When the user asks about TypeScript, type definitions, interfaces, generics, type errors, or migrating JS to TS.

## Instructions
- Enable `strict: true` in tsconfig; never disable strict checks to silence errors.
- Prefer `interface` for object shapes that may be extended; use `type` for unions, intersections, and primitives.
- Avoid `any`; use `unknown` and narrow with type guards when the type is truly unknown.
- Use generics for reusable functions and components: `function identity<T>(value: T): T`.
- Prefer `readonly` for immutable data; use `as const` for literal types.
- Use discriminated unions for state machines: `{ status: 'loading' } | { status: 'success', data: T }`.
- Use optional chaining (`?.`) and nullish coalescing (`??`) instead of manual checks.
- Prefer `Record<K, V>` over index signatures for known key sets.
- Use `satisfies` (TS 4.9+) to validate types without widening.
- Avoid type assertions (`as`) unless necessary; prefer type guards.
- Export types alongside implementations; use `export type` for type-only exports.
- Use utility types: `Partial`, `Pick`, `Omit`, `Required`, `ReturnType`.
- Prefer `enum` sparingly; use string literal unions for simple cases.
- Handle `null` and `undefined` explicitly; do not assume values are defined.