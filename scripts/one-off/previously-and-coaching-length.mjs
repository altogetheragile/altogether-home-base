// Two more answers from Al on 2 December 2026, after site-review-facts.mjs.
//
//   "(elapsed)" becomes a "Previously" line. It read as an apology, five times over on About. This
//   replaces the convention chosen on 25 September (credentials-brought-up-to-date.mjs).
//   Coaching length: it depends, weekly is best, usually 6 to 12 weeks. Said beside "On request".
//
//   node scripts/one-off/previously-and-coaching-length.mjs            # shows every change
//   node scripts/one-off/previously-and-coaching-length.mjs --apply

import { readFileSync } from 'node:fs';

const env = Object.fromEntries(
  readFileSync(new URL('../../.env', import.meta.url), 'utf8')
    .split('\n').filter((l) => l.includes('=') && !l.trim().startsWith('#'))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '')]),
);
const URL_BASE = env.VITE_SUPABASE_URL, KEY = env.SUPABASE_SERVICE_ROLE_KEY;
if (!URL_BASE || !KEY) throw new Error('Need VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env');
const APPLY = process.argv.includes('--apply');
const headers = { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' };

const EDITS = [
  { key: "about.credentials.list", from: "ABC Assessor (elapsed) - interviewed professional membership candidates\n", to: "", why: "moved to Previously" },
  { key: "about.credentials.list", from: "Management 3.0 Facilitator (elapsed)\n", to: "", why: "moved to Previously" },
  { key: "about.credentials.list", from: "\nScrum Master (elapsed)", to: "\nPreviously: ABC Assessor, Management 3.0 Facilitator, Scrum Master", why: "one line for what has lapsed" },
  { key: "about.hero.tags", from: "\nABC Assessor (elapsed)", to: "", why: "a lapsed credential is not a headline tag" },
  { key: "home.founder.credentials", from: "\nABC Assessor (elapsed)", to: "", why: "the home page shows current credentials" },
  { key: "coaching.why.items", from: "  {\n    \"label\": \"ABC Assessor (elapsed)\",\n    \"desc\": \"Interviewed professional membership candidates for the Agile Business Consortium\"\n  },\n  {\n    \"label\": \"Management 3.0 (elapsed)\",\n    \"desc\": \"Trained as a licensed facilitator - energising people, teams, and organisations\"\n  },\n", to: "  {\n    \"label\": \"Previously\",\n    \"desc\": \"Assessor for the Agile Business Consortium, and a licensed Management 3.0 facilitator\"\n  },\n", why: "two lapsed cards become one" },
  { key: "coaching.services", from: "\"packageNote\": \"Pricing discussed during your free chemistry session\"", to: "\"packageNote\": \"It depends on what you bring: weekly is best, usually for 6 to 12 weeks. Pricing discussed during your free chemistry session.\"", why: "a typical length beside On request" },
  { key: "coaching.services", from: "\"packageNote\": \"Engagement length discussed during your free chemistry session\"", to: "\"packageNote\": \"It depends on the team: weekly is best, usually for 6 to 12 weeks. Details discussed during your free chemistry session.\"", why: "a typical length beside On request" },
];

// page, label and hint come back too: an upsert is an insert as far as the not-null constraints
// are concerned, so sending only the key and the value fails on `page` and writes nothing.
const rows = await (await fetch(`${URL_BASE}/rest/v1/site_copy?select=key,page,value,label,hint`, { headers })).json();
const before = Object.fromEntries(rows.map((r) => [r.key, r.value]));
const meta = Object.fromEntries(rows.map((r) => [r.key, { page: r.page, label: r.label ?? '', hint: r.hint ?? '' }]));

// Apply in memory first, so a key edited twice sees the first edit.
const after = { ...before };
const problems = [];
for (const edit of EDITS) {
  const current = after[edit.key];
  if (current === undefined) { problems.push(`${edit.key} is not in the database`); continue; }
  if (!current.includes(edit.from)) {
    problems.push(`${edit.key} does not contain ${JSON.stringify(edit.from)} - it may already have been changed`);
    continue;
  }
  after[edit.key] = current.split(edit.from).join(edit.to);
}

const changed = Object.keys(after).filter((k) => after[k] !== before[k]);

console.log(`\n=== ${EDITS.length} edits across ${changed.length} entries ===\n`);
for (const edit of EDITS) {
  console.log(`  ${edit.key}`);
  console.log(`    - ${edit.from}`);
  console.log(`    + ${edit.to}`);
  console.log(`      (${edit.why})\n`);
}

if (problems.length) {
  console.error('REFUSING TO WRITE. Nothing matched for:\n  ' + problems.join('\n  '));
  process.exit(1);
}

// Nothing may disappear that was not meant to. Every entry should be the same length give or
// take the deliberate edits, so a value replaced wholesale by accident is caught.
for (const key of changed) {
  const drift = Math.abs(after[key].length - before[key].length);
  if (drift > 200) { console.error(`REFUSING: ${key} changed by ${drift} characters, which is more than these edits account for.`); process.exit(1); }
}

if (!APPLY) {
  console.log('Dry run. Nothing written. Re-run with --apply.\n');
  console.log('Left alone: about.timeline.list still says when each was gained, which is still true.\n');
} else {
  const body = changed.map((key) => ({ key, ...meta[key], value: after[key] }));
  const res = await fetch(`${URL_BASE}/rest/v1/site_copy?on_conflict=key`, {
    method: 'POST',
    headers: { ...headers, Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  console.log(`Written. ${changed.length} entries updated, every one undoable from the editor.\n`);
}
