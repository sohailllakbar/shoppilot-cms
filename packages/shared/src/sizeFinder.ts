import { shoeSizesOf } from "./habits";
import { shopCountry, t } from "./words";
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

/** One column of lengths, in the unit that is asked for. It stands behind the numbers, in the name of the column or above the chart. */
const columnOf = (chart: SizeChart | null | undefined, words: RegExp, unit: "mm" | "cm") => {
  const at = chart ? chart.columns.findIndex((column) => words.test(column)) : -1;
  if (!chart || at < 0) return [];
  const named = /\b(mm|cm|in|inch|inches)\b/i;
  return chart.rows.flatMap((row) => {
    const text = (row.values[at] ?? "").split("-").pop() ?? "";
    const value = numberOf(text.replace(named, ""));
    const own = (text.match(named)?.[0] ?? chart.columns[at]!.match(named)?.[0] ?? chart.unit).toLowerCase();
    if (value === null || !own) return [];
    const inMillimetres = value * (own === "mm" ? 1 : own === "cm" ? 10 : 25.4);
    return [{ size: row.size, value: unit === "mm" ? inMillimetres : inMillimetres / 10 }];
  });
};

/** What the shop's own chart says about this, from small to large. */
const ownRows = (kind: FinderKind, chart: SizeChart | null | undefined) => {
  if (kind === "foot") return columnOf(chart, /\bfoot\b/i, "cm").sort((first, second) => first.value - second.value);
  const around = columnOf(chart, /\b(around|circumference)\b/i, "mm");
  const rows = around.length ? around : columnOf(chart, /\b(across|diameter|inside)\b/i, "mm").map(({ size, value }) => ({ size, value: value * Math.PI }));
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

/** UK size A is 37.5 mm around, and each letter is 1.25 mm more. */
const ringLetter = (around: number) => {
  const halves = Math.round((around - 37.5) / 0.625);
  return `${String.fromCharCode(65 + Math.min(25, Math.max(0, Math.floor(halves / 2))))}${halves % 2 ? " ½" : ""}`;
};
/** The usual size in the words of the shop's country, for when nothing here fits. */
const usualShoe = (foot: number) => {
  const british = Math.round((3 * (foot + 1.5)) / 2.54 - 25);
  const system = shoeSizesOf(shopCountry());
  return system === "UK" ? `UK ${Math.max(1, british)}` : system === "US" ? `US ${Math.max(1, british + 2)} (women) or ${Math.max(1, british + 1)} (men)` : `EU ${Math.round((foot + 1.5) * 1.5)}`;
};

/** `measure`: millimetres around the finger, or the length of the foot in centimetres. */
export const findSize = (kind: FinderKind, measure: number, sizes: string[], chart?: SizeChart | null): FoundSize | null => {
  if (!(kind === "ring" ? measure >= 38 && measure <= 80 : measure >= 10 && measure <= 34)) return null;
  const isLettered = kind === "ring" && sizes.some((size) => /^[A-Z]( ?½)?$/.test(size.trim()));
  const reads = kind === "foot" ? usualShoe(measure) : isLettered ? ringLetter(measure) : `US ${Math.max(1, Math.round(((measure / Math.PI - 11.63) / 0.8128) * 2) / 2)}`;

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
