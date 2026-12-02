import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Sparkles, RotateCcw, Save, Image, FileText, FileJson, MessageCircle, Upload, X, UserCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useProjectArtifactMutations } from '@/hooks/useProjectArtifacts';
import { useDebouncedCallback } from 'use-debounce';
import { SaveToProjectDialog } from '@/components/projects/SaveToProjectDialog';
import { CoachChat } from '@/components/coaching/CoachChat';
import { AutoTextarea } from '@/components/coaching/AutoTextarea';
import {
  Persona,
  PersonaField,
  PERSONA_FIELDS,
  FIELD_LABELS,
  PERSONA_STRETCH,
  personaBasis,
  emptyPersona,
  examplePersona,
  parsePersona,
} from '@/types/persona';
import { toJson, toMarkdown, fileStem, downloadText } from '@/utils/persona/exportPersona';
import { exportCanvas, downloadFile } from '@/utils/canvas/canvasExporter';
import { confirmReplace } from '@/utils/confirmDiscard';
import { colors } from '@/theme/colors';

const STORAGE_KEY = 'persona.v1';

const CONTENT_FIELDS: PersonaField[] = ['name', 'role', 'context', 'goals', 'pains', 'behaviours', 'quote', 'evidence'];
const personaHasContent = (p: Persona): boolean => CONTENT_FIELDS.some((k) => p[k].trim() !== '');

const loadInitial = (): Persona => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = parsePersona(JSON.parse(raw));
      if (parsed) return parsed;
    }
  } catch {
    /* ignore */
  }
  return examplePersona();
};

interface PersonaEditorProps {
  initialData?: Persona;
  artifactId?: string;
  projectId?: string;
}

export function PersonaEditor({ initialData, artifactId, projectId }: PersonaEditorProps = {}) {
  const isArtifact = Boolean(artifactId && projectId);
  const [persona, setPersona] = useState<Persona>(() =>
    initialData ? parsePersona(initialData) ?? emptyPersona() : loadInitial(),
  );
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [coachField, setCoachField] = useState<PersonaField | null>(null);
  const [uploading, setUploading] = useState(false);
  const diagramRef = useRef<HTMLDivElement>(null);
  const avatarRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const isFirstRender = useRef(true);

  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedProjectId = searchParams.get('projectId');
  const { updateArtifact } = useProjectArtifactMutations();

  const setField = (key: PersonaField, value: string) => setPersona((p) => ({ ...p, [key]: value }));

  const handleAvatarSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Please choose an image file.'); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error('Please choose an image under 5MB.'); return; }
    setUploading(true);
    try {
      const ext = file.name.split('.').pop() || 'png';
      const path = `personas/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage.from('user-uploads').upload(path, file);
      if (error) throw error;
      const { data } = supabase.storage.from('user-uploads').getPublicUrl(path);
      setField('image', data.publicUrl);
      toast.success('Image added');
    } catch (err) {
      toast.error('Upload failed: ' + (err instanceof Error ? err.message : 'please try again'));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const performArtifactSave = useDebouncedCallback(async (p: Persona) => {
    if (!artifactId || !projectId) return;
    setSaveStatus('saving');
    try {
      await updateArtifact.mutateAsync({ id: artifactId, updates: { data: { ...p } } });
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
      // Never let an emptied editor silently overwrite a saved artifact. Clearing
      // the editor must not wipe the stored record without an explicit save.
      if (personaHasContent(persona)) performArtifactSave(persona);
    } else {
      try {
        localStorage.setItem(STORAGE_KEY, toJson(persona));
      } catch {
        /* ignore */
      }
    }
  }, [persona]);

  const handleSaveToProject = () => {
    if (!user) {
      toast.error('Please sign in to save to an initiative');
      navigate('/auth');
      return;
    }
    setSaveDialogOpen(true);
  };
  const handleSaveComplete = (projId: string) => {
    toast.success('Persona saved to initiative');
    navigate(`/projects/${projId}`);
  };

  const handleExportJson = () => { downloadText(toJson(persona), `${fileStem(persona)}.json`, 'application/json'); toast.success('JSON exported'); };
  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = parsePersona(JSON.parse(await file.text()));
      if (!parsed) { toast.error('That file is not a valid persona JSON.'); return; }
      if (!confirmReplace(personaHasContent(persona))) return;
      setPersona(parsed);
      toast.success('Persona restored from JSON');
    } catch {
      toast.error('Could not read that file.');
    }
  };
  const handleExportMarkdown = () => { downloadText(toMarkdown(persona), `${fileStem(persona)}.md`, 'text/markdown'); toast.success('Markdown exported'); };
  const handleExportImage = async (format: 'png' | 'pdf') => {
    if (!diagramRef.current) return;
    try {
      toast.info(`Generating ${format.toUpperCase()}...`);
      const dataUrl = await exportCanvas(diagramRef.current, { format, filename: fileStem(persona) });
      downloadFile(dataUrl, fileStem(persona), format);
      toast.success(`${format.toUpperCase()} exported`);
    } catch {
      toast.error(`Failed to export ${format.toUpperCase()}`);
    }
  };

  return (
    <div className="space-y-6">
      <style>{`
        .exporting .persona-no-export { display: none !important; }
        .persona-export-only { display: none; }
        .exporting .persona-edit { display: none !important; }
        .exporting .persona-export-only { display: block !important; }
      `}</style>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        {!isArtifact && (
          <Button size="sm" onClick={handleSaveToProject}>
            <Save className="mr-1.5 h-4 w-4" /> Save to Initiative
          </Button>
        )}
        {isArtifact && saveStatus !== 'idle' && (
          <span className="text-xs text-muted-foreground">
            {saveStatus === 'saving' ? 'Saving...' : saveStatus === 'saved' ? 'Saved' : 'Save failed'}
          </span>
        )}
        {!isArtifact && (
          <>
            <Button variant="outline" size="sm" onClick={() => { if (confirmReplace(personaHasContent(persona))) setPersona(examplePersona()); }}>
              <Sparkles className="mr-1.5 h-4 w-4" /> Load Example
            </Button>
            <Button variant="outline" size="sm" onClick={() => { if (confirmReplace(personaHasContent(persona))) setPersona(emptyPersona()); }}>
              <RotateCcw className="mr-1.5 h-4 w-4" /> New persona
            </Button>
          </>
        )}
        <div className="mx-1 h-6 w-px bg-border" />
        <Button variant="outline" size="sm" onClick={() => handleExportImage('png')}>
          <Image className="mr-1.5 h-4 w-4" /> PNG
        </Button>
        <Button variant="outline" size="sm" onClick={() => handleExportImage('pdf')}>
          <FileText className="mr-1.5 h-4 w-4" /> PDF
        </Button>
        <Button variant="outline" size="sm" onClick={handleExportJson}>
          <FileJson className="mr-1.5 h-4 w-4" /> JSON
        </Button>
        <Button variant="outline" size="sm" onClick={handleExportMarkdown}>
          <FileText className="mr-1.5 h-4 w-4" /> Markdown
        </Button>
        <Button variant="outline" size="sm" onClick={() => importRef.current?.click()}>
          <Upload className="mr-1.5 h-4 w-4" /> Import JSON
        </Button>
        <input ref={importRef} type="file" accept="application/json,.json" className="hidden" onChange={handleImportJson} />
      </div>

      <p className="text-sm italic" style={{ color: colors.deepTeal }}>{PERSONA_STRETCH}</p>

      {/* Persona card (exportable) */}
      <div ref={diagramRef} className="rounded-lg border border-border bg-white p-5">
        <div className="rounded-lg p-3 text-white" style={{ backgroundColor: colors.deepTeal }}>
          <div className="flex items-center gap-3">
            {persona.image ? (
              <img
                src={persona.image}
                alt=""
                crossOrigin="anonymous"
                className="h-16 w-16 shrink-0 rounded-full object-cover ring-2 ring-white/30"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white/15">
                <UserCircle className="h-9 w-9 text-white/70" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="mb-1 text-[10px] font-bold tracking-wide text-white/70">PERSONA</div>
              <input
                value={persona.name}
                placeholder="Name this persona..."
                onChange={(e) => setField('name', e.target.value)}
                className="persona-edit w-full bg-transparent text-lg font-semibold text-white placeholder:text-white/50 focus:outline-none"
              />
              <div className="persona-export-only text-lg font-semibold text-white">{persona.name}</div>
            </div>
            <span
              data-testid="persona-basis"
              title={personaBasis(persona).hint}
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold tracking-wide ${persona.evidence.trim() ? 'bg-white/20 text-white' : 'bg-amber-300 text-slate-900'}`}
            >
              {personaBasis(persona).label.toUpperCase()}
            </span>
          </div>
          <div className="persona-no-export mt-2 flex items-center gap-3">
            <button
              onClick={() => avatarRef.current?.click()}
              disabled={uploading}
              className="flex items-center gap-1 text-xs text-white/80 hover:text-white disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" /> {uploading ? 'Uploading...' : persona.image ? 'Change photo' : 'Add photo'}
            </button>
            {persona.image && (
              <button onClick={() => setField('image', '')} className="flex items-center gap-1 text-xs text-white/80 hover:text-white">
                <X className="h-3.5 w-3.5" /> Remove
              </button>
            )}
            <input ref={avatarRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarSelect} />
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {PERSONA_FIELDS.filter((f) => f.key !== 'name' && f.key !== 'quote').map(({ key, coach }) => (
            <div key={key} className="rounded-md border border-border p-3">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-xs font-bold tracking-wide" style={{ color: coach.color }}>{FIELD_LABELS[key]}</span>
                <button
                  className="persona-no-export flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                  onClick={() => setCoachField((c) => (c === key ? null : key))}
                >
                  <MessageCircle className="h-3.5 w-3.5" /> {coachField === key ? 'Hide' : 'Ask the coach'}
                </button>
              </div>
              <AutoTextarea
                value={persona[key]}
                placeholder={coach.question}
                onChange={(e) => setField(key, e.target.value)}
                className="persona-edit w-full resize-none overflow-hidden bg-transparent text-sm text-slate-900 placeholder:text-muted-foreground/60 focus:outline-none"
              />
              <div className="persona-export-only whitespace-pre-wrap text-sm text-slate-900">{persona[key]}</div>
              {coachField === key && (
                <div className="persona-no-export mt-2">
                  <CoachChat
                    tool="persona"
                    cell={{ tag: coach.tag, question: coach.question, stretch: coach.stretch }}
                    onAccept={(text) => { setField(key, text); setCoachField(null); }}
                    onClose={() => setCoachField(null)}
                  />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Quote */}
        <div className="mt-3 rounded-md p-3" style={{ background: 'rgba(107,95,204,0.08)' }}>
          <div className="mb-1 flex items-center justify-between">
            <span className="text-xs font-bold tracking-wide" style={{ color: '#6B5FCC' }}>QUOTE</span>
            <button
              className="persona-no-export flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
              onClick={() => setCoachField((c) => (c === 'quote' ? null : 'quote'))}
            >
              <MessageCircle className="h-3.5 w-3.5" /> {coachField === 'quote' ? 'Hide' : 'Ask the coach'}
            </button>
          </div>
          <AutoTextarea
            value={persona.quote}
            placeholder="A short line in their own voice..."
            onChange={(e) => setField('quote', e.target.value)}
            className="persona-edit w-full resize-none overflow-hidden bg-transparent text-sm italic text-slate-900 placeholder:text-muted-foreground/60 focus:outline-none"
          />
          <div className="persona-export-only whitespace-pre-wrap text-sm italic text-slate-900">{persona.quote}</div>
          {coachField === 'quote' && (
            <div className="persona-no-export mt-2">
              <CoachChat
                tool="persona"
                cell={{ tag: 'QUOTE', question: 'What might they say?', stretch: 'Would they say this out loud, or only think it?' }}
                onAccept={(text) => { setField('quote', text); setCoachField(null); }}
                onClose={() => setCoachField(null)}
              />
            </div>
          )}
        </div>
      </div>

      <SaveToProjectDialog
        open={saveDialogOpen}
        onOpenChange={setSaveDialogOpen}
        artifactType="persona"
        artifactName={persona.name || 'Persona'}
        artifactDescription={persona.role || 'Persona'}
        artifactData={persona}
        preselectedProjectId={preselectedProjectId || undefined}
        onSaveComplete={handleSaveComplete}
      />
    </div>
  );
}
