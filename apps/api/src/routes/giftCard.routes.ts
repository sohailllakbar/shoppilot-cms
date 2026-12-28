import { Router } from "express";
import {
  changeGiftCardController,
  createGiftCardController,
  emailGiftCardController,
  getGiftCardController,
  listGiftCardsController,
  lookAtGiftCardController,
  updateGiftCardController
} from "../controllers/giftCard.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { rateLimit } from "../middleware/security.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { changeGiftCardSchema, createGiftCardSchema, giftCardByIdSchema, listGiftCardsSchema, lookAtGiftCardSchema, updateGiftCardSchema } from "../validations/giftCard.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];
const canView = [...adminOnly, requirePermission("marketing", "view")];
const canManage = [...adminOnly, requirePermission("marketing", "manage")];

export const giftCardRoutes = Router();

// For the shopper who has a card. Limited, although nobody can guess a code.
giftCardRoutes.post("/look", rateLimit({ limit: 30, windowMs: 10 * 60 * 1000 }), validate(lookAtGiftCardSchema), lookAtGiftCardController);
giftCardRoutes.get("/", ...canView, validate(listGiftCardsSchema), listGiftCardsController);
giftCardRoutes.post("/", ...canManage, validate(createGiftCardSchema), createGiftCardController);
giftCardRoutes.get("/:id", ...canView, validate(giftCardByIdSchema), getGiftCardController);
giftCardRoutes.patch("/:id", ...canManage, validate(updateGiftCardSchema), updateGiftCardController);
giftCardRoutes.post("/:id/change", ...canManage, validate(changeGiftCardSchema), changeGiftCardController);
giftCardRoutes.post("/:id/email", ...canManage, validate(giftCardByIdSchema), emailGiftCardController);
