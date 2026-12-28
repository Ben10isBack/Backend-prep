begin;
create table public.learner_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique default ('learner_' || left(replace(gen_random_uuid()::text, '-', ''), 16))
    check (username collate "C" ~ '^[a-z][a-z0-9_]{2,23}$'),
  joined_at timestamptz not null default now()
);
alter table public.learner_profiles enable row level security;
revoke all on public.learner_profiles from public, anon, authenticated;
grant select, insert (user_id, username), update (username) on public.learner_profiles to authenticated;
create policy own_profile on public.learner_profiles for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
commit;
