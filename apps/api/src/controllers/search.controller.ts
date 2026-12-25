import type { RequestHandler } from "express";
import { globalSearch } from "../services/search.service.js";
import { sendSuccess } from "../utils/api-response.js";
import type { GlobalSearchQuery } from "../validations/search.validation.js";

export const globalSearchController: RequestHandler = async (req, res, next) => {
  try {
    const { q } = req.query as unknown as GlobalSearchQuery;
    const result = await globalSearch(q, req.authUser?.staffTier ?? null);

    sendSuccess(res, 200, "Search results fetched successfully", result);
  } catch (error) {
    next(error);
  }
};
