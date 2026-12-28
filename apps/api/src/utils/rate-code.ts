import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "../config/env.js";

const signLength = 16;
const signOf = (orderId: string) => createHmac("sha256", env.jwtSecret).update(`rate:${orderId}`).digest("hex").slice(0, signLength);

/** Ends the address in a message: whoever has it may say how the things of this order are. Nothing about it is stored. */
export const rateCodeOf = (orderId: string) => `${orderId}${signOf(orderId)}`;

/** The order of such a code, or null when somebody made it up. */
export const readRateCode = (code: string) => {
  if (!new RegExp(`^[a-f\\d]{${24 + signLength}}$`).test(code)) return null;
  const orderId = code.slice(0, 24);
  return timingSafeEqual(Buffer.from(code.slice(24)), Buffer.from(signOf(orderId))) ? orderId : null;
};
