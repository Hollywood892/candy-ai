# Candy AI 2.0.1 — branded secure foundation

This is a separate upgrade copy of the original Candy AI starter. The original ZIP remains unchanged.

## Included in this first upgrade pass
- Supabase Auth sign-in/sign-up in the browser.
- Supabase-backed conversations, messages, and saved memory.
- Per-user data access enforced by PostgreSQL Row Level Security (RLS).
- Server-side OpenAI Responses API; the OpenAI key stays on the server.
- Request authentication: the backend verifies the Supabase access token before serving private API routes.
- Champagne-gold and charcoal visual identity, with clearer product positioning and mobile-friendly presentation.
- Improved Candy operating instructions for proactive planning, truthful task status, and privacy.
- Existing React chat, conversation list, saved-memory panel, and browser voice features retained.

## Required configuration
Create `.env` from `.env.example` and set the server-only values:

```env
OPENAI_API_KEY=...
OPENAI_MODEL=the-model-enabled-for-your-API-project
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_ANON_KEY=your_publishable_or_anon_key
PORT=3001
CLIENT_ORIGIN=http://localhost:5173
```

For Vite, set these frontend environment values in the deployment's frontend environment (or `.env.local` for local development):

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your_publishable_or_anon_key
```

The Supabase publishable/anon key is intended for client use when RLS is correctly enabled. **Never use or expose a Supabase service-role/secret key in the frontend.**

## Database setup
1. Confirm the target Supabase project is the one reserved for Candy-AI. Do not run this migration in Snapp Social.
2. In that project's SQL Editor, run `supabase/migrations/202612100001_candy_ai_core.sql`.
3. Confirm email-auth settings and allowed redirect URLs in Supabase Auth.
4. Configure the environment variables above.

The migration creates only `conversations`, `messages`, and `memories`, enables RLS, and adds user-ownership policies. It does not delete or modify existing tables. If the target project already has tables with these names, stop and inspect the schema before running it.

## Run locally
Requires Node.js 20+.

```bash
npm install
npm run dev
```

Vite serves the frontend at `http://localhost:5173`; Express serves the API on port 3001. For a production build use `npm run build`.

## Important deployment/security checklist
- Set all secrets in the hosting provider's environment settings; do not commit `.env`.
- Configure HTTPS, comma-separated exact CORS origins in CLIENT_ORIGINS, Supabase Auth redirect URLs, and email confirmation policy. Set OPENAI_MODEL to a model ID enabled for your API account; the app deliberately does not guess a model ID.
- The API includes a basic per-user in-memory request limit and JSON body-size limit. Add edge/proxy rate limiting, persistent abuse monitoring, backups, and operational alerts before public launch.
- Add automated tests for cross-user access denial, auth expiry, memory CRUD, conversation CRUD, and failed model requests.
- Do not deploy until the target Supabase project and migration have been verified.

## Known remaining work
This is the foundation, not a claim that every planned feature is finished. Tool execution/approval workflows, semantic memory retrieval, ElevenLabs voice integration, project/task boards, observability, automated tests, and deployment configuration remain future phases. Current browser voice input/output depends on browser support and is not an ElevenLabs integration. No autonomous action is performed by the model in this build; it only uses the API and UI capabilities actually wired in.

## Original source
The starting source was retained separately as `candy-ai-project(2).zip` in the user's Library. This folder is the independent Candy AI 2.0.1 working copy.


### Existing Candy Supabase database
This build is aligned to the existing `candie_conversations`, `candie_messages`, and `candie_memories` tables in the Candy-only Default Supabase project. Do not run the legacy `supabase/migrations/202612100001_candy_ai_core.sql` migration against that project: it creates generic table names and is not needed for the existing schema. Keep the Social/Snapp Supabase project separate and untouched.
