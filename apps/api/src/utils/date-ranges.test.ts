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

  it("today is the current local day, compared with yesterday until this time", () => {
    const { current, previous } = resolveAnalyticsRange("today", KARACHI);

    // 2026-08-21 00:00 Asia/Karachi == 2026-08-20T19:00:00.000Z
    expect(current.from.toISOString()).toBe("2026-08-20T19:00:00.000Z");
    expect(current.to.toISOString()).toBe("2026-08-21T19:00:00.000Z");
    expect(previous.from.toISOString()).toBe("2026-08-19T19:00:00.000Z");
    expect(previous.to.toISOString()).toBe("2026-08-20T10:30:00.000Z");
  });

  it("yesterday is the day before today, previous is the day before that", () => {
    const { current, previous } = resolveAnalyticsRange("yesterday", KARACHI);

    expect(current.to.toISOString()).toBe("2026-08-20T19:00:00.000Z");
    expect(current.from.toISOString()).toBe("2026-08-19T19:00:00.000Z");
    expect(previous.from.toISOString()).toBe("2026-08-18T19:00:00.000Z");
  });

  it("last_7_days ends with today, and is compared with the same days and time one week earlier", () => {
    const { current, previous } = resolveAnalyticsRange("last_7_days", KARACHI);

    expect(current.from.toISOString()).toBe("2026-08-14T19:00:00.000Z"); // Aug 15 local
    expect(current.to.toISOString()).toBe("2026-08-21T19:00:00.000Z"); // the end of today
    expect(previous.from.toISOString()).toBe("2026-08-07T19:00:00.000Z"); // Aug 8 local
    expect(previous.to.toISOString()).toBe("2026-08-14T10:30:00.000Z"); // this time, one week ago
  });

  it("last_30_days is 30 days with today, compared with the same days and time before", () => {
    const { current, previous } = resolveAnalyticsRange("last_30_days", KARACHI);

    expect((current.to.getTime() - current.from.getTime()) / 86_400_000).toBe(30);
    expect(FIXED_NOW.getTime() - previous.to.getTime()).toBe(30 * 86_400_000);
    expect(current.from.getTime() - previous.from.getTime()).toBe(30 * 86_400_000);
  });

  it("month_to_date compares with the same days and time of last month, not with all of it", () => {
    const { current, previous } = resolveAnalyticsRange("month_to_date", KARACHI);

    expect(current.from.toISOString()).toBe("2026-07-31T19:00:00.000Z"); // Aug 1 local
    expect(previous.from.toISOString()).toBe("2026-06-30T19:00:00.000Z"); // Jul 1 local
    expect((current.to.getTime() - current.from.getTime()) / 86_400_000).toBe(21);
    expect(previous.to.toISOString()).toBe("2026-07-21T10:30:00.000Z");
  });

  it("month_to_date never compares with days of this month when last month was shorter", () => {
    vi.setSystemTime(new Date("2026-03-30T10:30:00.000Z"));
    const { current, previous } = resolveAnalyticsRange("month_to_date", KARACHI);
    expect(previous.to.toISOString()).toBe(current.from.toISOString());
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
