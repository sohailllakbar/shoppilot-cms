import type { NextFunction, Request, Response } from "express";
import { describe, expect, it, vi } from "vitest";
import { rateLimit, readTrustProxy } from "./security.middleware.js";

const run = (limiter: ReturnType<typeof rateLimit>, ip = "1.1.1.1") => {
  const headers: Record<string, string> = {};
  const res = {
    setHeader: (k: string, v: string) => void (headers[k] = v),
    status: vi.fn().mockReturnThis(),
    json: vi.fn()
  } as unknown as Response;
  const next = vi.fn() as unknown as NextFunction;
  limiter({ ip, socket: {} } as unknown as Request, res, next);
  return { res, next, headers };
};

describe("readTrustProxy", () => {
  it("believes only as many proxies as there are, and never everybody", () => {
    expect(["", undefined, "false", "yes", "-1"].map(readTrustProxy)).toEqual([0, 0, 0, 0, 0]);
    expect(["true", "1", "2"].map(readTrustProxy)).toEqual([1, 1, 2]);
  });
});

describe("rateLimit", () => {
  it("allows up to the limit, then answers 429 with Retry-After", () => {
    const limiter = rateLimit({ limit: 2, windowMs: 60_000, now: () => 0 });
    expect(run(limiter).next).toHaveBeenCalled();
    expect(run(limiter).next).toHaveBeenCalled();
    const blocked = run(limiter);
    expect(blocked.next).not.toHaveBeenCalled();
    expect(blocked.res.status).toHaveBeenCalledWith(429);
    expect(blocked.headers["Retry-After"]).toBe("60");
  });

  it("counts each client separately and starts fresh after the window", () => {
    let now = 0;
    const limiter = rateLimit({ limit: 1, windowMs: 1000, now: () => now });
    run(limiter, "a");
    expect(run(limiter, "b").next).toHaveBeenCalled();
    expect(run(limiter, "a").next).not.toHaveBeenCalled();
    now = 1001;
    expect(run(limiter, "a").next).toHaveBeenCalled();
  });
});
