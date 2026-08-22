import { Router } from "express";
import {
  dismissOnboardingController,
  getPlanUsageController,
  getStoreSettingsController,
  resetStoreSettingsController,
  updateStoreSettingsController
} from "../controllers/settings.controller.js";
import { authenticate, optionalAuthenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { updateSettingsSchema } from "../validations/settings.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];
const canManageSettings = [...adminOnly, requirePermission("settings", "manage")];
// Billing/plan visibility is Owner-only per the spec — Manager gets
// non-billing settings but not this.
const canViewBilling = [...adminOnly, requirePermission("billing", "view")];

export const settingsRoutes = Router();

// optionalAuthenticate: shared by anonymous storefront traffic (x-store-slug)
// and the admin app's own settings page (bearer token only) — see
// auth.middleware.ts.
settingsRoutes.get("/", optionalAuthenticate, getStoreSettingsController);
settingsRoutes.patch("/", ...canManageSettings, validate(updateSettingsSchema), updateStoreSettingsController);
settingsRoutes.post("/reset", ...canManageSettings, resetStoreSettingsController);
// Plan/usage data is never public — always the mandatory `authenticate`,
// never optionalAuthenticate.
settingsRoutes.get("/plan-usage", ...canViewBilling, getPlanUsageController);
settingsRoutes.post("/onboarding/dismiss", ...canManageSettings, dismissOnboardingController);
