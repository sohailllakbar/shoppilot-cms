import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

export const customerProfileStatuses = ["active", "blocked"] as const;

const customerProfileSchema = new Schema(
  {
    storeId: {
      type: Schema.Types.ObjectId,
      ref: "Store",
      required: true,
      index: true
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },
    phone: {
      type: String,
      default: "",
      trim: true
    },
    status: {
      type: String,
      enum: customerProfileStatuses,
      default: "active",
      required: true,
      index: true
    },
    tags: {
      type: [String],
      default: []
    },
    internalNotes: {
      type: String,
      default: "",
      trim: true
    },
    /** They do not want messages that they did not ask for. The phone, because the next order may carry another email. */
    saidNo: {
      type: new Schema({ at: { type: Date, required: true }, phone: { type: String, default: "", trim: true } }, { _id: false })
    },
    lastContactedAt: {
      type: Date,
      default: null
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null
    }
  },
  {
    timestamps: true
  }
);

customerProfileSchema.index({ email: "text", phone: "text", tags: "text", internalNotes: "text" });
customerProfileSchema.index({ status: 1, createdAt: -1 });
customerProfileSchema.index({ user: 1, email: 1 });
customerProfileSchema.index({ storeId: 1, email: 1 }, { unique: true });

customerProfileSchema.plugin(tenantScopePlugin);

export type CustomerProfile = InferSchemaType<typeof customerProfileSchema> & {
  _id: Types.ObjectId;
};

export const CustomerProfileModel = model("CustomerProfile", customerProfileSchema);
