-- The two things a Product Backlog item could not hold (docs/PRODUCT_BACKLOG_STANDARD.md, "A PBI").
--
-- 1. Its id in another tool, so a second export to Jira, Azure DevOps or Businessmap updates the
--    item it made the first time rather than making another. One item can be in several tools, so
--    it is a map by tool: {"jira": "ZOO-12", "azure-devops": "4521", "businessmap": "88"}.
--
-- 2. Depends on: an item that must be Done before this one (the lion waits on its enclosure). An
--    item can wait on several and be waited on by several, so it is a table of pairs. Both items
--    sit in the same Initiative, an item never waits on itself, and deleting either item deletes
--    the pair. Nothing here enforces the order: like Jira's "blocks", it is shown, not policed.

alter table public.backlog_items
  add column if not exists external_ids jsonb not null default '{}'::jsonb;

comment on column public.backlog_items.external_ids is
  'Its id in other tools, by tool: {"jira": "ZOO-12", "azure-devops": "4521"}. Lets a second export update, not duplicate.';

create table if not exists public.backlog_item_dependencies (
  item_id uuid not null references public.backlog_items(id) on delete cascade,
  depends_on_id uuid not null references public.backlog_items(id) on delete cascade,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (item_id, depends_on_id),
  constraint an_item_does_not_wait_on_itself check (item_id <> depends_on_id)
);

comment on table public.backlog_item_dependencies is
  'item_id cannot be Done until depends_on_id is. Shown, not enforced.';

create index if not exists backlog_item_dependencies_depends_on_idx
  on public.backlog_item_dependencies (depends_on_id);

-- Whoever may reach both items may link them: backlog_items' own policies decide, because the
-- subqueries below run under them. The two must be in the same Initiative.
alter table public.backlog_item_dependencies enable row level security;

create policy "Whoever reaches both items manages the dependency"
  on public.backlog_item_dependencies
  for all to authenticated
  using (
    exists (
      select 1 from public.backlog_items i, public.backlog_items d
      where i.id = item_id and d.id = depends_on_id
        and i.project_id is not distinct from d.project_id
    )
  )
  with check (
    exists (
      select 1 from public.backlog_items i, public.backlog_items d
      where i.id = item_id and d.id = depends_on_id
        and i.project_id is not distinct from d.project_id
    )
  );

grant select, insert, delete on public.backlog_item_dependencies to authenticated;
grant select, insert, update, delete on public.backlog_item_dependencies to service_role;
