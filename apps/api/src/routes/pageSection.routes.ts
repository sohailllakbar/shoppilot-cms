import { Router } from "express";
import {
  createPageSectionController,
  deletePageSectionController,
  getPageSectionByIdController,
  listActivePageSectionsController,
  listPageSectionsController,
  updatePageSectionController,
  updatePageSectionStatusController
} from "../controllers/pageSection.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  createPageSectionSchema,
  listActivePageSectionsSchema,
  listPageSectionsSchema,
  pageSectionIdSchema,
  updatePageSectionSchema,
  updatePageSectionStatusSchema
} from "../validations/pageSection.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];

export const pageSectionRoutes = Router();

pageSectionRoutes.get("/", validate(listPageSectionsSchema), listPageSectionsController);
pageSectionRoutes.get("/active", validate(listActivePageSectionsSchema), listActivePageSectionsController);
pageSectionRoutes.get("/:id", validate(pageSectionIdSchema), getPageSectionByIdController);
pageSectionRoutes.post("/", ...adminOnly, validate(createPageSectionSchema), createPageSectionController);
pageSectionRoutes.patch("/:id/status", ...adminOnly, validate(updatePageSectionStatusSchema), updatePageSectionStatusController);
pageSectionRoutes.patch("/:id", ...adminOnly, validate(updatePageSectionSchema), updatePageSectionController);
pageSectionRoutes.delete("/:id", ...adminOnly, validate(pageSectionIdSchema), deletePageSectionController);
