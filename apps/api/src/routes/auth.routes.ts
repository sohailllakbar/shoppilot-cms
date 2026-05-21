import { Router } from "express";
import { loginController, meController, registerController } from "../controllers/auth.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { loginSchema, registerSchema } from "../validators/auth.validation.js";

export const authRouter = Router();

// Development-only bootstrap route. Disable outside NODE_ENV=development in the controller.
authRouter.post("/register", validate(registerSchema), registerController);
authRouter.post("/login", validate(loginSchema), loginController);
authRouter.get("/me", authenticate, meController);
