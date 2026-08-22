import { describe, expect, it } from "vitest";
import { generateTrendBuckets, resolveTrendGranularity, withDelta } from "./analytics.service.js";

describe("withDelta", () => {
  it("computes a positive percent change", () => {
    expect(withDelta(120, 100)).toEqual({ current: 120, previous: 100, deltaPercent: 20 });
  });

  it("computes a negative percent change", () => {
    expect(withDelta(80, 100)).toEqual({ current: 80, previous: 100, deltaPercent: -20 });
  });

  it("rounds to one decimal place", () => {
    expect(withDelta(100, 90)).toEqual({ current: 100, previous: 90, deltaPercent: 11.1 });
  });

  it("is 0% when both current and previous are 0 (no change, not undefined)", () => {
    expect(withDelta(0, 0)).toEqual({ current: 0, previous: 0, deltaPercent: 0 });
  });

  it("is null (not Infinity, not a fabricated number) when previous was 0 but current is not — a percent change from zero is undefined", () => {
    expect(withDelta(50, 0)).toEqual({ current: 50, previous: 0, deltaPercent: null });
  });

  it("handles current dropping all the way to 0", () => {
    expect(withDelta(0, 50)).toEqual({ current: 0, previous: 50, deltaPercent: -100 });
  });
});

describe("resolveTrendGranularity", () => {
  it("buckets a single-day range (today/yesterday) by hour", () => {
    const range = { from: new Date("2026-08-20T19:00:00.000Z"), to: new Date("2026-08-21T19:00:00.000Z") };
    expect(resolveTrendGranularity(range)).toBe("hour");
  });

  it("buckets anything longer than a day by day", () => {
    const sevenDays = { from: new Date("2026-08-14T19:00:00.000Z"), to: new Date("2026-08-21T19:00:00.000Z") };
    const thirtyDays = { from: new Date("2026-07-22T19:00:00.000Z"), to: new Date("2026-08-21T19:00:00.000Z") };
    expect(resolveTrendGranularity(sevenDays)).toBe("day");
    expect(resolveTrendGranularity(thirtyDays)).toBe("day");
  });
});

describe("generateTrendBuckets", () => {
  const KARACHI = "Asia/Karachi"; // UTC+5 — same fixed-offset zone used across the range tests, no DST to complicate the math.

  it("produces exactly 24 hourly buckets for a 1-day preset range, each 1 hour apart", () => {
    // A preset's `from` (2026-08-20T19:00:00.000Z == Aug 21 00:00 Karachi) is
    // already an hour/day boundary, so alignment here is a no-op — the real
    // test is the custom-range case below, where it isn't a no-op.
    const range = { from: new Date("2026-08-20T19:00:00.000Z"), to: new Date("2026-08-21T19:00:00.000Z") };
    const buckets = generateTrendBuckets(range, "hour", KARACHI);

    expect(buckets).toHaveLength(24);
    expect(buckets[0]!.toISOString()).toBe("2026-08-20T19:00:00.000Z");
    expect(buckets[23]!.toISOString()).toBe("2026-08-21T18:00:00.000Z");
    expect(buckets[1]!.getTime() - buckets[0]!.getTime()).toBe(60 * 60 * 1000);
  });

  it("produces exactly 7 daily buckets for a 7-day preset range, each 24 hours apart, and never includes the range's own `to`", () => {
    const range = { from: new Date("2026-08-14T19:00:00.000Z"), to: new Date("2026-08-21T19:00:00.000Z") };
    const buckets = generateTrendBuckets(range, "day", KARACHI);

    expect(buckets).toHaveLength(7);
    expect(buckets[0]!.toISOString()).toBe("2026-08-14T19:00:00.000Z");
    expect(buckets[6]!.toISOString()).toBe("2026-08-20T19:00:00.000Z");
    expect(buckets.some((bucket) => bucket.getTime() === range.to.getTime())).toBe(false);
  });

  it("produces exactly 30 daily buckets for a 30-day preset range", () => {
    const range = { from: new Date("2026-07-22T19:00:00.000Z"), to: new Date("2026-08-21T19:00:00.000Z") };
    expect(generateTrendBuckets(range, "day", KARACHI)).toHaveLength(30);
  });

  it("regression: a custom range whose `from` is NOT a local-day boundary still produces store-local-aligned buckets", () => {
    // This is exactly the bug this test guards against: a naive
    // implementation that steps in raw milliseconds from `range.from`
    // (2026-06-18T00:00:00.000Z, which is midday in Karachi, not a day
    // boundary there) produces buckets that never line up with
    // $dateTrunc's own Karachi-local truncation in getAnalyticsTrend — every
    // aggregated row would then fail to match any bucket by timestamp, and
    // the whole chart would silently render as all-zero even with real data
    // in range. The fix anchors the first bucket to the Karachi-local day
    // containing `from` (2026-06-17T19:00:00.000Z == Jun 18 00:00 Karachi).
    const range = { from: new Date("2026-06-18T00:00:00.000Z"), to: new Date("2026-06-21T00:00:00.000Z") };
    const buckets = generateTrendBuckets(range, "day", KARACHI);

    // Starting from the aligned boundary (a day earlier than the raw
    // `range.from`) means one more day is needed to reach `range.to` — 4
    // buckets, not 3. That's the honest tradeoff of the fix: the chart's
    // edge bucket represents a full local day, even one only partially
    // covered by the selected range (see the comment on generateTrendBuckets).
    expect(buckets.map((bucket) => bucket.toISOString())).toEqual([
      "2026-06-17T19:00:00.000Z",
      "2026-06-18T19:00:00.000Z",
      "2026-06-19T19:00:00.000Z",
      "2026-06-20T19:00:00.000Z"
    ]);
  });
});
