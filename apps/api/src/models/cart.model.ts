import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

const selectedOptionSchema = new Schema(
  {
    optionId: { type: String, required: true, trim: true },
    optionLabel: { type: String, required: true, trim: true },
    valueId: { type: String, required: true, trim: true },
    valueLabel: { type: String, required: true, trim: true }
  },
  {
    _id: false
  }
);

const cartItemSchema = new Schema(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    image: {
      type: String,
      default: "",
      trim: true
    },
    price: {
      type: Number,
      required: true,
      min: 0
    },
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    total: {
      type: Number,
      required: true,
      min: 0
    },
    selectedOptions: {
      type: [selectedOptionSchema],
      default: []
    },
    optionSignature: {
      type: String,
      default: "",
      trim: true
    },
    variantId: {
      type: String,
      default: "",
      trim: true
    },
    variantTitle: {
      type: String,
      default: "",
      trim: true
    },
    sku: {
      type: String,
      default: "",
      trim: true
    }
  },
  {
    _id: false
  }
);

const cartSchema = new Schema(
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
      required: true,
      index: true
    },
    items: {
      type: [cartItemSchema],
      default: []
    },
    subtotal: {
      type: Number,
      default: 0,
      min: 0
    },
    totalItems: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  {
    timestamps: true
  }
);

cartSchema.index({ storeId: 1, user: 1 }, { unique: true });

cartSchema.plugin(tenantScopePlugin);

export type Cart = InferSchemaType<typeof cartSchema> & {
  _id: Types.ObjectId;
};

export const CartModel = model("Cart", cartSchema);
