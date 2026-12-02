import { useState, type ReactNode } from 'react';
import { ChevronDown, Download, Save, Sparkles, Upload, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { colors } from '@/theme/colors';

// One toolbar for the coached tools (site review, 2 December 2026). It was up to nine buttons
// above the work, with an orange "Save to Initiative" before anything was written. Now:
//   - Save to Initiative is quiet until there is work of your own to save, and says what an
//     Initiative is;
//   - the tool's own next step (Send to backlog, Start a Story Map) stays a button;
//   - every export, and any import, sits in one Export menu;
//   - while the example is showing, a banner says so, with Start Blank beside it.

/** What an Initiative is, in one line, wherever a tool offers to save to one. */
export const INITIATIVE_EXPLAINED =
  'An Initiative holds the work for one change: its vision, personas, maps and backlog, linked so each item shows where it came from.';

export interface ToolExport {
  label: string;
  icon?: LucideIcon;
  onSelect: () => void;
}

export interface ToolBarProps {
  /** Opened inside an Initiative: it saves itself, so show its status, not a Save button. */
  isArtifact: boolean;
  saveStatus?: 'idle' | 'saving' | 'saved' | 'error';
  onSave?: () => void;
  /** There is work of the person's own: Save becomes the primary action. */
  hasOwnWork: boolean;
  /** The tool's own next steps, as buttons. */
  actions?: ReactNode;
  exports?: ToolExport[];
  imports?: ToolExport[];
  /** Offered when no example is showing: put the example back. */
  onLoadExample?: () => void;
  /** Clear the tool. Its label, e.g. "New persona". */
  onStartBlank?: () => void;
  startBlankLabel?: string;
  /** The example is showing and untouched. */
  showingExample?: boolean;
  /** What the banner calls the example, when "This is an example" is not enough. */
  exampleName?: string;
}

export function ToolBar({
  isArtifact, saveStatus = 'idle', onSave, hasOwnWork, actions, exports = [], imports = [],
  onLoadExample, onStartBlank, startBlankLabel = 'Start Blank', showingExample = false, exampleName,
}: ToolBarProps) {
  return (
    <div className="space-y-3">
      {showingExample && !isArtifact && (
        <div
          role="status"
          data-testid="example-banner"
          className="flex flex-col gap-2 rounded-lg border px-4 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between"
          style={{ borderColor: `${colors.orange}66`, backgroundColor: `${colors.orange}12`, color: colors.deepTeal }}
        >
          <span>
            <span className="mr-2 rounded bg-white px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide" style={{ color: colors.deepTeal }}>Example</span>
            {exampleName ?? 'This is an example'}. Change anything and it becomes yours.
          </span>
          {onStartBlank && (
            <Button size="sm" variant="outline" className="bg-white" onClick={onStartBlank}>
              Start Blank
            </Button>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {!isArtifact && onSave && (
          <Button size="sm" variant={hasOwnWork ? 'default' : 'outline'} onClick={onSave} title={INITIATIVE_EXPLAINED}>
            <Save className="mr-1.5 h-4 w-4" /> Save to Initiative
          </Button>
        )}
        {isArtifact && saveStatus !== 'idle' && (
          <span className="text-xs text-muted-foreground" aria-live="polite">
            {saveStatus === 'saving' ? 'Saving...' : saveStatus === 'saved' ? 'Saved' : 'Save failed'}
          </span>
        )}
        {actions}

        <div className="ml-auto flex flex-wrap items-center gap-2">
          {!isArtifact && !showingExample && onLoadExample && (
            <Button variant="ghost" size="sm" onClick={onLoadExample}>
              <Sparkles className="mr-1.5 h-4 w-4" /> Example
            </Button>
          )}
          {!isArtifact && !showingExample && onStartBlank && (
            <Button variant="ghost" size="sm" onClick={onStartBlank}>{startBlankLabel}</Button>
          )}
          {(exports.length > 0 || imports.length > 0) && <ExportMenu exports={exports} imports={imports} />}
        </div>
      </div>
    </div>
  );
}

function ExportMenu({ exports, imports }: { exports: ToolExport[]; imports: ToolExport[] }) {
  const [open, setOpen] = useState(false);
  const item = (x: ToolExport) => {
    const Icon = x.icon;
    return (
      <DropdownMenuItem key={x.label} onSelect={() => x.onSelect()}>
        {Icon && <Icon className="mr-2 h-4 w-4" />} {x.label}
      </DropdownMenuItem>
    );
  };
  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm">
          <Download className="mr-1.5 h-4 w-4" /> Export <ChevronDown className="ml-1 h-3.5 w-3.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {exports.map(item)}
        {exports.length > 0 && imports.length > 0 && <DropdownMenuSeparator />}
        {imports.map((x) => item({ ...x, icon: x.icon ?? Upload }))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
