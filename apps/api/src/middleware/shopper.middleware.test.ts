import type { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { beforeEach, describe, expect, it, vi } from "vitest";

const storeId = "65f0000000000000000000a1";
const store = vi.fn();
vi.mock("../config/env.js", () => ({ env: { jwtSecret: "test-secret-for-this-file-only" } }));
vi.mock("../models/store.model.js", () => ({ StoreModel: { findById: () => ({ select: store }) } }));
vi.mock("../models/user.model.js", () => ({
  UserModel: { findById: () => ({ select: () => ({ setOptions: () => Promise.resolve({ id: "65f000000000000000000001", role: "customer", isActive: true, storeId }) }) }) }
}));
vi.mock("../utils/logger.js", () => ({ logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() } }));

const { tenantContextStorage } = await import("../context/tenant-context.js");
const { identifyOrStartShopper, identifyShopper } = await import("./shopper.middleware.js");
const { authenticate } = await import("./auth.middleware.js");
const { readGuestToken, signAuthToken, signGuestToken } = await import("../utils/jwt.js");

const run = async (handler: typeof identifyShopper, token?: string, context: string | null = storeId) => {
  const req = { headers: token ? { authorization: `Bearer ${token}` } : {} } as Request;
  const next = vi.fn();
  await tenantContextStorage.run({ storeId: context, role: null, userId: null, isPlatformAdmin: false }, () => handler(req, {} as Response, next));
  expect(next).toHaveBeenCalledTimes(1);
  return { shopper: req.shopper, status: (next.mock.calls[0]?.[0] as { statusCode?: number } | undefined)?.statusCode };
};

beforeEach(() => store.mockResolvedValue({ status: "active" }));

describe("identifying a shopper", () => {
  it("gives a first-time visitor a bag token that works from then on", async () => {
    const first = await run(identifyOrStartShopper);
    expect(first.shopper?.isGuest).toBe(true);
    const again = await run(identifyShopper, first.shopper?.newGuestToken);
    expect(again.shopper).toEqual({ id: first.shopper?.id, isGuest: true });
  });

  it("starts a bag only when something is added", async () => {
    expect((await run(identifyShopper)).status).toBe(401);
  });

  it("knows a signed-in customer", async () => {
    const token = signAuthToken({ userId: "65f000000000000000000001", role: "customer", storeId });
    expect((await run(identifyShopper, token)).shopper).toEqual({ id: "65f000000000000000000001", isGuest: false });
  });

  it("refuses a guest token in another store, without a store, or in a closed account", async () => {
    const token = signGuestToken({ guestId: "65f0000000000000000000b1", storeId });
    expect((await run(identifyShopper, token, "65f0000000000000000000a2")).status).toBe(401);
    expect((await run(identifyOrStartShopper, undefined, null)).status).toBe(401);
    store.mockResolvedValue({ status: "suspended" });
    expect((await run(identifyShopper, token)).status).toBe(403);
  });

  it("never treats a guest token as a sign-in, or a sign-in as a guest token", async () => {
    const guest = signGuestToken({ guestId: "65f000000000000000000001", storeId });
    expect((await run(authenticate, guest)).status).toBe(401);
    expect(readGuestToken(signAuthToken({ userId: "65f000000000000000000001", role: "customer", storeId }))).toBeNull();
    expect(readGuestToken(jwt.sign({ guestId: "x", storeId }, "another-secret"))).toBeNull();
  });
});
