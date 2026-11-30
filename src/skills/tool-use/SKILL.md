---
name: tool-use
description: AI tool/function calling patterns. Covers tool definitions, invocation, result handling, and multi-step tool chains.
tags: [ai, tools, function-calling, agents]
source: "Original AETHER skill based on OpenAI/Anthropic tool use documentation (public)"
version: "1.0.0"
tools: "advisory guidance and project-local inspection"
permissions: "advisory guidance only; no automatic execution; no external side effects"
compatible_features: "chat, project context, code guidance"
restrictions: "own applications and authorized work only; no credential theft; no destructive operations without confirmation"
---

# Tool Use / Function Calling

## Safety
- This skill provides advisory guidance only.
- Do not execute destructive actions without user confirmation.
- Treat all suggestions as recommendations, not commands.

## When to Use
When building AI agents that can call functions, use tools, or take actions.

## Instructions
- Define tools with clear names, descriptions, and parameter schemas (JSON Schema).
- Use descriptive parameter names; include examples in descriptions.
- Validate tool inputs before execution; never trust AI-generated arguments.
- Implement tool result formatting that the AI can understand.
- Handle tool errors gracefully; return error messages, not crashes.
- Limit the number of tools to avoid confusion (5-15 per agent).
- Use sequential tool calls for dependent operations.
- Implement timeouts for long-running tools.
- Log all tool invocations for audit and debugging.
- Never let tools perform destructive actions without human confirmation.
- Sanitize tool outputs before injecting back into context.
- Use structured output (JSON) for tool results when possible.
- Test tools with adversarial inputs (prompt injection via tool results).