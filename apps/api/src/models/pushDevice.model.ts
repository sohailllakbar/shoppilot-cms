import { Schema, model, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

/** What somebody can hear about. The same news as under the bell. */
export const newsKinds = ["order", "payment", "contact", "stock", "review"] as const;

export type NewsKind = (typeof newsKinds)[number];

/** One phone or computer on which somebody of the team wants to hear about new orders. */
export type PushDevice = {
  _id: Types.ObjectId;
  storeId: Types.ObjectId;
  user: Types.ObjectId;
  /** Where they are signed in. Signing that device out also ends its news. */
  session: Types.ObjectId | null;
  /** The address at the maker of the browser, and the two keys that only this phone can open. */
  endpoint: string;
  p256dh: string;
  auth: string;
  /** "Android phone", so that people know which one it is. */
  name: string;
  kinds: NewsKind[];
  /** When the admin was open there last. A changed password silences every phone from before. */
  seenAt: Date;
  createdAt: Date;
  updatedAt: Date;
};

const pushDeviceSchema = new Schema<PushDevice>(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    session: { type: Schema.Types.ObjectId, ref: "AdminSession", default: null },
    endpoint: { type: String, required: true, maxlength: 1000 },
    p256dh: { type: String, required: true, maxlength: 200 },
    auth: { type: String, required: true, maxlength: 100 },
    name: { type: String, trim: true, maxlength: 60, default: "" },
    kinds: { type: [{ type: String, enum: newsKinds }], default: ["order", "payment", "contact"] },
    seenAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

// One browser belongs to one person. Whoever signs in there next takes its place.
pushDeviceSchema.index({ storeId: 1, endpoint: 1 }, { unique: true });
pushDeviceSchema.plugin(tenantScopePlugin);

export const PushDeviceModel = model<PushDevice>("PushDevice", pushDeviceSchema);
