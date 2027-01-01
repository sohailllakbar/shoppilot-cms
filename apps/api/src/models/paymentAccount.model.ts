import { Schema, model, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

/** The account of a shop at a company that takes cards (services/paymentAccount.service.ts). */
export type PaymentAccount = {
  _id: Types.ObjectId;
  storeId: Types.ObjectId;
  company: string;
  /** All keys together. Only this server opens them, and only for this shop. */
  locked: string;
  /** The last letters of each key, so that the owner knows which ones are in use. */
  endings: Array<{ key: string; ending: string }>;
  /** Keys for trying out: nobody really pays with them. */
  isTest: boolean;
  isOn: boolean;
  savedAt: Date;
  createdAt: Date;
  updatedAt: Date;
};

const paymentAccountSchema = new Schema<PaymentAccount>(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true, index: true },
    company: { type: String, required: true, trim: true },
    locked: { type: String, required: true, select: false },
    endings: { type: [new Schema({ key: { type: String, required: true }, ending: { type: String, default: "" } }, { _id: false })], default: [] },
    isTest: { type: Boolean, required: true },
    isOn: { type: Boolean, default: false },
    savedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

paymentAccountSchema.index({ storeId: 1, company: 1 }, { unique: true });
// One at a time, so that it is always clear where a shopper pays.
paymentAccountSchema.index({ storeId: 1, isOn: 1 }, { unique: true, partialFilterExpression: { isOn: true } });
paymentAccountSchema.plugin(tenantScopePlugin);

export const PaymentAccountModel = model<PaymentAccount>("PaymentAccount", paymentAccountSchema);
