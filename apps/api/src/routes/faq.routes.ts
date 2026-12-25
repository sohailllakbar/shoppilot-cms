import { Router } from "express";
import {
  createFAQController,
  deleteFAQController,
  getFAQByIdController,
  listActiveFAQsController,
  listFAQsController,
  updateFAQController,
  updateFAQStatusController
} from "../controllers/faq.controller.js";
import { authenticate, optionalAuthenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  createFAQSchema,
  getFAQByIdSchema,
  listActiveFAQsSchema,
  listFAQsSchema,
  updateFAQSchema,
  updateFAQStatusSchema
} from "../validations/faq.validation.js";
import { liveContentOnly, staffOnly } from "../middleware/public-read.middleware.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];
const canManage = [...adminOnly, requirePermission("marketing", "manage")];

export const faqRoutes = Router();

// optionalAuthenticate: shared by anonymous storefront traffic (x-store-slug)
// and the admin app's own FAQ list (bearer token only) — see
// auth.middleware.ts.
faqRoutes.get("/", optionalAuthenticate, validate(listFAQsSchema), liveContentOnly({ isActive: true }), listFAQsController);
faqRoutes.get("/active", validate(listActiveFAQsSchema), listActiveFAQsController);
faqRoutes.get("/:id", optionalAuthenticate, staffOnly, validate(getFAQByIdSchema), getFAQByIdController);
faqRoutes.post("/", ...canManage, validate(createFAQSchema), createFAQController);
faqRoutes.patch("/:id/status", ...canManage, validate(updateFAQStatusSchema), updateFAQStatusController);
faqRoutes.patch("/:id", ...canManage, validate(updateFAQSchema), updateFAQController);
faqRoutes.delete("/:id", ...canManage, validate(getFAQByIdSchema), deleteFAQController);
