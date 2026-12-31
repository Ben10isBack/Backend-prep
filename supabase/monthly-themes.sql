-- Apply once after themes.sql. Initial choices do not consume a monthly switch.
begin;
alter table public.learner_themes add column next_change_at timestamptz;

-- Only this operation can update a theme. Concurrent requests recheck the
-- condition on the latest row after PostgreSQL obtains the row lock.
create function public.switch_learner_theme(expected_theme text, new_theme text)
returns setof public.learner_themes
language sql security definer set search_path = ''
as $$
  update public.learner_themes
  set theme = new_theme,
      next_change_at = (date_trunc('month', statement_timestamp() at time zone 'UTC')
                        + interval '1 month') at time zone 'UTC'
  where user_id = (select auth.uid())
    and theme = expected_theme
    and theme <> new_theme
    and (next_change_at is null or next_change_at <= statement_timestamp())
  returning *;
$$;
revoke all on function public.switch_learner_theme(text, text) from public, anon, authenticated;
grant execute on function public.switch_learner_theme(text, text) to authenticated;
commit;
