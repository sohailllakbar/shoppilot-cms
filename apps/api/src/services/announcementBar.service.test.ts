import { describe, expect, it } from "vitest";
import { resolveScheduleBoundary } from "./announcementBar.service.js";

const KARACHI = "Asia/Karachi"; // UTC+5, no DST — easy to reason about by hand.
const NEW_YORK = "America/New_York"; // UTC-5/-4 — exercises DST.

describe("resolveScheduleBoundary", () => {
  it("start: anchors the calendar date to local midnight, not UTC midnight", async () => {
    // The admin's <input type="date"> submits "2026-12-25", which
    // z.coerce.date() parses as 2026-12-25T00:00:00.000Z.
    const submitted = new Date("2026-12-25T00:00:00.000Z");
    const start = await resolveScheduleBoundary(submitted, "start", KARACHI);

    // Local midnight in Karachi (UTC+5) on Dec 25 is 2026-12-24T19:00:00Z.
    expect(start.toISOString()).toBe("2026-12-24T19:00:00.000Z");
  });

  it("end: resolves to the last instant of the local day, not UTC midnight", async () => {
    const submitted = new Date("2026-12-26T00:00:00.000Z");
    const end = await resolveScheduleBoundary(submitted, "end", KARACHI);

    // The instant right before local midnight starting Dec 27 in Karachi —
    // i.e. 2026-12-26T18:59:59.999Z (one ms before 19:00:00.000Z).
    expect(end.toISOString()).toBe("2026-12-26T18:59:59.999Z");
  });

  it("a full 'Dec 25 to Dec 26' schedule covers the entire local Dec 25 and Dec 26, nothing more, nothing less", async () => {
    const start = await resolveScheduleBoundary(new Date("2026-12-25T00:00:00.000Z"), "start", KARACHI);
    const end = await resolveScheduleBoundary(new Date("2026-12-26T00:00:00.000Z"), "end", KARACHI);

    // One millisecond before local start must NOT be covered.
    expect(new Date(start.getTime() - 1) < start).toBe(true);
    // The full 2 local days is exactly 48 hours minus 1ms.
    expect(end.getTime() - start.getTime()).toBe(48 * 60 * 60 * 1000 - 1);
  });

  it("rolls over into the next month correctly (Date.UTC day+1 overflow)", async () => {
    const submitted = new Date("2026-01-31T00:00:00.000Z");
    const end = await resolveScheduleBoundary(submitted, "end", KARACHI);

    // Local midnight starting Feb 1 in Karachi (UTC+5) is 2026-01-31T19:00:00Z,
    // so the last instant of local Jan 31 — one ms before that, not a
    // broken "Jan 32" — is 2026-01-31T18:59:59.999Z.
    expect(end.toISOString()).toBe("2026-01-31T18:59:59.999Z");
  });

  it("stays correct across a DST transition (New York spring-forward, March 8 2026)", async () => {
    // Before the transition: EST (UTC-5).
    const beforeStart = await resolveScheduleBoundary(new Date("2026-03-07T00:00:00.000Z"), "start", NEW_YORK);
    expect(beforeStart.toISOString()).toBe("2026-03-07T05:00:00.000Z");

    // After the transition: EDT (UTC-4) — the offset used must be the one
    // in effect *at the resolved boundary*, not the one at submission time.
    const afterStart = await resolveScheduleBoundary(new Date("2026-03-09T00:00:00.000Z"), "start", NEW_YORK);
    expect(afterStart.toISOString()).toBe("2026-03-09T04:00:00.000Z");
  });

  it("falls back to UTC behavior for a UTC timezone", async () => {
    const submitted = new Date("2026-06-15T00:00:00.000Z");
    const start = await resolveScheduleBoundary(submitted, "start", "UTC");
    const end = await resolveScheduleBoundary(submitted, "end", "UTC");

    expect(start.toISOString()).toBe("2026-06-15T00:00:00.000Z");
    expect(end.toISOString()).toBe("2026-06-15T23:59:59.999Z");
  });
});
