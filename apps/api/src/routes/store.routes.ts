import { Router } from "express";
import {
  createStoreAdminController,
  createStoreController,
  getStoreBySlugController,
  listStoresController
} from "../controllers/store.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  createStoreAdminSchema,
  createStoreSchema,
  getStoreBySlugSchema,
  listStoresSchema
} from "../validators/store.validation.js";

export const storeRoutes = Router();

storeRoutes.use(authenticate, authorizeRoles("platform_admin"));

storeRoutes.post("/", validate(createStoreSchema), createStoreController);
storeRoutes.get("/", validate(listStoresSchema), listStoresController);
storeRoutes.post("/:id/admins", validate(createStoreAdminSchema), createStoreAdminController);
storeRoutes.get("/:slug", validate(getStoreBySlugSchema), getStoreBySlugController);
