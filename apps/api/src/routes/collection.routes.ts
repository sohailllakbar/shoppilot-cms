import { Router } from "express";
import {
  createCollectionController,
  deleteCollectionController,
  getCollectionBySlugController,
  getCollectionController,
  listCollectionsController,
  updateCollectionController
} from "../controllers/collection.controller.js";
import { authenticate, optionalAuthenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  createCollectionSchema,
  getCollectionByIdSchema,
  getCollectionBySlugSchema,
  listCollectionsSchema,
  updateCollectionSchema
} from "../validators/collection.validation.js";
import { liveContentOnly, staffOnly } from "../middleware/public-read.middleware.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];
const canManage = [...adminOnly, requirePermission("products", "manage")];

export const collectionRoutes = Router();

// optionalAuthenticate: shared by anonymous storefront traffic (x-store-slug)
// and the admin app's own collection pages (bearer token only) — see
// auth.middleware.ts.
collectionRoutes.get("/", optionalAuthenticate, validate(listCollectionsSchema), liveContentOnly({ isActive: true }), listCollectionsController);
collectionRoutes.get("/slug/:slug", validate(getCollectionBySlugSchema), getCollectionBySlugController);
collectionRoutes.get("/:id", optionalAuthenticate, staffOnly, validate(getCollectionByIdSchema), getCollectionController);
collectionRoutes.post("/", ...canManage, validate(createCollectionSchema), createCollectionController);
collectionRoutes.patch("/:id", ...canManage, validate(updateCollectionSchema), updateCollectionController);
collectionRoutes.delete("/:id", ...canManage, validate(getCollectionByIdSchema), deleteCollectionController);
