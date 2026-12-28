import { Router } from "express";
import { getTranslationSummaryController, listTranslationsController, saveTranslationsController, writeTranslationsController } from "../controllers/translation.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { listTranslationsSchema, saveTranslationsSchema, writeTranslationsSchema } from "../validations/translation.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];

export const translationRoutes = Router();

translationRoutes.get("/summary", ...adminOnly, requirePermission("websiteBuilder", "view"), getTranslationSummaryController);
translationRoutes.get("/", ...adminOnly, requirePermission("websiteBuilder", "view"), validate(listTranslationsSchema), listTranslationsController);
translationRoutes.put("/", ...adminOnly, requirePermission("websiteBuilder", "manage"), validate(saveTranslationsSchema), saveTranslationsController);
translationRoutes.post("/write", ...adminOnly, requirePermission("websiteBuilder", "manage"), validate(writeTranslationsSchema), writeTranslationsController);
