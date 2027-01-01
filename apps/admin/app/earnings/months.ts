import { writeDate } from "../lib/local";

const middleOf = (month: string) => new Date(`${month}-15T12:00:00Z`);

/** "2026-12" as "December 2026", or only "December". */
export const nameOf = (month: string, isShort = false) => {
  const name = writeDate(middleOf(month), { month: "long", year: "numeric", timeZone: "UTC" });
  return isShort ? name.split(" ")[0]! : name;
};

/** The month before (-1) or after (1). */
export const monthFrom = (month: string, step: number) => {
  const date = middleOf(month);
  date.setUTCMonth(date.getUTCMonth() + step);
  return date.toISOString().slice(0, 7);
};
