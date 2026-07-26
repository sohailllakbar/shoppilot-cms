import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

export const navigationLocations = ["header", "footer", "mobile"] as const;
export const navigationLinkTypes = ["dropdown", "collection", "category", "product", "page", "custom"] as const;

const navigationItemSchema = new Schema(
  {
    storeId: {
      type: Schema.Types.ObjectId,
      ref: "Store",
      required: true,
      index: true
    },
    label: {
      type: String,
      required: true,
      trim: true
    },
    location: {
      type: String,
      enum: navigationLocations,
      default: "header",
      required: true,
      index: true
    },
    linkType: {
      type: String,
      enum: navigationLinkTypes,
      default: "custom",
      required: true
    },
    linkValue: {
      type: String,
      required: true,
      trim: true
    },
    parentId: {
      type: Schema.Types.ObjectId,
      ref: "NavigationItem",
      default: null,
      index: true
    },
    sortOrder: {
      type: Number,
      default: 0,
      min: 0
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true,
      index: true
    },
    opensInNewTab: {
      type: Boolean,
      default: false,
      required: true
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  {
    timestamps: true
  }
);

navigationItemSchema.index({ location: 1, parentId: 1, sortOrder: 1, createdAt: -1 });
navigationItemSchema.index({ label: "text", linkValue: "text" });

navigationItemSchema.plugin(tenantScopePlugin);

export type NavigationItem = InferSchemaType<typeof navigationItemSchema> & {
  _id: Types.ObjectId;
};

export const NavigationItemModel = model("NavigationItem", navigationItemSchema);
