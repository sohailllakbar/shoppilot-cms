import { Router } from "express";
import { chooseDesignController, goBackController, listDesignsController, readTryController, tryDesignController } from "../controllers/design.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { chooseDesignSchema, triedDesignSchema } from "../validations/design.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];
const canManage = [...adminOnly, requirePermission("websiteBuilder", "manage")];

export const designRoutes = Router();

designRoutes.get("/", ...adminOnly, requirePermission("websiteBuilder", "view"), listDesignsController);
designRoutes.post("/", ...canManage, validate(chooseDesignSchema), chooseDesignController);
designRoutes.post("/back", ...canManage, goBackController);
designRoutes.post("/try", ...canManage, validate(chooseDesignSchema), tryDesignController);
designRoutes.get("/try/:token", validate(triedDesignSchema), readTryController);
