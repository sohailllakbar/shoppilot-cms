import nodemailer, { type Transporter } from "nodemailer";
import { env } from "../config/env.js";
import { logger } from "./logger.js";

let transporter: Transporter | null | undefined;

/** Without a mail server nothing is sent; sendEmail only writes a warning. */
export const isEmailConfigured = () => Boolean(env.smtpHost && env.smtpPort);

const getTransporter = (): Transporter | null => {
  if (transporter !== undefined) return transporter;

  if (!env.smtpHost || !env.smtpPort) {
    transporter = null;
    return transporter;
  }

  transporter = nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpPort === 465,
    auth: env.smtpUser && env.smtpPassword ? { user: env.smtpUser, pass: env.smtpPassword } : undefined
  });

  return transporter;
};

export type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Where replies go, when that is not the sending address. */
  replyTo?: string;
};

// These names never belong to anybody (RFC 2606). The demo shop and the checks use them, and mail that
// always comes back would make the real mail of the shops look like spam.
const nobodysAddress = /[@.](example|invalid|test|localhost|example\.(com|net|org))$/i;

/**
 * Best-effort email send. If SMTP isn't configured (SMTP_HOST/SMTP_PORT
 * empty — the default until someone fills in .env), this logs and returns
 * `false` instead of throwing, so account creation and password reset never
 * fail just because email delivery hasn't been set up yet. Callers should
 * keep showing credentials on-screen regardless of the result — email can
 * fail to land (spam filters, typos) even when this returns `true`.
 */
export const sendEmail = async (input: SendEmailInput): Promise<boolean> => {
  if (nobodysAddress.test(input.to)) return false;
  const client = getTransporter();

  if (!client) {
    logger.warn("Email not sent — SMTP is not configured (set SMTP_HOST/SMTP_PORT to enable)", {
      to: input.to,
      subject: input.subject
    });
    return false;
  }

  try {
    await client.sendMail({
      from: env.smtpFrom,
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
      ...(input.replyTo ? { replyTo: input.replyTo } : {})
    });
    return true;
  } catch (error) {
    logger.error("Failed to send email", {
      to: input.to,
      subject: input.subject,
      error: error instanceof Error ? error.message : String(error)
    });
    return false;
  }
};
