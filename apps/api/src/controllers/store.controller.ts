import { pipeline } from "node:stream";
import type { Request, RequestHandler } from "express";
import { listAuditLogs } from "../services/audit-log.service.js";
import { getPlatformOverview } from "../services/platform.service.js";
import { listShopKits, openShop } from "../services/openShop.service.js";
import { makeShopCopy, openShopCopy } from "../services/shopCopy.service.js";
import {
  createStore,
  createStoreAdmin,
  deleteStore,
  getStoreBySlug,
  getStoreOverview,
  impersonateStore,
  listStores,
  removeSecondStep,
  resetStoreAdminPassword,
  updateStore
} from "../services/store.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import { logger } from "../utils/logger.js";
import type { ListAuditLogsQuery, ListStoresQuery, OpenCopyInput } from "../validators/store.validation.js";

const readSlugParam = (req: Request) => {
  const slug = req.params.slug;

  if (!slug) {
    throw new ApiError(400, "Invalid slug");
  }

  return slug;
};

const readIdParam = (req: Request) => {
  const id = req.params.id;

  if (!id) {
    throw new ApiError(400, "Invalid id");
  }

  return id;
};

const readAdminIdParam = (req: Request) => {
  const adminId = req.params.adminId;

  if (!adminId) {
    throw new ApiError(400, "Invalid admin id");
  }

  return adminId;
};

// storeRoutes is gated by authorizeRoles("platform_admin") ahead of every
// controller here, so req.authUser is always set in practice — this just
// keeps the same defensive shape as every other controller's param readers.
const readActor = (req: Request) => {
  if (!req.authUser) {
    throw new ApiError(401, "Authentication required");
  }

  return { userId: req.authUser.userId };
};

export const createStoreController: RequestHandler = async (req, res, next) => {
  try {
    const store = await createStore(req.body, readActor(req));

    sendSuccess(res, 201, "Store created successfully", { store });
  } catch (error) {
    next(error);
  }
};

export const listShopKitsController: RequestHandler = (_req, res) => {
  sendSuccess(res, 200, "Shop kits fetched successfully", listShopKits());
};

export const openShopController: RequestHandler = async (req, res, next) => {
  try {
    const result = await openShop(req.body, readActor(req));

    sendSuccess(res, 201, "Shop opened successfully", result);
  } catch (error) {
    next(error);
  }
};

export const makeShopCopyController: RequestHandler = async (req, res, next) => {
  try {
    const file = await makeShopCopy(readIdParam(req), readActor(req));
    res.setHeader("Content-Type", "application/gzip");
    res.setHeader("Cache-Control", "no-store");
    // Something went wrong half way: the browser must see that the file is cut off.
    pipeline(file, res, (error) => {
      if (error) logger.warn("A copy of a shop was not finished", { error: error.message });
    });
  } catch (error) {
    next(error);
  }
};

export const openShopCopyController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 201, "The copy is open", await openShopCopy(req, req.query as unknown as OpenCopyInput, readActor(req)));
  } catch (error) {
    next(error);
  }
};

export const listStoresController: RequestHandler = async (req, res, next) => {
  try {
    const result = await listStores(req.query as unknown as ListStoresQuery);

    sendSuccess(res, 200, "Stores fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const getStoreBySlugController: RequestHandler = async (req, res, next) => {
  try {
    const store = await getStoreBySlug(readSlugParam(req));

    sendSuccess(res, 200, "Store fetched successfully", { store });
  } catch (error) {
    next(error);
  }
};

export const createStoreAdminController: RequestHandler = async (req, res, next) => {
  try {
    const result = await createStoreAdmin(readIdParam(req), req.body, readActor(req));

    sendSuccess(res, 201, "Store admin created successfully", result);
  } catch (error) {
    next(error);
  }
};

export const getPlatformOverviewController: RequestHandler = async (_req, res, next) => {
  try {
    const result = await getPlatformOverview();

    sendSuccess(res, 200, "Platform overview fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const listAuditLogsController: RequestHandler = async (req, res, next) => {
  try {
    const result = await listAuditLogs(req.query as unknown as ListAuditLogsQuery);

    sendSuccess(res, 200, "Audit log fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const getStoreOverviewController: RequestHandler = async (req, res, next) => {
  try {
    const result = await getStoreOverview(readIdParam(req));

    sendSuccess(res, 200, "Store overview fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const updateStoreController: RequestHandler = async (req, res, next) => {
  try {
    const store = await updateStore(readIdParam(req), req.body, readActor(req));

    sendSuccess(res, 200, "Store updated successfully", { store });
  } catch (error) {
    next(error);
  }
};

export const deleteStoreController: RequestHandler = async (req, res, next) => {
  try {
    await deleteStore(readIdParam(req), req.body, readActor(req));

    sendSuccess(res, 200, "Store deleted successfully");
  } catch (error) {
    next(error);
  }
};

export const resetStoreAdminPasswordController: RequestHandler = async (req, res, next) => {
  try {
    const result = await resetStoreAdminPassword(readIdParam(req), readAdminIdParam(req), readActor(req));

    sendSuccess(res, 200, "Store admin password reset successfully", result);
  } catch (error) {
    next(error);
  }
};

export const removeSecondStepController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "The second step is off", { admin: await removeSecondStep(readIdParam(req), readAdminIdParam(req), readActor(req)) });
  } catch (error) {
    next(error);
  }
};

export const impersonateStoreController: RequestHandler = async (req, res, next) => {
  try {
    const result = await impersonateStore(readIdParam(req), req.body.adminId, readActor(req));

    sendSuccess(res, 200, "Impersonation session created", result);
  } catch (error) {
    next(error);
  }
};
