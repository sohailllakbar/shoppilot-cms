import { Router } from "express";
import {
  createPageController,
  deletePageController,
  getPageByIdController,
  getPageBySlugController,
  listPagesController,
  updatePageController,
  updatePageStatusController
} from "../controllers/page.controller.js";
import { authenticate, optionalAuthenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  createPageSchema,
  getPageByIdSchema,
  getPageBySlugSchema,
  listPagesSchema,
  updatePageSchema,
  updatePageStatusSchema
} from "../validations/page.validation.js";
import { liveContentOnly, staffOnly } from "../middleware/public-read.middleware.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];
const canManage = [...adminOnly, requirePermission("websiteBuilder", "manage")];

export const pageRoutes = Router();

// optionalAuthenticate: shared by anonymous storefront traffic (x-store-slug)
// and the admin app's own CMS pages list (bearer token only) — see
// auth.middleware.ts.
pageRoutes.get("/", optionalAuthenticate, validate(listPagesSchema), liveContentOnly({ status: "published" }), listPagesController);
pageRoutes.get("/slug/:slug", validate(getPageBySlugSchema), getPageBySlugController);
pageRoutes.get("/:id", optionalAuthenticate, staffOnly, validate(getPageByIdSchema), getPageByIdController);
pageRoutes.post("/", ...canManage, validate(createPageSchema), createPageController);
pageRoutes.patch("/:id/status", ...canManage, validate(updatePageStatusSchema), updatePageStatusController);
pageRoutes.patch("/:id", ...canManage, validate(updatePageSchema), updatePageController);
pageRoutes.delete("/:id", ...canManage, validate(getPageByIdSchema), deletePageController);
