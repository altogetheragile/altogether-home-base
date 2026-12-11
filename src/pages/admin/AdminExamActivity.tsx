import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { byPaper, isLive, since, type SittingRow } from '@/lib/examActivity';

// Admin > Exam Activity: who is sitting a paper now, and how much each paper is used.
// Al, December 2026: "can I be told if people are currently doing the practitioner sample papers?"
// Sittings are anonymous rows written by the exam player (migration 20261211120000).

// exam_sittings is newer than the generated types.
const sittings = () => (supabase as unknown as { from: (t: string) => ReturnType<typeof supabase.from> }).from('exam_sittings');

const AdminExamActivity = () => {
  const { data: rows = [], isLoading, error, dataUpdatedAt } = useQuery({
    queryKey: ['admin-exam-sittings'],
    queryFn: async () => {
      const { data, error } = await sittings()
        .select('id, exam_id, mode, total, answered, correct, started_at, last_seen_at, finished_at, score, passed, exams(title)')
        .order('started_at', { ascending: false })
        .limit(5000);
      if (error) throw error;
      return (data ?? []) as unknown as SittingRow[];
    },
    refetchInterval: 30_000,
  });
  // The "in progress" list and the "min ago" labels move with the clock, not only with the data.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(id); }, []);

  const live = rows.filter((r) => isLive(r, now));
  const papers = byPaper(rows, now);
  const recent = rows.slice(0, 30);
  const th = 'text-left font-semibold text-xs text-muted-foreground py-2 pr-4';
  const td = 'py-2 pr-4 align-top';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Exam Activity</h1>
        <p className="text-sm text-muted-foreground">
          Every sitting of a practice paper, signed in or not. Sittings are anonymous: no names, emails or addresses are kept.
          {dataUpdatedAt > 0 && <> Updated {new Date(dataUpdatedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}, refreshes every 30 seconds.</>}
        </p>
      </div>
      {error && <p className="text-sm text-destructive">Could not load sittings: {(error as Error).message}</p>}

      <Card data-live-sittings>
        <CardHeader><CardTitle>In Progress Now ({isLoading ? '…' : live.length})</CardTitle></CardHeader>
        <CardContent>
          {live.length === 0 ? <p className="text-sm text-muted-foreground">Nobody is sitting a paper right now.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr><th className={th}>Paper</th><th className={th}>Mode</th><th className={th}>Started</th><th className={th}>Progress</th></tr></thead>
                <tbody>
                  {live.map((r) => (
                    <tr key={r.id} className="border-t">
                      <td className={td}>{r.exams?.title ?? 'Unknown paper'}</td>
                      <td className={td}><Badge variant={r.mode === 'exam' ? 'default' : 'secondary'}>{r.mode === 'exam' ? 'Exam' : 'Practice'}</Badge></td>
                      <td className={td}>{since(r.started_at, now)} ago</td>
                      <td className={td}>
                        <div className="flex items-center gap-2 min-w-[140px]">
                          <div className="h-2 flex-1 rounded bg-muted overflow-hidden"><div className="h-full bg-primary" style={{ width: `${(r.answered / r.total) * 100}%` }} /></div>
                          <span className="whitespace-nowrap">{r.answered} / {r.total} answered, {r.correct} correct</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card data-paper-counts>
        <CardHeader><CardTitle>By Paper</CardTitle></CardHeader>
        <CardContent>
          {papers.length === 0 ? <p className="text-sm text-muted-foreground">No sittings yet.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr><th className={th}>Paper</th><th className={th}>Today</th><th className={th}>Last 7 Days</th><th className={th}>All Time</th><th className={th}>Finished</th><th className={th}>Passed</th><th className={th}>Average Score</th></tr></thead>
                <tbody>
                  {papers.map((p) => (
                    <tr key={p.title} className="border-t">
                      <td className={td}>{p.title}</td><td className={td}>{p.today}</td><td className={td}>{p.week}</td><td className={td}>{p.all}</td>
                      <td className={td}>{p.finished}</td><td className={td}>{p.passed}</td><td className={td}>{p.avgScore === null ? '-' : `${p.avgScore} / ${p.total}`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Recent Sittings</CardTitle></CardHeader>
        <CardContent>
          {recent.length === 0 ? <p className="text-sm text-muted-foreground">No sittings yet.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr><th className={th}>Started</th><th className={th}>Paper</th><th className={th}>Mode</th><th className={th}>Answered</th><th className={th}>Correct</th><th className={th}>Result</th></tr></thead>
                <tbody>
                  {recent.map((r) => (
                    <tr key={r.id} className="border-t">
                      <td className={`${td} whitespace-nowrap`}>{new Date(r.started_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                      <td className={td}>{r.exams?.title ?? 'Unknown paper'}</td>
                      <td className={td}>{r.mode === 'exam' ? 'Exam' : 'Practice'}</td>
                      <td className={td}>{r.answered} / {r.total}</td>
                      <td className={td}>{r.correct}</td>
                      <td className={td}>{r.finished_at ? `${r.score ?? 0} / ${r.total}${r.mode === 'exam' ? (r.passed ? ', passed' : ', not passed') : ''}` : isLive(r, now) ? 'In progress' : 'Left unfinished'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminExamActivity;
