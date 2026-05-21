import type { RequestHandler } from "express";
import type { ZodSchema } from "zod";
import { ZodError } from "zod";
import { ApiError } from "../utils/api-error.js";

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
        next(
          new ApiError(
            400,
            error.issues.map((issue) => issue.message).join(", ")
          )
        );
        return;
      }

      next(error);
    }
  };
