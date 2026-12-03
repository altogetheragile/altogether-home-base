import { useState } from 'react';
import { THEMES } from './theme';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { PRODUCT_OWNER } from './config';
import { ScrumBoard } from '@/components/zooGame/board/ScrumBoard';

interface ScrumIntroProps {
  /** Start the game with the chosen theme. */
  onStart: (themeId: string) => void;
}

/** Landing screen for the Scrum simulation. Sets up the loop and the three
 *  artifact commitments, and lets the player pick a theme - the same engine,
 *  a different skin. */
export function ScrumIntro({ onStart }: ScrumIntroProps) {
  const [themeId, setThemeId] = useState(THEMES[0].id);
  const [tab, setTab] = useState<'game' | 'scrum'>('game');
  const theme = THEMES.find((t) => t.id === themeId) ?? THEMES[0];

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-4rem)] w-full max-w-4xl flex-col items-center justify-center gap-6 px-4 py-8 text-center">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-foreground md:text-4xl">Scrum Simulation</h1>
        <p className="mx-auto max-w-2xl text-muted-foreground">
          Run a product in Sprints. Forecast what you can deliver, play each day, and see what
          actually reaches Done - learning why focus, a realistic forecast, and a shared bar for
          "done" are what turn effort into value.
        </p>
      </div>

      {/* Two tabs, as in the zoo game: how this game plays, and Scrum itself. The board is the zoo's
          Scrum on one page, the same picture the public page and the zoo use (3 December 2026). */}
      <div className="w-full text-left">
        <div role="tablist" aria-label="Before you start" className="mb-3 flex gap-2">
          {([['game', 'How the game works'], ['scrum', 'Scrum on one page']] as const).map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
              className={cn('rounded-md border px-3 py-1.5 text-sm font-medium transition-colors',
                tab === id ? 'border-primary bg-primary/10 text-foreground' : 'border-border text-muted-foreground hover:bg-muted')}>
              {label}
            </button>
          ))}
        </div>
        {tab === 'game' ? (
          <div className="space-y-2 rounded-lg bg-muted/50 p-5">
            <h2 className="text-lg font-semibold">How it works</h2>
            <ul className="space-y-1.5 text-sm text-muted-foreground">
              <li><strong>Refine the Backlog:</strong> estimate the un-sized items and split the big ones, just enough to start - then keep refining a little during each Sprint, as much as it needs.</li>
              <li><strong>Sprint Planning:</strong> agree a Sprint Goal, then forecast the items that serve it. You agree the Sprint length once, before the first Sprint.</li>
              <li><strong>Each day starts with a Daily Scrum:</strong> check progress toward the Sprint Goal and choose the day's move. <strong>Swarm</strong> to finish work, <strong>Unblock</strong> an impediment, or <strong>Refine</strong> the next item. The Developers work out who does what.</li>
              <li><strong>Money:</strong> each Sprint costs money, and the Product Owner pays for a met Sprint Goal. Run out and the work stops.</li>
              <li><strong>Sprint Review:</strong> what met the Definition of Done? Forecast vs actual.</li>
              <li><strong>Retrospective:</strong> pick one improvement to carry into the next Sprint.</li>
              <li>Repeat - and watch your <strong>velocity</strong> settle as your forecasts get honest. (Velocity and story points are common practices, not part of Scrum.)</li>
            </ul>
            <p className="pt-1 text-sm text-muted-foreground">
              <strong className="text-foreground">You play the Scrum Team.</strong> {PRODUCT_OWNER}, the Product Owner, suggests Sprint Goals
              and judges them at the Review. You choose the Goal with her, forecast the work, and decide each day's move.
            </p>
          </div>
        ) : (
          <ScrumBoard />
        )}
      </div>

      {/* Theme picker - the same engine, a different product to build. */}
      {THEMES.length > 1 && (
        <div className="w-full space-y-2 text-left">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Choose what to build</div>
          <div className="grid gap-3 sm:grid-cols-2">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setThemeId(t.id)}
                className={cn(
                  'rounded-lg border p-4 text-left transition-colors',
                  t.id === themeId ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'border-border hover:border-primary/50 hover:bg-muted/50',
                )}
              >
                <div className="text-sm font-semibold">{t.name}</div>
                <div className="mt-0.5 text-xs text-muted-foreground">{t.buildMetaphor}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="w-full max-w-2xl rounded-lg border border-primary/30 bg-primary/5 px-5 py-3 text-left">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-primary">Product Goal</div>
        <p className="text-sm font-medium">{theme.productGoal}</p>
      </div>

      <Button size="lg" onClick={() => onStart(themeId)} className="px-8 py-6 text-lg">
        Start
      </Button>
    </div>
  );
}
