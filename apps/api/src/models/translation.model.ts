import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";
import { shopLanguageCodes } from "../utils/shop-language.js";

/** Who wrote it. What a person wrote is never replaced by the assistant. */
export const translationWriters = ["hand", "file", "ai"] as const;

/**
 * One text of the shop in its second language. It belongs to the text itself and not to a product or page:
 * "Cotton" is written once, and a text that the owner changes asks for a new translation by itself.
 */
const translationSchema = new Schema(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true },
    language: { type: String, enum: shopLanguageCodes, required: true },
    /** Made from the source (textKey), because a whole page is too long for an index. */
    key: { type: String, required: true },
    source: { type: String, required: true },
    text: { type: String, required: true },
    by: { type: String, enum: translationWriters, required: true, default: "hand" }
  },
  { timestamps: true }
);

translationSchema.index({ storeId: 1, language: 1, key: 1 }, { unique: true });
translationSchema.plugin(tenantScopePlugin);

export type Translation = InferSchemaType<typeof translationSchema> & { _id: Types.ObjectId };

export const TranslationModel = model("Translation", translationSchema);
