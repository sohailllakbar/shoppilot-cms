import { Schema, model, type InferSchemaType, type Types } from "mongoose";

export const storeStatuses = ["pending", "active", "suspended"] as const;
export type StoreStatus = (typeof storeStatuses)[number];

export const storePlans = ["free", "starter", "pro"] as const;
export type StorePlan = (typeof storePlans)[number];

/** A line at the company the name was bought from, and what we saw there last time. */
const addressLineSchema = new Schema(
  {
    type: { type: String, enum: ["CNAME", "A", "TXT"], required: true },
    name: { type: String, required: true },
    value: { type: String, default: "" },
    state: { type: String, enum: ["right", "missing", "wrong"], required: true },
    found: { type: [String], default: [] }
  },
  { _id: false }
);

const ownAddressSchema = new Schema(
  {
    /** "noor.pk" or "www.noor.pk": where the shop is. The other one of the two leads to it. */
    name: { type: String, required: true },
    /** Without "www". Only one shop can have proven it. */
    key: { type: String, required: true },
    /** For the line that proves it, when the other ones do not. */
    code: { type: String, required: true },
    wishedAt: { type: Date, default: Date.now },
    /** Since then we know that it belongs to this shop. */
    provenAt: Date,
    /** Since then shoppers are sent there. */
    liveSince: Date,
    checkedAt: Date,
    /** It worked before, and does not answer now. */
    failingSince: Date,
    answer: { type: String, enum: ["works", "nothing", "no-lock", "other"] },
    needsProof: Boolean,
    lines: { type: [addressLineSchema], default: [] }
  },
  { _id: false }
);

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
    /** A web address of its own (services/ownAddress.service.ts). */
    ownAddress: { type: ownAddressSchema, default: null },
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

// Writing a name down proves nothing. Whoever proves it has it, and only once.
storeSchema.index({ "ownAddress.key": 1 }, { unique: true, partialFilterExpression: { "ownAddress.provenAt": { $type: "date" } } });

// Store is the root tenant entity and is intentionally never scoped by
// tenantScopePlugin — every other tenant-scoped model points at it via storeId.

export type Store = InferSchemaType<typeof storeSchema> & {
  _id: Types.ObjectId;
};

export const StoreModel = model("Store", storeSchema);
