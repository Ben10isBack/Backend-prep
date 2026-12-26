-- Run once in the project's SQL editor.
begin;
create table if not exists public.learner_progress (
 user_id uuid primary key references auth.users(id) on delete cascade,
 revision integer not null check (revision > 0),
 records jsonb not null check (jsonb_typeof(records) = 'object')
);
alter table public.learner_progress enable row level security;
revoke all on public.learner_progress from public, anon, authenticated;
grant select, insert on public.learner_progress to authenticated;
grant update (records, revision) on public.learner_progress to authenticated;
drop policy if exists own_progress on public.learner_progress;
create policy own_progress on public.learner_progress
 for all to authenticated
 using ((select auth.uid()) = user_id)
 with check ((select auth.uid()) = user_id);
commit;
