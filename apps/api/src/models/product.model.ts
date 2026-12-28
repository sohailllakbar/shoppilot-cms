import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";
import { productAttributeFieldTypes } from "./productAttribute.model.js";

const measurementValueSchema = new Schema(
  {
    value: { type: Number, required: true },
    unit: { type: String, required: true, trim: true }
  },
  { _id: false }
);

const productAttributeValueSchema = new Schema(
  {
    id: { type: String, required: true, trim: true },
    definition: { type: Schema.Types.ObjectId, ref: "AttributeDefinition", default: null },
    key: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    type: { type: String, enum: productAttributeFieldTypes, required: true },
    group: { type: Schema.Types.ObjectId, ref: "AttributeGroup", default: null },
    groupLabel: { type: String, default: "", trim: true },
    value: { type: Schema.Types.Mixed, default: null },
    measurement: { type: measurementValueSchema, default: null },
    unit: { type: String, default: "", trim: true },
    showOnStorefront: { type: Boolean, default: true },
    useForVariants: { type: Boolean, default: false },
    order: { type: Number, default: 0, min: 0 },
    source: { type: String, enum: ["definition", "custom"], default: "custom" }
  },
  { _id: false }
);

const productOptionChoiceSchema = new Schema(
  {
    id: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    value: { type: String, required: true, trim: true },
    colorHex: { type: String, default: "", trim: true },
    image: { type: String, default: "", trim: true },
    order: { type: Number, default: 0, min: 0 },
    enabled: { type: Boolean, default: true }
  },
  { _id: false }
);

const productOptionSchema = new Schema(
  {
    id: { type: String, required: true, trim: true },
    definition: { type: Schema.Types.ObjectId, ref: "AttributeDefinition", default: null },
    name: { type: String, required: true, trim: true },
    key: { type: String, required: true, trim: true },
    type: { type: String, enum: ["select", "button", "color"], default: "button" },
    required: { type: Boolean, default: true },
    showOnStorefront: { type: Boolean, default: true },
    supportLabel: { type: String, default: "", trim: true },
    supportUrl: { type: String, default: "", trim: true },
    order: { type: Number, default: 0, min: 0 },
    choices: { type: [productOptionChoiceSchema], default: [] },
    source: { type: String, enum: ["definition", "legacy", "custom"], default: "custom" }
  },
  { _id: false }
);

const productVariantOptionValueSchema = new Schema(
  {
    optionId: { type: String, required: true, trim: true },
    optionLabel: { type: String, required: true, trim: true },
    valueId: { type: String, required: true, trim: true },
    valueLabel: { type: String, required: true, trim: true }
  },
  { _id: false }
);

const productVariantSchema = new Schema(
  {
    id: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    optionSignature: { type: String, required: true, trim: true },
    optionValues: { type: [productVariantOptionValueSchema], default: [] },
    sku: { type: String, default: "", trim: true },
    price: { type: Number, default: null, min: 0 },
    discountPrice: { type: Number, default: null, min: 0 },
    stock: { type: Number, default: 0, min: 0 },
    image: { type: String, default: "", trim: true },
    enabled: { type: Boolean, default: true }
  },
  { _id: false }
);

// The prices the owner typed. While a sale runs, the product itself has the sale's prices.
const productSaleSchema = new Schema(
  {
    id: { type: Schema.Types.ObjectId, ref: "Sale", required: true },
    name: { type: String, required: true },
    percent: { type: Number, required: true },
    discountPrice: { type: Number, default: null },
    variants: { type: [new Schema({ id: { type: String, required: true }, discountPrice: { type: Number, default: null } }, { _id: false })], default: [] }
  },
  { _id: false }
);

// Parts of the product page that most products do not have.
const photoStorySchema = new Schema(
  {
    image: { type: String, default: "", trim: true },
    title: { type: String, default: "", trim: true },
    text: { type: String, default: "", trim: true }
  },
  { _id: false }
);

const beforeAfterSchema = new Schema(
  {
    before: { type: String, required: true, trim: true },
    after: { type: String, required: true, trim: true },
    note: { type: String, default: "", trim: true }
  },
  { _id: false }
);

/** Something the buyer writes, such as a name to engrave. */
const personalTextSchema = new Schema(
  {
    label: { type: String, required: true, trim: true },
    hint: { type: String, default: "", trim: true },
    maxLength: { type: Number, required: true, min: 1, max: 200 },
    isRequired: { type: Boolean, default: false }
  },
  { _id: false }
);

const productSchema = new Schema(
  {
    storeId: {
      type: Schema.Types.ObjectId,
      ref: "Store",
      required: true,
      index: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    slug: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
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
    /** Only for the store team: see services/sale.service.ts. */
    sale: { type: productSaleSchema, default: null, select: false },
    /** The last moment of the sale that made this product cheaper. */
    saleEndsAt: { type: Date, default: null },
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
    attributes: {
      type: [productAttributeValueSchema],
      default: []
    },
    options: {
      type: [productOptionSchema],
      default: []
    },
    variants: {
      type: [productVariantSchema],
      default: []
    },
    /** Other products to show right below the buy button. */
    goesWith: {
      type: [{ type: Schema.Types.ObjectId, ref: "Product" }],
      default: []
    },
    photoStory: {
      type: [photoStorySchema],
      default: []
    },
    beforeAfter: {
      type: beforeAfterSchema,
      default: null
    },
    personalText: {
      type: personalTextSchema,
      default: null
    },
    /** About how many days one lasts, for things that run out. The shop can then write when it is nearly empty. */
    lastsDays: { type: Number, default: null, min: 1, max: 365 },
    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },
    /** Came with a new shop. A shop with samples takes no orders, and they leave with one button. */
    isSample: { type: Boolean, select: false },
    sku: {
      type: String,
      required: true,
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
productSchema.index({ storeId: 1, slug: 1 }, { unique: true });
productSchema.index({ storeId: 1, sku: 1 }, { unique: true });
// Supports the analytics low-stock/out-of-stock range queries, which are
// always implicitly storeId-scoped (tenant-scope.plugin.ts) on top of a
// stock range filter.
productSchema.index({ storeId: 1, stock: 1 });
// Finds the few products a sale has changed.
productSchema.index({ storeId: 1, "sale.id": 1 }, { partialFilterExpression: { "sale.id": { $exists: true } } });

productSchema.plugin(tenantScopePlugin);

export type Product = InferSchemaType<typeof productSchema> & {
  _id: Types.ObjectId;
};

export const ProductModel = model("Product", productSchema);
