import type { RequestHandler } from "express";
import { ApiError } from "../utils/api-error.js";

/**
 * The most values one message may hold: every item of a list and every field, on all levels.
 * The largest product our rules allow (300 variants with 12 options each) has about 28,500.
 */
export const mostValues = 40_000;

/** Counts without going deeper in the call stack, and stops as soon as it is too much. */
export const hasTooManyValues = (message: unknown, most = mostValues) => {
  const waiting: unknown[] = [message];
  let count = 0;
  while (waiting.length > 0) {
    const value = waiting.pop();
    if (typeof value !== "object" || value === null) continue;
    const inside: unknown[] = Array.isArray(value) ? value : Object.values(value);
    count += inside.length;
    if (count > most) return true;
    for (const item of inside) if (typeof item === "object" && item !== null) waiting.push(item);
  }
  return false;
};

/**
 * Stands between reading a message and checking it. The check (zod 3) looks at every item of a list,
 * also when the list is longer than its `max`, and keeps a note for each mistake: 1 MB of zeros cost
 * 190 MB of memory and more than a second.
 */
export const refuseTooManyValues: RequestHandler = (req, _res, next) => {
  next(hasTooManyValues(req.body) ? new ApiError(413, "This is too much at once. Please send it in smaller parts.") : undefined);
};
