import { Schema, model, type InferSchemaType, type Types } from "mongoose";

export const auditLogActions = [
  "store.created",
  "store.updated",
  "store.activated",
  "store.suspended",
  "store.reactivated",
  "store.deleted",
  "store.admin_created",
  // Another level, or switched off or on again, by the owner of the store.
  "store.admin_updated",
  "store.admin_password_reset",
  // Somebody lost their phone and their spare codes.
  "store.admin_second_step_removed",
  "store.copy_made",
  "store.copy_opened",
  // The keys of a payment company: saved, changed, removed, or switched on or off. Never the keys themselves.
  "store.card_account_changed",
  "store.impersonation_started",
  // RBAC Phase 4 (see the "Staff Permission Tiers" spec) — a staff
  // member's tier being granted is already captured as metadata on the
  // existing store.admin_created entry (a later change is a
  // store.admin_updated entry); this action is specifically for
  // a requirePermission() denial, so a store owner reviewing the log can
  // see when a narrower-tier account tried something outside its grant.
  "permission.denied"
] as const;
export type AuditLogAction = (typeof auditLogActions)[number];

const auditLogSchema = new Schema(
  {
    action: {
      type: String,
      enum: auditLogActions,
      required: true,
      index: true
    },
    actorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    // Snapshotted at write time so the log stays readable even if the actor
    // account is later removed — the log is the historical record, not a
    // live join.
    actorEmail: {
      type: String,
      required: true,
      trim: true
    },
    storeId: {
      type: Schema.Types.ObjectId,
      ref: "Store",
      default: null,
      index: true
    },
    storeSlug: {
      type: String,
      default: null,
      trim: true
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {}
    }
  },
  {
    timestamps: true
  }
);

// Not tenant-scoped, deliberately, like Store (see store.model.ts) — a
// platform admin needs to read audit history across every store from one
// place; per-store isolation would defeat the point. Also deliberately left
// out of tenant-data.registry.ts's cascade delete: a deleted store's audit
// history should outlive the store record itself for compliance/history.

export type AuditLog = InferSchemaType<typeof auditLogSchema> & { _id: Types.ObjectId };

export const AuditLogModel = model("AuditLog", auditLogSchema);
