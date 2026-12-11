/**
 * Saved 2D canvas layout (Fabric.js editor → DB → public render).
 * Coordinates are fractions of the canvas, centre-anchored, so the same JSON
 * renders at any size (editor 600x800, public PNG 900x1200, CSS %).
 */
export type LayoutObject = {
  part_id: string;
  x: number; // centre X, 0..1
  y: number; // centre Y, 0..1
  w: number; // width, fraction of canvas width
  h: number; // height, fraction of canvas height
  angle: number; // degrees, normalised 0..360
  visible: boolean;
};

export type Layout = { v: 1; objects: LayoutObject[] };

export const MAX_LAYOUT_OBJECTS = 200;
export const MAX_LAYOUT_BYTES = 64 * 1024;

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** Parse + sanitise a layout JSON string. Returns null when unusable. */
export function parseLayout(raw: unknown): Layout | null {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > MAX_LAYOUT_BYTES) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  const objects = (data as { objects?: unknown })?.objects;
  if (!Array.isArray(objects)) return null;

  const out: LayoutObject[] = [];
  for (const item of objects.slice(0, MAX_LAYOUT_OBJECTS)) {
    const o = item as Record<string, unknown>;
    const partId = String(o.part_id ?? "").trim();
    if (!partId) continue;
    const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : NaN);
    const x = num(o.x);
    const y = num(o.y);
    const w = num(o.w);
    const h = num(o.h);
    if ([x, y, w, h].some(Number.isNaN)) continue;
    const angle = num(o.angle);
    out.push({
      part_id: partId,
      x: clamp(x, -1, 2),
      y: clamp(y, -1, 2),
      w: clamp(w, 0.001, 4),
      h: clamp(h, 0.001, 4),
      angle: Number.isNaN(angle) ? 0 : ((angle % 360) + 360) % 360,
      visible: o.visible !== false,
    });
  }
  return { v: 1, objects: out };
}
