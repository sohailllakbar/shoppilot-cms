import type { Request, Response } from "express";
import { describe, expect, it, vi } from "vitest";
import { liveContentOnly, staffOnly } from "./public-read.middleware.js";

const request = (role?: string, query: Record<string, unknown> = {}) =>
  ({ authUser: role ? { userId: "u1", role } : undefined, query }) as unknown as Request;

const run = (handler: typeof staffOnly, req: Request) => {
  const next = vi.fn();
  handler(req, {} as Response, next);
  return next.mock.calls[0]?.[0] as { statusCode: number } | undefined;
};

describe("liveContentOnly", () => {
  it.each([undefined, "customer"])("overrides a request for hidden content from %s", (role) => {
    const req = request(role, { isActive: false, page: 1 });
    run(liveContentOnly({ isActive: true }), req);
    expect(req.query).toEqual({ isActive: true, page: 1 });
  });

  it("leaves staff filters alone", () => {
    const req = request("store_admin", { isActive: false });
    run(liveContentOnly({ isActive: true }), req);
    expect(req.query).toEqual({ isActive: false });
  });
});

describe("staffOnly", () => {
  it("asks visitors to sign in and refuses customers", () => {
    expect(run(staffOnly, request())?.statusCode).toBe(401);
    expect(run(staffOnly, request("customer"))?.statusCode).toBe(403);
  });

  it("lets staff through", () => {
    expect(run(staffOnly, request("super_admin"))).toBeUndefined();
  });
});
