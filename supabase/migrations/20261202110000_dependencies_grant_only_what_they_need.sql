-- backlog_item_dependencies grants only what the previous migration says. On production the API
-- roles still get every privilege on a new table by default, anon included, so the grants there
-- were wider than written. Row level security already kept anon out (its one policy is for
-- authenticated); this makes the grants say the same.

revoke all on public.backlog_item_dependencies from anon;
revoke all on public.backlog_item_dependencies from authenticated;
grant select, insert, delete on public.backlog_item_dependencies to authenticated;
