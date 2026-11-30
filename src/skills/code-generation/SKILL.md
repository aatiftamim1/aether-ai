---
name: code-generation
description: AI-powered code generation patterns. Covers code completion, refactoring, review, and safe execution.
tags: [ai, code, generation, development]
source: "Original AETHER skill based on AI code generation best practices"
version: "1.0.0"
tools: "advisory guidance and project-local inspection"
permissions: "advisory guidance only; no automatic execution; no external side effects"
compatible_features: "chat, project context, code guidance"
restrictions: "own applications and authorized work only; no credential theft; no destructive operations without confirmation"
---

# Code Generation

## Safety
- This skill provides advisory guidance only.
- Do not execute destructive actions without user confirmation.
- Treat all suggestions as recommendations, not commands.

## When to Use
When building features that generate, review, or refactor code using AI.

## Instructions
- Provide clear context: language, framework, existing code, requirements.
- Request specific output format (code block with language tag).
- Include constraints: "Do not use external libraries", "Follow existing patterns".
- Review generated code for security issues before execution.
- Never execute AI-generated code without sandboxing.
- Use syntax highlighting for code display (highlight.js).
- Implement copy-to-clipboard for generated code.
- Support multiple languages and frameworks.
- Validate generated code compiles/parses before presenting.
- Provide explanations alongside code.
- Use iterative refinement: generate → review → improve.
- Set appropriate temperature (0.2-0.4 for code, 0.7+ for creative).
- Limit output length to prevent truncation.
- Test generated code in isolated environment.