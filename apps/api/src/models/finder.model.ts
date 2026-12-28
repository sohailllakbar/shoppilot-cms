import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

export const fitKinds = ["fact", "category", "size", "color", "price"] as const;
export const finderResults = ["products", "routine"] as const;

const fitSchema = new Schema({ by: { type: String, enum: fitKinds, required: true }, key: { type: String }, value: { type: String, required: true } }, { _id: false });
const answerSchema = new Schema({ label: { type: String, required: true }, fits: { type: [fitSchema], default: [] } }, { _id: false });
const questionSchema = new Schema({ text: { type: String, required: true }, isMany: { type: Boolean, default: false }, answers: { type: [answerSchema], default: [] } }, { _id: false });

/** The questions that lead a shopper to the right product. One for each store. */
const finderSchema = new Schema(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true, unique: true },
    isActive: { type: Boolean, default: true },
    title: { type: String, required: true },
    text: { type: String, default: "" },
    /** A list of what fits, or one product for each step. */
    result: { type: String, enum: finderResults, default: "products" },
    questions: { type: [questionSchema], default: [] },
    steps: { type: [new Schema({ label: { type: String, required: true }, category: { type: Schema.Types.ObjectId, ref: "Category", required: true } }, { _id: false })], default: [] }
  },
  { timestamps: true }
);

finderSchema.plugin(tenantScopePlugin);

export type Finder = InferSchemaType<typeof finderSchema> & { _id: Types.ObjectId };

export const FinderModel = model("Finder", finderSchema);
