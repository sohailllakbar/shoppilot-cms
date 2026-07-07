import { Schema, model, type InferSchemaType, type Types } from "mongoose";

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
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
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

export type Cart = InferSchemaType<typeof cartSchema> & {
  _id: Types.ObjectId;
};

export const CartModel = model("Cart", cartSchema);
