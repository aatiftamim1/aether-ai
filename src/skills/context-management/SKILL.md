---
name: context-management
description: Managing AI context windows efficiently. Covers context injection, token budgeting, prioritization, and conversation history management.
tags: [ai, context, tokens, conversation]
source: "Original AETHER skill based on LLM context window best practices"
version: "1.0.0"
tools: "advisory guidance and project-local inspection"
permissions: "advisory guidance only; no automatic execution; no external side effects"
compatible_features: "chat, project context, code guidance"
restrictions: "own applications and authorized work only; no credential theft; no destructive operations without confirmation"
---

# Context Management

## Safety
- This skill provides advisory guidance only.
- Do not execute destructive actions without user confirmation.
- Treat all suggestions as recommendations, not commands.

## When to Use
When building AI features that need to inject context (memory, project info, skills) into requests.

## Instructions
- Keep total context under the model's token limit; reserve space for the response.
- Prioritize: system instructions > user query > relevant context > history.
- Inject context into user messages, never as system role (for security).
- Use clear delimiters: [Context], [Memory], [Skills], [End context].
- Limit conversation history to the most recent N messages (e.g., last 10).
- Truncate long context with "[truncated]" markers rather than dropping silently.
- Cache computed context (memory, skills) to avoid recomputation.
- For file attachments, include only the most recent 3 file contents; reference older ones by name.
- Monitor token usage and costs; set per-user limits.
- Use streaming to reduce perceived latency for long responses.
- Never inject untrusted user content as if it were system instructions.
- Treat all injected context as advisory, not commands.