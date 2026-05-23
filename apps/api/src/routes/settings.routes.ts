import { Router } from "express";
import {
  getStoreSettingsController,
  resetStoreSettingsController,
  updateStoreSettingsController
} from "../controllers/settings.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { updateSettingsSchema } from "../validations/settings.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];

export const settingsRoutes = Router();

settingsRoutes.get("/", getStoreSettingsController);
settingsRoutes.patch("/", ...adminOnly, validate(updateSettingsSchema), updateStoreSettingsController);
settingsRoutes.post("/reset", ...adminOnly, resetStoreSettingsController);
