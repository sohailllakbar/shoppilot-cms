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
  quoteShippingController,
  updateShippingZoneController,
  updateShippingZoneStatusController
} from "../controllers/shipping.controller.js";
import { authenticate, optionalAuthenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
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
  quoteShippingSchema,
  updateShippingZoneSchema,
  updateShippingZoneStatusSchema
} from "../validations/shipping.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];
const canView = [...adminOnly, requirePermission("settings", "view")];
const canManage = [...adminOnly, requirePermission("settings", "manage")];

export const shippingRoutes = Router();

// Shoppers name their store with x-store-slug. The admin preview only sends its sign-in.
shippingRoutes.get("/zones/active", optionalAuthenticate, validate(activeShippingZonesSchema), listActiveShippingZonesController);
shippingRoutes.post("/check-availability", validate(checkAvailabilitySchema), checkDeliveryAvailabilityController);
shippingRoutes.post("/calculate", validate(calculateShippingSchema), calculateShippingFeeController);
shippingRoutes.get("/city/:city", validate(getShippingZoneByCitySchema), getShippingZoneByCityController);
shippingRoutes.post("/quote", ...canView, validate(quoteShippingSchema), quoteShippingController);
shippingRoutes.post("/zones", ...canManage, validate(createShippingZoneSchema), createShippingZoneController);
shippingRoutes.get("/zones", ...canView, validate(listShippingZonesSchema), listShippingZonesController);
shippingRoutes.patch("/zones/:id/status", ...canManage, validate(updateShippingZoneStatusSchema), updateShippingZoneStatusController);
shippingRoutes.get("/zones/:id", ...canView, validate(getShippingZoneByIdSchema), getShippingZoneByIdController);
shippingRoutes.patch("/zones/:id", ...canManage, validate(updateShippingZoneSchema), updateShippingZoneController);
shippingRoutes.delete("/zones/:id", ...canManage, validate(getShippingZoneByIdSchema), deleteShippingZoneController);
