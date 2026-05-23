import type { Request, RequestHandler } from "express";
import {
  createBanner,
  deleteBanner,
  getBannerById,
  listActiveBanners,
  listBanners,
  updateBanner,
  updateBannerStatus
} from "../services/banner.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import type { ListActiveBannersQuery, ListBannersQuery } from "../validations/banner.validation.js";

const readAuthUserId = (req: Request) => {
  if (!req.authUser) {
    throw new ApiError(401, "Authentication required");
  }

  return req.authUser.userId;
};

const readIdParam = (req: Request) => {
  const id = req.params.id;

  if (!id) {
    throw new ApiError(400, "Invalid banner ID");
  }

  return id;
};

export const createBannerController: RequestHandler = async (req, res, next) => {
  try {
    const banner = await createBanner(req.body, readAuthUserId(req));

    sendSuccess(res, 201, "Banner created successfully", { banner });
  } catch (error) {
    next(error);
  }
};

export const listBannersController: RequestHandler = async (req, res, next) => {
  try {
    const result = await listBanners(req.query as unknown as ListBannersQuery);

    sendSuccess(res, 200, "Banners fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const listActiveBannersController: RequestHandler = async (req, res, next) => {
  try {
    const result = await listActiveBanners(req.query as unknown as ListActiveBannersQuery);

    sendSuccess(res, 200, "Active banners fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const getBannerByIdController: RequestHandler = async (req, res, next) => {
  try {
    const banner = await getBannerById(readIdParam(req));

    sendSuccess(res, 200, "Banner fetched successfully", { banner });
  } catch (error) {
    next(error);
  }
};

export const updateBannerController: RequestHandler = async (req, res, next) => {
  try {
    const banner = await updateBanner(readIdParam(req), req.body, readAuthUserId(req));

    sendSuccess(res, 200, "Banner updated successfully", { banner });
  } catch (error) {
    next(error);
  }
};

export const updateBannerStatusController: RequestHandler = async (req, res, next) => {
  try {
    const banner = await updateBannerStatus(readIdParam(req), req.body, readAuthUserId(req));

    sendSuccess(res, 200, "Banner status updated successfully", { banner });
  } catch (error) {
    next(error);
  }
};

export const deleteBannerController: RequestHandler = async (req, res, next) => {
  try {
    await deleteBanner(readIdParam(req));

    sendSuccess(res, 200, "Banner deleted successfully");
  } catch (error) {
    next(error);
  }
};
