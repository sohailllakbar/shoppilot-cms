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
import { authenticate } from "../middleware/auth.middleware.js";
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

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];

export const bannerRoutes = Router();

bannerRoutes.get("/", validate(listBannersSchema), listBannersController);
bannerRoutes.get("/active", validate(listActiveBannersSchema), listActiveBannersController);
bannerRoutes.get("/:id", validate(getBannerByIdSchema), getBannerByIdController);
bannerRoutes.post("/", ...adminOnly, validate(createBannerSchema), createBannerController);
bannerRoutes.patch("/:id/status", ...adminOnly, validate(updateBannerStatusSchema), updateBannerStatusController);
bannerRoutes.patch("/:id", ...adminOnly, validate(updateBannerSchema), updateBannerController);
bannerRoutes.delete("/:id", ...adminOnly, validate(getBannerByIdSchema), deleteBannerController);
