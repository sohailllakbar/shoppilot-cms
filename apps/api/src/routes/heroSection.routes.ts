import { Router } from "express";
import { getHeroSectionController, getPublicHeroSectionController, updateHeroSectionController } from "../controllers/heroSection.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { heroSectionParamsSchema, updateHeroSectionSchema } from "../validations/heroSection.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];
const canView = [...adminOnly, requirePermission("websiteBuilder", "view")];
const canManage = [...adminOnly, requirePermission("websiteBuilder", "manage")];

export const heroSectionRoutes = Router();

heroSectionRoutes.get("/public/pages/:pageKey/sections/hero", validate(heroSectionParamsSchema), getPublicHeroSectionController);
heroSectionRoutes.get("/pages/:pageKey/sections/hero", ...canView, validate(heroSectionParamsSchema), getHeroSectionController);
heroSectionRoutes.patch("/pages/:pageKey/sections/hero", ...canManage, validate(updateHeroSectionSchema), updateHeroSectionController);
