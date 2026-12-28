import { Router } from "express";
import { forgetBagContactController, listLeftBagsController, markBagWrittenController } from "../controllers/leftBag.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { leftBagIdSchema, listLeftBagsSchema, markBagWrittenSchema } from "../validations/leftBag.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];

export const leftBagRoutes = Router();

leftBagRoutes.get("/", ...adminOnly, requirePermission("customers", "view"), validate(listLeftBagsSchema), listLeftBagsController);
leftBagRoutes.post("/:id/written", ...adminOnly, requirePermission("customers", "manage"), validate(markBagWrittenSchema), markBagWrittenController);
leftBagRoutes.delete("/:id", ...adminOnly, requirePermission("customers", "manage"), validate(leftBagIdSchema), forgetBagContactController);
