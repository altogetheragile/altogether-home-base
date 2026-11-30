/** Where the map is on screen: moved by (tx, ty), scaled by k. */
export interface View {
  tx: number;
  ty: number;
  k: number;
}

export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 2.5;
export const clampZoom = (k: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, k));
