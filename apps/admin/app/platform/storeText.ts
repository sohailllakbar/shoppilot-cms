import type { AuditLogEntry, StorePlan, StoreStatus } from "./types";

export const statusText: Record<StoreStatus, { name: string; className: string }> = {
  active: { name: "Open", className: "text-emerald-300" },
  pending: { name: "Not switched on yet", className: "text-amber-300" },
  suspended: { name: "Switched off", className: "text-red-300" }
};

export const planName: Record<StorePlan, string> = { free: "Free", starter: "Starter", pro: "Pro" };

export const money = (symbol: string, amount: number) => `${symbol} ${new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 }).format(amount)}`;
export const day = (value: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
export const moment = (value: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(value));

const actions: Record<AuditLogEntry["action"], string> = {
  "store.created": "Opened the shop",
  "store.updated": "Changed the shop",
  "store.activated": "Switched the shop on",
  "store.suspended": "Switched the shop off",
  "store.reactivated": "Switched the shop on again",
  "store.deleted": "Deleted the shop",
  "store.admin_created": "Added a person",
  "store.admin_updated": "Changed a person",
  "store.admin_password_reset": "Made a new password",
  "store.admin_second_step_removed": "Helped after a lost phone",
  "store.copy_made": "Took a copy of the shop",
  "store.copy_opened": "Opened a copy of a shop",
  "store.impersonation_started": "Opened the shop as its owner"
};

export const actionChoices: Array<[value: string, name: string]> = [["", "Everything"], ...Object.entries(actions)];

const levelNames: Record<string, string> = { owner: "owner", manager: "manager", staff: "staff", viewer: "can only look" };
const text = (value: unknown) => (typeof value === "string" ? value : "");

/** What happened, in words: the log itself keeps names of fields. */
export const activityText = ({ action, metadata }: AuditLogEntry) => {
  const changes = (metadata.changes ?? {}) as Record<string, unknown>;
  const person = text(metadata.newAdminEmail) || text(metadata.targetAdminEmail) || text(metadata.impersonatedAdminEmail) || text(metadata.adminEmail);
  const details = [
    person,
    text(metadata.staffTier) ? levelNames[text(metadata.staffTier)] ?? "" : "",
    text(changes.name) ? `new name: ${text(changes.name)}` : "",
    text(changes.plan) || text(metadata.plan) ? `plan: ${planName[(text(changes.plan) || text(metadata.plan)) as StorePlan] ?? ""}` : "",
    text(metadata.storeName),
    text(metadata.reason)
  ].filter(Boolean);
  return { title: actions[action] ?? action, details: details.join(", ") };
};
