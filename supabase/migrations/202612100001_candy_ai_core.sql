-- Candy-AI 2.0 core schema. Run ONLY in the Supabase project reserved for Candy-AI.
create extension if not exists pgcrypto;

create table if not exists public.candie_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'New conversation',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.candie_messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.candie_conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null check (char_length(content) <= 20000),
  created_at timestamptz not null default now()
);

create table if not exists public.candie_memories (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists candie_conversations_user_updated_idx on public.candie_conversations(user_id, updated_at desc);
create index if not exists candie_messages_conversation_created_idx on public.candie_messages(conversation_id, created_at);
create index if not exists candie_messages_user_idx on public.candie_messages(user_id);
create index if not exists candie_memories_user_created_idx on public.candie_memories(user_id, created_at desc);

alter table public.candie_conversations enable row level security;
alter table public.candie_messages enable row level security;
alter table public.candie_memories enable row level security;

-- Users can access only their own records. Message ownership must match the parent conversation.
drop policy if exists "Users manage own conversations" on public.candie_conversations;
create policy "Users manage own conversations" on public.candie_conversations
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own messages" on public.candie_messages;
create policy "Users manage own messages" on public.candie_messages
  for all to authenticated using (
    auth.uid() = user_id and exists (
      select 1 from public.candie_conversations c where c.id = conversation_id and c.user_id = auth.uid()
    )
  ) with check (
    auth.uid() = user_id and exists (
      select 1 from public.candie_conversations c where c.id = conversation_id and c.user_id = auth.uid()
    )
  );

drop policy if exists "Users manage own memories" on public.candie_memories;
create policy "Users manage own memories" on public.candie_memories
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.candie_conversations to authenticated;
grant select, insert, update, delete on public.candie_messages to authenticated;
grant select, insert, update, delete on public.candie_memories to authenticated;
grant usage, select on all sequences in schema public to authenticated;
