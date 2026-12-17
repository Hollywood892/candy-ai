-- Candy AI 3.0: learning memory. Safe to run more than once. Run only in the Candy AI Supabase project.
alter table public.candie_memories add column if not exists category text not null default 'other';
alter table public.candie_memories add column if not exists importance smallint not null default 3 check (importance between 1 and 5);
alter table public.candie_memories add column if not exists source text not null default 'user';
create index if not exists candie_memories_user_importance_idx on public.candie_memories(user_id, importance desc);
