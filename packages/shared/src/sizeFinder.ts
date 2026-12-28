import { t } from "./words";
import type { NormalizedProductOption } from "./productOptions";
import type { SizeChart } from "./sizeChart";

/**
 * From something a shopper can measure at home to a size of this product. The shop's own size chart
 * always comes first. Without one, only the usual sizes are used: US for rings, EU for shoes.
 */

export type FinderKind = "ring" | "foot";
/** `size` is one the product has. `reads` is the usual size, for when there is none that fits. */
export type FoundSize = { size: string; reads: string };

const numberOf = (text: string) => {
  const value = Number(text.trim().replace(",", "."));
  return text.trim() && Number.isFinite(value) ? value : null;
};
const numbersOf = (sizes: string[]) => sizes.map(numberOf).filter((value): value is number => value !== null);

/** The inside of a US ring grows by 0.8128 mm with each size. Size 7 is 17.3 mm across. */
export const ringAcross = (size: number) => 11.63 + 0.8128 * size;
export const ringAround = (size: number) => ringAcross(size) * Math.PI;

const columnOf = (chart: SizeChart | null | undefined, words: RegExp) => {
  const at = chart ? chart.columns.findIndex((column) => words.test(column)) : -1;
  if (!chart || at < 0) return [];
  return chart.rows.flatMap((row) => {
    const value = numberOf((row.values[at] ?? "").split("-").pop() ?? "");
    return value === null ? [] : [{ size: row.size, value }];
  });
};

/** What the shop's own chart says about this, from small to large. */
const ownRows = (kind: FinderKind, chart: SizeChart | null | undefined) => {
  if (kind === "foot") return columnOf(chart, /foot.*\bcm\b/i).sort((first, second) => first.value - second.value);
  const around = columnOf(chart, /\b(around|circumference)\b.*\bmm\b/i);
  const rows = around.length ? around : columnOf(chart, /\b(across|diameter)\b.*\bmm\b/i).map(({ size, value }) => ({ size, value: value * Math.PI }));
  return rows.sort((first, second) => first.value - second.value);
};

/** Whether these sizes can be found by measuring: "S, M, L" of a ring says nothing about millimetres. */
export const canFindSize = (kind: FinderKind, sizes: string[], chart?: SizeChart | null) => {
  if (ownRows(kind, chart).length > 1) return true;
  const numbers = numbersOf(sizes);
  const [from, to] = kind === "ring" ? [3, 14] : [18, 50];
  return numbers.length > 0 && numbers.length === sizes.length && numbers.every((size) => size >= from && size <= to);
};

/** Whether a shopper can find this size with a ruler. Null for a dress, and for "S, M, L". */
export const sizeFinderFor = (option: NormalizedProductOption | undefined, chart: SizeChart | null, storeKind: string): FinderKind | null => {
  if (!option) return null;
  const kind = /\bring\b/i.test(option.name) ? "ring" : storeKind === "shoes" || chart?.columns.some((column) => /\bfoot\b/i.test(column)) ? "foot" : null;
  return kind && canFindSize(kind, option.choices.filter((choice) => choice.enabled).map((choice) => choice.label), chart) ? kind : null;
};

/** `measure`: millimetres around the finger, or the length of the foot in centimetres. */
export const findSize = (kind: FinderKind, measure: number, sizes: string[], chart?: SizeChart | null): FoundSize | null => {
  if (!(kind === "ring" ? measure >= 38 && measure <= 80 : measure >= 10 && measure <= 34)) return null;
  const usual = kind === "ring" ? (measure / Math.PI - 11.63) / 0.8128 : (measure + 1.5) * 1.5;
  const reads = kind === "ring" ? `US ${Math.max(1, Math.round(usual * 2) / 2)}` : `EU ${Math.round(usual)}`;

  const rows = ownRows(kind, chart);
  const known = rows.length > 1 ? rows : numbersOf(sizes).sort((first, second) => first - second).map((size) => ({ size: String(size), value: kind === "ring" ? ringAround(size) : size / 1.5 - 1.5 }));
  // Between two sizes, the larger one. A hair over the smaller one still counts as that: nobody measures so exactly.
  const spare = kind === "ring" ? 0.6 : rows.length > 1 ? 0.1 : 0.3;
  const match = known.find(({ value }) => value + spare >= measure);
  if (!match) return { size: "", reads };
  // Much smaller than the smallest size: nothing here fits.
  const step = known.length > 1 ? known[1]!.value - known[0]!.value : 2;
  if (match === known[0] && match.value - measure > step + spare) return { size: "", reads };
  const offered = sizes.find((size) => size.trim().toLowerCase() === match.size.trim().toLowerCase() || (numberOf(size) !== null && numberOf(size) === numberOf(match.size)));
  return { size: offered ?? "", reads: rows.length > 1 ? match.size : reads };
};

/** What the finder needs to know about each size, when the shop has no chart of its own. */
export const usualRingChart = (sizes: string[]): SizeChart => ({
  unit: "",
  columns: [t("Inside, across (mm)"), t("Around the finger (mm)")],
  rows: numbersOf(sizes).sort((first, second) => first - second).map((size) => ({ size: String(size), values: [ringAcross(size).toFixed(1), ringAround(size).toFixed(1)] })),
  note: t("These are US sizes.")
});

export const skinQuestions = [
  {
    id: "wash",
    text: "One hour after washing, without cream, your face feels …",
    answers: [["tight", "Tight"], ["fine", "Just fine"], ["nose", "Shiny on the nose and forehead"], ["shiny", "Shiny all over"]]
  },
  {
    id: "pores",
    text: "In the mirror, your pores are …",
    answers: [["tight", "Hard to see"], ["fine", "Small"], ["nose", "Large on the nose"], ["shiny", "Large all over"]]
  },
  {
    id: "react",
    text: "A new cream makes your skin red or burn …",
    answers: [["never", "Never"], ["sometimes", "Sometimes"], ["often", "Often"]]
  }
] as const;

/** A first guess, in the same words as the question "Skin type" in the product form. Not a doctor's opinion. */
export const skinTypeOf = (answers: Record<string, string>): string[] | null => {
  const { wash, pores, react } = answers;
  if (!wash || !pores || !react) return null;
  const hasLargePores = pores === "nose" || pores === "shiny";
  const kind = wash === "shiny" ? "Oily" : wash === "nose" || hasLargePores ? "Combination" : wash === "tight" ? "Dry" : "Normal";
  return react === "often" ? [kind, "Sensitive"] : [kind];
};
