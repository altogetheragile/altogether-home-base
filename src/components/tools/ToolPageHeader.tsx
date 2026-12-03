import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { colors, fonts } from '@/theme/colors';
import { toolByKey } from '@/config/pipeline';
import { HUB_CARDS } from '@/config/hubCards';

/**
 * The top of a tool's page: the way back, the name and one line on what it is for. Intros ran to
 * five lines, so on a phone the work started two screens down (site review, 2 December 2026).
 * The name comes from the pipeline registry and the line from the AI Tools Hub card, so a tool is
 * called and described the same way on the hub and on its own page. Anything longer goes in
 * `children`, folded under "How this works".
 */
export function ToolPageHeader({ toolKey, projectId, children, fromHub = true }: {
  toolKey: string;
  projectId?: string | null;
  children?: ReactNode;
  /** Reached from the AI Tools Hub. Coaching Studio is not: it has its own place under Resources. */
  fromHub?: boolean;
}) {
  const name = toolByKey(toolKey)?.name ?? toolKey;
  const intro = HUB_CARDS.find((c) => c.key === toolKey)?.line ?? '';
  return (
    <section className="border-b border-border bg-gradient-to-b from-accent to-background px-4 py-5 md:py-8">
      <div className="mx-auto max-w-5xl">
        {(projectId || fromHub) && (
          <Link
            to={projectId ? `/projects/${projectId}` : '/ai-tools'}
            className="mb-2 inline-flex items-center text-sm text-muted-foreground hover:text-foreground md:mb-3"
          >
            <ArrowLeft className="mr-1.5 h-4 w-4" /> {projectId ? 'Back to Initiative' : 'Back to AI Tools'}
          </Link>
        )}
        <h1 className="text-2xl md:text-4xl" style={{ color: colors.deepTeal, fontFamily: fonts.serif, fontWeight: 400 }}>{name}</h1>
        {intro && <p className="mt-1 max-w-2xl text-sm text-muted-foreground md:text-base">{intro}</p>}
        {children && (
          <details className="mt-2 max-w-2xl text-sm text-muted-foreground">
            <summary className="cursor-pointer font-medium" style={{ color: colors.deepTeal }}>How this works</summary>
            <div className="mt-2 space-y-2">{children}</div>
          </details>
        )}
      </div>
    </section>
  );
}
