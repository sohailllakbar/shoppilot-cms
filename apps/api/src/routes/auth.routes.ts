import { Router } from "express";
import { changePasswordController, forgotPasswordController, loginController, meController, registerController, resetPasswordController } from "../controllers/auth.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { rateLimit } from "../middleware/security.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { changePasswordSchema, forgotPasswordSchema, loginSchema, registerSchema, resetPasswordSchema } from "../validators/auth.validation.js";

export const authRouter = Router();

// Shared by register and login. Behind a proxy, set TRUST_PROXY so visitors are counted separately.
const authLimiter = rateLimit({ limit: 20, windowMs: 15 * 60 * 1000, message: "Too many sign-in attempts. Please wait 15 minutes and try again." });

authRouter.post("/register", authLimiter, validate(registerSchema), registerController);
// The limit above counts one visitor. This one counts one account, so many computers together cannot
// keep guessing its password either. Far above what an owner who mistypes would ever reach.
const accountLimiter = rateLimit({ limit: 30, windowMs: 15 * 60 * 1000, keyOf: (req) => String(req.body.email), message: "Too many sign-in attempts for this account. Please wait 15 minutes and try again." });

authRouter.post("/login", authLimiter, validate(loginSchema), accountLimiter, loginController);
const forgotLimiter = rateLimit({ limit: 5, windowMs: 15 * 60 * 1000, message: "Too many reset requests. Please wait 15 minutes and try again." });
const resetLimiter = rateLimit({ limit: 10, windowMs: 15 * 60 * 1000, message: "Too many attempts. Please wait 15 minutes and try again." });

authRouter.post("/forgot-password", forgotLimiter, validate(forgotPasswordSchema), forgotPasswordController);
authRouter.post("/reset-password", resetLimiter, validate(resetPasswordSchema), resetPasswordController);
authRouter.get("/me", authenticate, meController);
// Counts the account, so that a computer left open cannot be used to guess its password.
const changeLimiter = rateLimit({ limit: 10, windowMs: 15 * 60 * 1000, keyOf: (req) => req.authUser!.userId, message: "Too many attempts. Please wait 15 minutes and try again." });

authRouter.patch("/password", authenticate, changeLimiter, validate(changePasswordSchema), changePasswordController);
