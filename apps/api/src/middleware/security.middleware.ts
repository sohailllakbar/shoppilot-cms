import type { NextFunction, Request, RequestHandler, Response } from "express";
import { env } from "../config/env.js";

/** Baseline response headers for a JSON API. No dependency needed for these. */
export const securityHeaders: RequestHandler = (_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  if (env.nodeEnv === "production") {
    res.setHeader("Strict-Transport-Security", "max-age=15552000; includeSubDomains");
  }
  next();
};

/**
 * How many proxies in front of the API to believe about the visitor's address. Never "all of them":
 * the header can be made up, so a visitor could then pretend to be somebody new on every try and no
 * limit below would ever stop them.
 */
export const readTrustProxy = (value: string | undefined): number => (value?.trim() === "true" ? 1 : /^\d+$/.test(value?.trim() ?? "") ? Number(value) : 0);

type RateLimitOptions = {
  /** Requests allowed per client within the window. */
  limit: number;
  windowMs: number;
  message?: string;
  /** What to count by. The client's IP when left out. */
  keyOf?: (req: Request) => string;
  /** Injectable for tests. */
  now?: () => number;
};

/**
 * Small fixed-window limiter keyed by client IP, for the few public endpoints worth protecting
 * (sign-in, contact form, newsletter, reviews). It lives in this process's memory, which is right
 * for a single API instance; run several instances behind a load balancer and each counts alone.
 */
export const rateLimit = ({ limit, windowMs, message = "Too many requests. Please wait a moment and try again.", keyOf = (req) => req.ip ?? req.socket.remoteAddress ?? "unknown", now = Date.now }: RateLimitOptions): RequestHandler => {
  const hits = new Map<string, { count: number; resetAt: number }>();

  return (req: Request, res: Response, next: NextFunction) => {
    const time = now();
    const key = keyOf(req);

    if (hits.size > 5000) {
      for (const [k, v] of hits) if (v.resetAt <= time) hits.delete(k);
    }

    const entry = hits.get(key);
    if (!entry || entry.resetAt <= time) {
      hits.set(key, { count: 1, resetAt: time + windowMs });
      next();
      return;
    }

    entry.count += 1;
    if (entry.count > limit) {
      res.setHeader("Retry-After", String(Math.max(1, Math.ceil((entry.resetAt - time) / 1000))));
      res.status(429).json({ success: false, message });
      return;
    }
    next();
  };
};
