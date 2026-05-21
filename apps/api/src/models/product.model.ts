import { Schema, model, type InferSchemaType, type Types } from "mongoose";

const productSchema = new Schema(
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
      index: true
    },
    description: {
      type: String,
      default: "",
      trim: true
    },
    shortDescription: {
      type: String,
      default: "",
      trim: true
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true
    },
    price: {
      type: Number,
      required: true,
      min: 0
    },
    discountPrice: {
      type: Number,
      default: null,
      min: 0
    },
    images: {
      type: [String],
      default: []
    },
    sizes: {
      type: [String],
      default: []
    },
    colors: {
      type: [String],
      default: []
    },
    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },
    sku: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true
    },
    tags: {
      type: [String],
      default: []
    },
    isFeatured: {
      type: Boolean,
      default: false,
      required: true
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true
    },
    saleLabel: {
      type: String,
      default: "",
      trim: true
    },
    metaTitle: {
      type: String,
      default: "",
      trim: true
    },
    metaDescription: {
      type: String,
      default: "",
      trim: true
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

productSchema.index({
  name: "text",
  slug: "text",
  description: "text",
  shortDescription: "text",
  sku: "text",
  tags: "text"
});
productSchema.index({ category: 1, isActive: 1, isFeatured: 1 });

export type Product = InferSchemaType<typeof productSchema> & {
  _id: Types.ObjectId;
};

export const ProductModel = model("Product", productSchema);
