import type { ErrorRequestHandler } from "express";
import { logger } from "../utils/logger.js";
import { ApiError } from "../utils/api-error.js";

export const errorMiddleware: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ApiError) {
    res.status(error.statusCode).json({
      error: error.message
    });
    return;
  }

  logger.error("Unhandled API error", {
    error: error instanceof Error ? error.message : error
  });

  res.status(500).json({
    error: "Internal Server Error"
  });
};
