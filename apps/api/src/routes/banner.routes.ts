import { Router } from "express";
import {
  createBannerController,
  deleteBannerController,
  getBannerByIdController,
  listActiveBannersController,
  listBannersController,
  updateBannerController,
  updateBannerStatusController
} from "../controllers/banner.controller.js";
import { authenticate, optionalAuthenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  createBannerSchema,
  getBannerByIdSchema,
  listActiveBannersSchema,
  listBannersSchema,
  updateBannerSchema,
  updateBannerStatusSchema
} from "../validations/banner.validation.js";
import { liveContentOnly, staffOnly } from "../middleware/public-read.middleware.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];
const canManage = [...adminOnly, requirePermission("marketing", "manage")];

export const bannerRoutes = Router();

// optionalAuthenticate: shared by anonymous storefront traffic (x-store-slug)
// and the admin app's own banner list (bearer token only) — see
// auth.middleware.ts.
bannerRoutes.get("/", optionalAuthenticate, validate(listBannersSchema), liveContentOnly({ isActive: true }), listBannersController);
bannerRoutes.get("/active", validate(listActiveBannersSchema), listActiveBannersController);
bannerRoutes.get("/:id", optionalAuthenticate, staffOnly, validate(getBannerByIdSchema), getBannerByIdController);
bannerRoutes.post("/", ...canManage, validate(createBannerSchema), createBannerController);
bannerRoutes.patch("/:id/status", ...canManage, validate(updateBannerStatusSchema), updateBannerStatusController);
bannerRoutes.patch("/:id", ...canManage, validate(updateBannerSchema), updateBannerController);
bannerRoutes.delete("/:id", ...canManage, validate(getBannerByIdSchema), deleteBannerController);
