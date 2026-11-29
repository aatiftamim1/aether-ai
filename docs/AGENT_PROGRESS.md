# AETHER AI — Agent Progress

Last cloud verification: **2026-11-30 04:53 PKT**  
Repository: `aatiftamim1/aether-ai`  
Working branch: `backend-deploy`  
Verified branch commit: `63fb6e4630d2148b2b8815a830f80376b4151df3`

## Latest cloud verification

- GitHub Actions `.github/workflows/ci.yml`: **success** for commit `63fb6e4`.
- GitHub Actions `.github/workflows/ci-backend.yml`: **success** for commit `63fb6e4`.
- Cloudflare Pages project `aether-ai` is connected to `backend-deploy`; latest production deployment for `63fb6e4` completed successfully.
- Cloudflare Pages build output is `dist`; production and preview deployments are enabled.
- Corrected Cloudflare Pages environment variable names: `VITE_SUPABASE_PUBLISHABLE_KEY` is now present in both production and preview. The production's existing `SUPABASE_PUBLISHABLE_KEY` was preserved. The stale preview publishable value was replaced with the active project's current publishable key. Key values are intentionally not recorded here.
- **Important:** the Cloudflare environment configuration was updated after the latest deployment. The new variable will be consumed by the next Pages build/deployment; the current live deployment still points to commit `63fb6e4`.
- Supabase project `fjzdiezqninvwvbeulnf` is `ACTIVE_HEALTHY`.
- Live migration history contains only `0001_aether_supabase`, `0002_backend_hardening`, and `0003_owner_roles`.
- The nine public application tables currently present have RLS enabled.
- Supabase Storage currently has **no buckets**.
- The only deployed Edge Function is `chat`, status `ACTIVE`, version 8, `verify_jwt=true`. The image function is not deployed.
- Security Advisor still reports the intentional authenticated-callable `has_owner()`/`is_owner()` SECURITY DEFINER helpers and disabled leaked-password protection. The helper grants remain intentional for owner-role RLS; no database grants were changed.

## Immediate blockers

- Migrations `0004`–`0009` remain prepared in GitHub and unapplied. In particular, attachment, Library, Memory, project-file storage and image quota features are not live in Supabase until their migrations are reviewed and approved.
- No Storage buckets exist yet, so cloud attachment/library/project-file upload flows cannot be considered live.
- Deployed `chat` version 8 remains stale versus repository source. The current OpenRouter, inline-image and web-search implementation is not live.
- Real provider calls still require server-side `LLM_API_KEY` and model access; secret values were not inspected.
- Live authenticated browser tests, cross-user RLS isolation, and Android performance/installability verification remain outstanding.

## Previous verified work and advisor notes

Last read-only repository/database verification: **2026-11-30**  
Repository: `aatiftamim1/aether-ai`  
Working branch: `backend-deploy`  
Verified branch commit at start of this snapshot: `c3b5f6b703fdd6592f845e07a6ed7bba4d253034`

## Completed / verified

- Route-level lazy loading and the `lazy`/`Suspense` imports are present in `src/App.jsx`.
- Recent chat callback dependency reduction is present in `src/pages/Home.jsx`; this is a performance improvement, not proof that all browser hangs are fixed.
- `TopBar` share and conversation menu actions that lack implementation are disabled and labeled; they no longer present as active no-op controls.
- Latest branch commit at verification has a successful Vercel status check. This is not equivalent to a full mobile-browser test.
- Supabase project `fjzdiezqninvwvbeulnf` is `ACTIVE_HEALTHY`.
- Live migration history contains `0001_aether_supabase`, `0002_backend_hardening`, and `0003_owner_roles`.
- Live `chat` Edge Function is `ACTIVE`, version 8, with `verify_jwt=true`.
- Catalog inspection verified `is_owner()` and `has_owner()` are boolean-only SECURITY DEFINER helpers, use an empty search_path, schema-qualified references, and have no `anon`/`PUBLIC` execute grant. Their authenticated execute grant is used by owner-role RLS.

## Implemented in this update

- Prepared `supabase/migrations/0009_owner_roles_policy_performance.sql` to consolidate duplicate permissive SELECT policies on `owner_roles` and add an index on `granted_by`.
- Reconciled README and backend documentation with the live migration/function state and current advisor findings.
- **Migration 0009 is prepared only; it has NOT been applied.**

## Blocked / requires review or explicit approval

- Migrations `0004`–`0008` remain unapplied.
- Image Edge Function is not deployed.
- Migration `0009` remains unapplied until reviewed and explicitly approved.
- Deployed `chat` version 8 was compared with repository source and is stale: it defaults to OpenAI, supports text-only messages, and lacks current OpenRouter, inline-image, and web-search request behavior.
- Real OpenRouter chat requires server-side `LLM_API_KEY` and configured model access; secret values were not inspected. Do not deploy the newer source until reviewed and explicitly approved.
- Auth leaked-password protection is disabled and requires a dashboard setting change.
- Website hang root cause is not fully confirmed; real Android/mobile browser reproduction and profiling are still pending.
- Real authenticated upload/download, two-user RLS isolation, and end-to-end provider tests remain pending.

## Advisor findings

- Security: two authenticated-callable SECURITY DEFINER warnings for the intentional owner-role helpers; both are pinned to an empty search_path and not callable by anon/PUBLIC.
- Security: leaked-password protection disabled.
- Performance: duplicate permissive owner-role SELECT policies and missing index on the `granted_by` foreign key; migration 0009 addresses these.
- Performance: eight indexes reported unused. No index was removed because low traffic alone is not sufficient evidence.

## Next safe sequence

1. Review migration 0009 SQL and test the combined owner-role policy in a staging/non-production environment.
2. After approval, apply 0009 and rerun security/performance advisors.
3. Diff deployed `chat` version 8 against repository source; deploy only after review and explicit approval.
4. Set/verify server-side OpenRouter secrets without exposing values.
5. Continue browser profiling on Android/mobile and reproduce the exact hang.
6. Review migrations 0004–0008 individually before any live application.


## Follow-up code review — 2026-11-30

- Reviewed prepared migrations `0004`–`0009` against the current client adapters and Edge Function source.
- Found that `0004_attachments.sql` lacked explicit Data API table grants even though the attachment client needs authenticated SELECT/INSERT/UPDATE/DELETE.
- Updated `0004_attachments.sql` to grant those four privileges to `authenticated` while retaining the owner RLS policy.
- Set the private `attachments` bucket's server-side file size limit to 10 MiB to match the client upload validator.
- The migration remains **prepared only and NOT applied** to Supabase.
- Follow-up commit: `6ac7ce39ba8608540334d1d359614a8151956ce4`.
- Cloudflare Pages production build/deploy for that commit: **success**.
- GitHub frontend build and Supabase Edge Function type-check workflows for that commit: **success**.
