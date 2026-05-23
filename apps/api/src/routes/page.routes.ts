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
import { authenticate } from "../middleware/auth.middleware.js";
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

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];

export const pageRoutes = Router();

pageRoutes.get("/", validate(listPagesSchema), listPagesController);
pageRoutes.get("/slug/:slug", validate(getPageBySlugSchema), getPageBySlugController);
pageRoutes.get("/:id", validate(getPageByIdSchema), getPageByIdController);
pageRoutes.post("/", ...adminOnly, validate(createPageSchema), createPageController);
pageRoutes.patch("/:id/status", ...adminOnly, validate(updatePageStatusSchema), updatePageStatusController);
pageRoutes.patch("/:id", ...adminOnly, validate(updatePageSchema), updatePageController);
pageRoutes.delete("/:id", ...adminOnly, validate(getPageByIdSchema), deletePageController);
