import type { ErrorRequestHandler } from "express";
import multer from "multer";
import mongoose from "mongoose";
import { logger } from "../utils/logger.js";
import { ApiError } from "../utils/api-error.js";
import { sendError } from "../utils/api-response.js";

type MongoDuplicateKeyError = Error & {
  code?: number;
  keyValue?: Record<string, unknown>;
};

const isMongoDuplicateKeyError = (error: unknown): error is MongoDuplicateKeyError => {
  return typeof error === "object" && error !== null && "code" in error && (error as { code?: number }).code === 11000;
};

const formatDuplicateKeyMessage = (error: MongoDuplicateKeyError) => {
  // Names are unique inside one shop, so the shop itself is part of the key and says nothing here.
  const field = Object.keys(error.keyValue ?? {}).find((key) => key !== "storeId") ?? "this";
  const readableField = field === "sku" ? "SKU" : field.replace(/([A-Z])/g, (letter) => ` ${letter.toLowerCase()}`);

  return `${readableField.charAt(0).toUpperCase()}${readableField.slice(1)} already exists`;
};

const { MongoNetworkError, MongoServerSelectionError, MongoNotConnectedError, MongoTopologyClosedError } = mongoose.mongo;
const outages = [mongoose.Error.MongooseServerSelectionError, MongoServerSelectionError, MongoNetworkError, MongoNotConnectedError, MongoTopologyClosedError];

/** The database cannot be reached. Nothing is wrong with what was asked, so trying again later helps. */
export const isDatabaseOutage = (error: unknown) =>
  outages.some((kind) => error instanceof kind) || (error instanceof mongoose.Error && error.message.includes("buffering timed out"));

export const outageMessage = "We could not reach the store just now. Please try again in a moment.";

/** Express could not read what was sent: broken JSON, more than 1 MB, or a wrong sign in the address. */
const unreadable = (error: unknown) => {
  const status = error instanceof Error && "status" in error ? error.status : undefined;
  return typeof status === "number" && status >= 400 && status < 500 ? status : undefined;
};

export const errorMiddleware: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof multer.MulterError) {
    sendError(
      res,
      400,
      error.code === "LIMIT_FILE_SIZE" ? "Image size must be less than 5MB" : error.message
    );
    return;
  }

  if (error instanceof ApiError) {
    if (error.errors) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
        errors: error.errors
      });
      return;
    }

    sendError(res, error.statusCode, error.message);
    return;
  }

  if (error instanceof mongoose.Error.CastError) {
    sendError(res, 400, "Invalid ID");
    return;
  }

  if (error instanceof mongoose.Error.ValidationError) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: Object.entries(error.errors).map(([field, validationError]) => ({
        field,
        message: validationError.message
      }))
    });
    return;
  }

  if (isMongoDuplicateKeyError(error)) {
    sendError(res, 409, formatDuplicateKeyMessage(error));
    return;
  }

  if (isDatabaseOutage(error)) {
    logger.error("The database cannot be reached", { error: (error as Error).message });
    res.setHeader("Retry-After", "10");
    sendError(res, 503, outageMessage);
    return;
  }

  const status = unreadable(error);
  if (status) {
    sendError(res, status, status === 413 ? "This is too much at once. Please send it in smaller parts." : "We could not read this. Please check it and try again.");
    return;
  }

  logger.error("Unhandled API error", {
    error: error instanceof Error ? error.message : error
  });

  sendError(res, 500, "Internal Server Error");
};
