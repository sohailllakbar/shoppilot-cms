import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resolveAnalyticsRange } from "./date-ranges.js";

// A fixed instant so every test is deterministic regardless of when it's
// actually run: 2026-08-21 10:30 UTC. In Asia/Karachi (UTC+5, no DST) that's
// 15:30 local — well clear of any day boundary, so "today" unambiguously
// means Aug 21 local for every test in the main describe block below.
const FIXED_NOW = new Date("2026-08-21T10:30:00.000Z");
const KARACHI = "Asia/Karachi"; // UTC+5, fixed offset, no DST — isolates the range math from DST edge cases on purpose.

describe("resolveAnalyticsRange", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(FIXED_NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("today is the current local day, previous is the day before", () => {
    const { current, previous } = resolveAnalyticsRange("today", KARACHI);

    // 2026-08-21 00:00 Asia/Karachi == 2026-08-20T19:00:00.000Z
    expect(current.from.toISOString()).toBe("2026-08-20T19:00:00.000Z");
    expect(current.to.toISOString()).toBe("2026-08-21T19:00:00.000Z");
    expect(previous.from.toISOString()).toBe("2026-08-19T19:00:00.000Z");
    expect(previous.to.toISOString()).toBe(current.from.toISOString());
  });

  it("yesterday is the day before today, previous is the day before that", () => {
    const { current, previous } = resolveAnalyticsRange("yesterday", KARACHI);

    expect(current.to.toISOString()).toBe("2026-08-20T19:00:00.000Z");
    expect(current.from.toISOString()).toBe("2026-08-19T19:00:00.000Z");
    expect(previous.from.toISOString()).toBe("2026-08-18T19:00:00.000Z");
  });

  it("last_7_days excludes today (today-in-progress isn't mixed into a 'full days' window) and is exactly 7 days long", () => {
    const { current, previous } = resolveAnalyticsRange("last_7_days", KARACHI);
    const currentLengthDays = (current.to.getTime() - current.from.getTime()) / 86_400_000;
    const previousLengthDays = (previous.to.getTime() - previous.from.getTime()) / 86_400_000;

    expect(current.to.toISOString()).toBe("2026-08-20T19:00:00.000Z"); // today's local midnight, i.e. today excluded
    expect(currentLengthDays).toBe(7);
    expect(previousLengthDays).toBe(7);
    expect(previous.to.toISOString()).toBe(current.from.toISOString()); // back-to-back, no gap or overlap
  });

  it("last_30_days is exactly 30 days, comparison is the 30 days before that", () => {
    const { current, previous } = resolveAnalyticsRange("last_30_days", KARACHI);

    expect((current.to.getTime() - current.from.getTime()) / 86_400_000).toBe(30);
    expect((previous.to.getTime() - previous.from.getTime()) / 86_400_000).toBe(30);
    expect(previous.to.toISOString()).toBe(current.from.toISOString());
  });

  it("month_to_date compares against the same day-count from the start of the previous month, not the whole previous month", () => {
    // Aug 21 is the 21st day of an August-so-far window (Aug 1 through the
    // end of Aug 21 inclusive = 21 days). The comparison must be exactly 21
    // days from Jul 1, not all of July.
    const { current, previous } = resolveAnalyticsRange("month_to_date", KARACHI);
    const currentDays = (current.to.getTime() - current.from.getTime()) / 86_400_000;
    const previousDays = (previous.to.getTime() - previous.from.getTime()) / 86_400_000;

    expect(current.from.toISOString()).toBe("2026-07-31T19:00:00.000Z"); // Aug 1 local
    expect(previous.from.toISOString()).toBe("2026-06-30T19:00:00.000Z"); // Jul 1 local
    expect(currentDays).toBe(previousDays);
    expect(currentDays).toBe(21);
  });

  it("last_month is the full previous calendar month, comparison is the full month before that", () => {
    const { current, previous } = resolveAnalyticsRange("last_month", KARACHI);

    expect(current.from.toISOString()).toBe("2026-06-30T19:00:00.000Z"); // Jul 1 local
    expect(current.to.toISOString()).toBe("2026-07-31T19:00:00.000Z"); // Aug 1 local
    expect(previous.from.toISOString()).toBe("2026-05-31T19:00:00.000Z"); // Jun 1 local
    expect(previous.to.toISOString()).toBe(current.from.toISOString());
  });

  it("custom range compares against an equal-length window immediately before it", () => {
    const from = new Date("2026-08-01T00:00:00.000Z");
    const to = new Date("2026-08-10T00:00:00.000Z"); // 9-day window
    const { current, previous } = resolveAnalyticsRange("custom", KARACHI, { from, to });

    expect(current).toEqual({ from, to });
    expect(previous.to.toISOString()).toBe(from.toISOString());
    expect((previous.to.getTime() - previous.from.getTime()) / 86_400_000).toBe(9);
  });

  it("custom range throws without a from/to pair (call-site contract — the route validates this before it ever reaches here)", () => {
    expect(() => resolveAnalyticsRange("custom", KARACHI)).toThrow();
  });
});

describe("resolveAnalyticsRange across a year boundary", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-10T12:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("last_month in January correctly rolls back to December of the previous year", () => {
    const { current, previous } = resolveAnalyticsRange("last_month", "UTC");

    expect(current.from.getUTCFullYear()).toBe(2025);
    expect(current.from.getUTCMonth()).toBe(11); // December (0-indexed)
    expect(previous.from.getUTCFullYear()).toBe(2025);
    expect(previous.from.getUTCMonth()).toBe(10); // November
  });
});
