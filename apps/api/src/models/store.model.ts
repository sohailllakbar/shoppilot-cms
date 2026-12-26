import { Schema, model, type InferSchemaType, type Types } from "mongoose";

export const storeStatuses = ["pending", "active", "suspended"] as const;
export type StoreStatus = (typeof storeStatuses)[number];

export const storePlans = ["free", "starter", "pro"] as const;
export type StorePlan = (typeof storePlans)[number];

const storeSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[a-z0-9-]+$/,
      index: true
    },
    status: {
      type: String,
      enum: storeStatuses,
      default: "pending",
      required: true
    },
    plan: {
      type: String,
      enum: storePlans,
      default: "free",
      required: true
    },
    /** Made by the demo-shop command, which only ever changes or removes shops with this mark. */
    isDemo: { type: Boolean, default: false },
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null
    }
  },
  {
    timestamps: true
  }
);

// Store is the root tenant entity and is intentionally never scoped by
// tenantScopePlugin — every other tenant-scoped model points at it via storeId.

export type Store = InferSchemaType<typeof storeSchema> & {
  _id: Types.ObjectId;
};

export const StoreModel = model("Store", storeSchema);
