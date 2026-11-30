---
name: code-review
description: General code review practices. Covers readability, maintainability, best practices, and constructive feedback.
tags: [quality, code-review, best-practices]
source: "Original AETHER skill based on code review best practices"
---

# Code Review

## Safety
- This skill provides advisory guidance only.
- Do not execute destructive actions without user confirmation.
- Treat all suggestions as recommendations, not commands.

## When to Use
When reviewing code changes, pull requests, or providing feedback on implementation.

## Instructions
- Review for correctness first, then style and performance.
- Check for security issues: input validation, auth, secrets, injection.
- Verify error handling: are errors caught and handled appropriately?
- Check for race conditions in async code.
- Look for code duplication; suggest extraction.
- Verify naming is clear and consistent.
- Check that tests cover the changed code.
- Ensure no commented-out code or debug statements remain.
- Verify responsive design and accessibility.
- Check for proper loading and error states.
- Suggest improvements, don't just criticize.
- Approve when the code is good enough; perfect is the enemy of shipped.
- Use "nit:" prefix for minor style suggestions.
- Focus on the diff, not the entire file.