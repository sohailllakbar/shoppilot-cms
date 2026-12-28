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
  /** The device of somebody who works in the admin. Gone from the list of devices: signed out. */
  sessionId?: string;
  // Issue time in seconds, added by jsonwebtoken itself.
  iat?: number;
};

export const signAuthToken = (payload: AuthTokenPayload, options?: { expiresIn?: SignOptions["expiresIn"] }) => {
  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: options?.expiresIn ?? tokenExpiresIn
  });
};

export const verifyAuthToken = (token: string) => {
  const payload = jwt.verify(token, env.jwtSecret) as AuthTokenPayload & { guestId?: string; design?: string; secondStepOf?: string };
  // These are signed with the same secret, but must never count as a sign-in: a guest bag, a design to look at,
  // and a right password that still needs its code.
  if (payload.guestId || payload.design || payload.secondStepOf) throw new jwt.JsonWebTokenError("Not a sign-in token");
  return payload;
};

/** The password was right. With this and a code from the phone somebody is in. */
export const signSignInTicket = (userId: string) => jwt.sign({ secondStepOf: userId }, env.jwtSecret, { expiresIn: "10m" });

export const readSignInTicket = (token: string) => {
  try {
    const { secondStepOf, iat } = jwt.verify(token, env.jwtSecret) as { secondStepOf?: string; iat?: number };
    return secondStepOf && iat ? { userId: secondStepOf, issuedAt: iat } : null;
  } catch {
    return null;
  }
};

export type GuestTokenPayload = {
  /** Stands in for the user id on a guest's bag. */
  guestId: string;
  storeId: string;
};

export const signGuestToken = (payload: GuestTokenPayload) => jwt.sign(payload, env.jwtSecret, { expiresIn: "90d" });

/** Null when it is not a guest token, or no longer a valid one. */
export const readGuestToken = (token: string): GuestTokenPayload | null => {
  try {
    const { guestId, storeId } = jwt.verify(token, env.jwtSecret) as Partial<GuestTokenPayload>;
    return guestId && storeId ? { guestId, storeId } : null;
  } catch {
    return null;
  }
};

/** A design that somebody may look at in the store for a while, before it is put on. */
export type TriedDesignPayload = { storeId: string; design: string; mode: string };

export const signTriedDesign = (payload: TriedDesignPayload) => jwt.sign(payload, env.jwtSecret, { expiresIn: "2h" });

export const readTriedDesign = (token: string): TriedDesignPayload | null => {
  try {
    const { storeId, design, mode } = jwt.verify(token, env.jwtSecret) as Partial<TriedDesignPayload>;
    return storeId && design && mode ? { storeId, design, mode } : null;
  } catch {
    return null;
  }
};
