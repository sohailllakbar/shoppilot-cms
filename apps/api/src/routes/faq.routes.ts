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
import { authenticate } from "../middleware/auth.middleware.js";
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

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];

export const faqRoutes = Router();

faqRoutes.get("/", validate(listFAQsSchema), listFAQsController);
faqRoutes.get("/active", validate(listActiveFAQsSchema), listActiveFAQsController);
faqRoutes.get("/:id", validate(getFAQByIdSchema), getFAQByIdController);
faqRoutes.post("/", ...adminOnly, validate(createFAQSchema), createFAQController);
faqRoutes.patch("/:id/status", ...adminOnly, validate(updateFAQStatusSchema), updateFAQStatusController);
faqRoutes.patch("/:id", ...adminOnly, validate(updateFAQSchema), updateFAQController);
faqRoutes.delete("/:id", ...adminOnly, validate(getFAQByIdSchema), deleteFAQController);
