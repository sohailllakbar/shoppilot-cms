import { Router } from "express";
import { createOfferController, deleteOfferController, getLiveSetsController, listOffersController, updateOfferController } from "../controllers/offer.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { createOfferSchema, offerIdSchema, updateOfferSchema } from "../validations/offer.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];
const canView = [...adminOnly, requirePermission("marketing", "view")];
const canManage = [...adminOnly, requirePermission("marketing", "manage")];

export const offerRoutes = Router();

offerRoutes.get("/sets", getLiveSetsController);
offerRoutes.get("/", ...canView, listOffersController);
offerRoutes.post("/", ...canManage, validate(createOfferSchema), createOfferController);
offerRoutes.patch("/:id", ...canManage, validate(updateOfferSchema), updateOfferController);
offerRoutes.delete("/:id", ...canManage, validate(offerIdSchema), deleteOfferController);
