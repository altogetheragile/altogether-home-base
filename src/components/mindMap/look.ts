// How the map looks. One place, so the screen and the exported picture are the same picture.

import type { FontSpec, Measure } from '@/lib/mindMap/layout';
import { colors } from '@/theme/colors';

/**
 * Branch colours, one per first branch, in order round the map. Chosen to sit with the brand's
 * teal and orange, distinct from each other side by side, and dark enough to carry white space.
 */
export const BRANCH_COLOURS = [
  '#0E8A8C', // teal
  '#EE8A1E', // orange
  '#8458C4', // violet
  '#DE5268', // coral
  '#2E7CD0', // blue
  '#4C9A3B', // green
  '#C9970F', // gold
  '#B8478F', // berry
];

export const CENTRE = { from: colors.deepTeal, to: colors.midTeal };
export const SELECT = colors.orange;
export const PAPER = '#FBFAF6';
export const INK = '#1F2937';
export const INK_SOFT = '#4B5563';

/** System faces: crisp everywhere, and the same in the exported picture as on screen. */
export const FONT_FAMILY = "-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, Roboto, sans-serif";

export const cssFont = (f: FontSpec) => `${f.weight} ${f.size}px ${FONT_FAMILY}`;

let ctx: CanvasRenderingContext2D | null = null;
const cache = new Map<string, number>();

/** Text width as the browser will draw it. Falls back to an estimate where there is no canvas. */
export const measureText: Measure = (text, font) => {
  const key = `${font.weight}|${font.size}|${text}`;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  if (!ctx && typeof document !== 'undefined') {
    try {
      ctx = document.createElement('canvas').getContext('2d');
    } catch {
      ctx = null;
    }
  }
  let w: number;
  if (ctx) {
    ctx.font = cssFont(font);
    w = ctx.measureText(text).width;
  } else {
    w = text.length * font.size * 0.55;
  }
  if (cache.size > 5000) cache.clear();
  cache.set(key, w);
  return w;
};

/** A colour mixed toward white: 0 is the colour, 1 is white. */
export const tint = (hex: string, amount: number): string => {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(c + (255 - c) * amount);
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
};

/** A colour mixed toward black, for text in that colour on a pale fill. */
export const shade = (hex: string, amount: number): string => {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(c * (1 - amount));
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
};
