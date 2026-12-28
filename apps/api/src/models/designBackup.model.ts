import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

export const designModes = ["design", "samples"] as const;

/** How a shop looked before a ready-made design was put on it. Going back takes the newest one, then the one before. */
const designBackupSchema = new Schema(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true, index: true },
    /** The design that came after this. */
    type: { type: String, required: true },
    mode: { type: String, enum: designModes, required: true },
    /** Whole records, as they were in the database. */
    saved: { type: Schema.Types.Mixed, required: true },
    /** The owner's own products, categories and collections that rest while samples are shown. */
    away: { type: Schema.Types.Mixed, default: {} },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true }
  },
  { timestamps: true, minimize: false }
);

designBackupSchema.index({ storeId: 1, createdAt: -1 });
designBackupSchema.plugin(tenantScopePlugin);

export type DesignBackup = InferSchemaType<typeof designBackupSchema> & { _id: Types.ObjectId };
export const DesignBackupModel = model("DesignBackup", designBackupSchema);
