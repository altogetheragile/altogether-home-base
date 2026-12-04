import { useState } from 'react';
import { THEMES } from './theme';
import { ElevatorPitch } from './ElevatorPitch';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ScrumBoard } from '@/components/zooGame/board/ScrumBoard';
import { colors, fonts } from '@/theme/colors';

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
        <h1 className="text-4xl md:text-5xl" style={{ color: colors.deepTeal, fontFamily: fonts.serif, fontWeight: 400 }}>Scrum Simulation</h1>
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
              <li><strong>Before the first Sprint:</strong> agree the Sprint length and the Definition of Done. Refining the Product Backlog first is optional: you can refine just enough in Sprint Planning.</li>
              <li><strong>Sprint Planning, in three topics:</strong> why is this Sprint valuable (the Sprint Goal), what can be Done (the items), and how the work will get done (who starts on what).</li>
              <li><strong>Each day starts with a Daily Scrum:</strong> check progress toward the Sprint Goal, then drag the Developers to where they are needed: onto a card to build it, onto an impediment to unblock it, or onto Refine to ready the next item.</li>
              <li><strong>Money:</strong> each Sprint costs money, and the stakeholders pay for a met Sprint Goal. Run out and the work stops.</li>
              <li><strong>Sprint Review:</strong> what met the Definition of Done? Forecast vs actual.</li>
              <li><strong>Retrospective:</strong> pick one improvement to carry into the next Sprint.</li>
              <li>Repeat - and watch your <strong>velocity</strong> settle as your forecasts get honest. (Velocity and story points are not Scrum, but many agile teams use them.)</li>
            </ul>
            <p className="pt-1 text-sm text-muted-foreground">
              <strong className="text-foreground">You play the Scrum Team,</strong> and each decision says whose it is. As the Product Owner
              you order the Product Backlog and answer change requests; as the Developers you pull work and decide who works on what; as the
              Scrum Master you deal with what gets in the way. The stakeholders judge the Sprint Goal at the Review, and pay for it.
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
        <div className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-primary">The Elevator Pitch <span className="font-normal normal-case tracking-normal text-muted-foreground">(Geoffrey Moore)</span></div>
        <ElevatorPitch pitch={theme.pitch} />
      </div>

      <Button size="lg" onClick={() => onStart(themeId)} className="px-8 py-6 text-lg">
        Start
      </Button>
    </div>
  );
}
