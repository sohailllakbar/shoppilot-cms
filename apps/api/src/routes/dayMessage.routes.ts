import { Router } from "express";
import { customerSaidNoController, listDayMessagesController, markDayMessageController } from "../controllers/dayMessage.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { dayMessageOrderSchema, listDayMessagesSchema, markDayMessageSchema } from "../validations/dayMessage.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];

/** Messages of the day. The id is the order that a message is about. */
export const dayMessageRoutes = Router();

dayMessageRoutes.get("/", ...adminOnly, requirePermission("customers", "view"), validate(listDayMessagesSchema), listDayMessagesController);
dayMessageRoutes.post("/:id/written", ...adminOnly, requirePermission("customers", "manage"), validate(markDayMessageSchema), markDayMessageController);
dayMessageRoutes.post("/:id/no-messages", ...adminOnly, requirePermission("customers", "manage"), validate(dayMessageOrderSchema), customerSaidNoController);
