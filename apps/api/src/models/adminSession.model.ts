import { Schema, model, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

/** Somebody who has not opened the admin on a device for so long signs in again there. */
export const idleDays = 14;

/** One phone or computer where somebody of a team, or the platform owner, is signed in. Shoppers have none. */
export type AdminSession = {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  storeId: Types.ObjectId | null;
  /** "Android phone, Chrome", as the device calls itself. */
  device: string;
  seenAt: Date;
  createdAt: Date;
  updatedAt: Date;
};

const adminSessionSchema = new Schema<AdminSession>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    storeId: { type: Schema.Types.ObjectId, ref: "Store", default: null, index: true },
    device: { type: String, trim: true, maxlength: 60, default: "" },
    seenAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

// The database itself forgets the old ones.
adminSessionSchema.index({ seenAt: 1 }, { expireAfterSeconds: idleDays * 24 * 60 * 60 });
adminSessionSchema.plugin(tenantScopePlugin);

export const AdminSessionModel = model<AdminSession>("AdminSession", adminSessionSchema);
