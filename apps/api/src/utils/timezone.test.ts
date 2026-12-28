import { describe, expect, it } from "vitest";
import { resolveScheduleBoundary, startOfDayInTimeZone, startOfHourInTimeZone, startOfMonthInTimeZone, toLocalDateInput } from "./timezone.js";

const KARACHI = "Asia/Karachi"; // UTC+5, no DST — easy to reason about by hand.
const NEW_YORK = "America/New_York"; // UTC-5/-4 — exercises DST.

describe("the start of a day, hour and month", () => {
  // The database cuts days at exactly .000. A midnight at 00:00:00.345 left the sales chart empty.
  it("is exact, whatever the milliseconds are", () => {
    for (const time of ["2026-12-27T20:51:37.345Z", "2026-12-27T20:51:37.999Z", "2026-12-27T20:51:37.000Z"]) {
      expect(startOfDayInTimeZone(new Date(time), KARACHI).toISOString()).toBe("2026-12-27T19:00:00.000Z");
      expect(startOfHourInTimeZone(new Date(time), KARACHI).toISOString()).toBe("2026-12-27T20:00:00.000Z");
      expect(startOfMonthInTimeZone(new Date(time), KARACHI).toISOString()).toBe("2026-11-30T19:00:00.000Z");
      expect(startOfDayInTimeZone(new Date(time), NEW_YORK).toISOString()).toBe("2026-12-27T05:00:00.000Z");
    }
  });
});

describe("resolveScheduleBoundary", () => {
  it("start: anchors the calendar date to local midnight, not UTC midnight", () => {
    // The admin's <input type="date"> submits "2026-12-25", which
    // z.coerce.date() parses as 2026-12-25T00:00:00.000Z.
    const submitted = new Date("2026-12-25T00:00:00.000Z");
    const start = resolveScheduleBoundary(submitted, "start", KARACHI);

    // Local midnight in Karachi (UTC+5) on Dec 25 is 2026-12-24T19:00:00Z.
    expect(start.toISOString()).toBe("2026-12-24T19:00:00.000Z");
  });

  it("end: resolves to the last instant of the local day, not UTC midnight", () => {
    const submitted = new Date("2026-12-26T00:00:00.000Z");
    const end = resolveScheduleBoundary(submitted, "end", KARACHI);

    // The instant right before local midnight starting Dec 27 in Karachi —
    // i.e. 2026-12-26T18:59:59.999Z (one ms before 19:00:00.000Z).
    expect(end.toISOString()).toBe("2026-12-26T18:59:59.999Z");
  });

  it("a full 'Dec 25 to Dec 26' schedule covers the entire local Dec 25 and Dec 26, nothing more, nothing less", () => {
    const start = resolveScheduleBoundary(new Date("2026-12-25T00:00:00.000Z"), "start", KARACHI);
    const end = resolveScheduleBoundary(new Date("2026-12-26T00:00:00.000Z"), "end", KARACHI);

    // One millisecond before local start must NOT be covered.
    expect(new Date(start.getTime() - 1) < start).toBe(true);
    // The full 2 local days is exactly 48 hours minus 1ms.
    expect(end.getTime() - start.getTime()).toBe(48 * 60 * 60 * 1000 - 1);
  });

  it("rolls over into the next month correctly (Date.UTC day+1 overflow)", () => {
    const submitted = new Date("2026-01-31T00:00:00.000Z");
    const end = resolveScheduleBoundary(submitted, "end", KARACHI);

    // Local midnight starting Feb 1 in Karachi (UTC+5) is 2026-01-31T19:00:00Z,
    // so the last instant of local Jan 31 — one ms before that, not a
    // broken "Jan 32" — is 2026-01-31T18:59:59.999Z.
    expect(end.toISOString()).toBe("2026-01-31T18:59:59.999Z");
  });

  it("stays correct across a DST transition (New York spring-forward, March 8 2026)", () => {
    // Before the transition: EST (UTC-5).
    const beforeStart = resolveScheduleBoundary(new Date("2026-03-07T00:00:00.000Z"), "start", NEW_YORK);
    expect(beforeStart.toISOString()).toBe("2026-03-07T05:00:00.000Z");

    // After the transition: EDT (UTC-4) — the offset used must be the one
    // in effect *at the resolved boundary*, not the one at submission time.
    const afterStart = resolveScheduleBoundary(new Date("2026-03-09T00:00:00.000Z"), "start", NEW_YORK);
    expect(afterStart.toISOString()).toBe("2026-03-09T04:00:00.000Z");
  });

  it("falls back to UTC behavior for a UTC timezone", () => {
    const submitted = new Date("2026-06-15T00:00:00.000Z");
    const start = resolveScheduleBoundary(submitted, "start", "UTC");
    const end = resolveScheduleBoundary(submitted, "end", "UTC");

    expect(start.toISOString()).toBe("2026-06-15T00:00:00.000Z");
    expect(end.toISOString()).toBe("2026-06-15T23:59:59.999Z");
  });
});

describe("toLocalDateInput", () => {
  it("recovers the exact date-only string the merchant chose from a 'start' boundary, in a positive-offset zone", () => {
    // This is the case that broke: naively slicing the raw ISO string's
    // first 10 characters reads "2026-12-24" here (the UTC calendar date),
    // one day behind the "2026-12-25" the merchant actually picked.
    const start = resolveScheduleBoundary(new Date("2026-12-25T00:00:00.000Z"), "start", KARACHI);
    expect(toLocalDateInput(start, KARACHI)).toBe("2026-12-25");
  });

  it("recovers the exact date-only string from an 'end' boundary too", () => {
    const end = resolveScheduleBoundary(new Date("2026-12-25T00:00:00.000Z"), "end", KARACHI);
    expect(toLocalDateInput(end, KARACHI)).toBe("2026-12-25");
  });

  it("round-trips resolveScheduleBoundary -> toLocalDateInput -> resolveScheduleBoundary to the same instant, so re-saving an untouched date field is a no-op", () => {
    const original = resolveScheduleBoundary(new Date("2026-12-25T00:00:00.000Z"), "start", KARACHI);
    const recovered = toLocalDateInput(original, KARACHI)!;
    const reprocessed = resolveScheduleBoundary(new Date(`${recovered}T00:00:00.000Z`), "start", KARACHI);

    expect(reprocessed.getTime()).toBe(original.getTime());
  });

  it("returns null for a null date", () => {
    expect(toLocalDateInput(null, KARACHI)).toBeNull();
  });
});
