import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

export const inventoryActionTypes = [
  "create",
  "update",
  "adjust",
  "restock",
  "reserve",
  "release",
  "sale",
  "return",
  "damage",
  "correction",
  "status_change",
  "delete"
] as const;

export const inventorySources = ["admin", "order", "return", "system", "import", "other"] as const;

export const inventoryReferenceTypes = ["order", "return", "product", "manual", "system", "other"] as const;

const inventoryHistorySchema = new Schema(
  {
    storeId: {
      type: Schema.Types.ObjectId,
      ref: "Store",
      required: true,
      index: true
    },
    inventory: {
      type: Schema.Types.ObjectId,
      ref: "Inventory",
      required: true,
      index: true
    },
    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true
    },
    actionType: {
      type: String,
      enum: inventoryActionTypes,
      required: true,
      index: true
    },
    quantityBefore: { type: Number, required: true },
    quantityChanged: { type: Number, required: true },
    quantityAfter: { type: Number, required: true },
    reservedBefore: { type: Number, required: true },
    reservedChanged: { type: Number, required: true },
    reservedAfter: { type: Number, required: true },
    reason: {
      type: String,
      default: "",
      trim: true
    },
    note: {
      type: String,
      default: "",
      trim: true
    },
    source: {
      type: String,
      enum: inventorySources,
      default: "admin",
      required: true,
      index: true
    },
    referenceType: {
      type: String,
      enum: inventoryReferenceTypes,
      default: "manual",
      required: true,
      index: true
    },
    referenceId: {
      type: Schema.Types.ObjectId,
      default: null,
      index: true
    },
    performedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    }
  },
  {
    timestamps: { createdAt: true, updatedAt: false }
  }
);

inventoryHistorySchema.index({ inventory: 1, createdAt: -1 });
inventoryHistorySchema.index({ product: 1, createdAt: -1 });

inventoryHistorySchema.plugin(tenantScopePlugin);

export type InventoryHistory = InferSchemaType<typeof inventoryHistorySchema> & {
  _id: Types.ObjectId;
};

export const InventoryHistoryModel = model("InventoryHistory", inventoryHistorySchema);
