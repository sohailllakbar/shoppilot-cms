import { Schema, model, type InferSchemaType, type Types } from "mongoose";

export const faqCategories = [
  "general",
  "orders",
  "shipping",
  "returns",
  "payments",
  "products",
  "account",
  "technical",
  "other"
] as const;

const faqSchema = new Schema(
  {
    question: {
      type: String,
      required: true,
      trim: true,
      minlength: 3
    },
    answer: {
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
    category: {
      type: String,
      enum: faqCategories,
      default: "general",
      required: true,
      index: true
    },
    tags: {
      type: [String],
      default: []
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true,
      index: true
    },
    isFeatured: {
      type: Boolean,
      default: false,
      required: true,
      index: true
    },
    sortOrder: {
      type: Number,
      default: 0,
      min: 0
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

faqSchema.index({
  question: "text",
  answer: "text",
  category: "text",
  tags: "text"
});
faqSchema.index({ isActive: 1, isFeatured: 1, category: 1, sortOrder: 1, createdAt: -1 });

export type FAQ = InferSchemaType<typeof faqSchema> & {
  _id: Types.ObjectId;
};

export const FAQModel = model("FAQ", faqSchema);
