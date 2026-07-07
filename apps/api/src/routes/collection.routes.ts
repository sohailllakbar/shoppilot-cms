import { Router } from "express";
import {
  createCollectionController,
  deleteCollectionController,
  getCollectionBySlugController,
  getCollectionController,
  listCollectionsController,
  updateCollectionController
} from "../controllers/collection.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  createCollectionSchema,
  getCollectionByIdSchema,
  getCollectionBySlugSchema,
  listCollectionsSchema,
  updateCollectionSchema
} from "../validators/collection.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];

export const collectionRoutes = Router();

collectionRoutes.get("/", validate(listCollectionsSchema), listCollectionsController);
collectionRoutes.get("/slug/:slug", validate(getCollectionBySlugSchema), getCollectionBySlugController);
collectionRoutes.get("/:id", validate(getCollectionByIdSchema), getCollectionController);
collectionRoutes.post("/", ...adminOnly, validate(createCollectionSchema), createCollectionController);
collectionRoutes.patch("/:id", ...adminOnly, validate(updateCollectionSchema), updateCollectionController);
collectionRoutes.delete("/:id", ...adminOnly, validate(getCollectionByIdSchema), deleteCollectionController);
