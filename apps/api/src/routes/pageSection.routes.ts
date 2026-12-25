import { Router } from "express";
import {
  createPageSectionController,
  deletePageSectionController,
  getPageSectionByIdController,
  listActivePageSectionsController,
  listPageSectionsController,
  reorderPageSectionsController,
  updatePageSectionController,
  updatePageSectionStatusController
} from "../controllers/pageSection.controller.js";
import { authenticate, optionalAuthenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  createPageSectionSchema,
  listActivePageSectionsSchema,
  listPageSectionsSchema,
  pageSectionIdSchema,
  reorderPageSectionsSchema,
  updatePageSectionSchema,
  updatePageSectionStatusSchema
} from "../validations/pageSection.validation.js";
import { liveContentOnly, staffOnly } from "../middleware/public-read.middleware.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];
const canManage = [...adminOnly, requirePermission("websiteBuilder", "manage")];

export const pageSectionRoutes = Router();

// optionalAuthenticate: shared by anonymous storefront traffic (x-store-slug)
// and the admin app's own page-sections list (bearer token only) — see
// auth.middleware.ts.
pageSectionRoutes.get("/", optionalAuthenticate, validate(listPageSectionsSchema), liveContentOnly({ isActive: true }), listPageSectionsController);
pageSectionRoutes.get("/active", validate(listActivePageSectionsSchema), listActivePageSectionsController);
pageSectionRoutes.get("/:id", optionalAuthenticate, staffOnly, validate(pageSectionIdSchema), getPageSectionByIdController);
pageSectionRoutes.post("/", ...canManage, validate(createPageSectionSchema), createPageSectionController);
// Before "/:id", which would read "reorder" as an id.
pageSectionRoutes.patch("/reorder", ...canManage, validate(reorderPageSectionsSchema), reorderPageSectionsController);
pageSectionRoutes.patch("/:id/status", ...canManage, validate(updatePageSectionStatusSchema), updatePageSectionStatusController);
pageSectionRoutes.patch("/:id", ...canManage, validate(updatePageSectionSchema), updatePageSectionController);
pageSectionRoutes.delete("/:id", ...canManage, validate(pageSectionIdSchema), deletePageSectionController);
