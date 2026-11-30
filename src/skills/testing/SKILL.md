---
name: testing
description: Testing strategies and patterns. Covers unit tests, integration tests, mocking, and test-driven development.
tags: [testing, quality, vitest, jest]
source: "Original AETHER skill based on testing best practices"
version: "1.0.0"
tools: "advisory guidance and project-local inspection"
permissions: "advisory guidance only; no automatic execution; no external side effects"
compatible_features: "chat, project context, code guidance"
restrictions: "own applications and authorized work only; no credential theft; no destructive operations without confirmation"
---

# Testing

## Safety
- This skill provides advisory guidance only.
- Do not execute destructive actions without user confirmation.
- Treat all suggestions as recommendations, not commands.

## When to Use
When writing tests, setting up test infrastructure, or improving test coverage.

## Instructions
- Write unit tests for pure functions and utilities.
- Write integration tests for component interactions and API calls.
- Use mocking (vi.mock, vi.fn) for external dependencies (Supabase, fetch).
- Test happy paths, error paths, and edge cases.
- Use `beforeEach` to reset mock state between tests.
- Test user interactions with `@testing-library/react`.
- Use descriptive test names: "does X when Y".
- Avoid testing implementation details; test behavior.
- Use `expect` assertions with specific matchers.
- Test async operations with `await` and proper cleanup.
- Use code coverage tools to identify untested paths.
- Run tests in CI before every merge.
- Keep tests fast; mock slow operations (network, DB).
- Use fixtures for test data; avoid hardcoded magic values.