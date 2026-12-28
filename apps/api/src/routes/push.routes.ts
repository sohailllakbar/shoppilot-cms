import { Router } from "express";
import {
  changePushDeviceController,
  forgetPushDeviceController,
  listPushDevicesController,
  removePushDeviceController,
  savePushDeviceController,
  tryPushDeviceController
} from "../controllers/push.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { changePushDeviceSchema, forgetPushDeviceSchema, pushDeviceIdSchema, savePushDeviceSchema } from "../validations/push.validation.js";

/** News on the phone. Everybody of the team decides for their own devices, and sees only those. */
const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];

export const pushRoutes = Router();

pushRoutes.get("/devices", ...adminOnly, listPushDevicesController);
pushRoutes.post("/devices", ...adminOnly, validate(savePushDeviceSchema), savePushDeviceController);
pushRoutes.post("/devices/forget", ...adminOnly, validate(forgetPushDeviceSchema), forgetPushDeviceController);
pushRoutes.patch("/devices/:id", ...adminOnly, validate(changePushDeviceSchema), changePushDeviceController);
pushRoutes.delete("/devices/:id", ...adminOnly, validate(pushDeviceIdSchema), removePushDeviceController);
pushRoutes.post("/devices/:id/try", ...adminOnly, validate(pushDeviceIdSchema), tryPushDeviceController);
