import { describe, expect, it } from "vitest";
import { convertMeasurement, isMeasurement, visibleSizeChart, type SizeChart } from "../../../../packages/shared/src/sizeChart";
import { chartToGrid, pasteInto, readGrid, starters, tidyMeasurement } from "../../../admin/app/categories/[id]/size-chart/chartGrid";
import { createCategorySchema, updateCategorySchema } from "../validators/category.validation.js";

const chart: SizeChart = { unit: "in", note: "", columns: ["Bust", "Waist"], rows: [{ size: "S", values: ["34-36", "28"] }, { size: "M", values: ["36.5", ""] }] };
const save = (sizeChart: unknown) => updateCategorySchema.safeParse({ params: { id: "a".repeat(24) }, body: { sizeChart } });

describe("size charts", () => {
  it("shows inches as centimetres and back", () => {
    expect(convertMeasurement("34-36", "in", "cm")).toBe("86.5-91.5");
    expect(convertMeasurement("90", "cm", "in")).toBe("35.5");
    expect(convertMeasurement("36", "in", "in")).toBe("36");
    expect(convertMeasurement("UK 6", "", "cm")).toBe("UK 6");
  });

  it("saves only what can be converted, with the same rule as the store", () => {
    expect(save(chart).success).toBe(true);
    expect(save(null).success).toBe(true);
    for (const value of ["34 1/2", "about 36", "36in", "34-", "-3"]) {
      expect(isMeasurement(value)).toBe(false);
      expect(save({ ...chart, rows: [{ size: "S", values: [value, "28"] }] }).success).toBe(false);
    }
    // Without a unit the values are words, for example shoe sizes.
    expect(save({ ...chart, unit: "", rows: [{ size: "38", values: ["UK 5", "24 cm"] }] }).success).toBe(true);
  });

  it("refuses a chart that cannot be read as a table", () => {
    expect(save({ ...chart, rows: [{ size: "S", values: ["34"] }] }).success).toBe(false);
    expect(save({ ...chart, rows: [chart.rows[0], { size: "s", values: ["1", "2"] }] }).success).toBe(false);
    expect(save({ ...chart, columns: [] }).success).toBe(false);
  });

  it("does not invent a chart when a category is saved without one", () => {
    const saved = createCategorySchema.parse({ body: { name: "Women", slug: "women" } });
    expect(saved.body).not.toHaveProperty("sizeChart");
  });

  it("hides rows and columns that are still empty", () => {
    expect(visibleSizeChart({ ...chart, columns: ["Bust", "Hips"], rows: [{ size: "S", values: ["34", ""] }, { size: "M", values: ["", ""] }] })).toMatchObject({ columns: ["Bust"], rows: [{ size: "S", values: ["34"] }] });
    expect(visibleSizeChart({ ...chart, rows: [{ size: "S", values: ["", ""] }] })).toBeNull();
    expect(visibleSizeChart(null)).toBeNull();
  });
});

describe("filling in a size chart in the admin", () => {
  it("understands the ways people write a measurement", () => {
    for (const [typed, saved] of [["34 – 36", "34-36"], ["34½", "34.5"], ["34 1/2", "34.5"], ["36,5", "36.5"], ['36"', "36"], ["34 in - 36 in", "34-36"], ["about 36", "about 36"]] as const) expect(tidyMeasurement(typed, "in")).toBe(saved);
    expect(tidyMeasurement("90 cm", "cm")).toBe("90");
    // A value in the other unit must not silently lose its unit.
    expect(tidyMeasurement("90 cm", "in")).toBe("90 cm");
    expect(tidyMeasurement("24 cm", "")).toBe("24 cm");
  });

  it("pastes a table from Excel and makes room for it", () => {
    const grid = pasteInto([["Size", "Bust"], ["S", ""]], 0, 0, "Size\tBust\tWaist\r\nS\t34\t28\r\nM\t36\t30\r\n");
    expect(grid).toEqual([["Size", "Bust", "Waist"], ["S", "34", "28"], ["M", "36", "30"]]);
    expect(pasteInto(grid, 1, 2, "29\n31")).toEqual([["Size", "Bust", "Waist"], ["S", "34", "29"], ["M", "36", "31"]]);
    expect(pasteInto(grid, 1, 0, Array.from({ length: 90 }, () => "x").join("\n"))).toHaveLength(41);
  });

  it("drops empty rows and columns and points at the cells to correct", () => {
    const { chart: saved, problems } = readGrid([["Size", "Bust", ""], ["S", "34", ""], ["", "", ""], ["s", "wide", ""]], "in", " Hi ");
    expect(saved).toMatchObject({ note: "Hi", columns: ["Bust"], rows: [{ size: "S", values: ["34"] }, { size: "s", values: ["wide"] }] });
    expect(problems.map(({ row, column }) => [row, column])).toEqual([[3, 0], [3, 1]]);
  });

  it("only offers starting tables that the API accepts, and opens a saved chart unchanged", () => {
    for (const starter of starters) {
      const { chart: started, problems } = readGrid(starter.grid, starter.unit, "");
      expect(problems).toEqual([]);
      expect(save(started).success).toBe(true);
      expect(readGrid(chartToGrid(started), started.unit, started.note).chart).toEqual(started);
    }
  });
});
