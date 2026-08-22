import { env } from "../config/env.js";

const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const wrapHtml = (title: string, bodyHtml: string) => `
<div style="font-family: -apple-system, Segoe UI, Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; color: #1b1912;">
  <h1 style="font-size: 20px; margin: 0 0 16px;">${escapeHtml(title)}</h1>
  ${bodyHtml}
  <p style="margin-top: 32px; font-size: 12px; color: #8b8574;">Sent by ShopPilot CMS.</p>
</div>`;

const credentialsRow = (label: string, value: string) =>
  `<p style="margin: 4px 0; font-family: monospace; font-size: 14px;"><strong>${escapeHtml(label)}:</strong> ${escapeHtml(value)}</p>`;

export const storeAdminWelcomeEmail = ({
  storeName,
  email,
  password
}: {
  storeName: string;
  email: string;
  password: string;
}) => {
  const loginUrl = `${env.adminUrl}/login`;

  return {
    subject: `Your admin login for ${storeName}`,
    html: wrapHtml(`Welcome to ${storeName}`, `
      <p>An admin account was created for you on ShopPilot CMS.</p>
      <div style="background: #f6f4ef; border-radius: 12px; padding: 16px; margin: 16px 0;">
        ${credentialsRow("Email", email)}
        ${credentialsRow("Password", password)}
      </div>
      <p>Sign in at <a href="${loginUrl}">${loginUrl}</a> and change your password after your first login.</p>
    `),
    text: `An admin account was created for you on ${storeName}.\n\nEmail: ${email}\nPassword: ${password}\n\nSign in at ${loginUrl}`
  };
};

export const passwordResetEmail = ({
  storeName,
  email,
  password
}: {
  storeName: string;
  email: string;
  password: string;
}) => {
  const loginUrl = `${env.adminUrl}/login`;

  return {
    subject: `Your ${storeName} admin password was reset`,
    html: wrapHtml("Password reset", `
      <p>Your admin password for <strong>${escapeHtml(storeName)}</strong> was just reset.</p>
      <div style="background: #f6f4ef; border-radius: 12px; padding: 16px; margin: 16px 0;">
        ${credentialsRow("Email", email)}
        ${credentialsRow("New password", password)}
      </div>
      <p>Sign in at <a href="${loginUrl}">${loginUrl}</a> and change this password after logging in.</p>
      <p>If you didn't expect this, contact the store owner right away.</p>
    `),
    text: `Your admin password for ${storeName} was just reset.\n\nEmail: ${email}\nNew password: ${password}\n\nSign in at ${loginUrl}\n\nIf you didn't expect this, contact the store owner right away.`
  };
};
