/** A category's size chart: one row per size, one column per measurement. */
export type SizeChart = {
  /** Empty when the numbers are not lengths, such as EU and UK shoe sizes. */
  unit: "" | "in" | "cm";
  note: string;
  columns: string[];
  rows: Array<{ size: string; values: string[] }>;
};

/** "36", "36.5" or "34-36". Nothing else can be turned into the other unit without guessing. */
export const isMeasurement = (value: string) => /^\d+(\.\d+)?(\s*-\s*\d+(\.\d+)?)?$/.test(value.trim());

/** Rounded to the nearest half, which is as exact as a tape measure around a body. */
export const convertMeasurement = (value: string, from: SizeChart["unit"], to: SizeChart["unit"]) => {
  if (!from || !to || from === to || !isMeasurement(value)) return value;
  const factor = to === "cm" ? 2.54 : 1 / 2.54;
  return value.replace(/\d+(\.\d+)?/g, (number) => String(Math.round(Number(number) * factor * 2) / 2));
};

/** Leaves out rows and columns the owner has not filled in yet. Null when nothing is left to show. */
export const visibleSizeChart = (chart: SizeChart | null | undefined): SizeChart | null => {
  if (!chart) return null;
  const rows = chart.rows.filter((row) => row.size.trim() && row.values.some((value) => value.trim()));
  const kept = chart.columns.map((_, index) => index).filter((index) => chart.columns[index]?.trim() && rows.some((row) => row.values[index]?.trim()));
  if (!rows.length || !kept.length) return null;
  return {
    ...chart,
    columns: kept.map((index) => chart.columns[index] ?? ""),
    rows: rows.map((row) => ({ size: row.size, values: kept.map((index) => row.values[index] ?? "") }))
  };
};
