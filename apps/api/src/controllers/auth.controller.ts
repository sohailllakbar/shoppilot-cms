import type { RequestHandler } from "express";
import { env } from "../config/env.js";
import { UserModel } from "../models/user.model.js";
import { registerUser, loginUser } from "../services/auth.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";

export const registerController: RequestHandler = async (req, res, next) => {
  try {
    if (env.nodeEnv !== "development") {
      throw new ApiError(403, "Registration is only enabled in development");
    }

    const result = await registerUser(req.body);

    sendSuccess(res, 201, "User registered successfully", result);
  } catch (error) {
    next(error);
  }
};

export const loginController: RequestHandler = async (req, res, next) => {
  try {
    const result = await loginUser(req.body);

    sendSuccess(res, 200, "Login successful", result);
  } catch (error) {
    next(error);
  }
};

export const meController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.authUser) {
      throw new ApiError(401, "Authentication required");
    }

    const user = await UserModel.findById(req.authUser.userId);

    if (!user || !user.isActive) {
      throw new ApiError(401, "Authentication required");
    }

    sendSuccess(res, 200, "Authenticated user fetched successfully", {
      user: user.toSafeUser()
    });
  } catch (error) {
    next(error);
  }
};
