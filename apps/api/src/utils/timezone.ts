/**
 * Timezone-aware day/month boundaries for analytics queries.
 *
 * `new Date().setHours(0, 0, 0, 0)` computes midnight in whatever timezone
 * the Node *process* happens to be running in — not the store's configured
 * timezone (Settings.timezone). For a store outside the server's timezone,
 * "today" and "this month" end up wrong for hours around every boundary.
 *
 * No date library dependency: `Intl.DateTimeFormat` already carries the full
 * IANA tz database via the JS engine's ICU data, so the offset for a given
 * IANA zone at a given instant can be read directly from it — and because
 * it's recomputed per-instant (not cached as a fixed offset), it stays
 * correct across DST transitions.
 */

const getTimeZoneOffsetMs = (instant: Date, timeZone: string): number => {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });

  const parts = formatter.formatToParts(instant);
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? "0");

  // The wall-clock time in `timeZone`, reinterpreted as if it were UTC, minus
  // the real UTC instant it corresponds to, gives that zone's current offset.
  const wallClockAsUtc = Date.UTC(read("year"), read("month") - 1, read("day"), read("hour"), read("minute"), read("second"));

  return wallClockAsUtc - instant.getTime();
};

/** Midnight, in `timeZone`, on the day containing `instant` — returned as a real UTC Date. */
export const startOfDayInTimeZone = (instant: Date, timeZone: string): Date => {
  const offsetMs = getTimeZoneOffsetMs(instant, timeZone);
  const wallClock = new Date(instant.getTime() + offsetMs);

  wallClock.setUTCHours(0, 0, 0, 0);

  // Re-derive the offset at the resulting midnight (not the original instant)
  // so a DST change between `instant` and midnight doesn't leave the result
  // off by the transition amount.
  const midnightOffsetMs = getTimeZoneOffsetMs(new Date(wallClock.getTime() - offsetMs), timeZone);

  return new Date(wallClock.getTime() - midnightOffsetMs);
};

/** The top of the hour, in `timeZone`, containing `instant` — returned as a real UTC Date. */
export const startOfHourInTimeZone = (instant: Date, timeZone: string): Date => {
  const offsetMs = getTimeZoneOffsetMs(instant, timeZone);
  const wallClock = new Date(instant.getTime() + offsetMs);

  wallClock.setUTCMinutes(0, 0, 0);

  const hourStartOffsetMs = getTimeZoneOffsetMs(new Date(wallClock.getTime() - offsetMs), timeZone);

  return new Date(wallClock.getTime() - hourStartOffsetMs);
};

/** Midnight, in `timeZone`, on the 1st of the month containing `instant` — returned as a real UTC Date. */
export const startOfMonthInTimeZone = (instant: Date, timeZone: string): Date => {
  const offsetMs = getTimeZoneOffsetMs(instant, timeZone);
  const wallClock = new Date(instant.getTime() + offsetMs);

  wallClock.setUTCDate(1);
  wallClock.setUTCHours(0, 0, 0, 0);

  const monthStartOffsetMs = getTimeZoneOffsetMs(new Date(wallClock.getTime() - offsetMs), timeZone);

  return new Date(wallClock.getTime() - monthStartOffsetMs);
};

/** Falls back to UTC for an empty/invalid IANA zone rather than throwing. */
export const safeTimeZone = (timezone: string | null | undefined): string => {
  if (!timezone) return "UTC";

  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone });
    return timezone;
  } catch {
    return "UTC";
  }
};
