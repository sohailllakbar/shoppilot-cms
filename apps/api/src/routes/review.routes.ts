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
import { openRatingController, rateProductController, sayNoToMessagesController } from "../controllers/dayMessage.controller.js";
import { authenticate, optionalAuthenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { rateLimit } from "../middleware/security.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { openRatingSchema, rateProductSchema } from "../validations/dayMessage.validation.js";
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
// The admin's preview only sends its sign-in, so the shop must be read from that. Without it, an owner would see another shop's reviews.
// The link in a message after a parcel: whoever has it can say how the things of that one order are.
const byLink = rateLimit({ limit: 60, windowMs: 10 * 60 * 1000 });
reviewRoutes.get("/of-order/:code", byLink, validate(openRatingSchema), openRatingController);
reviewRoutes.post("/of-order/:code", byLink, validate(rateProductSchema), rateProductController);
reviewRoutes.post("/of-order/:code/no-messages", byLink, validate(openRatingSchema), sayNoToMessagesController);

reviewRoutes.get("/testimonials", optionalAuthenticate, validate(listPublicTestimonialsSchema), listPublicTestimonialsController);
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
