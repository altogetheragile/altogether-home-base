# GSC baselines

Dated snapshots of `node scripts/gsc-report.mjs` output, kept so SEO changes can
be measured before/after. Re-run the report and save as `<YYYY-MM-DD>.txt` to add
a new snapshot, then diff against an earlier one.

- **2026-06-25.txt** — first saved baseline. Captured just after the exam + SEO
  work shipped (Jun 19-22) but before Google had re-crawled/indexed it, so it is
  effectively the *pre-change* anchor. Exam pages all "Crawled - currently not
  indexed"; sitemap 40 URLs / 0 indexed; 7 clicks / 422 impressions over 28 days.
- **2026-09-21.txt** — taken the day the URL work shipped (#710-#714) and a few
  hours after the sitemap was resubmitted, so Google has not yet recrawled the
  new course slugs. The course URLs inspected here are the **old uuids**, which
  now 308 to slugs; treat their verdicts as the equity being handed over, not as
  the state of the new addresses. See `docs/seo-request-indexing-2026-09-21.md`.
- **2026-09-22.txt** — one day after the guides went live. `agilepm-practitioner-paper-1` has
  flipped to **indexed**; on the 21st it was "crawled, currently not indexed" and had been recrawled
  and declined that same day. `professional-scrum-master` also has a guide but has not been
  recrawled since 20 June, so Google has not yet seen it: no verdict on that one.
- **2026-12-09.txt** - 22 clicks / 2.4k impressions over 28 days (up from ~5 / ~2,000 in
  September); `/exams` is the earner (14 clicks, position 18). Practitioner Paper 1 has dropped back to
  "crawled, currently not indexed" (last crawl 27 Sept). Foundation Paper 2 is "duplicate": Google
  still holds the old `agilepm-foundation---paper-2` slug as canonical (it 301s; last crawl 23 Sept)
  and the page has no guide (169 words). The PDCA post has 2.8k impressions over 90 days at
  position ~45 with no clicks.
