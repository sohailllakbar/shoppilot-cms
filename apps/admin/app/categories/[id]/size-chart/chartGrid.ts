import { isMeasurement, type SizeChart, say } from "@shoppilot/shared";

/** The chart as the owner sees it: the first row holds the column names, the first column the sizes. */
export type Grid = string[][];
export type Unit = SizeChart["unit"];

export const maxSizes = 40;
export const maxColumns = 8;

const makeGrid = (columns: string[], sizes: string[]): Grid => [["Size", ...columns], ...sizes.map((size) => [size, ...columns.map(() => "")])];

/** Only names and sizes: the measurements differ from shop to shop, so they are never guessed. */
export const starters: Array<{ label: string; unit: Unit; grid: Grid; types?: string[] }> = [
  { label: "Women's clothing", unit: "in", grid: makeGrid(["Bust", "Waist", "Hips", "Length"], ["XS", "S", "M", "L", "XL"]) },
  { label: "Men's clothing", unit: "in", grid: makeGrid(["Chest", "Waist", "Shoulder", "Length"], ["S", "M", "L", "XL", "XXL"]) },
  { get label() { return say("Trousers"); }, unit: "in", grid: makeGrid(["Waist", "Hips", "Inside leg"], ["28", "30", "32", "34", "36"]) },
  { label: "Kids", unit: "in", grid: makeGrid(["Height", "Chest", "Waist"], ["2-3 years", "4-5 years", "6-7 years", "8-9 years"]) },
  { label: "Shoes", unit: "", grid: makeGrid(["UK", "US", "Foot length (cm)"], ["36", "37", "38", "39", "40", "41"]) },
  { label: "Kids' shoes", unit: "", grid: makeGrid(["UK", "Foot length (cm)"], ["24", "26", "28", "30", "32", "34"]), types: ["shoes"] },
  { label: "Rings", unit: "", grid: makeGrid(["Inside, across (mm)", "Around the finger (mm)"], ["5", "6", "7", "8", "9", "10"]), types: ["jewellery"] },
  { label: "Bracelets", unit: "cm", grid: makeGrid(["Around the wrist"], ["S", "M", "L"]), types: ["jewellery"] }
];

export const startersFor = (typeId: string) => starters.filter(({ label, types = ["clothes"] }) => types.includes(typeId) || (label === "Shoes" && typeId === "shoes"));

export const chartToGrid = (chart: SizeChart): Grid => [["Size", ...chart.columns], ...chart.rows.map((row) => [row.size, ...row.values])];

/** Accepts what people really type or copy: 34–36, 34½, 34 1/2, 36,5 and 36" become plain numbers. */
export const tidyMeasurement = (value: string, unit: Unit) => {
  const text = value.trim();
  if (!unit) return text;
  const tidy = text
    .replace(unit === "in" ? /\s*(inches|inch|in\b|"|”|″)\.?/gi : /\s*cms?\b\.?/gi, "")
    .replace(/(\d)\s*(?:½|\s1\/2)/g, "$1.5")
    .replace(/(\d)\s*(?:¼|\s1\/4)/g, "$1.25")
    .replace(/(\d)\s*(?:¾|\s3\/4)/g, "$1.75")
    .replace(/(\d),(\d{1,2})(?!\d)/g, "$1.$2")
    .replace(/\s*[-–—]\s*/g, "-")
    .trim();
  return isMeasurement(tidy) ? tidy : text;
};

/** Puts cells copied from Excel or Google Sheets into the grid, adding rows and columns where needed. */
export const pasteInto = (grid: Grid, row: number, column: number, text: string): Grid => {
  const cells = text.replace(/\r\n?/g, "\n").replace(/\n+$/, "").split("\n").map((line) => line.split("\t"));
  const height = Math.min(maxSizes + 1, Math.max(grid.length, row + cells.length));
  const width = Math.min(maxColumns + 1, Math.max(grid[0]?.length ?? 1, column + Math.max(...cells.map((line) => line.length))));
  return Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => (y === 0 && x === 0 ? "Size" : cells[y - row]?.[x - column]?.trim() ?? grid[y]?.[x] ?? ""))
  );
};

export type GridResult = { chart: SizeChart; problems: Array<{ row: number; column: number; text: string }> };

/** Drops rows and columns that are completely empty, and points at every cell that cannot be saved. */
export const readGrid = (grid: Grid, unit: Unit, note: string): GridResult => {
  const problems: GridResult["problems"] = [];
  const width = grid[0]?.length ?? 1;
  const usedColumns = Array.from({ length: width - 1 }, (_, index) => index + 1).filter((column) => grid.some((row) => row[column]?.trim()));
  const usedRows = grid.map((_, index) => index).filter((index) => index > 0 && grid[index]?.some((cell) => cell.trim()));
  const seen = new Set<string>();

  for (const column of usedColumns) {
    const name = grid[0]?.[column]?.trim() ?? "";
    if (!name) problems.push({ row: 0, column, text: "Give this column a name." });
    if (name.length > 40) problems.push({ row: 0, column, text: "Use at most 40 letters for a column name." });
  }
  for (const row of usedRows) {
    const size = grid[row]?.[0]?.trim() ?? "";
    if (!size) problems.push({ row, column: 0, text: "Write the size for this row." });
    else if (size.length > 30) problems.push({ row, column: 0, text: "Use at most 30 letters for a size." });
    else if (seen.has(size.toLowerCase())) problems.push({ row, column: 0, text: `Size ${size} is in the chart twice.` });
    seen.add(size.toLowerCase());
    for (const column of usedColumns) {
      const value = tidyMeasurement(grid[row]?.[column] ?? "", unit);
      if (value.length > 20) problems.push({ row, column, text: "Use at most 20 letters for a measurement." });
      else if (unit && value && !isMeasurement(value)) problems.push({ row, column, text: `Write "${value}" as a number, such as 36, 36.5 or 34-36.` });
    }
  }

  return {
    problems,
    chart: {
      unit,
      note: note.trim(),
      columns: usedColumns.map((column) => grid[0]?.[column]?.trim() ?? ""),
      rows: usedRows.map((row) => ({ size: grid[row]?.[0]?.trim() ?? "", values: usedColumns.map((column) => tidyMeasurement(grid[row]?.[column] ?? "", unit)) }))
    }
  };
};
