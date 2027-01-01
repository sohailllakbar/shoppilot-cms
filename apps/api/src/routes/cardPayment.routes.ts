import express, { Router } from "express";
import {
  listPaymentCompaniesController,
  lookAtPaymentController,
  payOrderController,
  removeKeysController,
  saveKeysController,
  switchCompanyController,
  takeMessageController
} from "../controllers/cardPayment.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { rateLimit } from "../middleware/security.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { companySchema, saveKeysSchema, switchCompanySchema } from "../validations/cardPayment.validation.js";
import { trackOrderSchema } from "../validations/order.validation.js";

// These keys decide on whose account the money of the shop lands, so only the owner touches them.
const ownerOnly = [authenticate, authorizeRoles("super_admin", "store_admin"), requirePermission("billing", "manage")];

export const cardPaymentRoutes = Router();

cardPaymentRoutes.get("/companies", ...ownerOnly, listPaymentCompaniesController);
cardPaymentRoutes.put("/companies/:company", ...ownerOnly, rateLimit({ limit: 20, windowMs: 10 * 60 * 1000 }), validate(saveKeysSchema), saveKeysController);
cardPaymentRoutes.patch("/companies/:company", ...ownerOnly, validate(switchCompanySchema), switchCompanyController);
cardPaymentRoutes.delete("/companies/:company", ...ownerOnly, validate(companySchema), removeKeysController);

// The order number and the phone, as on the page of the order.
cardPaymentRoutes.post("/pay", rateLimit({ limit: 15, windowMs: 10 * 60 * 1000 }), validate(trackOrderSchema), payOrderController);
cardPaymentRoutes.post("/look", rateLimit({ limit: 30, windowMs: 10 * 60 * 1000 }), validate(trackOrderSchema), lookAtPaymentController);

/** Apart from the others, because it needs the message letter by letter. See app.ts. */
export const cardMessageRoutes = Router();

// A busy company sends many, so this only stops a flood. What is refused here comes again later.
cardMessageRoutes.post("/:company/:storeId", rateLimit({ limit: 600, windowMs: 60 * 1000 }), express.raw({ type: () => true, limit: "256kb" }), takeMessageController);
