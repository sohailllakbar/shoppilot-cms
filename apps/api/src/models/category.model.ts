import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

const sizeChartSchema = new Schema(
  {
    unit: { type: String, enum: ["", "in", "cm"], default: "" },
    note: { type: String, default: "", trim: true },
    columns: { type: [String], default: [] },
    rows: { type: [new Schema({ size: { type: String, required: true, trim: true }, values: { type: [String], default: [] } }, { _id: false })], default: [] }
  },
  { _id: false }
);

const categorySchema = new Schema(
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
    image: {
      type: String,
      default: "",
      trim: true
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true
    },
    sortOrder: {
      type: Number,
      default: 0,
      min: 0
    },
    sizeChart: {
      type: sizeChartSchema,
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
    timestamps: true
  }
);

categorySchema.index({ name: "text", slug: "text", description: "text" });
categorySchema.index({ isActive: 1, sortOrder: 1 });
categorySchema.index({ storeId: 1, slug: 1 }, { unique: true });

categorySchema.plugin(tenantScopePlugin);

export type Category = InferSchemaType<typeof categorySchema> & {
  _id: Types.ObjectId;
};

export const CategoryModel = model("Category", categorySchema);
