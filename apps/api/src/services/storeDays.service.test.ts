import { beforeEach, expect, it, vi } from "vitest";

const zone = vi.hoisted(() => ({ name: "Asia/Karachi" }));
vi.mock("./settings.service.js", () => ({ getStoreTimeZone: async () => zone.name }));

const saved: Array<Record<string, unknown>> = [];
const keep = async (_id: unknown, input: Record<string, unknown>) => {
  saved.push(input);
  return input;
};
vi.mock("../models/coupon.model.js", async (original) => ({ ...(await original<object>()), CouponModel: { exists: async () => null, create: (input: Record<string, unknown>) => keep(null, input), findByIdAndUpdate: keep } }));

const { withStoreDays } = await import("./storeDays.service.js");
const { createCoupon, updateCoupon } = await import("./coupon.service.js");
const day = (text: string) => new Date(text);

beforeEach(() => {
  zone.name = "Asia/Karachi";
  saved.splice(0);
});

it("counts whole days in the store's own time zone", async () => {
  expect(await withStoreDays({ startDate: day("2026-12-31"), endDate: day("2026-12-31") })).toEqual({ startDate: day("2026-12-30T19:00:00.000Z"), endDate: day("2026-12-31T18:59:59.999Z") });
  zone.name = "America/New_York";
  expect((await withStoreDays({ endDate: day("2026-12-31") })).endDate).toEqual(day("2027-01-01T04:59:59.999Z"));
});

it("leaves out what was left out, and keeps an emptied date empty", async () => {
  expect(await withStoreDays({ isActive: false } as object)).toEqual({ isActive: false });
  expect(await withStoreDays({ startDate: null, endDate: day("2026-12-31") })).toEqual({ startDate: null, endDate: day("2026-12-31T18:59:59.999Z") });
});

it("lets a coupon work until midnight of its last day", async () => {
  const coupon = { code: "LAST", title: "Last day", endDate: day("2026-12-31") } as unknown as Parameters<typeof createCoupon>[0];
  await createCoupon(coupon);
  await updateCoupon("6b2df89ba3f7572af776f725", { endDate: day("2027-01-05") } as Parameters<typeof updateCoupon>[1]);
  expect(saved.map((input) => input.endDate)).toEqual([day("2026-12-31T18:59:59.999Z"), day("2027-01-05T18:59:59.999Z")]);
});
