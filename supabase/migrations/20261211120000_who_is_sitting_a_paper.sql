-- Who is sitting a paper. Al, December 2026: "are we able to tell if people are doing exams on
-- our website? ... can I be told if people are currently doing the practitioner sample papers?"
-- We could not: a finished paper was saved only for a signed-in learner, and most are not signed
-- in. A sitting is now one anonymous row: which paper, which mode, when it started, when it was
-- last touched, how far through, and the score at the end. No name, email, IP or user id.

create table if not exists public.exam_sittings (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  mode text not null check (mode in ('exam', 'practice')),
  total integer not null check (total > 0),
  answered integer not null default 0,
  started_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  finished_at timestamptz,
  score integer,
  passed boolean
);
create index if not exists exam_sittings_started_idx on public.exam_sittings (started_at desc);
create index if not exists exam_sittings_live_idx on public.exam_sittings (last_seen_at desc) where finished_at is null;

alter table public.exam_sittings enable row level security;
drop policy if exists "Admins read sittings" on public.exam_sittings;
create policy "Admins read sittings" on public.exam_sittings for select using (public.is_admin());
-- No insert or update policy: the player writes only through the three functions below, which
-- check what they are given. Admins read through the policy above; the grant only lets the API
-- role reach the table at all (Supabase no longer grants new tables to it).
grant select on public.exam_sittings to authenticated;
grant select, insert, update, delete on public.exam_sittings to service_role;

create or replace function public.exam_sitting_start(p_exam_id uuid, p_mode text, p_total integer)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if p_mode not in ('exam', 'practice') or p_total is null or p_total < 1 or p_total > 500 then return null; end if;
  if not exists (select 1 from exams where id = p_exam_id and status = 'published') then return null; end if;
  insert into exam_sittings (exam_id, mode, total) values (p_exam_id, p_mode, p_total) returning id into v_id;
  return v_id;
end $$;

create or replace function public.exam_sitting_touch(p_id uuid, p_answered integer)
returns void language sql security definer set search_path = public as $$
  update exam_sittings set last_seen_at = now(), answered = greatest(0, least(coalesce(p_answered, answered), total))
  where id = p_id and finished_at is null and started_at > now() - interval '1 day';
$$;

create or replace function public.exam_sitting_finish(p_id uuid, p_answered integer, p_score integer, p_passed boolean)
returns void language sql security definer set search_path = public as $$
  update exam_sittings set finished_at = now(), last_seen_at = now(),
    answered = greatest(0, least(coalesce(p_answered, answered), total)),
    score = greatest(0, least(p_score, total)), passed = p_passed
  where id = p_id and finished_at is null and started_at > now() - interval '1 day';
$$;

revoke all on function public.exam_sitting_start(uuid, text, integer) from public;
revoke all on function public.exam_sitting_touch(uuid, integer) from public;
revoke all on function public.exam_sitting_finish(uuid, integer, integer, boolean) from public;
grant execute on function public.exam_sitting_start(uuid, text, integer) to anon, authenticated;
grant execute on function public.exam_sitting_touch(uuid, integer) to anon, authenticated;
grant execute on function public.exam_sitting_finish(uuid, integer, integer, boolean) to anon, authenticated;

-- The daily summary is sent at most once a day: the function claims the day here first.
create table if not exists public.exam_activity_digests (
  day date primary key,
  sent_at timestamptz not null default now(),
  sittings integer not null default 0
);
alter table public.exam_activity_digests enable row level security;
-- No policies, so a signed-in user reads nothing; only the digest function (service role) writes.
grant select on public.exam_activity_digests to authenticated;
grant select, insert, update, delete on public.exam_activity_digests to service_role;

-- Every morning at 07:00 UTC, ask the digest function to send yesterday's summary. The address
-- comes from this project's vault ('project_url'), set by hand per project, so another site built
-- from this repository does not call ours, and a project without it simply sends nothing.
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;
select cron.unschedule('exam-activity-digest') where exists (select 1 from cron.job where jobname = 'exam-activity-digest');
select cron.schedule('exam-activity-digest', '0 7 * * *', $cron$
  select net.http_post(
    url := s.decrypted_secret || '/functions/v1/exam-activity-digest',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := '{}'::jsonb)
  from vault.decrypted_secrets s where s.name = 'project_url';
$cron$);
