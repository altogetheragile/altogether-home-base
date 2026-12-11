// The morning summary of yesterday's exam sittings, emailed to the site's admin address.
// Al, December 2026: "can I be told if people are currently doing the practitioner sample
// papers?" The live list is in Admin > Exam Activity; this is the once-a-day nudge.
//
// Called by pg_cron at 07:00 UTC (migration 20261211120000). It needs no secret from the caller,
// because it can do only one thing, at most once a day: it claims the day in
// exam_activity_digests before sending, so a second call the same day sends nothing.
// A day with no sittings is claimed and sends nothing.
//
// ?preview=1 with the service role key returns the summary as JSON and sends nothing.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { mailer } from '../_shared/mailer.ts';
import { mailFrom } from '../_shared/mailFrom.ts';
import { escapeHtml } from '../_shared/bookingGuards.ts';

type Row = { exam_id: string; mode: string; total: number; answered: number; finished_at: string | null; score: number | null; passed: boolean | null; exams: { title: string } | null };
type Line = { title: string; started: number; exam: number; practice: number; finished: number; passed: number; avg: number | null; total: number };

export function summarise(rows: Row[]): Line[] {
  const by = new Map<string, Line & { scores: number[] }>();
  for (const r of rows) {
    const title = r.exams?.title ?? 'Unknown paper';
    const l = by.get(title) ?? { title, started: 0, exam: 0, practice: 0, finished: 0, passed: 0, avg: null, total: r.total, scores: [] };
    l.started++; if (r.mode === 'exam') l.exam++; else l.practice++;
    if (r.finished_at) { l.finished++; if (r.passed) l.passed++; if (r.score !== null) l.scores.push(r.score); }
    by.set(title, l);
  }
  return [...by.values()]
    .map(({ scores, ...l }) => ({ ...l, avg: scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : null }))
    // Practitioner papers first, then the busiest.
    .sort((a, b) => Number(/practitioner/i.test(b.title)) - Number(/practitioner/i.test(a.title)) || b.started - a.started || a.title.localeCompare(b.title));
}

Deno.serve(async (req) => {
  const url = Deno.env.get('SUPABASE_URL')!;
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const db = createClient(url, service, { auth: { persistSession: false } });
  const preview = new URL(req.url).searchParams.get('preview') === '1';
  if (preview && req.headers.get('Authorization') !== `Bearer ${service}`) return new Response('Forbidden', { status: 403 });

  // Yesterday, in UTC.
  const today = new Date(); today.setUTCHours(0, 0, 0, 0);
  const from = new Date(today.getTime() - 86_400_000);
  const day = from.toISOString().slice(0, 10);

  const { data, error } = await db.from('exam_sittings')
    .select('exam_id, mode, total, answered, finished_at, score, passed, exams(title)')
    .gte('started_at', from.toISOString()).lt('started_at', today.toISOString());
  if (error) return Response.json({ sent: false, reason: error.message }, { status: 500 });
  const rows = (data ?? []) as unknown as Row[];
  const lines = summarise(rows);
  const finished = lines.reduce((n, l) => n + l.finished, 0);
  if (preview) return Response.json({ day, sittings: rows.length, finished, lines });

  // Claim the day first, so two calls cannot both send.
  const { data: claimed } = await db.from('exam_activity_digests').upsert({ day, sittings: rows.length }, { onConflict: 'day', ignoreDuplicates: true }).select('day');
  if (!claimed?.length) return Response.json({ sent: false, reason: 'already-sent', day });
  if (!rows.length) return Response.json({ sent: false, reason: 'no-sittings', day });

  const resend = mailer(Deno.env);
  const sender = mailFrom(Deno.env);
  const to = Deno.env.get('ADMIN_EMAIL') || 'admin@altogetheragile.com';
  if (!resend || !sender) return Response.json({ sent: false, reason: !resend ? 'no-key' : 'no-sender', day });
  const site = (Deno.env.get('SITE_URL') || 'https://altogetheragile.com').replace(/\/$/, '');
  const dayLabel = from.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const cell = 'padding:6px 10px;border-bottom:1px solid #D9EEEE;text-align:left';
  const html = `
    <div style="font-family:Arial,sans-serif;color:#1F2937">
      <h2 style="color:#004D4D;margin:0 0 6px">Exam Sittings, ${escapeHtml(dayLabel)}</h2>
      <p style="margin:0 0 16px">${rows.length} started, ${finished} finished.</p>
      <table style="border-collapse:collapse;font-size:14px">
        <tr style="background:#004D4D;color:#fff"><th style="${cell}">Paper</th><th style="${cell}">Started</th><th style="${cell}">Exam / Practice</th><th style="${cell}">Finished</th><th style="${cell}">Passed</th><th style="${cell}">Average Score</th></tr>
        ${lines.map((l) => `<tr><td style="${cell}">${escapeHtml(l.title)}</td><td style="${cell}">${l.started}</td><td style="${cell}">${l.exam} / ${l.practice}</td><td style="${cell}">${l.finished}</td><td style="${cell}">${l.passed}</td><td style="${cell}">${l.avg === null ? '-' : `${l.avg} / ${l.total}`}</td></tr>`).join('')}
      </table>
      <p style="margin:16px 0 0"><a href="${site}/admin/exam-activity" style="color:#004D4D">See who is sitting a paper now</a></p>
      <p style="margin:12px 0 0;font-size:12px;color:#6B7280">Sittings are anonymous: no names, emails or addresses are kept.</p>
    </div>`;
  const subject = `Exam sittings yesterday: ${rows.length} started, ${finished} finished`;
  const { error: sendErr } = await resend.emails.send({ from: sender, to: [to], subject, html });
  if (sendErr) return Response.json({ sent: false, reason: String(sendErr.message ?? sendErr), day }, { status: 502 });
  return Response.json({ sent: true, day, sittings: rows.length });
});
