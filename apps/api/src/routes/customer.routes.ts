import { Router } from "express";
import { addAddressController, changeAddressController, getCustomerByEmailController, getCustomerMeController, listAddressesController, listCustomersController, removeAddressController, updateCustomerController } from "../controllers/customer.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { addAddressSchema, changeAddressSchema, customerEmailSchema, customerMeSchema, listAddressesSchema, listCustomersSchema, removeAddressSchema, updateCustomerSchema } from "../validations/customer.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];
const canView = [...adminOnly, requirePermission("customers", "view")];
const canManage = [...adminOnly, requirePermission("customers", "manage")];

export const customerRoutes = Router();

customerRoutes.get("/me", authenticate, authorizeRoles("customer"), validate(customerMeSchema), getCustomerMeController);
customerRoutes.get("/me/addresses", authenticate, authorizeRoles("customer"), validate(listAddressesSchema), listAddressesController);
customerRoutes.post("/me/addresses", authenticate, authorizeRoles("customer"), validate(addAddressSchema), addAddressController);
customerRoutes.put("/me/addresses/:id", authenticate, authorizeRoles("customer"), validate(changeAddressSchema), changeAddressController);
customerRoutes.delete("/me/addresses/:id", authenticate, authorizeRoles("customer"), validate(removeAddressSchema), removeAddressController);
customerRoutes.get("/", ...canView, validate(listCustomersSchema), listCustomersController);
customerRoutes.get("/email/:email", ...canView, validate(customerEmailSchema), getCustomerByEmailController);
customerRoutes.patch("/email/:email", ...canManage, validate(updateCustomerSchema), updateCustomerController);
