import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { sendToBacklog, sentMessage, sourceLabel } from '@/lib/backlog/send';
import { storyMapFromJourney, STORY_MAP_SEED_KEY } from '@/lib/journeyMap/seedStoryMap';
import { supabase } from '@/integrations/supabase/client';
import { Sparkles, RotateCcw, Save, Image, FileText, FileJson, MessageCircle, Plus, Trash2, ArrowUpRight, Map as MapIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useProjectArtifactMutations } from '@/hooks/useProjectArtifacts';
import { validateArtifactData } from '@/types/artifacts/schemas';
import { useDebouncedCallback } from 'use-debounce';
import { SaveToProjectDialog } from '@/components/projects/SaveToProjectDialog';
import { CoachChat } from '@/components/coaching/CoachChat';
import { AutoTextarea } from '@/components/coaching/AutoTextarea';
import { confirmReplace } from '@/utils/confirmDiscard';
import {
  JourneyMap,
  JourneyStage,
  JourneyTextKey,
  JOURNEY_ROWS,
  JOURNEY_STRETCH,
  STAGE_QUESTION,
  LENS,
  actionsFromText,
  newJourneyAction,
  emptyJourneyMap,
  exampleJourneyMap,
  newJourneyStage,
  parseJourneyMap,
  journeyHasContent,
} from '@/types/journeyMap';
import { toJson, toMarkdown, fileStem, downloadText } from '@/utils/journeyMap/exportJourneyMap';
import { exportCanvas, downloadFile } from '@/utils/canvas/canvasExporter';
import { colors } from '@/theme/colors';

const STORAGE_KEY = 'journeyMap.v1';
const TEAL = colors.deepTeal;

const loadInitial = (): JourneyMap => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = parseJourneyMap(JSON.parse(raw));
      if (parsed) return parsed;
    }
  } catch {
    /* ignore */
  }
  return exampleJourneyMap();
};

interface JourneyMapEditorProps {
  initialData?: JourneyMap;
  artifactId?: string;
  projectId?: string;
}

export function JourneyMapEditor({ initialData, artifactId, projectId }: JourneyMapEditorProps = {}) {
  const isArtifact = Boolean(artifactId && projectId);
  const [journey, setJourney] = useState<JourneyMap>(() =>
    initialData ? parseJourneyMap(initialData) ?? emptyJourneyMap() : loadInitial(),
  );
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [coachFor, setCoachFor] = useState<string | null>(null); // `${stageId}:${rowKey}`
  const diagramRef = useRef<HTMLDivElement>(null);
  const isFirstRender = useRef(true);

  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedProjectId = searchParams.get('projectId');
  const { updateArtifact, createArtifact } = useProjectArtifactMutations();
  const [seeding, setSeeding] = useState(false);

  const setStageField = (id: string, key: 'name' | JourneyTextKey, value: string) =>
    setJourney((j) => ({ ...j, stages: j.stages.map((s) => (s.id === id ? { ...s, [key]: value } : s)) }));
  const setActions = (id: string, change: (a: JourneyStage['actions']) => JourneyStage['actions']) =>
    setJourney((j) => ({ ...j, stages: j.stages.map((s) => (s.id === id ? { ...s, actions: change(s.actions) } : s)) }));
  // Focus moves to an action just added, so typing a list is Enter, type, Enter
  const [focusAction, setFocusAction] = useState<string | null>(null);
  const addAction = (stageId: string, afterId?: string) => {
    const a = newJourneyAction();
    setActions(stageId, (list) => {
      const at = afterId ? list.findIndex((x) => x.id === afterId) + 1 : list.length;
      return [...list.slice(0, at), a, ...list.slice(at)];
    });
    setFocusAction(a.id);
  };
  const removeAction = (stageId: string, id: string) =>
    setActions(stageId, (list) => (list.length > 1 ? list.filter((x) => x.id !== id) : [{ ...list[0], text: '' }]));
  /** Coached or pasted text: one action per line, after the ones already written. */
  const acceptActions = (stageId: string, text: string) =>
    setActions(stageId, (list) => {
      const kept = list.filter((a) => a.text.trim());
      const added = actionsFromText(text);
      return kept.length + added.length > 0 ? [...kept, ...added] : list;
    });
  const addStage = () => setJourney((j) => ({ ...j, stages: [...j.stages, newJourneyStage()] }));
  const removeStage = (id: string) =>
    setJourney((j) => ({ ...j, stages: j.stages.length > 1 ? j.stages.filter((s) => s.id !== id) : j.stages }));

  const performArtifactSave = useDebouncedCallback(async (j: JourneyMap) => {
    if (!artifactId || !projectId) return;
    setSaveStatus('saving');
    try {
      await updateArtifact.mutateAsync({ id: artifactId, updates: { data: { ...j } } });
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
    if (isArtifact) {
      if (journeyHasContent(journey)) performArtifactSave(journey);
    } else {
      try {
        localStorage.setItem(STORAGE_KEY, toJson(journey));
      } catch {
        /* ignore */
      }
    }
  }, [journey]);

  const handleSaveToProject = () => {
    if (!user) {
      toast.error('Please sign in to save to an initiative');
      navigate('/auth');
      return;
    }
    setSaveDialogOpen(true);
  };
  const handleSaveComplete = (projId: string) => {
    toast.success('Journey map saved to initiative');
    navigate(`/projects/${projId}`);
  };

  const handleExportJson = () => { downloadText(toJson(journey), `${fileStem(journey)}.json`, 'application/json'); toast.success('JSON exported'); };
  const handleExportMarkdown = () => { downloadText(toMarkdown(journey), `${fileStem(journey)}.md`, 'text/markdown'); toast.success('Markdown exported'); };
  const handleExportImage = async (format: 'png' | 'pdf') => {
    if (!diagramRef.current) return;
    try {
      toast.info(`Generating ${format.toUpperCase()}...`);
      const dataUrl = await exportCanvas(diagramRef.current, { format, filename: fileStem(journey) });
      downloadFile(dataUrl, fileStem(journey), format);
      toast.success(`${format.toUpperCase()} exported`);
    } catch {
      toast.error(`Failed to export ${format.toUpperCase()}`);
    }
  };

  // Start a story map from this journey: stages become activities, actions user tasks,
  // opportunities and pains details (seedStoryMap.ts). One way; the journey is not changed.
  const startStoryMap = async () => {
    if (!journey.stages.some((s) => s.name.trim() || s.actions.some((a) => a.text.trim()))) {
      toast.info('Name a stage and list some actions first: they become the activities and user tasks.');
      return;
    }
    const { map, notes } = storyMapFromJourney(journey);
    const name = journey.personaName.trim() ? `${journey.personaName.trim()}: story map` : 'Story map from a journey';
    if (isArtifact && projectId && artifactId) {
      setSeeding(true);
      try {
        const made = await createArtifact.mutateAsync({
          project_id: projectId, artifact_type: 'story-map', name,
          description: journey.scenario.trim() || 'Seeded from a journey map', data: { ...map },
        });
        // Provenance is best-effort: the story map exists either way
        const { data: { user: u } } = await supabase.auth.getUser();
        const { error: linkErr } = await supabase.from('project_artifact_links').insert({
          project_id: projectId, from_type: 'journey-map', from_id: artifactId,
          to_type: 'story-map', to_id: made.id, link_kind: 'derived_from', created_by: u?.id ?? null,
        });
        if (linkErr) console.error('Story map made, but its provenance link failed:', linkErr.message);
        notes.forEach((n) => toast.info(n, { duration: 10000 }));
        navigate(`/projects/${projectId}/artifacts/${made.id}`);
      } catch {
        /* createArtifact says why */
      } finally {
        setSeeding(false);
      }
      return;
    }
    let existing = false;
    try { existing = Boolean(localStorage.getItem('storyMap.v1')); } catch { /* ignore */ }
    if (!confirmReplace(existing, 'Start a story map from this journey? It replaces the story map in this browser.')) return;
    sessionStorage.setItem(STORY_MAP_SEED_KEY, JSON.stringify({ map, notes }));
    navigate('/story-map');
  };

  // Promote a pain or opportunity to the backlog as a candidate, with provenance.
  const promoteCell = async (stage: JourneyStage, rowKey: JourneyTextKey) => {
    if (!isArtifact || !projectId || !artifactId) {
      toast.info('Save this journey map to an initiative first, then you can send pains and opportunities to the backlog.');
      return;
    }
    const text = stage[rowKey].trim();
    if (!text) { toast.info('Nothing to promote in this cell yet.'); return; }
    // Handoff contract: surface drift in this journey before it feeds the backlog (graceful).
    const contract = validateArtifactData('journey-map', journey);
    if (!contract.valid) console.warn('[artifact-contract] journey-map -> backlog handoff, journey does not match schema:', contract.issues);
    try {
      const result = await sendToBacklog({
        projectId, artifactId, fromType: 'journey-map',
        source: sourceLabel('Journey Map', `${journey.personaName || 'persona'} / ${stage.name || 'stage'} (${rowKey})`),
        items: [{ key: `stage:${stage.id}:${rowKey}`, title: text, description: text, level: 'story' }],
      });
      (result.created > 0 ? toast.success : toast.info)(sentMessage(result));
    } catch {
      toast.error('Could not send to the backlog. Please try again.');
    }
  };

  return (
    <div className="space-y-6">
      <style>{`
        .exporting .jm-no-export { display: none !important; }
        .jm-export-only { display: none; }
        .exporting .jm-edit { display: none !important; }
        .exporting .jm-export-only { display: block !important; }
      `}</style>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        {!isArtifact && (
          <Button size="sm" onClick={handleSaveToProject}><Save className="mr-1.5 h-4 w-4" /> Save to Initiative</Button>
        )}
        {isArtifact && saveStatus !== 'idle' && (
          <span className="text-xs text-muted-foreground">
            {saveStatus === 'saving' ? 'Saving...' : saveStatus === 'saved' ? 'Saved' : 'Save failed'}
          </span>
        )}
        {!isArtifact && (
          <>
            <Button variant="outline" size="sm" onClick={() => { if (confirmReplace(journeyHasContent(journey))) setJourney(exampleJourneyMap()); }}><Sparkles className="mr-1.5 h-4 w-4" /> Load Example</Button>
            <Button variant="outline" size="sm" onClick={() => { if (confirmReplace(journeyHasContent(journey))) setJourney(emptyJourneyMap()); }}><RotateCcw className="mr-1.5 h-4 w-4" /> New journey</Button>
          </>
        )}
        <Button variant="outline" size="sm" onClick={startStoryMap} disabled={seeding} title="Stages become activities, actions user tasks, opportunities and pains details">
          <MapIcon className="mr-1.5 h-4 w-4" /> Start a Story Map
        </Button>
        <div className="mx-1 h-6 w-px bg-border" />
        <Button variant="outline" size="sm" onClick={() => handleExportImage('png')}><Image className="mr-1.5 h-4 w-4" /> PNG</Button>
        <Button variant="outline" size="sm" onClick={() => handleExportImage('pdf')}><FileText className="mr-1.5 h-4 w-4" /> PDF</Button>
        <Button variant="outline" size="sm" onClick={handleExportJson}><FileJson className="mr-1.5 h-4 w-4" /> JSON</Button>
        <Button variant="outline" size="sm" onClick={handleExportMarkdown}><FileText className="mr-1.5 h-4 w-4" /> Markdown</Button>
      </div>

      <p className="text-sm italic" style={{ color: TEAL }}>{JOURNEY_STRETCH}</p>

      <div ref={diagramRef} className="rounded-lg border border-border bg-white p-5">
        {/* Persona anchor */}
        <div className="mb-3 flex items-center gap-2">
          <span className="text-xs font-bold tracking-wide" style={{ color: TEAL }}>PERSONA</span>
          <input
            value={journey.personaName}
            placeholder="Whose journey is this?"
            onChange={(e) => setJourney((j) => ({ ...j, personaName: e.target.value }))}
            className="jm-edit flex-1 bg-transparent text-sm font-semibold text-slate-900 placeholder:text-muted-foreground/60 focus:outline-none"
          />
          <span className="jm-export-only flex-1 text-sm font-semibold text-slate-900">{journey.personaName}</span>
        </div>
        {/* The lens: what they are trying to do, and what they expect */}
        <div className="mb-4 grid gap-2 sm:grid-cols-2">
          {(['scenario', 'expectations'] as const).map((k) => (
            <div key={k} className="rounded border border-border/70 p-2">
              <span className="text-[11px] font-bold tracking-wide" style={{ color: TEAL }}>{LENS[k].label.toUpperCase()}</span>
              <AutoTextarea
                value={journey[k]}
                aria-label={LENS[k].label}
                placeholder={LENS[k].question}
                onChange={(e) => setJourney((j) => ({ ...j, [k]: e.target.value }))}
                rows={1}
                className="jm-edit w-full resize-none overflow-hidden bg-transparent text-sm text-slate-900 placeholder:text-muted-foreground/60 focus:outline-none"
              />
              <div className="jm-export-only whitespace-pre-wrap text-sm text-slate-900">{journey[k]}</div>
            </div>
          ))}
        </div>

        {/* Grid: stages across, rows down */}
        <div className="overflow-x-auto">
          <div className="flex gap-3" style={{ minWidth: 'min-content' }}>
            {journey.stages.map((stage) => (
              <div key={stage.id} className="w-64 shrink-0 rounded-md border border-border">
                <div className="flex items-center gap-1 rounded-t-md p-2 text-white" style={{ backgroundColor: TEAL }}>
                  <input
                    value={stage.name}
                    placeholder="Something they do..."
                    aria-label="Stage"
                    title={STAGE_QUESTION}
                    onChange={(e) => setStageField(stage.id, 'name', e.target.value)}
                    className="jm-edit min-w-0 flex-1 bg-transparent text-sm font-semibold text-white placeholder:text-white/50 focus:outline-none"
                  />
                  <span className="jm-export-only min-w-0 flex-1 text-sm font-semibold text-white">{stage.name}</span>
                  <button aria-label="Remove stage" className="jm-no-export text-white/70 hover:text-white" onClick={() => removeStage(stage.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="space-y-2 p-2">
                  {JOURNEY_ROWS.map((row) => {
                    const cellKey = `${stage.id}:${row.key}`;
                    return (
                      <div key={row.key} className="rounded border border-border/70 p-2">
                        <div className="mb-1 flex items-center justify-between">
                          <span className="text-[11px] font-bold tracking-wide" style={{ color: row.color }}>{row.label}</span>
                          <div className="jm-no-export flex items-center gap-1.5">
                            {row.promotable && row.key !== 'actions' && (
                              <button
                                className="flex items-center gap-0.5 text-[11px] text-muted-foreground hover:text-foreground"
                                title="Send to the backlog as a candidate"
                                onClick={() => promoteCell(stage, row.key as JourneyTextKey)}
                              >
                                <ArrowUpRight className="h-3 w-3" /> Promote
                              </button>
                            )}
                            <button
                              className="flex items-center gap-0.5 text-[11px] text-muted-foreground hover:text-foreground"
                              onClick={() => setCoachFor((c) => (c === cellKey ? null : cellKey))}
                            >
                              <MessageCircle className="h-3 w-3" /> {coachFor === cellKey ? 'Hide' : 'Coach'}
                            </button>
                          </div>
                        </div>
                        {row.key === 'actions' ? (
                          <>
                            <ul className="jm-edit space-y-1">
                              {stage.actions.map((a, i) => (
                                <li key={a.id} className="group flex items-start gap-1">
                                  <span className="mt-0.5 text-xs text-muted-foreground">{i + 1}.</span>
                                  <AutoTextarea
                                    value={a.text}
                                    aria-label="Action"
                                    placeholder={i === 0 ? row.question : 'Another action...'}
                                    autoFocus={focusAction === a.id}
                                    onChange={(e) => setActions(stage.id, (list) => list.map((x) => (x.id === a.id ? { ...x, text: e.target.value } : x)))}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') { e.preventDefault(); addAction(stage.id, a.id); }
                                      if (e.key === 'Backspace' && !a.text && stage.actions.length > 1) { e.preventDefault(); removeAction(stage.id, a.id); }
                                    }}
                                    onPaste={(e) => {
                                      const text = e.clipboardData.getData('text');
                                      if (/\n/.test(text.trim())) { e.preventDefault(); acceptActions(stage.id, text); }
                                    }}
                                    rows={1}
                                    className="min-w-0 flex-1 resize-none overflow-hidden bg-transparent text-sm text-slate-900 placeholder:text-muted-foreground/60 focus:outline-none"
                                  />
                                  <button aria-label="Remove action" className="jm-no-export invisible text-muted-foreground hover:text-foreground group-hover:visible" onClick={() => removeAction(stage.id, a.id)}>
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </li>
                              ))}
                            </ul>
                            <button className="jm-no-export mt-1 flex items-center gap-0.5 text-[11px] text-muted-foreground hover:text-foreground" onClick={() => addAction(stage.id)}>
                              <Plus className="h-3 w-3" /> Add action
                            </button>
                            <ol className="jm-export-only list-decimal pl-4 text-sm text-slate-900">
                              {stage.actions.filter((a) => a.text.trim()).map((a) => <li key={a.id}>{a.text}</li>)}
                            </ol>
                          </>
                        ) : (
                          <>
                            <AutoTextarea
                              value={stage[row.key]}
                              aria-label={row.label}
                              placeholder={row.question}
                              onChange={(e) => setStageField(stage.id, row.key as JourneyTextKey, e.target.value)}
                              rows={2}
                              className="jm-edit w-full resize-none overflow-hidden bg-transparent text-sm text-slate-900 placeholder:text-muted-foreground/60 focus:outline-none"
                            />
                            <div className="jm-export-only whitespace-pre-wrap text-sm text-slate-900">{stage[row.key]}</div>
                          </>
                        )}
                        {coachFor === cellKey && (
                          <div className="jm-no-export mt-2">
                            <CoachChat
                              tool="journey-map"
                              cell={{ tag: row.label.toUpperCase(), question: row.question, stretch: JOURNEY_STRETCH }}
                              onAccept={(text) => {
                                if (row.key === 'actions') acceptActions(stage.id, text);
                                else setStageField(stage.id, row.key, text);
                                setCoachFor(null);
                              }}
                              onClose={() => setCoachFor(null)}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            <button
              className="jm-no-export flex w-44 shrink-0 flex-col items-center justify-center gap-1 rounded-md border border-dashed border-border text-sm text-muted-foreground hover:bg-accent/40"
              onClick={addStage}
            >
              <Plus className="h-5 w-5" /> Add stage
            </button>
          </div>
        </div>
      </div>

      <SaveToProjectDialog
        open={saveDialogOpen}
        onOpenChange={setSaveDialogOpen}
        artifactType="journey-map"
        artifactName={journey.personaName ? `${journey.personaName} journey` : 'Journey Map'}
        artifactDescription={journey.personaName || 'Journey Map'}
        artifactData={journey}
        preselectedProjectId={preselectedProjectId || undefined}
        onSaveComplete={handleSaveComplete}
      />
    </div>
  );
}
