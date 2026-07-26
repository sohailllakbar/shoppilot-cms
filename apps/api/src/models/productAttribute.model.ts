import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

export const productAttributeFieldTypes = [
  "text",
  "textarea",
  "number",
  "boolean",
  "select",
  "multiSelect",
  "color",
  "measurement",
  "url"
] as const;

const attributeChoiceSchema = new Schema(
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

const validationSchema = new Schema(
  {
    min: { type: Number, default: null },
    max: { type: Number, default: null },
    minLength: { type: Number, default: null },
    maxLength: { type: Number, default: null },
    pattern: { type: String, default: "", trim: true }
  },
  { _id: false }
);

const attributeGroupSchema = new Schema(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, lowercase: true, trim: true },
    description: { type: String, default: "", trim: true },
    order: { type: Number, default: 0, min: 0 },
    enabled: { type: Boolean, default: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", required: true }
  },
  { timestamps: true }
);

attributeGroupSchema.index({ storeId: 1, slug: 1 }, { unique: true });
attributeGroupSchema.plugin(tenantScopePlugin);

const attributeDefinitionSchema = new Schema(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, lowercase: true, trim: true },
    description: { type: String, default: "", trim: true },
    type: { type: String, enum: productAttributeFieldTypes, required: true, index: true },
    group: { type: Schema.Types.ObjectId, ref: "AttributeGroup", default: null, index: true },
    unit: { type: String, default: "", trim: true },
    unitOptions: { type: [String], default: [] },
    choices: { type: [attributeChoiceSchema], default: [] },
    required: { type: Boolean, default: false },
    filterable: { type: Boolean, default: false },
    searchable: { type: Boolean, default: false },
    comparable: { type: Boolean, default: false },
    useForVariants: { type: Boolean, default: false },
    showOnStorefront: { type: Boolean, default: true },
    order: { type: Number, default: 0, min: 0 },
    enabled: { type: Boolean, default: true, index: true },
    validation: { type: validationSchema, default: () => ({}) },
    categoryIds: [{ type: Schema.Types.ObjectId, ref: "Category" }],
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", required: true }
  },
  { timestamps: true }
);

attributeDefinitionSchema.index({ name: "text", slug: "text", description: "text" });
attributeDefinitionSchema.index({ type: 1, enabled: 1, useForVariants: 1 });
attributeDefinitionSchema.index({ storeId: 1, slug: 1 }, { unique: true });

attributeDefinitionSchema.plugin(tenantScopePlugin);

export type AttributeGroup = InferSchemaType<typeof attributeGroupSchema> & {
  _id: Types.ObjectId;
};

export type AttributeDefinition = InferSchemaType<typeof attributeDefinitionSchema> & {
  _id: Types.ObjectId;
};

export const AttributeGroupModel = model("AttributeGroup", attributeGroupSchema);
export const AttributeDefinitionModel = model("AttributeDefinition", attributeDefinitionSchema);
