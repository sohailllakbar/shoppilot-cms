import { Router } from "express";
import { checkoutController, checkoutSummaryController } from "../controllers/checkout.controller.js";
import { rateLimit } from "../middleware/security.middleware.js";
import { identifyShopper } from "../middleware/shopper.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { checkoutSchema, checkoutSummarySchema } from "../validations/checkout.validation.js";

export const checkoutRoutes = Router();

checkoutRoutes.use(identifyShopper);

checkoutRoutes.post("/summary", validate(checkoutSummarySchema), checkoutSummaryController);
// Orders no longer need an account, so slow down anybody sending many made-up ones.
checkoutRoutes.post("/", rateLimit({ limit: 20, windowMs: 10 * 60 * 1000 }), validate(checkoutSchema), checkoutController);
