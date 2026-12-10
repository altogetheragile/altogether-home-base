-- A paper says which version it is and when that version was made (Al, 10 December 2026: "add an
-- id to exams giving the version and date. Subtly"). Shown small on the start card and at the foot
-- of the results PDF, so a learner or reviewer can say which version they sat when they report a
-- fault. Set by hand when a paper's questions change; a paper without one shows nothing.
alter table public.exams add column if not exists version text;
alter table public.exams add column if not exists version_date date;
