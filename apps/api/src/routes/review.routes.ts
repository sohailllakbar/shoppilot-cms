import { Router } from "express";
import {
  createReviewController,
  createStaffReviewController,
  deleteReviewController,
  getReviewController,
  listPublicTestimonialsController,
  listProductReviewsController,
  listReviewsController,
  updateReviewController,
  updateReviewStatusController
} from "../controllers/review.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { rateLimit } from "../middleware/security.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  createReviewSchema,
  getReviewByIdSchema,
  listProductReviewsSchema,
  listPublicTestimonialsSchema,
  listReviewsSchema,
  updateReviewSchema,
  updateReviewStatusSchema
} from "../validations/review.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];
const canView = [...adminOnly, requirePermission("marketing", "view")];
const canManage = [...adminOnly, requirePermission("marketing", "manage")];

export const reviewRoutes = Router();

reviewRoutes.post("/", rateLimit({ limit: 10, windowMs: 10 * 60 * 1000 }), validate(createReviewSchema), createReviewController);
// Signed in, so the review goes to the store of the staff member. The public address above only knows the store of the website.
reviewRoutes.post("/staff", ...canManage, validate(createReviewSchema), createStaffReviewController);
reviewRoutes.get("/testimonials", validate(listPublicTestimonialsSchema), listPublicTestimonialsController);
reviewRoutes.get("/product/:productId", validate(listProductReviewsSchema), listProductReviewsController);
reviewRoutes.get("/", ...canView, validate(listReviewsSchema), listReviewsController);
reviewRoutes.get("/:id", ...canView, validate(getReviewByIdSchema), getReviewController);
reviewRoutes.patch("/:id", ...canManage, validate(updateReviewSchema), updateReviewController);
reviewRoutes.patch(
  "/:id/status",
  ...canManage,
  validate(updateReviewStatusSchema),
  updateReviewStatusController
);
reviewRoutes.delete("/:id", ...canManage, validate(getReviewByIdSchema), deleteReviewController);
