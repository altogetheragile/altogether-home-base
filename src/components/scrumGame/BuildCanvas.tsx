import type { ReactNode } from 'react';
import type { ScrumState, Story } from './types';
import { cn } from '@/lib/utils';
import { getTheme } from './theme';
import { ElevatorPitch } from './ElevatorPitch';

interface BuildCanvasProps {
  state: ScrumState;
  /** Compact mode for the board (smaller picture, no big heading). */
  compact?: boolean;
}

// ============= The Increment, drawn =============
//
// Al, 4 December 2026: "Where are the images of the increment being built? I thought I asked for
// screen images or a rocket image showing the evolving increment?" It had been a list of icon tiles.
//
// Now it is a picture. Nothing is drawn until an item is Done: there is no outline of the finished
// product to fill in, because the Increment is what exists, not what is planned. Each Done item adds
// its piece, and the newest one arrives with a little movement.
//  - Mission: Orbit draws a rocket. Each part has its place on a rocket (engine at the bottom, abort
//    tower on top), and the Done parts stack in that order with no gaps, so it is always a rocket,
//    just a shorter one with fewer things working.
//  - Booking Platform draws phone screens, one per Done item, in the order a customer meets them.

const C = {
  ink: 'hsl(var(--aa-deep-teal-hsl))',
  mid: 'hsl(var(--aa-mid-teal-hsl))',
  sky: 'hsl(var(--aa-sky-teal-hsl))',
  pale: 'hsl(var(--aa-pale-teal-hsl))',
  white: 'hsl(var(--aa-white-hsl))',
  orange: 'hsl(var(--aa-orange-hsl))',
  danger: 'hsl(var(--aa-danger-hsl))',
};

// ---------- The rocket ----------

const CX = 60; // the rocket's centre line, in a 120-wide picture
const BW = 36; // body width
const BX = CX - BW / 2;

const body = (h: number) => <rect x={BX} y={0} width={BW} height={h} fill={C.white} stroke={C.ink} strokeWidth={1.5} />;

/** Each rocket part: its height, and how to draw it with y=0 at its top. */
const ROCKET: Record<string, { h: number; draw: () => ReactNode }> = {
  engine: {
    h: 36,
    draw: () => (
      <>
        <path d={`M${CX - 12} 0 H${CX + 12} L${CX + 17} 22 H${CX - 17} Z`} fill={C.mid} stroke={C.ink} strokeWidth={1.5} />
        <path d={`M${CX - 13} 23 Q${CX} 46 ${CX + 13} 23 Z`} fill={C.orange} className="motion-safe:animate-pulse" />
      </>
    ),
  },
  fuel: {
    h: 36,
    draw: () => (
      <>
        <path d={`M${BX} 12 L${BX - 12} 36 H${BX} Z M${BX + BW} 12 L${BX + BW + 12} 36 H${BX + BW} Z`} fill={C.mid} stroke={C.ink} strokeWidth={1.5} />
        {body(36)}
        <rect x={BX} y={8} width={BW} height={4} fill={C.sky} />
        <rect x={BX} y={24} width={BW} height={4} fill={C.sky} />
      </>
    ),
  },
  heatShield: {
    h: 9,
    draw: () => (
      <>
        <rect x={BX - 3} y={0} width={BW + 6} height={9} rx={2} fill={C.ink} />
        {[0, 1, 2, 3, 4, 5].map((i) => <line key={i} x1={BX + 3 + i * 6} y1={1} x2={BX + 3 + i * 6} y2={8} stroke={C.mid} strokeWidth={1} />)}
      </>
    ),
  },
  power: {
    h: 20,
    draw: () => (
      <>
        <line x1={BX - 6} y1={10} x2={BX + BW + 6} y2={10} stroke={C.ink} strokeWidth={1.5} />
        {[BX - 34, BX + BW + 6].map((x) => (
          <g key={x}>
            <rect x={x} y={4} width={28} height={12} fill={C.mid} stroke={C.ink} strokeWidth={1} />
            {[7, 14, 21].map((d) => <line key={d} x1={x + d} y1={4} x2={x + d} y2={16} stroke={C.pale} strokeWidth={0.8} />)}
          </g>
        ))}
        {body(20)}
      </>
    ),
  },
  lifeSupport: {
    h: 24,
    draw: () => (
      <>
        {body(24)}
        <circle cx={CX - 6} cy={12} r={6} fill={C.sky} stroke={C.ink} strokeWidth={1.2} />
        <path d={`M${CX + 9} 8 v8 M${CX + 5} 12 h8`} stroke={C.danger} strokeWidth={2} />
      </>
    ),
  },
  comms: {
    h: 20,
    draw: () => (
      <>
        <line x1={BX + BW} y1={10} x2={BX + BW + 9} y2={10} stroke={C.ink} strokeWidth={1.5} />
        <path d={`M${BX + BW + 9} 1 Q${BX + BW + 20} 10 ${BX + BW + 9} 19 Z`} fill={C.sky} stroke={C.ink} strokeWidth={1.2} />
        {body(20)}
        <rect x={BX} y={8} width={BW} height={4} fill={C.sky} />
      </>
    ),
  },
  telemetry: {
    h: 16,
    draw: () => (
      <>
        <line x1={BX} y1={8} x2={BX - 10} y2={-6} stroke={C.ink} strokeWidth={1.5} />
        <circle cx={BX - 10} cy={-6} r={2.5} fill={C.orange} />
        {body(16)}
        <path d={`M${CX - 8} 8 h4 l2 -4 l3 8 l2 -4 h5`} fill="none" stroke={C.mid} strokeWidth={1.3} />
      </>
    ),
  },
  guidance: {
    h: 18,
    draw: () => (
      <>
        {body(18)}
        <circle cx={CX} cy={9} r={6} fill="none" stroke={C.ink} strokeWidth={1.2} />
        <ellipse cx={CX} cy={9} rx={6} ry={2.4} fill="none" stroke={C.mid} strokeWidth={1.2} />
        <circle cx={CX} cy={9} r={1.4} fill={C.orange} />
      </>
    ),
  },
  flightComputer: {
    h: 18,
    draw: () => (
      <>
        {body(18)}
        {[-10, -2, 6].map((dx, i) => <rect key={dx} x={CX + dx} y={6} width={5} height={5} fill={i === 1 ? C.orange : C.mid} />)}
      </>
    ),
  },
  payload: {
    h: 26,
    draw: () => (
      <>
        {body(26)}
        <line x1={BX} y1={13} x2={BX + BW} y2={13} stroke={C.ink} strokeWidth={0.8} strokeDasharray="3 2" />
        <path d={`M${CX - 2} 4 v5 l-5 9 h14 l-5 -9 v-5 Z`} fill={C.sky} stroke={C.ink} strokeWidth={1} />
      </>
    ),
  },
  docking: {
    h: 8,
    draw: () => <rect x={CX - 13} y={0} width={26} height={8} rx={2} fill={C.mid} stroke={C.ink} strokeWidth={1.5} />,
  },
  abort: {
    h: 44,
    draw: () => (
      <>
        <line x1={CX} y1={0} x2={CX} y2={22} stroke={C.ink} strokeWidth={2} />
        <path d={`M${CX - 4} 14 L${CX} 6 L${CX + 4} 14 Z`} fill={C.orange} />
        <path d={`M${BX} 44 Q${CX - 10} 26 ${CX} 22 Q${CX + 10} 26 ${BX + BW} 44 Z`} fill={C.white} stroke={C.ink} strokeWidth={1.5} />
      </>
    ),
  },
};

/** Bottom to top: where each part sits on a rocket. */
const ROCKET_ORDER = ['engine', 'fuel', 'heatShield', 'power', 'lifeSupport', 'comms', 'telemetry', 'guidance', 'flightComputer', 'payload', 'docking', 'abort'];

const genericPart = { h: 16, draw: () => <>{body(16)}<rect x={CX - 5} y={4} width={10} height={8} fill={C.sky} stroke={C.ink} strokeWidth={1} /></> };

const PAD = 14; // room for antennae above and fins beside

function Rocket({ done, latestId, width }: { done: Story[]; latestId?: string; width: number }) {
  const rank = (s: Story) => { const i = ROCKET_ORDER.indexOf(s.visualKey ?? ''); return i < 0 ? ROCKET_ORDER.length : i; };
  const parts = [...done].sort((a, b) => rank(a) - rank(b));
  const total = parts.reduce((h, s) => h + (ROCKET[s.visualKey ?? ''] ?? genericPart).h, 0);
  const height = total + PAD;
  // Bottom up: the first part's foot sits on the ground line, each next part on top of the last.
  const tops = parts.reduce<number[]>((acc, s, i) => [...acc, (i ? acc[i - 1] : height) - (ROCKET[s.visualKey ?? ''] ?? genericPart).h], []);
  return (
    <svg viewBox={`0 0 120 ${height}`} width={width} height={(width / 120) * height} role="img"
      aria-label={`A rocket with ${parts.map((s) => s.title).join(', ')}`} className="mx-auto block overflow-visible">
      {parts.map((s, i) => {
        const part = ROCKET[s.visualKey ?? ''] ?? genericPart;
        return (
          <g key={s.id} transform={`translate(0 ${tops[i]})`} data-part={s.visualKey}>
            <g className={cn(s.id === latestId && 'motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-6 motion-safe:duration-700')}>
              <title>{s.title}</title>
              {part.draw()}
            </g>
          </g>
        );
      })}
    </svg>
  );
}

// ---------- The booking journey ----------

const bar = (y: number, w = 36, fill = C.pale) => <rect x={12} y={y} width={w} height={4} rx={2} fill={fill} />;
const button = (y: number, label = C.orange) => <rect x={12} y={y} width={36} height={9} rx={3} fill={label} />;
const pill = (x: number, y: number, on: boolean) => <rect key={`${x}-${y}`} x={x} y={y} width={10} height={7} rx={2} fill={on ? C.mid : C.white} stroke={C.mid} strokeWidth={0.8} />;
const person = (x: number, y: number, fill = C.mid) => <g key={`${x}-${y}`}><circle cx={x} cy={y} r={3} fill={fill} /><path d={`M${x - 5} ${y + 9} Q${x} ${y + 2} ${x + 5} ${y + 9} Z`} fill={fill} /></g>;

/** What each screen shows, drawn inside a 60 by 104 phone (screen from x 6 to 54, y 12 to 94). */
const SCREEN: Record<string, () => ReactNode> = {
  browse: () => (
    <>
      {bar(22, 24)}
      {[0, 1, 2, 3].flatMap((r) => [0, 1, 2].map((c) => pill(11 + c * 13, 32 + r * 11, (r * 3 + c) % 4 === 1)))}
      {bar(80, 20)}
    </>
  ),
  book: () => (
    <>
      {pill(12, 22, true)}{bar(24, 20)}
      <rect x={12} y={36} width={36} height={8} rx={2} fill={C.white} stroke={C.mid} strokeWidth={0.8} />
      <rect x={12} y={48} width={36} height={8} rx={2} fill={C.white} stroke={C.mid} strokeWidth={0.8} />
      {button(70)}
    </>
  ),
  pay: () => (
    <>
      <rect x={10} y={22} width={40} height={24} rx={3} fill={C.ink} />
      <rect x={14} y={28} width={8} height={6} rx={1} fill={C.orange} />
      {bar(38, 28, C.mid)}
      <rect x={12} y={52} width={36} height={8} rx={2} fill={C.white} stroke={C.mid} strokeWidth={0.8} />
      {button(72)}
    </>
  ),
  email: () => (
    <>
      <rect x={14} y={24} width={32} height={22} rx={2} fill={C.white} stroke={C.ink} strokeWidth={1.2} />
      <path d="M14 24 L30 37 L46 24" fill="none" stroke={C.ink} strokeWidth={1.2} />
      {bar(54)}{bar(61, 28)}{bar(68, 32)}
      <circle cx={30} cy={82} r={6} fill={C.mid} /><path d="M27 82 l2 2 l4 -4" fill="none" stroke={C.white} strokeWidth={1.5} />
    </>
  ),
  reminders: () => (
    <>
      <rect x={9} y={18} width={42} height={12} rx={3} fill={C.sky} stroke={C.mid} strokeWidth={0.8} />
      {bar(22, 26, C.mid)}
      <path d="M30 42 c-7 0 -9 6 -9 12 v6 l-3 4 h24 l-3 -4 v-6 c0 -6 -2 -12 -9 -12 Z" fill={C.orange} />
      <circle cx={30} cy={67} r={2.5} fill={C.orange} />
      {bar(78, 24)}
    </>
  ),
  manage: () => (
    <>
      {bar(20, 22)}
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <rect x={10} y={30 + i * 14} width={40} height={11} rx={2} fill={C.white} stroke={C.mid} strokeWidth={0.8} />
          <rect x={13} y={34 + i * 14} width={20} height={3} rx={1.5} fill={C.pale} />
          <path d={`M44 ${33 + i * 14} l3 2.5 l-3 2.5`} fill="none" stroke={C.ink} strokeWidth={1} />
        </g>
      ))}
    </>
  ),
  reschedule: () => (
    <>
      {pill(12, 26, false)}{pill(38, 60, true)}
      <path d="M22 34 Q30 54 40 58" fill="none" stroke={C.ink} strokeWidth={1.3} />
      <path d="M36 56 l4 2 l-2 4" fill="none" stroke={C.ink} strokeWidth={1.3} />
      {button(78)}
    </>
  ),
  cancel: () => (
    <>
      <rect x={10} y={22} width={40} height={26} rx={3} fill={C.white} stroke={C.mid} strokeWidth={0.8} />
      {bar(28, 24)}{bar(36, 30)}
      <circle cx={30} cy={64} r={8} fill={C.danger} />
      <path d="M26 60 l8 8 M34 60 l-8 8" stroke={C.white} strokeWidth={1.8} />
    </>
  ),
  waitlist: () => (
    <>
      {bar(20, 24)}
      {[0, 1, 2, 3].map((i) => person(18 + (i % 2) * 0, 32 + i * 14, i === 3 ? C.orange : C.mid))}
      {[0, 1, 2, 3].map((i) => <rect key={i} x={26} y={34 + i * 14} width={22} height={3} rx={1.5} fill={C.pale} />)}
    </>
  ),
  accessibility: () => (
    <>
      <text x={30} y={48} textAnchor="middle" fontSize={20} fontWeight={700} fill={C.ink}>Aa</text>
      <circle cx={30} cy={68} r={9} fill={C.white} stroke={C.ink} strokeWidth={1.2} />
      <path d="M30 59 a9 9 0 0 1 0 18 Z" fill={C.ink} />
    </>
  ),
  admin: () => (
    <>
      <rect x={9} y={20} width={42} height={7} fill={C.mid} />
      {[0, 1, 2, 3, 4, 5].map((i) => <line key={i} x1={9} y1={34 + i * 9} x2={51} y2={34 + i * 9} stroke={C.pale} strokeWidth={1.5} />)}
      <line x1={24} y1={20} x2={24} y2={79} stroke={C.pale} strokeWidth={1} />
    </>
  ),
  analytics: () => (
    <>
      {bar(20, 24)}
      {[14, 26, 18, 34, 28].map((h, i) => <rect key={i} x={12 + i * 8} y={80 - h} width={6} height={h} fill={i === 3 ? C.orange : C.mid} />)}
      <line x1={10} y1={80} x2={50} y2={80} stroke={C.ink} strokeWidth={1} />
    </>
  ),
  group: () => <>{bar(22, 24)}{person(18, 44)}{person(30, 40, C.orange)}{person(42, 44)}{button(72)}</>,
  partner: () => (
    <>
      <rect x={10} y={34} width={14} height={14} rx={3} fill={C.mid} />
      <rect x={36} y={34} width={14} height={14} rx={3} fill={C.orange} />
      <path d="M24 41 h12" stroke={C.ink} strokeWidth={1.5} strokeDasharray="2 2" />
      {bar(62)}{bar(69, 26)}
    </>
  ),
  consent: () => (
    <>
      <path d="M30 22 l12 5 v10 c0 9 -6 14 -12 16 c-6 -2 -12 -7 -12 -16 v-10 Z" fill={C.sky} stroke={C.ink} strokeWidth={1.2} />
      <path d="M25 38 l4 4 l7 -7" fill="none" stroke={C.ink} strokeWidth={1.5} />
      {bar(64, 22)}<rect x={38} y={62} width={10} height={7} rx={3.5} fill={C.mid} /><circle cx={45} cy={65.5} r={2.5} fill={C.white} />
    </>
  ),
};

/** The order a customer meets the screens in. Anything else follows. */
const JOURNEY_ORDER = ['browse', 'book', 'pay', 'email', 'reminders', 'manage', 'reschedule', 'cancel', 'waitlist', 'group', 'partner', 'consent', 'accessibility', 'admin', 'analytics'];

function Phone({ story, latest, size }: { story: Story; latest: boolean; size: number }) {
  const draw = SCREEN[story.visualKey ?? ''] ?? (() => <rect x={18} y={36} width={24} height={24} rx={3} fill={C.sky} stroke={C.ink} />);
  return (
    <figure data-screen={story.visualKey} title={story.title}
      className={cn('flex flex-col items-center gap-1', latest && 'motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-75 motion-safe:duration-500')}
      style={{ width: size }}>
      <svg viewBox="0 0 60 104" width={size} height={(size / 60) * 104} aria-hidden>
        <rect x={2} y={2} width={56} height={100} rx={9} fill={C.ink} />
        <rect x={6} y={10} width={48} height={86} rx={3} fill={C.white} />
        <rect x={24} y={5} width={12} height={2.5} rx={1.25} fill={C.mid} />
        <rect x={6} y={10} width={48} height={6} fill={C.sky} />
        {draw()}
      </svg>
      <figcaption className="line-clamp-2 text-center text-[10px] leading-tight text-[hsl(var(--aa-deep-teal-hsl))]">{story.title}</figcaption>
    </figure>
  );
}

// ---------- The canvas ----------

export function BuildCanvas({ state, compact }: BuildCanvasProps) {
  const theme = getTheme(state.theme.id);
  const byId = new Map(state.productBacklog.map((x) => [x.id, x]));
  const order = state.doneOrder ?? [];
  const done = [
    ...order.map((id) => byId.get(id)).filter((x): x is Story => !!x && x.status === 'done'),
    ...state.productBacklog.filter((x) => x.status === 'done' && !order.includes(x.id)),
  ];
  const latestId = done.length ? done[done.length - 1].id : undefined;
  const stack = theme.picture === 'stack';
  const rank = (s: Story) => { const i = JOURNEY_ORDER.indexOf(s.visualKey ?? ''); return i < 0 ? JOURNEY_ORDER.length : i; };
  const screens = [...done].sort((a, b) => rank(a) - rank(b));

  return (
    <section className="space-y-2" aria-label="The Increment so far">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className={cn('font-semibold', compact ? 'text-[11px] uppercase tracking-wide text-muted-foreground' : 'text-sm')}>
          {stack ? 'The rocket so far' : 'The booking journey so far'}
        </h2>
        <span className="font-mono text-[11px] text-muted-foreground">{done.length} Done</span>
      </div>
      <details className="group rounded-md border border-border px-2.5 py-1.5 text-xs">
        <summary className="cursor-pointer select-none font-medium text-[hsl(var(--aa-deep-teal-hsl))]">What is {theme.pitch.name}? <span className="font-normal text-muted-foreground">The Elevator Pitch</span></summary>
        <ElevatorPitch pitch={theme.pitch} className="mt-1.5 text-xs" />
      </details>
      <div className="rounded-lg border border-border bg-[hsl(var(--aa-pale-teal-hsl)/0.4)] p-3">
        {done.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Nothing yet. {stack ? 'The rocket starts' : 'The first screen appears'} the moment an item meets the Definition of Done.
          </p>
        ) : stack ? (
          <>
            <Rocket done={done} latestId={latestId} width={compact ? 150 : 200} />
            <div className="mt-1 h-1 rounded-full bg-[hsl(var(--aa-deep-teal-hsl)/0.25)]" aria-hidden />
          </>
        ) : (
          <div className="flex flex-wrap items-start justify-center gap-2">
            {screens.map((s) => <Phone key={s.id} story={s} latest={s.id === latestId} size={compact ? 62 : 72} />)}
          </div>
        )}
      </div>
    </section>
  );
}
