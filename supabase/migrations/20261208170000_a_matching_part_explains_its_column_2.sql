-- A matching part's Column 2 explained once, for the whole part (Al, 8 December 2026, after Vic's
-- review asked for "a full set of rationale" on matching questions). Each row's own reference
-- explains its answer; this explains every option in Column 2, so a learner who chose G can read
-- why G was not it. Repeated on every row of the part, as part_instruction is.
alter table public.questions add column if not exists part_rationale text;
