import { Schema, model, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

export const payPageStates = ["open", "paid", "ended"] as const;

/** A page at a payment company where one shopper can pay one order (services/cardDoor.service.ts). */
export type PayPage = {
  _id: Types.ObjectId;
  storeId: Types.ObjectId;
  orderId: Types.ObjectId;
  company: string;
  /** The company's number for it, and where the shopper goes. Empty while the company has not answered yet. */
  pageId: string;
  address: string;
  amount: number;
  currency: string;
  backTo: string;
  isTest: boolean;
  /** "open": somebody could still pay there, as far as we know. */
  state: (typeof payPageStates)[number];
  endsAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

const payPageSchema = new Schema<PayPage>(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true, index: true },
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    company: { type: String, required: true },
    pageId: { type: String, default: "" },
    address: { type: String, default: "" },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true },
    backTo: { type: String, default: "" },
    isTest: { type: Boolean, default: false },
    state: { type: String, enum: payPageStates, default: "open", required: true },
    endsAt: { type: Date, default: null }
  },
  { timestamps: true }
);

// Two open pages for one order would be two ways to pay it. The database itself says no, also with several servers.
payPageSchema.index({ storeId: 1, orderId: 1 }, { unique: true, partialFilterExpression: { state: "open" } });
payPageSchema.index({ storeId: 1, company: 1, state: 1 });
payPageSchema.plugin(tenantScopePlugin);

export const PayPageModel = model<PayPage>("PayPage", payPageSchema);
