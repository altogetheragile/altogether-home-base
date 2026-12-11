-- A sitting counts its correct answers as it goes. Al, December 2026: an unfinished sitting showed
-- how many questions were answered but not how well it was going, because the score was only
-- recorded at Finish. The player now sends the correct count with each check-in.

alter table public.exam_sittings add column if not exists correct integer not null default 0;

-- A new check-in that carries the correct count. The two-argument one stays, because a page loaded
-- before this change still calls it until it is refreshed.
create or replace function public.exam_sitting_touch(p_id uuid, p_answered integer, p_correct integer)
returns void language sql security definer set search_path = public as $$
  update exam_sittings set last_seen_at = now(),
    answered = greatest(0, least(coalesce(p_answered, answered), total)),
    correct = greatest(0, least(coalesce(p_correct, correct), coalesce(p_answered, answered), total))
  where id = p_id and finished_at is null and started_at > now() - interval '1 day';
$$;
revoke all on function public.exam_sitting_touch(uuid, integer, integer) from public;
grant execute on function public.exam_sitting_touch(uuid, integer, integer) to anon, authenticated;

-- At the finish, the correct count is the score.
create or replace function public.exam_sitting_finish(p_id uuid, p_answered integer, p_score integer, p_passed boolean)
returns void language sql security definer set search_path = public as $$
  update exam_sittings set finished_at = now(), last_seen_at = now(),
    answered = greatest(0, least(coalesce(p_answered, answered), total)),
    score = greatest(0, least(p_score, total)), correct = greatest(0, least(p_score, total)), passed = p_passed
  where id = p_id and finished_at is null and started_at > now() - interval '1 day';
$$;
