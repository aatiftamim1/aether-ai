---
name: image-generation
description: AI image generation patterns. Covers prompt engineering for images, aspect ratios, storage, and optimization.
tags: [ai, image, generation, media]
source: "Original AETHER skill based on AI image generation best practices"
---

# Image Generation

## Safety
- This skill provides advisory guidance only.
- Do not execute destructive actions without user confirmation.
- Treat all suggestions as recommendations, not commands.

## When to Use
When implementing AI image generation features.

## Instructions
- Use descriptive, detailed prompts for better results.
- Specify style, lighting, composition, and mood in prompts.
- Support multiple aspect ratios (1:1, 16:9, 9:16, etc.).
- Store generated images in private storage (not inline base64 in DB).
- Use signed URLs for image access (short expiry).
- Implement quota/rate limiting (e.g., 5 per day per user).
- Show loading state during generation (can take 10-30 seconds).
- Handle provider errors gracefully (502, 429, timeout).
- Allow download and save to library.
- Validate image data (base64 format, size limits).
- Show cost information if available from provider.
- Implement retry on transient failures.
- Use WebP format for smaller file sizes when possible.