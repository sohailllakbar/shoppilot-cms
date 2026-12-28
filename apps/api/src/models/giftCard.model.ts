import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

/** Somebody paid for it, the shop gives it away, or it stands for money that a customer gets back. */
export const giftCardKinds = ["sold", "present", "return"] as const;
export const giftCardMoves = ["start", "used", "back", "more", "less"] as const;

const moveSchema = new Schema(
  {
    at: { type: Date, required: true },
    kind: { type: String, enum: giftCardMoves, required: true },
    /** Below zero when it left the card. All of them together are `left`. */
    amount: { type: Number, required: true },
    order: { type: Schema.Types.ObjectId, ref: "Order" },
    note: { type: String, default: "", trim: true },
    /** Who in the shop did it. Empty for a shopper. */
    by: { type: String, default: "" }
  },
  { _id: false }
);

const giftCardSchema = new Schema(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true, index: true },
    /** As good as money, so it is only read by name. Everybody else sees `end`. */
    code: { type: String, required: true, select: false },
    end: { type: String, required: true },
    kind: { type: String, enum: giftCardKinds, required: true },
    amount: { type: Number, required: true, min: 0 },
    /** Only services/giftCard.service.ts changes it, inside a transaction and together with a move. */
    left: { type: Number, required: true, min: 0 },
    name: { type: String, default: "", trim: true },
    phone: { type: String, default: "", trim: true },
    email: { type: String, default: "", lowercase: true, trim: true },
    /** What the person reads who gets it. */
    message: { type: String, default: "", trim: true },
    /** The last moment of its last day. Empty: it never ends. */
    validUntil: { type: Date, default: null },
    isStopped: { type: Boolean, default: false },
    /** The return it was given for. */
    returnRequest: { type: Schema.Types.ObjectId, ref: "ReturnRequest", default: null },
    moves: { type: [moveSchema], default: [] },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null }
  },
  { timestamps: true }
);

giftCardSchema.index({ storeId: 1, code: 1 }, { unique: true });
giftCardSchema.index({ storeId: 1, createdAt: -1 });

giftCardSchema.plugin(tenantScopePlugin);

export type GiftCard = InferSchemaType<typeof giftCardSchema> & { _id: Types.ObjectId };
export const GiftCardModel = model("GiftCard", giftCardSchema);
