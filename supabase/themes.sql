begin;
create table public.learner_themes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null check (theme in ('grass','water','fire','electric','ghost','eevee'))
);
alter table public.learner_themes enable row level security;
revoke all on public.learner_themes from public, anon, authenticated;
grant select, insert (user_id, theme) on public.learner_themes to authenticated;
create policy read_own_theme on public.learner_themes
  for select to authenticated using ((select auth.uid()) = user_id);
create policy choose_own_theme on public.learner_themes
  for insert to authenticated with check ((select auth.uid()) = user_id);
commit;
