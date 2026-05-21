import type { ErrorRequestHandler } from "express";
import { logger } from "../utils/logger.js";

export const errorMiddleware: ErrorRequestHandler = (error, _req, res, _next) => {
  logger.error("Unhandled API error", {
    error: error instanceof Error ? error.message : error
  });

  res.status(500).json({
    error: "Internal Server Error"
  });
};
