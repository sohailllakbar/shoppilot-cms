import type { RequestHandler } from "express";
import { env } from "../config/env.js";
import { UserModel } from "../models/user.model.js";
import { registerUser, loginUser } from "../services/auth.service.js";
import { ApiError } from "../utils/api-error.js";

export const registerController: RequestHandler = async (req, res, next) => {
  try {
    if (env.nodeEnv !== "development") {
      throw new ApiError(403, "Registration is only enabled in development");
    }

    const result = await registerUser(req.body);

    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};

export const loginController: RequestHandler = async (req, res, next) => {
  try {
    const result = await loginUser(req.body);

    res.status(200).json(result);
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

    res.status(200).json({
      user: user.toSafeUser()
    });
  } catch (error) {
    next(error);
  }
};
