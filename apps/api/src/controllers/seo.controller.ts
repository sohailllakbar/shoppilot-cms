import type { RequestHandler } from "express";
import { getProductFeed, getSeoPage, getSitemapEntries } from "../services/seo.service.js";
import { sendSuccess } from "../utils/api-response.js";

export const getSeoPageController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Page details fetched successfully", { page: await getSeoPage(String(req.query.path)) });
  } catch (error) {
    next(error);
  }
};

export const getProductFeedController: RequestHandler = async (_req, res, next) => {
  try {
    sendSuccess(res, 200, "Product list fetched successfully", await getProductFeed());
  } catch (error) {
    next(error);
  }
};

export const getSitemapController: RequestHandler = async (_req, res, next) => {
  try {
    sendSuccess(res, 200, "Sitemap fetched successfully", { entries: await getSitemapEntries() });
  } catch (error) {
    next(error);
  }
};
