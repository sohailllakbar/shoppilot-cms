/**
 * The day a saved moment falls on in the store's own time zone, as a date field wants it. The first
 * minute of a day in Pakistan is still the day before in London, so cutting the saved text would show,
 * and then save, one day too early.
 */
export const toStoreDay = (value: string | null | undefined, timeZone?: string) => {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const day = (zone?: string) => new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
  try {
    return day(timeZone || undefined);
  } catch {
    return day();
  }
};
