import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

export const stockStatuses = ["in_stock", "low_stock", "out_of_stock", "discontinued"] as const;

const inventorySchema = new Schema(
  {
    storeId: {
      type: Schema.Types.ObjectId,
      ref: "Store",
      required: true,
      index: true
    },
    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true
    },
    sku: {
      type: String,
      default: "",
      trim: true,
      index: true
    },
    variantId: {
      type: String,
      default: "",
      trim: true,
      index: true
    },
    quantity: {
      type: Number,
      required: true,
      default: 0,
      min: 0
    },
    reservedQuantity: {
      type: Number,
      default: 0,
      min: 0
    },
    lowStockThreshold: {
      type: Number,
      default: 5,
      min: 0
    },
    stockStatus: {
      type: String,
      enum: stockStatuses,
      default: "out_of_stock",
      required: true,
      index: true
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true,
      index: true
    },
    warehouseLocation: {
      type: String,
      default: "",
      trim: true,
      index: true
    },
    supplierName: {
      type: String,
      default: "",
      trim: true,
      index: true
    },
    supplierContact: {
      type: String,
      default: "",
      trim: true
    },
    costPrice: {
      type: Number,
      default: 0,
      min: 0
    },
    lastRestockedAt: {
      type: Date,
      default: null
    },
    lastStockUpdateAt: {
      type: Date,
      default: null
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
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

inventorySchema.virtual("availableQuantity").get(function getAvailableQuantity() {
  return Math.max(this.quantity - this.reservedQuantity, 0);
});

inventorySchema.index({ storeId: 1, product: 1, variantId: 1 }, { unique: true });
inventorySchema.index({ createdAt: -1 });
inventorySchema.index({ stockStatus: 1, isActive: 1 });
inventorySchema.index({
  sku: "text",
  warehouseLocation: "text",
  supplierName: "text",
  supplierContact: "text"
});

inventorySchema.plugin(tenantScopePlugin);

export type Inventory = InferSchemaType<typeof inventorySchema> & {
  _id: Types.ObjectId;
  availableQuantity?: number;
};

export const InventoryModel = model("Inventory", inventorySchema);
