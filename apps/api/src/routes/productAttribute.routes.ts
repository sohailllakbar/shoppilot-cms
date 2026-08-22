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
import { requirePermission } from "../middleware/permission.middleware.js";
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

const canView = requirePermission("products", "view");
const canManage = requirePermission("products", "manage");

productAttributeRoutes.get("/groups", canView, validate(listAttributeGroupsSchema), listAttributeGroupsController);
productAttributeRoutes.post("/groups", canManage, validate(createAttributeGroupSchema), createAttributeGroupController);
productAttributeRoutes.patch("/groups/:id", canManage, validate(updateAttributeGroupSchema), updateAttributeGroupController);
productAttributeRoutes.delete("/groups/:id", canManage, validate(attributeIdSchema), disableAttributeGroupController);

productAttributeRoutes.get("/definitions", canView, validate(listAttributeDefinitionsSchema), listAttributeDefinitionsController);
productAttributeRoutes.post("/definitions", canManage, validate(createAttributeDefinitionSchema), createAttributeDefinitionController);
productAttributeRoutes.patch("/definitions/:id", canManage, validate(updateAttributeDefinitionSchema), updateAttributeDefinitionController);
productAttributeRoutes.delete("/definitions/:id", canManage, validate(attributeIdSchema), disableAttributeDefinitionController);
