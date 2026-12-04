# FreeLLMAPI hosting assessment and AETHER AI alternative

## Hosting decision

FreeLLMAPI is not deployed inside AETHER AI. The connected Cloudflare account currently rejects the Containers applications API with an account-plan error stating that deploying Containers requires the Workers Paid plan. Cloudflare's Containers guidance also states that container filesystems are not durable storage; applications must keep durable state outside the container disk.

FreeLLMAPI's own deployment documentation stores its SQLite database (including provider configuration and encrypted credentials) in a persistent Docker volume at `/app/server/data`. Running it on an ephemeral container disk would risk losing configuration and data after restarts or replacement. Therefore, no FreeLLMAPI container was created and no SQLite data was placed on ephemeral storage.

## Cloudflare-native alternative

AETHER AI can optionally use the `aether-ai-preview` Cloudflare Worker with its Workers AI binding. The authenticated `/chat` route, `/health`, and `/models` endpoint are deployed on the preview Worker. The selected text model is `@cf/meta/llama-3.1-8b-instruct-fast` (the older FP8 model ID was deprecated). This is a separate provider path, not a claim that the FreeLLMAPI server itself is hosted or that its full provider catalog has been reproduced.

Configure the Cloudflare Pages build environment variable:

- `VITE_CLOUDFLARE_AI_URL`: base URL of the authenticated `aether-ai-preview` Worker (without a trailing slash).

The Worker verifies the Supabase user JWT through Supabase Auth and calls the existing `consume_chat_quota` RPC using the caller's public key and JWT. It validates message shape before consuming quota, only accepts the AETHER Pages origin, and returns OpenAI-compatible SSE chunks to the existing chat client. It does not use a service-role key. It accepts only the allowed AETHER Pages origin, and it does not fall back to a paid provider when its Workers AI allocation is exhausted.

## Provider capabilities and limits

Cloudflare currently includes 10,000 Workers AI Neurons per day at no charge on Workers Free. Usage above that daily allocation is billed on Workers Paid at $0.011 per 1,000 Neurons. This is not a second-provider fallback: it is Cloudflare billing for Workers AI inference. The current account's Containers API reported that Workers Paid is required for Containers, but Workers AI itself is available on Free and Paid plans.

- OpenCode remains the default and keeps the existing `LLM_API_*` configuration.
- NaraRouter remains independently selectable and uses only the existing `LLM_API_KEY_1`, `LLM_API_URL_1`, and `LLM_MODEL_CORE_1` secrets.
- Cloudflare Workers AI is an optional text-only provider using the model configured in the preview Worker.
- The current Workers AI preview model is text-only and does not support image/vision input, web search, or tool-calling. Agent mode must use OpenCode or NaraRouter.
- No provider secret is stored in browser preferences. Provider selection is a non-secret account preference.
- No Supabase secrets, Auth/JWT settings, RLS policies, schema, or migrations are changed by this integration.

## Verification status

The provider-selection path and frontend routing are committed on PR #12's head branch. GitHub Actions must pass before treating the code change as validated. A live authenticated chat request through the Workers AI Worker still requires an end-to-end session test; CI or a health endpoint alone is not proof of model inference.
