---
name: prompt-engineering
description: Crafting effective prompts for LLMs. Covers system prompts, few-shot examples, chain-of-thought, structured output, and prompt optimization.
tags: [ai, prompt, llm, engineering]
source: "Original AETHER skill based on OpenAI/Anthropic prompt engineering guides (public)"
version: "1.0.0"
tools: "advisory guidance and project-local inspection"
permissions: "advisory guidance only; no automatic execution; no external side effects"
compatible_features: "chat, project context, code guidance"
restrictions: "own applications and authorized work only; no credential theft; no destructive operations without confirmation"
---

# Prompt Engineering

## When to Use
When designing prompts for AI models, optimizing AI responses, or building AI-powered features.

## Instructions
- Write clear, specific instructions; avoid ambiguity.
- Use system prompts for role/persona; user messages for tasks.
- Provide few-shot examples for complex or format-specific outputs.
- Use chain-of-thought prompting ("think step by step") for reasoning tasks.
- Request structured output (JSON) when the response needs parsing.
- Set temperature low (0.1-0.3) for factual/deterministic tasks; higher (0.7-1.0) for creative tasks.
- Include constraints explicitly: "Do not include X", "Respond in Y format".
- Use delimiters (```, ---, XML tags) to separate sections.
- Test prompts with adversarial inputs (prompt injection attempts).
- Version and track prompt changes; measure output quality.
- Keep prompts concise; remove redundant instructions.
- Use negative examples ("Do NOT do X") alongside positive ones.
- Validate AI output before using it in application logic.
- Never let user input override system-level safety instructions.