import { Router } from "express";
import { changePasswordController, finishLoginController, forgotPasswordController, loginController, meController, registerController, resetPasswordController } from "../controllers/auth.controller.js";
import {
  confirmSecondStepController,
  endOtherSessionsController,
  endSessionController,
  logoutController,
  readSafetyController,
  renewSpareCodesController,
  startSecondStepController,
  stopSecondStepController
} from "../controllers/signIn.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { rateLimit } from "../middleware/security.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  changePasswordSchema,
  confirmSecondStepSchema,
  forgotPasswordSchema,
  loginCodeSchema,
  loginSchema,
  passwordAndCodeSchema,
  registerSchema,
  resetPasswordSchema,
  sessionIdSchema,
  startSecondStepSchema
} from "../validators/auth.validation.js";

export const authRouter = Router();

// Shared by register and login. Behind a proxy, set TRUST_PROXY so visitors are counted separately.
const authLimiter = rateLimit({ limit: 20, windowMs: 15 * 60 * 1000, message: "Too many sign-in attempts. Please wait 15 minutes and try again." });

authRouter.post("/register", authLimiter, validate(registerSchema), registerController);
// The limit above counts one visitor. This one counts one account, so many computers together cannot
// keep guessing its password either. Far above what an owner who mistypes would ever reach.
const accountLimiter = rateLimit({ limit: 30, windowMs: 15 * 60 * 1000, keyOf: (req) => String(req.body.email), message: "Too many sign-in attempts for this account. Please wait 15 minutes and try again." });

authRouter.post("/login", authLimiter, validate(loginSchema), accountLimiter, loginController);
// Wrong codes are also counted in the record of the person: see secondStep.service.ts.
authRouter.post("/login/code", authLimiter, validate(loginCodeSchema), finishLoginController);
const forgotLimiter = rateLimit({ limit: 5, windowMs: 15 * 60 * 1000, message: "Too many reset requests. Please wait 15 minutes and try again." });
const resetLimiter = rateLimit({ limit: 10, windowMs: 15 * 60 * 1000, message: "Too many attempts. Please wait 15 minutes and try again." });

authRouter.post("/forgot-password", forgotLimiter, validate(forgotPasswordSchema), forgotPasswordController);
authRouter.post("/reset-password", resetLimiter, validate(resetPasswordSchema), resetPasswordController);
authRouter.get("/me", authenticate, meController);
// Counts the account, so that a computer left open cannot be used to guess its password.
const changeLimiter = rateLimit({ limit: 10, windowMs: 15 * 60 * 1000, keyOf: (req) => req.authUser!.userId, message: "Too many attempts. Please wait 15 minutes and try again." });

authRouter.patch("/password", authenticate, changeLimiter, validate(changePasswordSchema), changePasswordController);

const staff = [authenticate, authorizeRoles("platform_admin", "super_admin", "store_admin")];
authRouter.post("/logout", ...staff, logoutController);
authRouter.get("/safety", ...staff, readSafetyController);
authRouter.post("/sessions/end-others", ...staff, endOtherSessionsController);
authRouter.delete("/sessions/:id", ...staff, validate(sessionIdSchema), endSessionController);
authRouter.post("/second-step/start", ...staff, changeLimiter, validate(startSecondStepSchema), startSecondStepController);
authRouter.post("/second-step/confirm", ...staff, changeLimiter, validate(confirmSecondStepSchema), confirmSecondStepController);
authRouter.post("/second-step/off", ...staff, changeLimiter, validate(passwordAndCodeSchema), stopSecondStepController);
authRouter.post("/second-step/spare-codes", ...staff, changeLimiter, validate(passwordAndCodeSchema), renewSpareCodesController);
