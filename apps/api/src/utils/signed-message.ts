import { createHmac, timingSafeEqual } from "node:crypto";

/** An old message that somebody caught and sends again later is not believed either. */
const goodForSeconds = 5 * 60;

export const signMessage = (body: string | Buffer, secret: string, seconds: number) =>
  createHmac("sha256", secret).update(`${seconds}.`).update(body).digest("hex");

/**
 * Did the one who knows the secret send exactly these words, and just now? The header says when it was signed, and
 * holds one or more signatures: "t=1767225600,v1=5257a8…". A company that changes its secret signs with both.
 * The body has to be the letters as they came. Read and written again as JSON they are no longer the same.
 */
export const isSignedBy = (body: Buffer, header: string | undefined, secret: string, now = Date.now()) => {
  const parts = (header ?? "").split(",").map((part) => part.trim().split("=", 2));
  const seconds = Number(parts.find(([name]) => name === "t")?.[1]);
  if (!secret || !Number.isInteger(seconds) || Math.abs(now / 1000 - seconds) > goodForSeconds) return false;
  const right = Buffer.from(signMessage(body, secret, seconds), "hex");
  return parts.some(([name, value = ""]) => {
    const given = Buffer.from(value, "hex");
    return name === "v1" && given.length === right.length && timingSafeEqual(given, right);
  });
};
