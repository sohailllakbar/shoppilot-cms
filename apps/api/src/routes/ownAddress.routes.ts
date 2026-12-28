import { Router } from "express";
import { certificateController, checkOwnAddressController, getOwnAddressController, removeOwnAddressController, shopAtController, wishForAddressController } from "../controllers/ownAddress.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { rateLimit } from "../middleware/security.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { certificateSchema, shopAtSchema, wishAddressSchema } from "../validations/ownAddress.validation.js";

const canManage = [authenticate, authorizeRoles("super_admin", "store_admin"), requirePermission("settings", "manage")];
// Each look sends this server out into the internet.
const lookNow = rateLimit({ limit: 20, windowMs: 10 * 60 * 1000, message: "You looked many times. We also look by ourselves every few minutes." });

export const ownAddressRoutes = Router();

// Public: the web server of the stores asks which shop is at an address, and a certificate server whether it is one of ours.
ownAddressRoutes.get("/shop", validate(shopAtSchema), shopAtController);
ownAddressRoutes.get("/certificate", validate(certificateSchema), certificateController);

ownAddressRoutes.get("/", ...canManage, getOwnAddressController);
ownAddressRoutes.put("/", ...canManage, lookNow, validate(wishAddressSchema), wishForAddressController);
ownAddressRoutes.post("/check", ...canManage, lookNow, checkOwnAddressController);
ownAddressRoutes.delete("/", ...canManage, removeOwnAddressController);
