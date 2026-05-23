import { Schema, model, type InferSchemaType, type Types } from "mongoose";

export const customerProfileStatuses = ["active", "blocked"] as const;

const customerProfileSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true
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

export type CustomerProfile = InferSchemaType<typeof customerProfileSchema> & {
  _id: Types.ObjectId;
};

export const CustomerProfileModel = model("CustomerProfile", customerProfileSchema);
