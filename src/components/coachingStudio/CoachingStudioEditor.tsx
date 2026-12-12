import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { sendToBacklog, sentMessage, sourceLabel } from '@/lib/backlog/send';
import { Loader2, Send, Sparkles, FileJson, FileText, ArrowRight, Check, Compass } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useProjectArtifactMutations } from '@/hooks/useProjectArtifacts';
import { useDebouncedCallback } from 'use-debounce';
import { SaveToProjectDialog } from '@/components/projects/SaveToProjectDialog';
import {
  CoachingSession,
  HarvestedItem,
  HarvestDestination,
  PathStep,
  HARVEST_DESTINATIONS,
  destinationMeta,
  emptyCoachingSession,
  parseCoachingSession,
} from '@/types/coachingSession';
import { toolForStep, prettySlug } from '@/config/pathTools';
import { colors } from '@/theme/colors';
import { ToolBar } from '@/components/tools/ToolBar';
import { signInFirst, peekStash, clearStash, SAVE_REASON, COACH_REASON } from '@/lib/auth/signInFirst';

const STASH_KEY = 'coaching-studio';

const TEAL = colors.deepTeal;
const ORANGE = colors.orange;
const SESSION_STRETCH = 'If this conversation went really well, what would be different afterwards?';
const newId = () => crypto.randomUUID();

const downloadText = (text: string, filename: string, mime: string): void => {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

interface CoachingStudioEditorProps {
  initialData?: CoachingSession;
  artifactId?: string;
  projectId?: string;
}

export function CoachingStudioEditor({ initialData, artifactId, projectId }: CoachingStudioEditorProps = {}) {
  const isArtifact = Boolean(artifactId && projectId);
  // Coaching Studio keeps no draft, so work put aside before signing in comes back from the stash.
  const [session, setSession] = useState<CoachingSession>(() => {
    if (initialData) return parseCoachingSession(initialData) ?? emptyCoachingSession();
    const stashed = peekStash<CoachingSession>(STASH_KEY);
    return (stashed && parseCoachingSession(stashed)) || emptyCoachingSession();
  });
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [harvesting, setHarvesting] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  const [started, setStarted] = useState<boolean>(() => {
    const from = initialData ?? peekStash<CoachingSession>(STASH_KEY);
    return from ? (parseCoachingSession(from)?.transcript.length ?? 0) > 0 : false;
  });
  useEffect(() => clearStash(STASH_KEY), []);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const scrollRef = useRef<HTMLDivElement>(null);
  const isFirstRender = useRef(true);

  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedProjectId = searchParams.get('projectId') || projectId;
  const { updateArtifact } = useProjectArtifactMutations();

  const performArtifactSave = useDebouncedCallback(async (s: CoachingSession) => {
    if (!artifactId || !projectId) return;
    setSaveStatus('saving');
    try {
      await updateArtifact.mutateAsync({ id: artifactId, updates: { data: { ...s } } });
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2000);
    } catch {
      setSaveStatus('error');
      setTimeout(() => setSaveStatus('idle'), 3000);
    }
  }, 1500);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (isArtifact) performArtifactSave(session);
  }, [session]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [session.transcript, busy]);

  const callCoach = async (conversation: CoachingSession['transcript']) => {
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke('coach-reflect', {
        body: {
          tool: 'coaching-session',
          cellTag: 'SESSION',
          question: session.topic ? `The person wants to talk about: ${session.topic}` : 'What would make this conversation useful to you today?',
          stretch: SESSION_STRETCH,
          conversation,
          mode: 'session',
        },
      });
      if (error) throw error;
      const message = data?.next_question || data?.reflection;
      if (message) setSession((s) => ({ ...s, transcript: [...s.transcript, { role: 'coach', text: message }] }));
    } catch {
      toast.error('The coach is unavailable right now. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const begin = () => {
    // The coach runs on an AI service that needs an account. Signed out, it used to fail with
    // "The coach is unavailable right now", which was not true and told them nothing.
    if (!user) {
      signInFirst(navigate, COACH_REASON, { key: STASH_KEY, data: session });
      return;
    }
    setStarted(true);
    callCoach([]);
  };

  const send = () => {
    const text = input.trim();
    if (!text || busy) return;
    const next = [...session.transcript, { role: 'user' as const, text }];
    setSession((s) => ({ ...s, transcript: next }));
    setInput('');
    callCoach(next);
  };

  const harvest = async () => {
    if (session.transcript.filter((t) => t.role === 'user').length === 0) {
      toast.info('Have a little of the conversation first, then harvest it.');
      return;
    }
    setHarvesting(true);
    try {
      const { data, error } = await supabase.functions.invoke('coach-harvest', {
        body: { conversation: session.transcript },
      });
      if (error) throw error;
      const items: HarvestedItem[] = Array.isArray(data?.items)
        ? data.items.map((i: { text: string; destination: HarvestDestination; rationale: string }) => ({
            id: newId(),
            text: i.text,
            destination: i.destination,
            rationale: i.rationale,
            sent: false,
          }))
        : [];
      setSession((s) => ({ ...s, summary: data?.summary || s.summary, harvested: items }));
      if (items.length === 0) toast.info('Nothing obvious to harvest yet. Keep talking and try again.');
      else toast.success('Harvested. Review where each thing could go.');
    } catch {
      toast.error('The harvest is unavailable right now. Please try again.');
    } finally {
      setHarvesting(false);
    }
  };

  const setDestination = (id: string, destination: HarvestDestination) =>
    setSession((s) => ({ ...s, harvested: s.harvested.map((h) => (h.id === id ? { ...h, destination } : h)) }));
  const markSent = (id: string) =>
    setSession((s) => ({ ...s, harvested: s.harvested.map((h) => (h.id === id ? { ...h, sent: true } : h)) }));

  const sendHarvested = async (item: HarvestedItem) => {
    if (item.destination === 'note') {
      markSent(item.id);
      toast.success('Kept as a note in this session');
      return;
    }
    if (item.destination === 'backlog') {
      if (!preselectedProjectId) {
        toast.info('Save this session to an initiative first, then items can be sent to its backlog.');
        return;
      }
      try {
        const result = await sendToBacklog({
          projectId: preselectedProjectId, artifactId: artifactId || 'coaching-session', fromType: 'coaching-session',
          source: sourceLabel('Coaching Studio', session.topic || 'a coaching session'),
          items: [{ key: `harvest:${item.id}`, title: item.text, description: item.text, level: 'story' }],
        });
        markSent(item.id);
        (result.created > 0 ? toast.success : toast.info)(sentMessage(result));
      } catch (e) {
        toast.error(`Could not send to backlog: ${e instanceof Error ? e.message : 'try again'}`);
      }
      return;
    }
    // goal, probe, benefit, persona, agreement: record it here and open the
    // destination tool so the person can place it. The item and where it went
    // stay captured in this session's harvest.
    const meta = destinationMeta(item.destination);
    if (meta.route) {
      const url = preselectedProjectId ? `${meta.route}?projectId=${preselectedProjectId}` : meta.route;
      window.open(url, '_blank');
      markSent(item.id);
      toast.success(`Opened ${meta.label}. This item is recorded in the harvest.`);
    }
  };

  // Suggest a Path (6.9a): a guide-mode offer. Synthesise a scenario from what the
  // session already holds (no extra AI call), call recommend-pattern, and map each
  // step to a pipeline tool. Permissioned and end-of-session, badged as guide.
  const synthesiseScenario = (): string => {
    const parts: string[] = [];
    if (session.topic) parts.push(session.topic);
    if (session.summary) parts.push(session.summary);
    session.harvested.forEach((h) => parts.push(`${h.destination}: ${h.text}`));
    let s = parts.join('. ').trim();
    if (s.length < 10) s = session.transcript.filter((t) => t.role === 'user').map((t) => t.text).join(' ').trim();
    return s;
  };

  const suggestPath = async () => {
    const scenario = synthesiseScenario();
    if (scenario.length < 10) { toast.info('Have a little more of the conversation, then I can suggest a path.'); return; }
    setSuggesting(true);
    try {
      const { data, error } = await supabase.functions.invoke('recommend-pattern', { body: { scenario } });
      if (error) throw error;
      if (!data?.success) { toast.error(data?.error || 'Could not suggest a path right now.'); return; }
      const steps: PathStep[] = (data.data?.steps || []).map(
        (st: { order?: number; artifactId: string; techniqueIds?: string[]; rationale?: string }) => {
          const tool = toolForStep(st.artifactId, st.techniqueIds || []);
          return {
            order: typeof st.order === 'number' ? st.order : 0,
            artifactId: st.artifactId,
            techniqueIds: st.techniqueIds || [],
            rationale: st.rationale || '',
            toolRoute: tool?.route,
            toolName: tool?.name,
          };
        },
      );
      setSession((s) => ({ ...s, suggested_path: { diagnosis: data.data?.diagnosis || '', generatedAt: new Date().toISOString(), steps } }));
      toast.success('Here is a path from where you are.');
    } catch (e) {
      const ctx = (e as { context?: { json?: () => Promise<{ error?: string }> } })?.context;
      const body = ctx?.json ? await ctx.json().catch(() => null) : null;
      toast.error(body?.error || 'Could not reach the recommender. Please try again.');
    } finally {
      setSuggesting(false);
    }
  };

  const openStep = (idx: number) => {
    const step = session.suggested_path?.steps[idx];
    if (!step?.toolRoute) return;
    const url = preselectedProjectId ? `${step.toolRoute}?projectId=${preselectedProjectId}` : step.toolRoute;
    window.open(url, '_blank');
    setSession((s) =>
      s.suggested_path
        ? { ...s, suggested_path: { ...s.suggested_path, steps: s.suggested_path.steps.map((st, i) => (i === idx ? { ...st, opened: true } : st)) } }
        : s,
    );
  };

  const handleSaveToProject = () => {
    if (!user) {
      signInFirst(navigate, SAVE_REASON, { key: STASH_KEY, data: session });
      return;
    }
    setSaveDialogOpen(true);
  };
  const handleSaveComplete = (projId: string) => {
    toast.success('Coaching session saved to initiative');
    navigate(`/projects/${projId}`);
  };

  const toMarkdown = (): string => {
    const lines = ['# Coaching Session', ''];
    if (session.topic) lines.push(`Topic: ${session.topic}`, '');
    lines.push('## Conversation', '');
    session.transcript.forEach((t) => lines.push(`**${t.role === 'user' ? 'Me' : 'Coach'}:** ${t.text}`, ''));
    if (session.summary) lines.push('## Summary', '', session.summary, '');
    if (session.harvested.length) {
      lines.push('## Harvested', '');
      session.harvested.forEach((h) => lines.push(`- [${destinationMeta(h.destination).label}]${h.sent ? ' (sent)' : ''} ${h.text}`));
    }
    if (session.suggested_path) {
      lines.push('', '## Suggested path', '');
      if (session.suggested_path.diagnosis) lines.push(session.suggested_path.diagnosis, '');
      session.suggested_path.steps.forEach((st) =>
        lines.push(`${st.order}. ${st.toolName || prettySlug(st.artifactId)}${st.rationale ? `. ${st.rationale}` : ''}`),
      );
    }
    return lines.join('\n');
  };

  const handleExportJson = () => { downloadText(JSON.stringify(session, null, 2), 'coaching-session.json', 'application/json'); toast.success('JSON exported'); };
  const handleExportMarkdown = () => { downloadText(toMarkdown(), 'coaching-session.md', 'text/markdown'); toast.success('Markdown exported'); };

  return (
    <div className="space-y-6">
      <ToolBar
        isArtifact={isArtifact}
        saveStatus={saveStatus}
        onSave={handleSaveToProject}
        hasOwnWork={started}
        exports={[{ label: 'JSON', icon: FileJson, onSelect: handleExportJson }, { label: 'Markdown', icon: FileText, onSelect: handleExportMarkdown }]}
      />

      <div>
        <label className="text-xs font-bold tracking-wide text-muted-foreground">WHAT WOULD YOU LIKE TO THINK ABOUT? (OPTIONAL)</label>
        <Input value={session.topic} onChange={(e) => setSession((s) => ({ ...s, topic: e.target.value }))} placeholder="A decision, a stuck conversation, a goal you are circling" className="mt-1" disabled={started} />
      </div>

      {!started && !user && (
        <p className="text-sm text-muted-foreground" data-testid="coach-needs-account">
          The coach needs a free account. Sign in or create one, and you come straight back here with your topic kept.
        </p>
      )}
      {!started ? (
        <Button onClick={begin} className="text-white" style={{ backgroundColor: TEAL }}>
          <Sparkles className="mr-1.5 h-4 w-4" /> {user ? 'Start the conversation' : 'Sign in to start'}
        </Button>
      ) : (
        <div className="rounded-lg border border-border bg-white">
          <div ref={scrollRef} className="max-h-[420px] space-y-3 overflow-y-auto p-4">
            {session.transcript.map((t, i) => (
              <div key={i} className={`flex ${t.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${t.role === 'user' ? 'bg-muted text-foreground' : 'text-white'}`}
                  style={t.role === 'coach' ? { backgroundColor: TEAL } : undefined}
                >
                  {t.text}
                </div>
              </div>
            ))}
            {busy && (
              <div className="flex justify-start">
                <div className="rounded-lg px-3 py-2 text-sm text-white" style={{ backgroundColor: TEAL }}>
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 border-t border-border p-3">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder="Type your reply..."
              disabled={busy}
            />
            <Button onClick={send} disabled={busy || !input.trim()} size="icon"><Send className="h-4 w-4" /></Button>
          </div>
        </div>
      )}

      {started && (
        <div>
          <Button variant="outline" onClick={harvest} disabled={harvesting}>
            {harvesting ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1.5 h-4 w-4" />}
            Harvest this conversation
          </Button>
        </div>
      )}

      {(session.summary || session.harvested.length > 0) && (
        <div className="rounded-lg border border-border bg-muted/40 p-4">
          <h2 className="mb-1 text-lg font-semibold" style={{ color: TEAL }}>Harvest</h2>
          {session.summary && <p className="mb-3 text-sm text-muted-foreground">{session.summary}</p>}
          <div className="space-y-3">
            {session.harvested.map((h) => (
              <div key={h.id} className="rounded-md border border-border bg-white p-3">
                <p className="text-sm font-medium">{h.text}</p>
                {h.rationale && <p className="mt-0.5 text-xs text-muted-foreground">{h.rationale}</p>}
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <select
                    value={h.destination}
                    onChange={(e) => setDestination(h.id, e.target.value as HarvestDestination)}
                    disabled={h.sent}
                    className="rounded-md border border-border bg-background p-1.5 text-xs"
                  >
                    {HARVEST_DESTINATIONS.map((d) => (
                      <option key={d.value} value={d.value}>{d.label}</option>
                    ))}
                  </select>
                  {h.sent ? (
                    <span className="flex items-center gap-1 text-xs font-medium text-green-700"><Check className="h-3.5 w-3.5" /> Sent</span>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => sendHarvested(h)}>
                      {h.destination === 'note' ? 'Keep' : h.destination === 'backlog' ? 'Send to backlog' : 'Open tool'}
                      {h.destination !== 'note' && <ArrowRight className="ml-1 h-3.5 w-3.5" />}
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Suggest a Path (6.9a): guide-mode, permissioned, badged distinct from the coach. */}
      {(session.harvested.length > 0 || session.summary) && (
        <div className="rounded-lg border-2 p-4" style={{ borderColor: ORANGE }}>
          <div className="mb-1 flex items-center gap-2">
            <span className="rounded px-1.5 py-0.5 text-[10px] font-bold text-white" style={{ backgroundColor: ORANGE }}>GUIDE</span>
            <h2 className="text-lg font-semibold" style={{ color: ORANGE }}>Suggest a path</h2>
          </div>
          {!session.suggested_path ? (
            <>
              <p className="mb-3 text-sm text-muted-foreground">
                Would it help if I stepped out of coaching for a moment and suggested a path from here, grounded in the Knowledge Base? You can ignore it, or open any step.
              </p>
              <Button size="sm" style={{ backgroundColor: ORANGE, color: TEAL }} disabled={suggesting} onClick={suggestPath}>
                {suggesting ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Compass className="mr-1.5 h-4 w-4" />}
                Suggest a path
              </Button>
            </>
          ) : (
            <div className="space-y-3">
              {session.suggested_path.diagnosis && <p className="text-sm text-muted-foreground">{session.suggested_path.diagnosis}</p>}
              <ol className="space-y-2">
                {session.suggested_path.steps.map((step, i) => (
                  <li key={i} className="rounded-md border border-border bg-white p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900">{step.order}. {step.toolName || prettySlug(step.artifactId)}</p>
                        {step.rationale && <p className="mt-0.5 text-xs text-muted-foreground">{step.rationale}</p>}
                      </div>
                      {step.toolRoute && (
                        step.opened ? (
                          <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-green-700"><Check className="h-3.5 w-3.5" /> Opened</span>
                        ) : (
                          <Button size="sm" variant="outline" className="shrink-0" onClick={() => openStep(i)}>Open <ArrowRight className="ml-1 h-3.5 w-3.5" /></Button>
                        )
                      )}
                    </div>
                  </li>
                ))}
              </ol>
              <Button size="sm" variant="ghost" onClick={() => setSession((s) => ({ ...s, suggested_path: undefined }))}>Dismiss path</Button>
            </div>
          )}
        </div>
      )}

      <SaveToProjectDialog
        open={saveDialogOpen}
        onOpenChange={setSaveDialogOpen}
        artifactType="coaching-session"
        artifactName={session.topic ? `Coaching: ${session.topic}`.slice(0, 80) : 'Coaching session'}
        artifactDescription={`${session.transcript.length} turns, ${session.harvested.length} harvested`}
        artifactData={session}
        preselectedProjectId={preselectedProjectId || undefined}
        onSaveComplete={handleSaveComplete}
      />
    </div>
  );
}
