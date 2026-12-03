import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { LearningPoint } from './learning';
import { EXAM_URL, EXAM_NAME } from './learning';
import { cn } from '@/lib/utils';
import { Lightbulb, X, ArrowRight } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { BoardPageReader } from '@/components/zooGame/board/ScrumBoard';
import { Terms } from './Terms';

interface LearningTipProps {
  point: LearningPoint | undefined;
  className?: string;
}

/** A light-touch coaching callout tied to what just happened in the sim, with an
 *  invitation to test it at the Review. Dismissible, so it teaches without nagging. The exam link
 *  was in every tip, up to three times a screen; it is once now, on the Review (ExamLink). */
export function LearningTip({ point, className }: LearningTipProps) {
  const [dismissed, setDismissed] = useState(false);
  const [reading, setReading] = useState(false);
  if (!point || dismissed) return null;

  return (
    <div className={cn('rounded-lg border border-amber-300/70 bg-amber-50/70 px-4 py-3 dark:border-amber-800/50 dark:bg-amber-950/20', className)}>
      <div className="flex items-start gap-2.5">
        <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold">{point.title}</span>
            <span className="rounded-full bg-amber-200/70 px-1.5 py-0.5 text-[10px] font-medium text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">{point.area}</span>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground"><Terms text={point.body} /></p>
          <button type="button" onClick={() => setReading(true)}
            className="mt-1 text-xs font-medium text-primary underline-offset-2 hover:underline">
            Why? Read the page on Scrum on one page
          </button>
          <Dialog open={reading} onOpenChange={setReading}>
            <DialogContent className="max-h-[85vh] max-w-xl overflow-y-auto" aria-describedby={undefined}>
              <DialogTitle className="sr-only">{point.title}</DialogTitle>
              <BoardPageReader startId={point.page} onClose={() => setReading(false)} />
            </DialogContent>
          </Dialog>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="shrink-0 rounded p-0.5 text-muted-foreground hover:bg-muted"
          aria-label="Dismiss"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

/** One invitation to test yourself, where a Sprint's learning comes together. */
export function ExamLink({ className }: { className?: string }) {
  return (
    <Link to={EXAM_URL} className={cn('inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline', className)}>
      Test yourself on the {EXAM_NAME} exam <ArrowRight className="h-3 w-3" />
    </Link>
  );
}
