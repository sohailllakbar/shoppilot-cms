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
import { authenticate } from "../middleware/auth.middleware.js";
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

export const contactRoutes = Router();

contactRoutes.post("/messages", validate(createContactMessageSchema), createContactMessageController);
contactRoutes.get("/messages", ...adminOnly, validate(listContactMessagesSchema), listContactMessagesController);
contactRoutes.patch("/messages/:id/read", ...adminOnly, validate(markContactMessageReadSchema), markContactMessageAsReadController);
contactRoutes.patch("/messages/:id/status", ...adminOnly, validate(updateContactMessageStatusSchema), updateContactMessageStatusController);
contactRoutes.patch("/messages/:id/priority", ...adminOnly, validate(updateContactMessagePrioritySchema), updateContactMessagePriorityController);
contactRoutes.patch("/messages/:id/assign", ...adminOnly, validate(assignContactMessageSchema), assignContactMessageController);
contactRoutes.get("/messages/:id", ...adminOnly, validate(getContactMessageByIdSchema), getContactMessageByIdController);
contactRoutes.patch("/messages/:id", ...adminOnly, validate(updateContactMessageSchema), updateContactMessageController);
contactRoutes.delete("/messages/:id", ...adminOnly, validate(getContactMessageByIdSchema), deleteContactMessageController);
