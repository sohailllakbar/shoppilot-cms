import { createHash, randomBytes } from "node:crypto";
import { env } from "../config/env.js";
import { getTenantContext } from "../context/tenant-context.js";
import { SettingsModel } from "../models/settings.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { ApiError } from "../utils/api-error.js";
import { customerPasswordResetEmail } from "../utils/email-templates.js";
import { speaker } from "../utils/email-words.js";
import { isAmerican } from "../utils/habits.js";
import { logger } from "../utils/logger.js";
import { sendEmail } from "../utils/mailer.js";
import { languageFor } from "../utils/shop-language.js";
import { shopUrlOf } from "../utils/shop-url.js";

export const resetLinkMinutes = 30;
const resetLinkMs = resetLinkMinutes * 60 * 1000;
// Stops someone from filling a customer's inbox by asking again and again.
const resendCooldownMs = 2 * 60 * 1000;

const invalidLinkMessage = "This reset link is invalid or has expired. Please request a new one.";

// Only the hash is stored, so a leaked database does not hand out working links.
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/**
 * Emails a reset link if a customer of this store has that address. It resolves the
 * same way whether or not they do, so the endpoint cannot be used to find accounts.
 */
export const requestPasswordReset = async (email: string, storeId: string) => {
  const store = await StoreModel.findById(storeId).select("status name slug ownAddress");

  if (!store || store.status !== "active") return;

  const user = await UserModel.findOne({ email, role: "customer", storeId, isActive: true })
    .select("+passwordResetExpiresAt")
    .setOptions({ skipTenantScope: true });

  if (!user) return;

  const issuedAt = user.passwordResetExpiresAt ? user.passwordResetExpiresAt.getTime() - resetLinkMs : 0;
  if (Date.now() - issuedAt < resendCooldownMs) return;

  const token = randomBytes(32).toString("base64url");

  await UserModel.updateOne(
    { _id: user._id },
    { passwordResetTokenHash: hashToken(token), passwordResetExpiresAt: new Date(Date.now() + resetLinkMs) }
  ).setOptions({ skipTenantScope: true });

  // Built from configuration, never from request headers, which a caller could forge.
  // The token sits after "#" so it is not sent to web servers or written to their logs.
  const settings = await SettingsModel.findOne().select("language secondLanguage country").lean();
  const { language, prefix } = languageFor(settings, getTenantContext()?.language);
  const url = `${shopUrlOf(store)}${prefix}/reset-password#token=${token}`;
  const sent = await sendEmail({ to: email, ...customerPasswordResetEmail({ storeName: store.name, url, minutes: resetLinkMinutes, speak: speaker(language, undefined, isAmerican(settings?.country)) }) });

  if (!sent && env.nodeEnv === "development") {
    logger.info("Password reset link (shown in development only)", { url });
  }
};

export const resetPassword = async (token: string, password: string) => {
  // Claiming the token in one step means a link can only ever be used once.
  const user = await UserModel.findOneAndUpdate(
    { passwordResetTokenHash: hashToken(token), passwordResetExpiresAt: { $gt: new Date() }, role: "customer", isActive: true },
    { $unset: { passwordResetTokenHash: 1, passwordResetExpiresAt: 1 } },
    { returnDocument: "after" }
  ).setOptions({ skipTenantScope: true });

  if (!user) {
    throw new ApiError(400, invalidLinkMessage);
  }

  user.password = password;
  user.passwordChangedAt = new Date();
  await user.save();
};
