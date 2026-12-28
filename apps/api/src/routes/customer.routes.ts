import { Router } from "express";
import { getCustomerByEmailController, getCustomerMeController, listCustomersController, updateCustomerController } from "../controllers/customer.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { customerEmailSchema, customerMeSchema, listCustomersSchema, updateCustomerSchema } from "../validations/customer.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];
const canView = [...adminOnly, requirePermission("customers", "view")];
const canManage = [...adminOnly, requirePermission("customers", "manage")];

export const customerRoutes = Router();

customerRoutes.get("/me", authenticate, authorizeRoles("customer"), validate(customerMeSchema), getCustomerMeController);
customerRoutes.get("/", ...canView, validate(listCustomersSchema), listCustomersController);
customerRoutes.get("/email/:email", ...canView, validate(customerEmailSchema), getCustomerByEmailController);
customerRoutes.patch("/email/:email", ...canManage, validate(updateCustomerSchema), updateCustomerController);
