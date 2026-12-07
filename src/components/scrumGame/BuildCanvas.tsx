import { useState, type ReactNode } from 'react';
import { Maximize2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { ScrumState, Story } from './types';
import { cn } from '@/lib/utils';
import { getTheme } from './theme';
import { ElevatorPitch } from './ElevatorPitch';
import { PART_SETS, LABEL } from './rocketParts';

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
// Now it is a picture. Nothing is drawn until an item is Done: the Increment is what exists, not
// what is planned, so it is never an outline being filled in. Each Done item adds its piece, and the
// newest one arrives with a little movement.
//
// Al, 4 December 2026, on seeing two engines stacked: "Where can I see the full rocket for
// comparison?" So the whole Kestrel sits beside the Increment: small, grey, faint and headed "What
// we're aiming for", in its own box, so nobody reads it as progress.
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
//
// Al, 4 December 2026: "Can kestrel look a bit cooler? More stream lined?" So one hull: the parts
// have no seams between them, the shading makes it round, an orange pinstripe runs its length, the
// nose is an ogive, the fins sweep back and the flame tapers.

const CX = 60; // the rocket's centre line, in a 120-wide picture
const BW = 30; // hull width
const BX = CX - BW / 2;
const HULL = 'url(#kestrel-hull)';
const line = { stroke: C.ink, strokeWidth: 1.2 };

/** A stretch of hull, h tall: round-shaded, sides drawn, top and bottom open so parts join seamlessly. */
const body = (h: number, stripe = true) => (
  <>
    <rect x={BX} y={-0.5} width={BW} height={h + 1} fill={HULL} />
    {stripe && <rect x={BX + 7} y={-0.5} width={2} height={h + 1} fill={C.orange} />}
    <line x1={BX} y1={0} x2={BX} y2={h} {...line} />
    <line x1={BX + BW} y1={0} x2={BX + BW} y2={h} {...line} />
  </>
);

/** Each rocket part: its height, and how to draw it with y=0 at its top. */
const ROCKET: Record<string, { h: number; draw: () => ReactNode }> = {
  engine: {
    h: 30,
    draw: () => (
      <>
        <path d={`M${BX} 0 H${BX + BW} C${BX + BW} 7 ${CX + 9} 10 ${CX + 7} 13 H${CX - 7} C${CX - 9} 10 ${BX} 7 ${BX} 0 Z`} fill={HULL} {...line} />
        <path d={`M${CX - 11} 30 C${CX - 13} 42 ${CX - 5} 52 ${CX} 64 C${CX + 5} 52 ${CX + 13} 42 ${CX + 11} 30 Z`} fill="url(#kestrel-flame)" className="motion-safe:animate-pulse" />
        <path d={`M${CX - 6} 30 C${CX - 6} 38 ${CX - 2} 42 ${CX} 48 C${CX + 2} 42 ${CX + 6} 38 ${CX + 6} 30 Z`} fill={C.white} opacity={0.8} />
        <path d={`M${CX - 6} 13 Q${CX - 7} 22 ${CX - 12} 30 H${CX + 12} Q${CX + 7} 22 ${CX + 6} 13 Z`} fill={C.ink} />
        <path d={`M${CX - 10} 28 H${CX + 10}`} stroke={C.mid} strokeWidth={1.5} />
      </>
    ),
  },
  fuel: {
    h: 44,
    draw: () => (
      <>
        {[-1, 1].map((d) => (
          <path key={d} d={`M${CX + d * BW / 2} 12 C${CX + d * (BW / 2 + 6)} 22 ${CX + d * (BW / 2 + 16)} 36 ${CX + d * (BW / 2 + 18)} 56 L${CX + d * (BW / 2 + 5)} 50 L${CX + d * BW / 2} 46 Z`}
            fill={C.ink} stroke={C.ink} strokeWidth={1} strokeLinejoin="round" />
        ))}
        {body(44)}
        <text x={0} y={0} transform={`translate(${CX + 7} 22) rotate(-90)`} textAnchor="middle" dominantBaseline="middle"
          fontSize={6} fontWeight={700} letterSpacing={1.4} fill={C.ink}>KESTREL</text>
        <path d={`M${CX} 42 V56`} stroke={C.ink} strokeWidth={2.5} strokeLinecap="round" />
      </>
    ),
  },
  heatShield: {
    h: 6,
    draw: () => (
      <>
        <rect x={BX} y={0} width={BW} height={6} fill={C.ink} />
        {[1, 2, 3, 4, 5, 6].map((i) => <line key={i} x1={BX + i * 4.3} y1={1} x2={BX + i * 4.3} y2={5} stroke={C.mid} strokeWidth={0.8} />)}
      </>
    ),
  },
  power: {
    h: 18,
    draw: () => (
      <>
        {[-1, 1].map((d) => {
          const root = CX + d * BW / 2;
          const tip = CX + d * (BW / 2 + 34);
          return (
            <g key={d}>
              <path d={`M${root} 6 L${tip} 3 L${tip} 11 L${root} 13 Z`} fill={C.mid} stroke={C.ink} strokeWidth={0.8} strokeLinejoin="round" />
              {[0.33, 0.66].map((f) => <line key={f} x1={root + (tip - root) * f} y1={6 - 3 * f + 0.3} x2={root + (tip - root) * f} y2={13 - 2 * f - 0.3} stroke={C.pale} strokeWidth={0.7} />)}
              <line x1={root} y1={9.2} x2={tip} y2={7} stroke={C.pale} strokeWidth={0.5} />
            </g>
          );
        })}
        {body(18)}
      </>
    ),
  },
  lifeSupport: {
    h: 22,
    draw: () => (
      <>
        {body(22)}
        <circle cx={CX + 3} cy={11} r={6} fill={C.sky} stroke={C.ink} strokeWidth={1.6} />
        <path d={`M${CX - 0.5} 8 a4 4 0 0 1 5 -1.5`} fill="none" stroke={C.white} strokeWidth={1.2} strokeLinecap="round" />
      </>
    ),
  },
  comms: {
    h: 16,
    draw: () => (
      <>
        <line x1={BX + BW} y1={8} x2={BX + BW + 7} y2={8} {...line} />
        <path d={`M${BX + BW + 7} 1 Q${BX + BW + 16} 8 ${BX + BW + 7} 15 Z`} fill={C.white} {...line} />
        <circle cx={BX + BW + 11} cy={8} r={1.2} fill={C.orange} />
        {body(16)}
        <rect x={CX - 1} y={6} width={9} height={4} rx={2} fill={C.ink} opacity={0.75} />
      </>
    ),
  },
  telemetry: {
    h: 14,
    draw: () => (
      <>
        <line x1={BX} y1={9} x2={BX - 12} y2={-8} stroke={C.ink} strokeWidth={1.2} strokeLinecap="round" />
        <circle cx={BX - 12} cy={-8} r={2} fill={C.orange} />
        <path d={`M${BX - 17} -11 a6 6 0 0 0 0 7 M${BX - 7} -11 a6 6 0 0 1 0 7`} fill="none" stroke={C.mid} strokeWidth={0.8} />
        {body(14)}
      </>
    ),
  },
  guidance: {
    h: 16,
    draw: () => (
      <>
        {body(16)}
        <circle cx={CX + 3} cy={8} r={4.5} fill="none" stroke={C.ink} strokeWidth={1} />
        <ellipse cx={CX + 3} cy={8} rx={4.5} ry={1.8} fill="none" stroke={C.mid} strokeWidth={1} />
        <circle cx={CX + 3} cy={8} r={1.1} fill={C.orange} />
      </>
    ),
  },
  flightComputer: {
    h: 14,
    draw: () => (
      <>
        {body(14)}
        {[-3, 2, 7].map((dx, i) => <rect key={dx} x={CX + dx} y={5} width={3.5} height={3.5} rx={0.8} fill={i === 1 ? C.orange : C.mid} />)}
      </>
    ),
  },
  payload: {
    h: 24,
    draw: () => (
      <>
        {body(24)}
        <line x1={BX} y1={12} x2={BX + BW} y2={12} stroke={C.ink} strokeWidth={0.6} strokeDasharray="2 1.5" opacity={0.6} />
        <rect x={CX - 1} y={4} width={11} height={16} rx={3} fill="none" stroke={C.ink} strokeWidth={0.8} opacity={0.7} />
      </>
    ),
  },
  parachutes: {
    h: 14,
    draw: () => (
      <>
        {body(14)}
        <path d={`M${CX - 1} 11 Q${CX + 4} 1 ${CX + 9} 11 Z`} fill={C.orange} stroke={C.ink} strokeWidth={0.8} />
        <path d={`M${CX + 4} 2 V11`} stroke={C.ink} strokeWidth={0.6} />
        <line x1={BX} y1={13} x2={BX + BW} y2={13} stroke={C.ink} strokeWidth={0.6} opacity={0.5} />
      </>
    ),
  },
  docking: {
    h: 6,
    draw: () => (
      <>
        <rect x={BX} y={0} width={BW} height={6} fill={C.mid} />
        <line x1={BX} y1={0} x2={BX} y2={6} {...line} />
        <line x1={BX + BW} y1={0} x2={BX + BW} y2={6} {...line} />
      </>
    ),
  },
  abort: {
    h: 44,
    draw: () => (
      <>
        <line x1={CX} y1={4} x2={CX} y2={-16} stroke={C.ink} strokeWidth={1.4} />
        <path d={`M${CX - 2.5} -6 L${CX} -20 L${CX + 2.5} -6 Z`} fill={C.orange} />
        <path d={`M${BX} 44.5 C${BX} 26 ${CX - 6} 10 ${CX} 3 C${CX + 6} 10 ${BX + BW} 26 ${BX + BW} 44.5 Z`} fill={HULL} {...line} />
        <path d={`M${BX + 7} 44.5 C${BX + 7} 34 ${CX - 5} 18 ${CX - 2} 12`} fill="none" stroke={C.orange} strokeWidth={2} />
      </>
    ),
  },
};

/** Bottom to top: where each part sits on a rocket. */
const ROCKET_ORDER = ['engine', 'fuel', 'heatShield', 'power', 'lifeSupport', 'comms', 'telemetry', 'guidance', 'flightComputer', 'payload', 'parachutes', 'docking', 'abort'];


const genericPart = { h: 14, draw: () => body(14) };

const shortLabel = (s: Story) => LABEL[s.visualKey ?? ''] ?? (s.title.length > 14 ? `${s.title.slice(0, 13)}…` : s.title);

// The labels sit either side of the rocket, outside the solar wings (which reach 49 from the centre).
const VB_LEFT = -68;
const VB_WIDTH = 256;
const LABEL_GAP = 12; // the least room between two labels on one side
const WING = 49;

const PAD_TOP = 24; // room for the escape tower and aerials
const PAD_BOTTOM = 34; // room for the fins and the flame

/** One rocket part, however many pieces refinement split its item into. Al, 4 December 2026:
 *  splitting Main engine into (1) and (2) drew two whole engines, one on top of the other. */
interface RocketPart { s: Story; key: string; doneN: number; totalN: number; latest: boolean; title: string }

/** The picture parts an item adds. */
const partsOf = (s: Story): string[] => PART_SETS[s.visualKey ?? ''] ?? [s.visualKey ?? s.id];
const baseTitle = (t: string) => t.replace(/ \(\d+\)$/, '');

/** The hull and flame gradients. Each rocket picture carries its own, so either can be on screen alone. */
const HullDefs = () => (
  <defs>
    <linearGradient id="kestrel-hull" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stopColor={C.sky} />
      <stop offset="0.3" stopColor={C.white} />
      <stop offset="0.6" stopColor={C.white} />
      <stop offset="1" stopColor="hsl(var(--aa-light-teal-hsl))" />
    </linearGradient>
    <linearGradient id="kestrel-flame" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stopColor={C.orange} />
      <stop offset="1" stopColor={C.orange} stopOpacity={0} />
    </linearGradient>
  </defs>
);

/** The finished Kestrel: every part, in order, unlabelled, grey and faint. It is the goal, not the Increment. */
function WholeRocket({ width }: { width: number }) {
  const parts = ROCKET_ORDER.map((key) => ({ key, ...ROCKET[key] }));
  const height = parts.reduce((h, p) => h + p.h, 0) + PAD_TOP + PAD_BOTTOM;
  const tops = parts.reduce<number[]>((acc, p, i) => [...acc, (i ? acc[i - 1] : height - PAD_BOTTOM) - p.h], []);
  return (
    <svg viewBox={`0 0 120 ${height}`} width={width} height={(width / 120) * height} role="img"
      aria-label="The whole rocket, finished" className="mx-auto block opacity-50 grayscale" data-whole-rocket>
      <HullDefs />
      {parts.map((p, i) => (
        <g key={p.key} transform={`translate(0 ${tops[i]})`} data-outline-part={p.key}>
          <title>{LABEL[p.key] ?? p.key}</title>
          {p.draw()}
        </g>
      ))}
    </svg>
  );
}

function Rocket({ done, all, latestId, width }: { done: Story[]; all: Story[]; latestId?: string; width: number }) {
  const rank = (s: Story) => { const i = ROCKET_ORDER.indexOf(s.visualKey ?? ''); return i < 0 ? ROCKET_ORDER.length : i; };
  const groups = new Map<string, RocketPart>();
  for (const s of done) {
    for (const key of partsOf(s)) {
      const g = groups.get(key);
      if (g) { g.doneN += 1; g.latest = g.latest || s.id === latestId; g.title = `${g.title}; ${baseTitle(s.title)}`; continue; }
      groups.set(key, {
        s: { ...s, visualKey: key }, key, doneN: 1, totalN: all.filter((x) => partsOf(x).includes(key)).length,
        latest: s.id === latestId, title: baseTitle(s.title),
      });
    }
  }
  const parts = [...groups.values()].sort((a, b) => rank(a.s) - rank(b.s));
  const total = parts.reduce((h, { s }) => h + (ROCKET[s.visualKey ?? ''] ?? genericPart).h, 0);
  const height = total + PAD_TOP + PAD_BOTTOM;
  // Bottom up: the first part's foot sits above the flame, each next part on top of the last.
  const tops = parts.reduce<number[]>((acc, { s }, i) => [...acc, (i ? acc[i - 1] : height - PAD_BOTTOM) - (ROCKET[s.visualKey ?? ''] ?? genericPart).h], []);
  // Labels alternate sides, at each part's middle, nudged apart so none overlap.
  const labels = parts.map((p, i) => {
    const { s } = p;
    const h = (ROCKET[s.visualKey ?? ''] ?? genericPart).h;
    const side = i % 2 === 0 ? -1 : 1;
    const reach = s.visualKey === 'power' ? WING : BW / 2;
    return { p, s, side, anchorX: CX + side * reach, anchorY: tops[i] + (s.visualKey === 'fuel' ? 14 : h / 2), y: 0 };
  });
  for (const side of [-1, 1]) {
    let last = -Infinity;
    for (const l of labels.filter((x) => x.side === side).sort((a, b) => a.anchorY - b.anchorY)) {
      l.y = Math.max(l.anchorY, last + LABEL_GAP);
      last = l.y + (l.p.doneN < l.p.totalN ? LABEL_GAP - 2 : 0); // a split part's label has a second line
    }
  }
  const textX = (side: number) => CX + side * (WING + 6);
  const lowest = Math.max(height, ...labels.map((l) => l.y + 16));
  return (
    <svg viewBox={`${VB_LEFT} 0 ${VB_WIDTH} ${lowest}`} width={width} height={(width / VB_WIDTH) * lowest} role="img"
      aria-label={`A rocket with ${parts.map((p) => p.title).join(', ')}`} className="mx-auto block h-auto max-w-full overflow-visible">
      <HullDefs />
      {parts.map(({ s, key, doneN, totalN, latest, title }, i) => {
        const part = ROCKET[s.visualKey ?? ''] ?? genericPart;
        const partial = doneN < totalN;
        return (
          <g key={key} transform={`translate(0 ${tops[i]})`} data-part={s.visualKey} data-partial={partial || undefined}>
            <g opacity={partial ? 0.45 : 1} className={cn(latest && 'motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-6 motion-safe:duration-700')}>
              <title>{partial ? `${title}: ${doneN} of ${totalN} pieces Done` : title}</title>
              {part.draw()}
            </g>
          </g>
        );
      })}
      {labels.map(({ p, s, side, anchorX, anchorY, y }) => {
        const latest = p.latest;
        const pieces = p.doneN < p.totalN ? `${p.doneN} of ${p.totalN} Done` : '';
        const tx = textX(side);
        return (
          <g key={`label-${p.key}`} data-label={s.visualKey} className={cn(latest && 'motion-safe:animate-in motion-safe:fade-in motion-safe:duration-700')}>
            <polyline points={`${anchorX},${anchorY} ${anchorX + side * 4},${anchorY} ${tx - side * 6},${y} ${tx - side * 2},${y}`}
              fill="none" stroke={C.ink} strokeWidth={0.6} opacity={0.45} />
            <circle cx={anchorX} cy={anchorY} r={1.2} fill={latest ? C.orange : C.ink} />
            <text x={tx} y={y} dominantBaseline="middle" textAnchor={side < 0 ? 'end' : 'start'} fontSize={10}
              fontWeight={latest ? 700 : 500} fill={C.ink}>
              {latest && <tspan fill={C.orange}>{side < 0 ? '' : '● '}</tspan>}{shortLabel(s)}{latest && side < 0 && <tspan fill={C.orange}> ●</tspan>}
            </text>
            {pieces && (
              <text x={tx} y={y + 10} dominantBaseline="middle" textAnchor={side < 0 ? 'end' : 'start'} fontSize={8} fill={C.ink} opacity={0.7}>{pieces}</text>
            )}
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
  // Al, 7 December 2026: "Can this pop up if I click it to a larger image?" Either picture opens
  // both, large and side by side, so the Increment can be compared with the whole Kestrel.
  const [big, setBig] = useState(false);
  const title = stack ? 'The rocket so far' : 'The booking journey so far';
  const increment = (size: 'small' | 'large') => done.length === 0 ? (
    <p className="text-xs text-muted-foreground">
      Nothing yet. {stack ? 'The rocket starts' : 'The first screen appears'} the moment an item meets the Definition of Done.
    </p>
  ) : stack ? (
    <>
      <Rocket done={done} all={state.productBacklog} latestId={size === 'large' ? undefined : latestId} width={size === 'large' ? 520 : compact ? 250 : 340} />
      <div className="mt-1 h-1 rounded-full bg-[hsl(var(--aa-deep-teal-hsl)/0.25)]" aria-hidden />
    </>
  ) : (
    <div className="flex flex-wrap items-start justify-center gap-2">
      {screens.map((s) => <Phone key={s.id} story={s} latest={size === 'small' && s.id === latestId} size={size === 'large' ? 120 : compact ? 62 : 72} />)}
    </div>
  );

  return (
    <section className="space-y-2" aria-label="The Increment so far">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className={cn('font-semibold', compact ? 'text-[11px] uppercase tracking-wide text-muted-foreground' : 'text-sm')}>
          {title}
        </h2>
        <span className="flex items-center gap-2">
          <span className="font-mono text-[11px] text-muted-foreground">{done.length} Done</span>
          <button type="button" onClick={() => setBig(true)} aria-label="Show the pictures larger"
            className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"><Maximize2 className="h-3.5 w-3.5" /></button>
        </span>
      </div>
      <details className="group rounded-md border border-border px-2.5 py-1.5 text-xs">
        <summary className="cursor-pointer select-none font-medium text-[hsl(var(--aa-deep-teal-hsl))]">What is {theme.pitch.name}? <span className="font-normal text-muted-foreground">The Elevator Pitch</span></summary>
        <ElevatorPitch pitch={theme.pitch} className="mt-1.5 text-xs" />
      </details>
      <div className="flex items-stretch gap-2">
      <div onClick={() => setBig(true)} title="Click to see it larger"
        className="min-w-0 flex-1 cursor-zoom-in rounded-lg border border-border bg-[hsl(var(--aa-pale-teal-hsl)/0.4)] p-3">
        {increment('small')}
      </div>
      {stack && (
        <aside aria-label="What we're aiming for" onClick={() => setBig(true)} title="Click to see it larger"
          className="flex shrink-0 cursor-zoom-in flex-col items-center gap-1 rounded-lg border border-dashed border-border p-2">
          <p className="text-center text-[10px] font-medium uppercase leading-tight tracking-wide text-muted-foreground">What we're<br />aiming for</p>
          <WholeRocket width={compact ? 56 : 72} />
          <p className="text-center text-[10px] leading-tight text-muted-foreground">The whole<br />{theme.pitch.name}</p>
        </aside>
      )}
      </div>
      <Dialog open={big} onOpenChange={setBig}>
        <DialogContent className="max-h-[92vh] max-w-4xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{done.length} Done. {stack ? `Beside it, the whole ${theme.pitch.name} we are aiming for.` : 'One screen for each Done item, in the order a customer meets them.'}</DialogDescription>
          </DialogHeader>
          <div className="flex min-w-0 items-stretch gap-4" data-enlarged>
            <div className={cn('flex min-w-0 flex-1 flex-col rounded-lg border border-border bg-[hsl(var(--aa-pale-teal-hsl)/0.4)] p-4', stack && 'justify-end')}>{increment('large')}</div>
            {stack && (
              <div className="flex shrink-0 flex-col items-center gap-2 rounded-lg border border-dashed border-border p-3">
                <p className="text-center text-xs font-medium uppercase tracking-wide text-muted-foreground">What we're aiming for</p>
                <WholeRocket width={130} />
                <p className="text-center text-xs text-muted-foreground">The whole {theme.pitch.name}</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
