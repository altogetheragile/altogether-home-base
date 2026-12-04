-- ============= Deleting an account =============
--
-- 4 December 2026. Admin's new Delete User button, and Supabase's own dashboard, both failed with
--   update or delete on table "users" violates foreign key constraint "profiles_id_fkey"
-- Every account has a profile, and the profile's key to auth.users had no delete rule, so no
-- account could be deleted at all. Many other keys to auth.users (and to profiles) were the same.
--
-- The rule from here:
--  - A person's own records go with them (ON DELETE CASCADE): their profile, bookings, event
--    registrations, exam attempts and template use.
--  - Anything that only records who made or changed something (created_by, updated_by,
--    reviewed_by, replaced_by and the like) keeps the content and forgets the person
--    (ON DELETE SET NULL). Deleting an editor never deletes the site's content.
--
-- It works from the catalogue rather than a list of names, so a key added in the dashboard and
-- never written into a migration is covered too. Only keys with no delete rule are changed; keys
-- that already CASCADE or SET NULL are left as they are.

do $$
declare
  fk record;
  own_records constant text[] := array[
    'profiles.id',
    'bookings.user_id',
    'event_registrations.user_id',
    'exam_attempts.user_id',
    'template_usage.user_id'
  ];
  rule text;
begin
  for fk in
    select c.conname, t.relname as tbl, a.attname as col, a.attnotnull as not_null,
           rn.nspname || '.' || r.relname as target
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace tn on tn.oid = t.relnamespace
    join pg_class r on r.oid = c.confrelid
    join pg_namespace rn on rn.oid = r.relnamespace
    join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
    where c.contype = 'f'
      and tn.nspname = 'public'
      and array_length(c.conkey, 1) = 1
      and c.confdeltype in ('a', 'r')                     -- no action / restrict
      and (rn.nspname, r.relname) in (('auth', 'users'), ('public', 'profiles'))
  loop
    if (fk.tbl || '.' || fk.col) = any (own_records) then
      rule := 'cascade';
    elsif not fk.not_null then
      rule := 'set null';
    else
      raise exception 'public.%.% is NOT NULL and keys to %, but is not listed as a person''s own record: decide which it is',
        fk.tbl, fk.col, fk.target;
    end if;

    execute format('alter table public.%I drop constraint %I', fk.tbl, fk.conname);
    execute format('alter table public.%I add constraint %I foreign key (%I) references %s(id) on delete %s',
      fk.tbl, fk.conname, fk.col, fk.target, rule);
    raise notice '%.% -> % on delete %', fk.tbl, fk.col, fk.target, rule;
  end loop;
end $$;
