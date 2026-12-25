import { Router } from "express";
import {
  assignContactMessageController,
  createContactMessageController,
  deleteContactMessageController,
  getContactMessageByIdController,
  listContactMessagesController,
  markContactMessageAsReadController,
  updateContactMessageController,
  updateContactMessagePriorityController,
  updateContactMessageStatusController
} from "../controllers/contact.controller.js";
import { rateLimit } from "../middleware/security.middleware.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  assignContactMessageSchema,
  createContactMessageSchema,
  getContactMessageByIdSchema,
  listContactMessagesSchema,
  markContactMessageReadSchema,
  updateContactMessagePrioritySchema,
  updateContactMessageSchema,
  updateContactMessageStatusSchema
} from "../validations/contact.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];
// Staff answer these messages, so they can read them too, without the full customer list.
const canView = [...adminOnly, requirePermission("customerContact", "view")];
// "Responding" actions (marking read, status, priority, assignment) are the
// narrower customerContact grant Staff also gets — separate from deleting a
// message outright, which stays a fuller "customers manage" action.
const canRespond = [...adminOnly, requirePermission("customerContact", "manage")];
const canManage = [...adminOnly, requirePermission("customers", "manage")];

export const contactRoutes = Router();

contactRoutes.post("/messages", rateLimit({ limit: 8, windowMs: 10 * 60 * 1000 }), validate(createContactMessageSchema), createContactMessageController);
contactRoutes.get("/messages", ...canView, validate(listContactMessagesSchema), listContactMessagesController);
contactRoutes.patch("/messages/:id/read", ...canRespond, validate(markContactMessageReadSchema), markContactMessageAsReadController);
contactRoutes.patch("/messages/:id/status", ...canRespond, validate(updateContactMessageStatusSchema), updateContactMessageStatusController);
contactRoutes.patch("/messages/:id/priority", ...canRespond, validate(updateContactMessagePrioritySchema), updateContactMessagePriorityController);
contactRoutes.patch("/messages/:id/assign", ...canRespond, validate(assignContactMessageSchema), assignContactMessageController);
contactRoutes.get("/messages/:id", ...canView, validate(getContactMessageByIdSchema), getContactMessageByIdController);
contactRoutes.patch("/messages/:id", ...canRespond, validate(updateContactMessageSchema), updateContactMessageController);
contactRoutes.delete("/messages/:id", ...canManage, validate(getContactMessageByIdSchema), deleteContactMessageController);
