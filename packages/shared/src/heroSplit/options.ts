import type { SplitArrangement, SplitRatio, SplitStackOrder, SplitVerticalPosition } from "./types";

export const splitArrangements: readonly SplitArrangement[] = ["side_by_side", "stacked"];
export const splitRatios: readonly SplitRatio[] = ["50_50", "60_40", "40_60", "70_30", "30_70", "33_67", "67_33", "equal"];
export const splitStackOrders: readonly SplitStackOrder[] = ["photo_first", "words_first"];
export const splitVerticalPositions: readonly SplitVerticalPosition[] = ["top", "middle", "bottom"];

export const splitRatioLabels: Record<SplitRatio, string> = {
  "50_50": "Equal halves",
  "60_40": "Larger first panel (60/40)",
  "40_60": "Larger second panel (40/60)",
  "70_30": "Much larger first panel (70/30)",
  "30_70": "Much larger second panel (30/70)",
  "33_67": "Narrow first panel (1/3 and 2/3)",
  "67_33": "Narrow second panel (2/3 and 1/3)",
  equal: "Equal"
};

const twoPanelShares: Record<Exclude<SplitRatio, "equal">, [number, number]> = {
  "50_50": [50, 50],
  "60_40": [60, 40],
  "40_60": [40, 60],
  "70_30": [70, 30],
  "30_70": [30, 70],
  "33_67": [33, 67],
  "67_33": [67, 33]
};

/**
 * How many shares of the row each panel gets. A two-way ratio only means
 * something for two panels; for three (or for `equal`) every panel gets the same.
 */
export const splitColumns = (ratio: SplitRatio, panelCount: number): number[] => {
  if (panelCount === 2 && ratio !== "equal") return [...twoPanelShares[ratio]];
  return Array.from({ length: panelCount }, () => 1);
};

/** The fraction (0–1) of the row's width a panel takes when the panels are side by side. */
export const splitPanelFraction = (ratio: SplitRatio, panelCount: number, index: number): number => {
  const columns = splitColumns(ratio, panelCount);
  const total = columns.reduce((sum, share) => sum + share, 0);
  return total > 0 ? (columns[index] ?? 0) / total : 1 / Math.max(1, panelCount);
};

/** Corner radius used by the default panels (matches the classic split's `rounded-3xl`). */
export const SPLIT_DEFAULT_RADIUS = 24;
