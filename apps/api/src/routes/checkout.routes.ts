import { Router } from "express";
import { checkoutController, checkoutSummaryController } from "../controllers/checkout.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { checkoutSchema, checkoutSummarySchema } from "../validations/checkout.validation.js";

export const checkoutRoutes = Router();

checkoutRoutes.use(authenticate);

checkoutRoutes.post("/summary", validate(checkoutSummarySchema), checkoutSummaryController);
checkoutRoutes.post("/", validate(checkoutSchema), checkoutController);
