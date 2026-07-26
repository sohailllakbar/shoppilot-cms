import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import type { UserRole } from "../models/user.model.js";

const tokenExpiresIn = "7d";

export type AuthTokenPayload = {
  userId: string;
  role: UserRole;
  storeId: string | null;
};

export const signAuthToken = (payload: AuthTokenPayload) => {
  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: tokenExpiresIn
  });
};

export const verifyAuthToken = (token: string) => {
  return jwt.verify(token, env.jwtSecret) as AuthTokenPayload;
};
