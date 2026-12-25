import { Router } from "express";
import { forgotPasswordController, loginController, meController, registerController, resetPasswordController } from "../controllers/auth.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { rateLimit } from "../middleware/security.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { forgotPasswordSchema, loginSchema, registerSchema, resetPasswordSchema } from "../validators/auth.validation.js";

export const authRouter = Router();

// Shared by register and login. Behind a proxy, set TRUST_PROXY so visitors are counted separately.
const authLimiter = rateLimit({ limit: 20, windowMs: 15 * 60 * 1000, message: "Too many sign-in attempts. Please wait 15 minutes and try again." });

authRouter.post("/register", authLimiter, validate(registerSchema), registerController);
authRouter.post("/login", authLimiter, validate(loginSchema), loginController);
const forgotLimiter = rateLimit({ limit: 5, windowMs: 15 * 60 * 1000, message: "Too many reset requests. Please wait 15 minutes and try again." });
const resetLimiter = rateLimit({ limit: 10, windowMs: 15 * 60 * 1000, message: "Too many attempts. Please wait 15 minutes and try again." });

authRouter.post("/forgot-password", forgotLimiter, validate(forgotPasswordSchema), forgotPasswordController);
authRouter.post("/reset-password", resetLimiter, validate(resetPasswordSchema), resetPasswordController);
authRouter.get("/me", authenticate, meController);
