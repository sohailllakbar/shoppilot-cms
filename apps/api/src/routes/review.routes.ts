import { Router } from "express";
import {
  createReviewController,
  deleteReviewController,
  getReviewController,
  listPublicTestimonialsController,
  listProductReviewsController,
  listReviewsController,
  updateReviewController,
  updateReviewStatusController
} from "../controllers/review.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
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

export const reviewRoutes = Router();

reviewRoutes.post("/", validate(createReviewSchema), createReviewController);
reviewRoutes.get("/testimonials", validate(listPublicTestimonialsSchema), listPublicTestimonialsController);
reviewRoutes.get("/product/:productId", validate(listProductReviewsSchema), listProductReviewsController);
reviewRoutes.get("/", ...adminOnly, validate(listReviewsSchema), listReviewsController);
reviewRoutes.get("/:id", ...adminOnly, validate(getReviewByIdSchema), getReviewController);
reviewRoutes.patch("/:id", ...adminOnly, validate(updateReviewSchema), updateReviewController);
reviewRoutes.patch(
  "/:id/status",
  ...adminOnly,
  validate(updateReviewStatusSchema),
  updateReviewStatusController
);
reviewRoutes.delete("/:id", ...adminOnly, validate(getReviewByIdSchema), deleteReviewController);
