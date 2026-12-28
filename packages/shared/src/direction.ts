/** 1 where a row goes on to the right, -1 where it goes on to the left, as in Urdu and Arabic. */
export const rowWay = (row: Element) => (getComputedStyle(row).direction === "rtl" ? -1 : 1);

/** How far a row was moved from where it begins. Browsers count below zero when it goes on to the left. */
export const rowMoved = (row: Element) => Math.abs(row.scrollLeft);
