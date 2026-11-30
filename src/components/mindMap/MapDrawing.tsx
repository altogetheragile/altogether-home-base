// The map as SVG: branches, then nodes. Draws exactly what the layout says and nothing else, so
// the same component makes the picture on screen and the exported image.

import { useId } from 'react';
import { Layout, LaidNode, PAD, ribbonPath } from '@/lib/mindMap/layout';
import { CENTRE, FONT_FAMILY, INK, INK_SOFT, SELECT, shade, tint } from './look';

interface MapDrawingProps {
  layout: Layout;
  selectedId?: string | null;
  dropTargetId?: string | null;
  /** The node being dragged is drawn faint where it was. */
  draggingId?: string | null;
  /** Hide the text of the node being typed into; the editor sits on top. */
  editingId?: string | null;
  /** The level's name ("Epic"), shown small above a node. */
  labelFor?: (depth: number, id?: string) => string;
  showLabels?: 'all' | 'selected' | 'none';
}

const baseline = (n: LaidNode, i: number) => {
  const { lineHeight, size } = n.font;
  return n.y + PAD[n.style].y + i * lineHeight + (lineHeight + size * 0.72) / 2;
};


const NodeText = ({ n, hidden }: { n: LaidNode; hidden: boolean }) => {
  const anchor = n.style === 'line' ? (n.side === -1 ? 'end' : 'start') : 'middle';
  const x = n.style === 'line' ? (n.side === -1 ? n.x + n.w - PAD.line.x : n.x + PAD.line.x) : n.x + n.w / 2;
  const fill =
    n.style === 'centre' ? '#FFFFFF' : n.style === 'pill' ? shade(n.color, 0.5) : n.depth >= 3 ? INK_SOFT : INK;
  return (
    <text
      textAnchor={anchor}
      fontFamily={FONT_FAMILY}
      fontSize={n.font.size}
      fontWeight={n.font.weight}
      fontStyle={n.placeholder ? 'italic' : undefined}
      fill={fill}
      opacity={hidden ? 0 : n.placeholder ? 0.5 : 1}
    >
      {n.lines.map((line, i) => (
        <tspan key={i} x={x} y={baseline(n, i)}>
          {line}
        </tspan>
      ))}
    </text>
  );
};

/** Ids are per drawing: Safari resolves url(#id) to the first element with that id in the page, and
 *  loses it when that drawing goes, so two drawings sharing an id leave one without its fills. */
interface Ids {
  centre: string;
  lift: string;
  soft: string;
  pill: (color: string) => string;
}

const NodeShape = ({ n, selected, dropTarget, ids }: { n: LaidNode; selected: boolean; dropTarget: boolean; ids: Ids }) => {
  const ring = selected || dropTarget;
  const ringProps = {
    fill: 'none',
    stroke: dropTarget ? n.color : SELECT,
    strokeWidth: 3,
    strokeDasharray: dropTarget ? '6 5' : undefined,
  };
  if (n.style === 'centre') {
    return (
      <>
        {ring && <rect x={n.x - 6} y={n.y - 6} width={n.w + 12} height={n.h + 12} rx={(n.h + 12) / 2} {...ringProps} />}
        <rect x={n.x} y={n.y} width={n.w} height={n.h} rx={Math.min(n.h / 2, 30)} fill={`url(#${ids.centre})`} filter={`url(#${ids.lift})`} />
      </>
    );
  }
  if (n.style === 'pill') {
    return (
      <>
        {ring && <rect x={n.x - 5} y={n.y - 5} width={n.w + 10} height={n.h + 10} rx={(n.h + 10) / 2} {...ringProps} />}
        <rect
          x={n.x}
          y={n.y}
          width={n.w}
          height={n.h}
          rx={n.h / 2}
          fill={`url(#${ids.pill(n.color)})`}
          stroke={n.color}
          strokeWidth={2}
          filter={`url(#${ids.soft})`}
        />
      </>
    );
  }
  // A line node: a soft wash behind the text when chosen, the underline in the branch colour
  return (
    <>
      {ring && (
        <rect x={n.x - 4} y={n.y - 2} width={n.w + 8} height={n.h + 2} rx={8} fill={tint(n.color, 0.88)} stroke={ringProps.stroke} strokeWidth={2} strokeDasharray={ringProps.strokeDasharray} />
      )}
      <line
        x1={n.x}
        y1={n.y + n.h}
        x2={n.x + n.w}
        y2={n.y + n.h}
        stroke={n.color}
        strokeWidth={Math.max(2, 11 - n.depth * 3)}
        strokeLinecap="round"
      />
    </>
  );
};

/** A small round badge at the end of a folded branch saying how much is inside. */
const FoldBadge = ({ n }: { n: LaidNode }) => {
  const cx = n.outAt.x + n.side * 14;
  const cy = n.outAt.y;
  const label = n.hidden > 99 ? '99+' : String(n.hidden);
  const r = label.length > 2 ? 13 : 11;
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#FFFFFF" stroke={n.color} strokeWidth={2} />
      <text x={cx} y={cy + 4} textAnchor="middle" fontFamily={FONT_FAMILY} fontSize={11} fontWeight={700} fill={shade(n.color, 0.3)}>
        {label}
      </text>
    </g>
  );
};

/** A dot that says this node has a note. */
const NoteDot = ({ n }: { n: LaidNode }) => {
  const x = n.style === 'line' ? (n.side === -1 ? n.x - 6 : n.x + n.w + 6) : n.x + n.w - 6;
  const y = n.style === 'line' ? n.y + n.h / 2 : n.y + 6;
  return <circle cx={x} cy={y} r={4} fill={n.style === 'centre' ? SELECT : n.color} stroke="#FFFFFF" strokeWidth={1.5} />;
};

export const MapDrawing = ({
  layout,
  selectedId,
  dropTargetId,
  draggingId,
  editingId,
  labelFor,
  showLabels = 'selected',
}: MapDrawingProps) => {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const ids: Ids = {
    centre: `mm${uid}-centre`,
    lift: `mm${uid}-lift`,
    soft: `mm${uid}-soft`,
    pill: (c) => `mm${uid}-pill-${c.slice(1)}`,
  };
  const colours = Array.from(new Set(layout.nodes.filter((n) => n.style === 'pill').map((n) => n.color)));
  return (
    <>
      <defs>
        <linearGradient id={ids.centre} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={CENTRE.to} />
          <stop offset="1" stopColor={CENTRE.from} />
        </linearGradient>
        {colours.map((c) => (
          <linearGradient key={c} id={ids.pill(c)} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={tint(c, 0.9)} />
            <stop offset="1" stopColor={tint(c, 0.78)} />
          </linearGradient>
        ))}
        <filter id={ids.lift} x="-20%" y="-30%" width="140%" height="180%">
          <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#00302F" floodOpacity="0.28" />
        </filter>
        <filter id={ids.soft} x="-10%" y="-30%" width="120%" height="180%">
          <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#1F2937" floodOpacity="0.12" />
        </filter>
      </defs>

      <g>
        {layout.edges.map((e) => (
          <path key={e.id} d={ribbonPath(e)} fill={e.color} opacity={e.id === draggingId ? 0.25 : 0.92} />
        ))}
      </g>

      <g>
        {layout.nodes.map((n) => {
          const selected = n.id === selectedId;
          const label =
            labelFor && (showLabels === 'all' || (showLabels === 'selected' && selected)) ? labelFor(n.depth, n.id) : null;
          return (
            <g
              key={n.id}
              data-node={n.id}
              opacity={n.id === draggingId ? 0.35 : 1}
              style={{ cursor: 'pointer' }}
            >
              <NodeShape n={n} selected={selected} dropTarget={n.id === dropTargetId} ids={ids} />
              <NodeText n={n} hidden={n.id === editingId} />
              {n.node.note && <NoteDot n={n} />}
              {n.hidden > 0 && <FoldBadge n={n} />}
              {label && (
                <text
                  x={n.style === 'line' ? (n.side === -1 ? n.x + n.w : n.x) : n.x + n.w / 2}
                  y={n.y - (n.style === 'line' ? 3 : 9)}
                  textAnchor={n.style === 'line' ? (n.side === -1 ? 'end' : 'start') : 'middle'}
                  fontFamily={FONT_FAMILY}
                  fontSize={10}
                  fontWeight={700}
                  letterSpacing="0.08em"
                  fill={n.style === 'centre' ? CENTRE.from : shade(n.color, 0.2)}
                >
                  {label.toUpperCase()}
                </text>
              )}
            </g>
          );
        })}
      </g>
    </>
  );
};
