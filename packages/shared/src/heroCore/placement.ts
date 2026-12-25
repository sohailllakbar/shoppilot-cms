import type { HeroOverlayPreset, HeroPosition } from "./types";

/**
 * Where should the words go on this photo?
 *
 * A fast, honest heuristic — not computer vision. The photo is reduced to a
 * small grid of brightness values; the nine text positions are each scored on
 * how calm and how readable the area behind them would be. It cannot tell a
 * model from a wall, so every result is a *suggestion* the merchant approves,
 * never something applied silently.
 *
 * Score per zone = 0.35 contrast + 0.30 calm (little edge detail) + 0.20
 * uniform (little brightness change) + 0.15 position bias (the middle covers
 * the subject most often). The weights are starting points, not tuned values.
 */

export type PlacementPixels = { data: ArrayLike<number>; width: number; height: number };

export type ZoneReport = { position: HeroPosition; score: number; luminance: number; busy: number };

export type PlacementSuggestion = {
  position: HeroPosition;
  /** Which text colour reads best in the chosen zone. */
  textTone: "light" | "dark";
  overlay: Extract<HeroOverlayPreset, "balanced" | "strong">;
  /** 0–1. Low means "no zone is naturally calm — lean on the overlay". */
  confidence: number;
  zones: ZoneReport[];
};

const positions: HeroPosition[] = ["top_left", "top_center", "top_right", "center_left", "center", "center_right", "bottom_left", "bottom_center", "bottom_right"];

/** How likely a zone is to cover the subject, as a score (1 = rarely). */
const positionBias: Record<HeroPosition, number> = {
  top_left: 0.85,
  top_center: 0.8,
  top_right: 0.85,
  center_left: 0.95,
  center: 0.35,
  center_right: 0.95,
  bottom_left: 0.9,
  bottom_center: 0.7,
  bottom_right: 0.9
};

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

export const analyzePlacement = ({ data, width, height }: PlacementPixels): PlacementSuggestion | null => {
  if (width < 9 || height < 9 || data.length < width * height * 4) return null;

  // Brightness 0–1 (Rec. 709 weights on the stored sRGB values).
  const luma = new Float32Array(width * height);
  for (let index = 0; index < width * height; index += 1) {
    const offset = index * 4;
    luma[index] = (0.2126 * Number(data[offset]) + 0.7152 * Number(data[offset + 1]) + 0.0722 * Number(data[offset + 2])) / 255;
  }

  // Edge strength by a Sobel pass; 0–1 after scaling.
  const edge = new Float32Array(width * height);
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const at = (dx: number, dy: number) => luma[(y + dy) * width + (x + dx)] ?? 0;
      const gx = -at(-1, -1) - 2 * at(-1, 0) - at(-1, 1) + at(1, -1) + 2 * at(1, 0) + at(1, 1);
      const gy = -at(-1, -1) - 2 * at(0, -1) - at(1, -1) + at(-1, 1) + 2 * at(0, 1) + at(1, 1);
      edge[y * width + x] = clamp01(Math.hypot(gx, gy) / 2);
    }
  }

  const zones: ZoneReport[] = positions.map((position, index) => {
    const column = index % 3;
    const row = Math.floor(index / 3);
    const x0 = Math.floor((column * width) / 3);
    const x1 = Math.floor(((column + 1) * width) / 3);
    const y0 = Math.floor((row * height) / 3);
    const y1 = Math.floor(((row + 1) * height) / 3);

    let sum = 0;
    let sumSquares = 0;
    let edgeSum = 0;
    let count = 0;
    for (let y = y0; y < y1; y += 1) {
      for (let x = x0; x < x1; x += 1) {
        const value = luma[y * width + x] ?? 0;
        sum += value;
        sumSquares += value * value;
        edgeSum += edge[y * width + x] ?? 0;
        count += 1;
      }
    }
    const mean = sum / count;
    const variance = Math.max(0, sumSquares / count - mean * mean);
    const busy = clamp01((edgeSum / count) * 4);
    const uniform = 1 - clamp01(Math.sqrt(variance) * 3);
    // Best of light-on-dark and dark-on-light: far from mid-grey is readable.
    const contrast = clamp01(Math.abs(mean - 0.5) * 2);
    const score = 0.35 * contrast + 0.3 * (1 - busy) + 0.2 * uniform + 0.15 * positionBias[position];
    return { position, score: Math.round(score * 1000) / 1000, luminance: Math.round(mean * 1000) / 1000, busy: Math.round(busy * 1000) / 1000 };
  });

  const best = zones.reduce((top, zone) => (zone.score > top.score ? zone : top), zones[0]!);
  // Only call a zone dark or bright when it clearly is. Mid-tones read badly either way, so
  // they get white type on a firm dark tint, which is readable on anything.
  const clearlyDark = best.luminance < 0.4;
  const clearlyBright = best.luminance > 0.62;
  const textTone: "light" | "dark" = clearlyBright ? "dark" : "light";
  const confidence = clamp01(best.score) * (clearlyDark || clearlyBright ? 1 : 0.6);
  const overlay: PlacementSuggestion["overlay"] =
    !clearlyDark && !clearlyBright ? "strong" : best.busy > 0.5 || confidence < 0.5 ? "strong" : "balanced";
  return { position: best.position, textTone, overlay, confidence, zones };
};

/** `top_left` → left, `center` → center, … (the text alignment that goes with a position). */
export const alignForPosition = (position: HeroPosition): "left" | "center" | "right" =>
  position.endsWith("left") ? "left" : position.endsWith("right") ? "right" : "center";
