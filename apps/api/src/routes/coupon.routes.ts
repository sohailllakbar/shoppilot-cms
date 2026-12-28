import { Router } from "express";
import {
  createCouponController,
  deleteCouponController,
  getCouponController,
  listCouponsController,
  updateCouponController,
  validateCouponController
} from "../controllers/coupon.controller.js";
import { authenticate, optionalAuthenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { rateLimit } from "../middleware/security.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  createCouponSchema,
  getCouponByIdSchema,
  listCouponsSchema,
  updateCouponSchema,
  validateCouponSchema
} from "../validations/coupon.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];
const canView = [...adminOnly, requirePermission("marketing", "view")];
const canManage = [...adminOnly, requirePermission("marketing", "manage")];

export const couponRoutes = Router();

// Limited so coupon codes cannot be guessed one after another.
// Shoppers name their store, the owner who tries a code in the admin only signs in.
couponRoutes.post("/validate", rateLimit({ limit: 30, windowMs: 10 * 60 * 1000 }), optionalAuthenticate, validate(validateCouponSchema), validateCouponController);
couponRoutes.get("/", ...canView, validate(listCouponsSchema), listCouponsController);
couponRoutes.get("/:id", ...canView, validate(getCouponByIdSchema), getCouponController);
couponRoutes.post("/", ...canManage, validate(createCouponSchema), createCouponController);
couponRoutes.patch("/:id", ...canManage, validate(updateCouponSchema), updateCouponController);
couponRoutes.delete("/:id", ...canManage, validate(getCouponByIdSchema), deleteCouponController);
