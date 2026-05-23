import { Router } from "express";
import {
  createCouponController,
  deleteCouponController,
  getCouponController,
  listCouponsController,
  updateCouponController,
  validateCouponController
} from "../controllers/coupon.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  createCouponSchema,
  getCouponByIdSchema,
  listCouponsSchema,
  updateCouponSchema,
  validateCouponSchema
} from "../validations/coupon.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];

export const couponRoutes = Router();

couponRoutes.post("/validate", validate(validateCouponSchema), validateCouponController);
couponRoutes.get("/", ...adminOnly, validate(listCouponsSchema), listCouponsController);
couponRoutes.get("/:id", ...adminOnly, validate(getCouponByIdSchema), getCouponController);
couponRoutes.post("/", ...adminOnly, validate(createCouponSchema), createCouponController);
couponRoutes.patch("/:id", ...adminOnly, validate(updateCouponSchema), updateCouponController);
couponRoutes.delete("/:id", ...adminOnly, validate(getCouponByIdSchema), deleteCouponController);
