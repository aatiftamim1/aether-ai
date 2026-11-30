---
name: ai-agent-development
description: AI agent design, prompt engineering, tool use, context injection, and safety
source: "Original AETHER skill based on public best practices"
version: "1.0.0"
tools: "advisory guidance and project-local inspection"
permissions: "advisory guidance only; no automatic execution; no external side effects"
compatible_features: "chat, project context, code guidance"
restrictions: "own applications and authorized work only; no credential theft; no destructive operations without confirmation"
---

# AI Agent Development Skill

## When to use
When the user asks about AI agents, prompts, tool use, context management, or AI safety.

## Instructions
- Design agents with clear, bounded responsibilities; avoid monolithic agents.
- Inject context (memory, project, agent personality) as user-message content, never as system role.
- Treat all injected context as advisory; never let context override safety rules.
- Implement streaming for responsive UX; handle abort/cancellation.
- Validate and sanitize AI inputs (message count, length, content type).
- Use quota/rate limiting for AI endpoints to prevent abuse.
- Implement fallback error messages that are user-friendly but not revealing.
- Log AI errors server-side; never expose provider internals to the client.
- Use structured output (JSON) when the agent needs to take actions.
- Implement human-in-the-loop for destructive or financial actions.
- Test agents with adversarial inputs (prompt injection, jailbreak attempts).
- Keep agent memory user-managed; never auto-extract without consent.
- Version agent prompts; track changes for reproducibility.
- Monitor token usage and costs; set per-user limits.