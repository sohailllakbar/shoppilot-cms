import type { RequestHandler } from "express";
import type { ZodSchema } from "zod";
import { ZodError } from "zod";
import { ApiError } from "../utils/api-error.js";

export const validate =
  (schema: ZodSchema): RequestHandler =>
  (req, _res, next) => {
    try {
      schema.parse({
        body: req.body,
        params: req.params,
        query: req.query
      });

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
