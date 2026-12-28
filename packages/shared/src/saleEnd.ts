import { dateLanguage, t, wordsLanguage } from "./words";

/** "Sale ends tomorrow", in the store's own time. Empty when there is no last day, or it has passed. */
export const saleEndText = (endsAt: string | Date | null | undefined, timeZone = "UTC", now = new Date()) => {
  const end = endsAt ? new Date(endsAt) : null;
  if (!end || Number.isNaN(end.getTime()) || end <= now) return "";

  const read = (options: Intl.DateTimeFormatOptions, date: Date, language = "en-GB") => {
    try {
      return new Intl.DateTimeFormat(language, { ...options, timeZone }).format(date);
    } catch {
      return new Intl.DateTimeFormat(language, { ...options, timeZone: "UTC" }).format(date);
    }
  };
  // Counted in days on the calendar, not in hours: an hour before midnight, "today" is still today.
  const dayNumber = (date: Date) => {
    const [day, month, year] = read({ day: "2-digit", month: "2-digit", year: "numeric" }, date).split("/").map(Number);
    return Date.UTC(year!, month! - 1, day) / 86_400_000;
  };
  const daysLeft = dayNumber(end) - dayNumber(now);
  if (daysLeft <= 0) return t("Sale ends today");
  if (daysLeft === 1) return t("Sale ends tomorrow");
  // Put together by hand: browsers do not agree on the comma, and the server's page must be the same as theirs.
  const language = wordsLanguage() === "en" ? "en-GB" : dateLanguage();
  return t("Sale ends on {weekday}, {date}", { weekday: read({ weekday: "long" }, end, language), date: read({ day: "numeric", month: "long" }, end, language) });
};
