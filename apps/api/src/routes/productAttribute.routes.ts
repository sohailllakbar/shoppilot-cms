import { Router } from "express";
import {
  createAttributeDefinitionController,
  createAttributeGroupController,
  disableAttributeDefinitionController,
  disableAttributeGroupController,
  listAttributeDefinitionsController,
  listAttributeGroupsController,
  updateAttributeDefinitionController,
  updateAttributeGroupController
} from "../controllers/productAttribute.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  attributeIdSchema,
  createAttributeDefinitionSchema,
  createAttributeGroupSchema,
  listAttributeDefinitionsSchema,
  listAttributeGroupsSchema,
  updateAttributeDefinitionSchema,
  updateAttributeGroupSchema
} from "../validations/productAttribute.validation.js";

export const productAttributeRoutes = Router();

productAttributeRoutes.use(authenticate, authorizeRoles("super_admin", "store_admin"));

productAttributeRoutes.get("/groups", validate(listAttributeGroupsSchema), listAttributeGroupsController);
productAttributeRoutes.post("/groups", validate(createAttributeGroupSchema), createAttributeGroupController);
productAttributeRoutes.patch("/groups/:id", validate(updateAttributeGroupSchema), updateAttributeGroupController);
productAttributeRoutes.delete("/groups/:id", validate(attributeIdSchema), disableAttributeGroupController);

productAttributeRoutes.get("/definitions", validate(listAttributeDefinitionsSchema), listAttributeDefinitionsController);
productAttributeRoutes.post("/definitions", validate(createAttributeDefinitionSchema), createAttributeDefinitionController);
productAttributeRoutes.patch("/definitions/:id", validate(updateAttributeDefinitionSchema), updateAttributeDefinitionController);
productAttributeRoutes.delete("/definitions/:id", validate(attributeIdSchema), disableAttributeDefinitionController);
