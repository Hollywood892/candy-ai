# Candy AI 2.0.1 upgrade notes

This is an independent working copy. The original source archive is not modified.

## Changes in 2.0.1
- Removed the unverified hard-coded OpenAI model identifier. `OPENAI_MODEL` must be set to a model ID enabled for the owner's API account.
- Added exact-origin CORS allowlisting with support for multiple comma-separated origins through `CLIENT_ORIGINS`.
- Added basic security response headers.
- Added a basic per-user in-memory API request limit (60 requests per minute).
- Kept Supabase user-scoped access tokens; no service-role key is used by the app.
- Updated setup guidance and version metadata.

## Verification status
- `node --check server/index.js`: passed.
- `node --check server/db.js`: passed.
- Full frontend production build: not run; dependency installation did not complete in the available execution window.
- Live Supabase, OpenAI, authentication, and deployment tests: not run. No live project was modified.

## Before deployment
1. Confirm the Candy-AI-only Supabase project URL and publishable/anon key.
2. Review the migration against that project's current schema before applying it.
3. Set `OPENAI_API_KEY`, a valid `OPENAI_MODEL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `CLIENT_ORIGINS` in the hosting environment.
4. Set Supabase Auth redirect URLs and test signup, sign-in, cross-user isolation, chat, and memory CRUD.
5. Add persistent rate limiting/abuse monitoring at the hosting edge before public launch.
