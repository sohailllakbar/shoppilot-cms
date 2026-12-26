import { Router } from "express";
import { addTeamMemberController, giveNewPasswordController, listTeamController, updateTeamMemberController } from "../controllers/team.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { addTeamMemberSchema, teamMemberIdSchema, updateTeamMemberSchema } from "../validations/team.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];
const canManage = [...adminOnly, requirePermission("staff", "manage")];

export const teamRoutes = Router();

teamRoutes.get("/", ...adminOnly, requirePermission("staff", "view"), listTeamController);
teamRoutes.post("/", ...canManage, validate(addTeamMemberSchema), addTeamMemberController);
teamRoutes.patch("/:id", ...canManage, validate(updateTeamMemberSchema), updateTeamMemberController);
teamRoutes.post("/:id/new-password", ...canManage, validate(teamMemberIdSchema), giveNewPasswordController);
