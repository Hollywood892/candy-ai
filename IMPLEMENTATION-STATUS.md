# Candy AI 3.0 — status (2026-12-17)

## New in 3.0
- Animated Candy: an original, stylized SVG character (curly brown hair, purple top). She breathes, sways, blinks at random, and her curls bounce. She has 10 expressions (neutral, happy, laugh, love, thinking, surprised, sad, wink, playful, listening), and the model picks one for every reply. Her lips move while she talks. Tap her and she reacts.
- Voice: replies are read aloud with the phone's own voice, with lip-sync. You can turn it off in Settings. Mic input works in Chrome.
- Learning memory: after each exchange the server picks out up to 3 lasting facts about the user, skips duplicates, and saves them with a category and importance. The most relevant memories go into each reply. A memory panel shows what she knows, and anything can be removed. Learning can be turned off.
- Persona settings: the name she calls you, and how she should act.
- On the phone and in the cloud: chats, memories and settings are cached in IndexedDB and open offline. Messages sent offline are queued and delivered when you're back online. Everything syncs with Supabase. The app installs as a PWA with an offline shell. You can save a backup file to the phone and restore it, and restoring also pushes memories back to the cloud.
- The server also serves the built app, so one deploy runs both.
- Content rule: friendly, playful and helpful, with no explicit sexual content.

## Database
- Live tables are candie_conversations / candie_messages / candie_memories in the Candy-only Supabase project.
- Run supabase/migrations/202612170001_candy_v3_learning_memory.sql to add category, importance and source to candie_memories. The server still works without it, saving content only.
- The core migration file was renamed to the candie_* tables so it matches the live schema.

## Verified
- vite build passes. node --check passes on the server.
- Tested in a mobile-sized browser with a mocked API: sign-in screen, chat, mood change, the "remembered" toast, and the memory panel. No errors.

## Still needed to go live
1. An OpenAI API key (paid) and model ID in the server env.
2. Run the 3.0 migration in the Candy Supabase project.
3. Deploy the server (Render, Railway or Fly) with npm run build && npm start, and set CLIENT_ORIGINS and Supabase Auth redirect URLs to the live URL.
4. Open the URL in Chrome on the phone and use Add to Home screen.
