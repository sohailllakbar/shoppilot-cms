import { describe, expect, it } from "vitest";
import { remainingUntil } from "../../../../packages/shared/src/heroCore/HeroCountdown";

const now = Date.parse("2026-12-11T10:00:00.000Z");

describe("hero countdown maths", () => {
  it("splits the time left into days, hours, minutes and seconds", () => {
    const left = remainingUntil("2026-12-13T11:02:03.000Z", now);
    expect(left).toEqual({ days: 2, hours: 1, minutes: 2, seconds: 3, ended: false });
  });

  it("counts down to zero and reports ended exactly at the end time", () => {
    expect(remainingUntil("2026-12-11T10:00:00.000Z", now)).toMatchObject({ days: 0, hours: 0, minutes: 0, seconds: 0, ended: true });
  });

  it("never goes negative after the end time", () => {
    const left = remainingUntil("2026-12-01T00:00:00.000Z", now);
    expect(left).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0, ended: true });
  });

  it("reports the last second as not yet ended", () => {
    expect(remainingUntil("2026-12-11T10:00:01.000Z", now)).toMatchObject({ seconds: 1, ended: false });
  });
});
