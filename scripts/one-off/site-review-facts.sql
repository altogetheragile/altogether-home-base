-- The two facts from the 2 December site review that live outside site_copy. Each update names
-- the text it expects, so it changes nothing if that text has already gone.

begin;

-- AgileAI is two days (duration_days already says 2), and the word is "complement".
update event_templates
   set short_description = replace(short_description, 'A practical one-day workshop', 'A practical two-day workshop'),
       target_audience   = replace(target_audience, 'how they compliment each other', 'how they complement each other')
 where id = '0659b96b-e7f3-4b07-a336-fa7fefaaf994'
   and (short_description like '%A practical one-day workshop%' or target_audience like '%how they compliment each other%');

-- British spelling in the footer description.
update site_settings
   set company_description = replace(company_description, 'organizations', 'organisations')
 where company_description like '%organizations%';

-- No chemistry sessions from 18 December to 2 January, this year and next. The slots function
-- already honours closed dates (booking_overrides); there were none, so Christmas Day was bookable.
insert into booking_overrides (booking_type_id, on_date, closed, note)
select bt.id, d::date, true, 'Christmas and New Year'
  from booking_types bt,
       (select generate_series('2026-12-18'::date, '2027-01-02'::date, '1 day') d
        union all
        select generate_series('2027-12-18'::date, '2028-01-02'::date, '1 day')) days
 where bt.slug = 'chemistry-session'
   and not exists (select 1 from booking_overrides o where o.booking_type_id = bt.id and o.on_date = days.d::date);

commit;
