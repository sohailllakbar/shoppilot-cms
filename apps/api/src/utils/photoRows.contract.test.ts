import { describe, expect, it } from "vitest";
import { photoRatio, photoRows } from "../../../../packages/shared/src/homeBlocks/photoRows";

/** The rows as they stand on the page: [2, 3] is a row of two and a row of three. */
const rows = (count: number, columns: number) => {
  const sizes = photoRows(count, columns);
  const found: number[] = [];
  for (let index = 0; index < sizes.length; index += sizes[index]!) found.push(sizes[index]!);
  return found;
};

describe("photo cards in rows without a hole", () => {
  it("shares the cards over the rows", () => {
    expect(rows(6, 4)).toEqual([3, 3]);
    expect(rows(5, 3)).toEqual([2, 3]);
    expect(rows(7, 4)).toEqual([3, 4]);
    expect(rows(8, 4)).toEqual([4, 4]);
    expect(rows(3, 2)).toEqual([1, 2]);
    expect(rows(2, 4)).toEqual([2]);
    expect(rows(0, 3)).toEqual([]);
  });

  it("fills every row for every number of cards", () => {
    for (const columns of [1, 2, 3, 4]) {
      for (let count = 1; count <= 24; count += 1) {
        const found = rows(count, columns);
        expect(found.reduce((sum, size) => sum + size, 0)).toBe(count);
        // Twelve columns lie under the cards, so every row must share them exactly.
        expect(found.every((size) => size <= columns && 12 % size === 0)).toBe(true);
      }
    }
  });

  it("gives a wider card a wider photo, so all rows are equally high", () => {
    expect(photoRatio(0.8, 3, 3)).toBe(0.8);
    expect(photoRatio(0.8, 2, 3)).toBe(1.2);
    expect(photoRatio(1.333, 1, 4)).toBe(2.4);
  });
});
