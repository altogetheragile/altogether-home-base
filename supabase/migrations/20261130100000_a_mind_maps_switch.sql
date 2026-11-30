-- Mind Map Studio, at /mind-map, gets its own switch (docs/MIND_MAPS.md).
--
-- It sits apart from show_ai_tools on purpose: the AI tools are off for the public on this site,
-- and the studio is meant to be used by anyone, signed in or not. Off unless a site turns it on,
-- like every module but a freelancer's basics (packages/ui/src/modules.ts). An admin sees the page
-- either way, with a banner saying it is hidden.

alter table public.site_settings
  add column if not exists show_mind_maps boolean;
