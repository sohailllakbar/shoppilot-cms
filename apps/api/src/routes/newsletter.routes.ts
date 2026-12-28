import { Router } from "express";
import {
  addSubscriberController,
  deleteSubscriberController,
  getSubscriberByIdController,
  listActiveSubscribersController,
  listSubscribersController,
  subscribeNewsletterController,
  unsubscribeNewsletterController,
  updateSubscriberController,
  updateSubscriberStatusController
} from "../controllers/newsletter.controller.js";
import { rateLimit } from "../middleware/security.middleware.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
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
const canView = [...adminOnly, requirePermission("marketing", "view")];
const canManage = [...adminOnly, requirePermission("marketing", "manage")];

export const newsletterRoutes = Router();

newsletterRoutes.post("/subscribe", rateLimit({ limit: 10, windowMs: 10 * 60 * 1000 }), validate(subscribeNewsletterSchema), subscribeNewsletterController);
newsletterRoutes.patch("/unsubscribe", rateLimit({ limit: 10, windowMs: 10 * 60 * 1000 }), validate(unsubscribeNewsletterSchema), unsubscribeNewsletterController);
newsletterRoutes.get("/subscribers/active", ...canView, validate(listActiveSubscribersSchema), listActiveSubscribersController);
newsletterRoutes.post("/subscribers", ...canManage, validate(subscribeNewsletterSchema), addSubscriberController);
newsletterRoutes.get("/subscribers", ...canView, validate(listSubscribersSchema), listSubscribersController);
newsletterRoutes.get("/subscribers/:id", ...canView, validate(getSubscriberByIdSchema), getSubscriberByIdController);
newsletterRoutes.patch("/subscribers/:id/status", ...canManage, validate(updateSubscriberStatusSchema), updateSubscriberStatusController);
newsletterRoutes.patch("/subscribers/:id", ...canManage, validate(updateSubscriberSchema), updateSubscriberController);
newsletterRoutes.delete("/subscribers/:id", ...canManage, validate(getSubscriberByIdSchema), deleteSubscriberController);
