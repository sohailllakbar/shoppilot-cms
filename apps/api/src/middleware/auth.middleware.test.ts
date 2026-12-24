import type { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { beforeEach, describe, expect, it, vi } from "vitest";

const findUser = vi.fn();
vi.mock("../config/env.js", () => ({ env: { jwtSecret: "test-secret-for-this-file-only" } }));
vi.mock("../models/user.model.js", () => ({ UserModel: { findById: () => ({ select: () => ({ setOptions: findUser }) }) } }));
vi.mock("../models/store.model.js", () => ({ StoreModel: { findById: () => ({ select: () => Promise.resolve({ status: "active" }) }) } }));
vi.mock("../utils/logger.js", () => ({ logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() } }));

const { authenticate, optionalAuthenticate } = await import("./auth.middleware.js");
const { signAuthToken } = await import("../utils/jwt.js");

const payload = { userId: "65f000000000000000000001", role: "store_admin" as const, storeId: null };
const run = async (handler: typeof authenticate, token?: string) => {
  const next = vi.fn();
  await handler({ headers: token ? { authorization: `Bearer ${token}` } : {} } as Request, {} as Response, next);
  return (next.mock.calls[0]?.[0] as { statusCode?: number } | undefined)?.statusCode;
};

beforeEach(() => {
  vi.clearAllMocks();
  findUser.mockResolvedValue({ id: payload.userId, role: "store_admin", isActive: true, storeId: null });
});

describe("authenticate", () => {
  it("accepts a good session", async () => {
    expect(await run(authenticate, signAuthToken(payload))).toBeUndefined();
  });

  it("asks for a new sign-in only when the token is missing, wrong or expired, or the user is gone", async () => {
    expect(await run(authenticate)).toBe(401);
    expect(await run(authenticate, "not-a-token")).toBe(401);
    expect(await run(authenticate, jwt.sign(payload, "another-secret"))).toBe(401);
    expect(await run(authenticate, signAuthToken(payload, { expiresIn: -10 }))).toBe(401);
    findUser.mockResolvedValue(null);
    expect(await run(authenticate, signAuthToken(payload))).toBe(401);
  });

  it("does not reject the session when the database is out of reach", async () => {
    findUser.mockRejectedValue(new Error("connection timed out"));
    expect(await run(authenticate, signAuthToken(payload))).toBe(503);
  });
});

describe("optionalAuthenticate", () => {
  it("lets visitors and bad tokens through as anonymous", async () => {
    expect(await run(optionalAuthenticate)).toBeUndefined();
    expect(await run(optionalAuthenticate, "not-a-token")).toBeUndefined();
  });

  it("does not quietly treat staff as visitors when the database is out of reach", async () => {
    findUser.mockRejectedValue(new Error("connection timed out"));
    expect(await run(optionalAuthenticate, signAuthToken(payload))).toBe(503);
  });
});
