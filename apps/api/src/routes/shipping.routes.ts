import { Router } from "express";
import {
  calculateShippingFeeController,
  checkDeliveryAvailabilityController,
  createShippingZoneController,
  deleteShippingZoneController,
  getShippingZoneByCityController,
  getShippingZoneByIdController,
  listActiveShippingZonesController,
  listShippingZonesController,
  updateShippingZoneController,
  updateShippingZoneStatusController
} from "../controllers/shipping.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  activeShippingZonesSchema,
  calculateShippingSchema,
  checkAvailabilitySchema,
  createShippingZoneSchema,
  getShippingZoneByCitySchema,
  getShippingZoneByIdSchema,
  listShippingZonesSchema,
  updateShippingZoneSchema,
  updateShippingZoneStatusSchema
} from "../validations/shipping.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];

export const shippingRoutes = Router();

shippingRoutes.get("/zones/active", validate(activeShippingZonesSchema), listActiveShippingZonesController);
shippingRoutes.post("/check-availability", validate(checkAvailabilitySchema), checkDeliveryAvailabilityController);
shippingRoutes.post("/calculate", validate(calculateShippingSchema), calculateShippingFeeController);
shippingRoutes.get("/city/:city", validate(getShippingZoneByCitySchema), getShippingZoneByCityController);
shippingRoutes.post("/zones", ...adminOnly, validate(createShippingZoneSchema), createShippingZoneController);
shippingRoutes.get("/zones", ...adminOnly, validate(listShippingZonesSchema), listShippingZonesController);
shippingRoutes.patch("/zones/:id/status", ...adminOnly, validate(updateShippingZoneStatusSchema), updateShippingZoneStatusController);
shippingRoutes.get("/zones/:id", ...adminOnly, validate(getShippingZoneByIdSchema), getShippingZoneByIdController);
shippingRoutes.patch("/zones/:id", ...adminOnly, validate(updateShippingZoneSchema), updateShippingZoneController);
shippingRoutes.delete("/zones/:id", ...adminOnly, validate(getShippingZoneByIdSchema), deleteShippingZoneController);
