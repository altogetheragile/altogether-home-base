-- The Coaching Studio's menu link and /coach page hung on show_protected_projects, the switch that
-- also guards client projects, the backlog and the rest of the coaching tools. Hiding the studio
-- meant taking all of those down. It gets its own switch, on by default so nothing changes until an
-- admin turns it off. It only ever narrows: with Projects off, the studio stays off whatever this says.
alter table public.site_settings
  add column if not exists show_coaching_studio boolean default true;
