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

  // The wall clock has no milliseconds. Left in, they would move "midnight" to 00:00:00.345, and the
  // days of the database (which start at .000) would never match.
  return wallClockAsUtc - Math.floor(instant.getTime() / 1000) * 1000;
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

/**
 * Re-anchors a date-only admin selection (e.g. an <input type="date">
 * submission, which z.coerce.date() parses as UTC midnight for that
 * calendar date) to real store-local day boundaries: "start" becomes local
 * midnight on that day, "end" becomes the last instant (23:59:59.999) of
 * that day in local time. Left as UTC midnight, a schedule window would
 * start/stop hours off from the store's actual midnight for any store
 * outside UTC. Shared by every CMS section with a schedule field
 * (announcement bar, hero, ...) rather than each keeping its own copy.
 */
export const resolveScheduleBoundary = (date: Date, boundary: "start" | "end", timeZone: string): Date => {
  // The calendar date components straight off the UTC-midnight instant
  // z.coerce.date() produced are exactly the Y/M/D the merchant chose —
  // reading them with the UTC getters (not local ones) is what recovers
  // that original selection correctly regardless of what timezone this
  // server process itself happens to run in.
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const day = date.getUTCDate();

  if (boundary === "start") {
    return startOfDayInTimeZone(new Date(Date.UTC(year, month, day, 12)), timeZone);
  }

  // End of day = the instant right before the *next* local day starts.
  // Date.UTC correctly rolls `day + 1` into the next month/year when needed.
  const nextLocalDayStart = startOfDayInTimeZone(new Date(Date.UTC(year, month, day + 1, 12)), timeZone);
  return new Date(nextLocalDayStart.getTime() - 1);
};

/**
 * The inverse of resolveScheduleBoundary: given a boundary instant it
 * already produced (store-local midnight, or store-local end-of-day), reads
 * back the "YYYY-MM-DD" the merchant originally chose — in the store's
 * timezone, not the server's or the reader's.
 *
 * This matters because the two boundary kinds land on different UTC
 * calendar dates for the same local day (start = local 00:00, end = local
 * 23:59:59.999, e.g. Dec 25 local in UTC+5 is `Dec 24T19:00Z` for start but
 * `Dec 25T18:59:59.999Z` for end) — so naively slicing either ISO string's
 * first 10 characters reads the *UTC* calendar date, which is one day
 * behind the local one for any store east of UTC on the "start" boundary.
 * Left uncorrected, an admin form that round-trips a schedule date through
 * this slice-only approach drifts the schedule a day earlier on every save
 * that doesn't touch the date fields at all.
 */
export const toLocalDateInput = (date: Date | null, timeZone: string): string | null => {
  if (!date) return null;

  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  });

  // en-CA formats as YYYY-MM-DD, exactly what <input type="date"> expects.
  return formatter.format(date);
};
