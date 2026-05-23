import { Router } from "express";
import {
  deleteSubscriberController,
  getSubscriberByIdController,
  listActiveSubscribersController,
  listSubscribersController,
  subscribeNewsletterController,
  unsubscribeNewsletterController,
  updateSubscriberController,
  updateSubscriberStatusController
} from "../controllers/newsletter.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  getSubscriberByIdSchema,
  listActiveSubscribersSchema,
  listSubscribersSchema,
  subscribeNewsletterSchema,
  unsubscribeNewsletterSchema,
  updateSubscriberSchema,
  updateSubscriberStatusSchema
} from "../validations/newsletter.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];

export const newsletterRoutes = Router();

newsletterRoutes.post("/subscribe", validate(subscribeNewsletterSchema), subscribeNewsletterController);
newsletterRoutes.patch("/unsubscribe", validate(unsubscribeNewsletterSchema), unsubscribeNewsletterController);
newsletterRoutes.get("/subscribers/active", ...adminOnly, validate(listActiveSubscribersSchema), listActiveSubscribersController);
newsletterRoutes.get("/subscribers", ...adminOnly, validate(listSubscribersSchema), listSubscribersController);
newsletterRoutes.get("/subscribers/:id", ...adminOnly, validate(getSubscriberByIdSchema), getSubscriberByIdController);
newsletterRoutes.patch("/subscribers/:id/status", ...adminOnly, validate(updateSubscriberStatusSchema), updateSubscriberStatusController);
newsletterRoutes.patch("/subscribers/:id", ...adminOnly, validate(updateSubscriberSchema), updateSubscriberController);
newsletterRoutes.delete("/subscribers/:id", ...adminOnly, validate(getSubscriberByIdSchema), deleteSubscriberController);
