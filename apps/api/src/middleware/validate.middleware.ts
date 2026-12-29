import type { RequestHandler } from "express";
import type { ZodSchema } from "zod";
import { ZodError } from "zod";
import { ApiError, type ValidationErrorDetail } from "../utils/api-error.js";

const formatFieldPath = (path: Array<string | number>) => {
  const normalizedPath = path[0] === "body" || path[0] === "query" || path[0] === "params" ? path.slice(1) : path;

  return normalizedPath.join(".");
};

/** Nobody reads more than this, and thousands of them would make a very long answer. */
const mostMistakes = 100;

const formatZodErrors = (error: ZodError): ValidationErrorDetail[] => {
  const errorsByField = new Map<string, string>();

  for (const issue of error.issues) {
    if (errorsByField.size >= mostMistakes) break;
    const field = formatFieldPath(issue.path);

    if (!errorsByField.has(field)) {
      errorsByField.set(field, issue.message);
    }
  }

  return Array.from(errorsByField, ([field, message]) => ({
    field,
    message
  }));
};

export const validate =
  (schema: ZodSchema): RequestHandler =>
  (req, _res, next) => {
    try {
      const parsed = schema.parse({
        body: req.body,
        params: req.params,
        query: req.query
      }) as {
        body?: unknown;
        params?: unknown;
        query?: unknown;
      };

      if (parsed.body) {
        req.body = parsed.body;
      }

      if (parsed.params) {
        req.params = parsed.params as typeof req.params;
      }

      if (parsed.query) {
        req.query = parsed.query as typeof req.query;
      }

      next();
    } catch (error) {
      if (error instanceof ZodError) {
        next(new ApiError(400, "Validation failed", formatZodErrors(error)));
        return;
      }

      next(error);
    }
  };
