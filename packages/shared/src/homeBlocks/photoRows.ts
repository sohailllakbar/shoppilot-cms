/**
 * Shares cards over rows so that no row ends in a hole: 5 in rows of 3 become 2 + 3, and 6 in rows
 * of 4 become 3 + 3. The answer says, card by card, how many stand in its row. Rows with fewer,
 * larger cards come first.
 */
export const photoRows = (count: number, columns: number): number[] => {
  if (count < 1) return [];
  const rows = Math.ceil(count / Math.max(1, columns));
  const smallest = Math.floor(count / rows);
  const larger = count % rows;
  return Array.from({ length: rows }, (_, row) => (row < rows - larger ? smallest : smallest + 1)).flatMap((size) => Array<number>(size).fill(size));
};

/** A card in a row of two is wider than one in a row of four. Its photo gets a wider shape, so all rows are equally high. */
export const photoRatio = (ratio: number, inRow: number, columns: number) => Math.min(2.4, Math.round(ratio * (Math.max(columns, inRow) / inRow) * 1000) / 1000);
