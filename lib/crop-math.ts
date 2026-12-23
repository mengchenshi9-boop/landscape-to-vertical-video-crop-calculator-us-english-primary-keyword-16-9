// The one crop rule the whole site uses: result, diagram, example table and formula copy.
// Owner, 2026-12-23: crop width = source height x target width / target height, rounded half-up
// to the nearest even pixel; Y is always 0; the share kept takes the fewest decimals that stay
// within 0.05 percentage points of the exact value.

export type Target = "9/16" | "4/5" | "1/1";
export type Position = "center" | "left" | "right" | "custom";

export const TARGET_RATIO: Record<Target, [number, number]> = { "9/16": [9, 16], "4/5": [4, 5], "1/1": [1, 1] };

export type CropResult = {
  width: number; height: number; x: number; y: number;
  keptPercent: number; keptText: string;
};

export function evenRound(value: number): number {
  const halfUp = Math.floor(value + 0.5);
  return halfUp % 2 === 0 ? halfUp : halfUp + 1;
}

/** Fewest decimals (0..2) whose rounded value stays within 0.05 points of the exact one. */
export function keptText(keptPercent: number): string {
  for (const d of [0, 1, 2]) {
    const r = Number(keptPercent.toFixed(d));
    if (Math.abs(r - keptPercent) < 0.05 - 1e-9) return r.toFixed(d).replace(/\.0+$/, "").replace(/(\.\d)0$/, "$1");
  }
  return keptPercent.toFixed(2);
}

export type CropOutcome = { ok: true; result: CropResult } | { ok: false; reason: "invalid" | "custom" | "wider" };

export function computeCrop(srcW: number, srcH: number, target: Target, position: Position, customPercent: number): CropOutcome {
  if (!Number.isInteger(srcW) || !Number.isInteger(srcH) || srcW <= 0 || srcH <= 0) return { ok: false, reason: "invalid" };
  if (position === "custom" && !(customPercent >= 0 && customPercent <= 100)) return { ok: false, reason: "custom" };
  const [tw, th] = TARGET_RATIO[target];
  const height = srcH;
  const width = evenRound((srcH * tw) / th);
  if (width > srcW) return { ok: false, reason: "wider" };
  const room = srcW - width;
  const x = position === "left" ? 0 : position === "right" ? room : position === "custom" ? Math.round((room * customPercent) / 100) : Math.round(room / 2);
  const keptPercent = (width / srcW) * 100;
  return { ok: true, result: { width, height, x, y: 0, keptPercent, keptText: keptText(keptPercent) } };
}

export function cropLines(r: CropResult): string {
  return `${r.width} x ${r.height}\nX ${r.x}\nY ${r.y}\n${r.keptText}% of the frame kept`;
}
