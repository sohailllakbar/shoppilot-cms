import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../config/env.js";
import type { UserRole } from "../models/user.model.js";

const tokenExpiresIn: SignOptions["expiresIn"] = "7d";

export type AuthTokenPayload = {
  userId: string;
  role: UserRole;
  storeId: string | null;
  // Present only on a token minted by the platform console's "impersonate"
  // action (see store.service.ts's impersonateStore). Purely informational —
  // it doesn't change how the token authenticates or what it's scoped to,
  // it just lets /api/auth/me tell the admin UI "you're looking at this
  // store as someone else right now" so it can show a banner.
  impersonatedBy?: { userId: string; email: string } | null;
  // Issue time in seconds, added by jsonwebtoken itself.
  iat?: number;
};

export const signAuthToken = (payload: AuthTokenPayload, options?: { expiresIn?: SignOptions["expiresIn"] }) => {
  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: options?.expiresIn ?? tokenExpiresIn
  });
};

export const verifyAuthToken = (token: string) => {
  return jwt.verify(token, env.jwtSecret) as AuthTokenPayload;
};
