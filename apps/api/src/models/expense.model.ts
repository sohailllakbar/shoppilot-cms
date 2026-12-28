import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

/** What a shop pays besides goods and parcels: adverts, rent, wages. Only for its owner. */
const expenseSchema = new Schema(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true, index: true },
    label: { type: String, required: true, trim: true, maxlength: 80 },
    amount: { type: Number, required: true, min: 0 },
    /** "2026-12". For a cost of every month this is the first one. */
    month: { type: String, required: true },
    isMonthly: { type: Boolean, default: false },
    /** The last month of a cost that has ended. */
    lastMonth: { type: String, default: "" },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" }
  },
  { timestamps: true }
);

expenseSchema.index({ storeId: 1, month: 1 });
expenseSchema.plugin(tenantScopePlugin);

export type Expense = InferSchemaType<typeof expenseSchema> & { _id: Types.ObjectId };
export const ExpenseModel = model("Expense", expenseSchema);
