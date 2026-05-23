import type { RequestHandler } from "express";
import { sendError } from "../utils/api-response.js";

export const notFoundMiddleware: RequestHandler = (_req, res) => {
  sendError(res, 404, "Not Found");
};
