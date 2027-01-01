import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";
import { dayMessageKinds } from "../utils/day-messages.js";
import { creditReasons } from "../utils/order-credits.js";
import { shopLanguageCodes } from "../utils/shop-language.js";

export const orderStatuses = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled"
] as const;

export const paymentStatuses = ["unpaid", "paid", "failed", "refunded"] as const;

/** What somebody can choose. "cash" is for the counter of the shop. The store never offers it. */
export const waysToPay = ["cash_on_delivery", "bank_transfer", "card", "cash"] as const;
/** "store_credit": gift cards pay for all of it. Only the server says so, after it has taken the money off them. */
export const paymentMethods = [...waysToPay, "store_credit"] as const;

/**
 * "test" is never set by checkout — nothing creates it yet, deliberately.
 * It exists so analytics.service.ts can exclude test/QA orders from revenue
 * and order-volume aggregates *going forward*, without a backfill migration
 * guessing at which of the platform's existing orders were real. A
 * follow-up (a "mark as test" admin action, or having the verify-*.ts
 * scripts tag their own throwaway orders) can start actually setting it
 * without this field or the analytics filter needing to change.
 *
 * The others are orders that somebody in the shop wrote down (services/orderByHand.service.ts).
 */
/** Why a parcel came back, as couriers write it. */
export const comeBackReasons = ["refused", "nobody", "address", "other"] as const;
export const orderSources = ["storefront", "whatsapp", "phone", "social", "counter", "test"] as const;

const selectedOptionSchema = new Schema(
  {
    optionId: { type: String, required: true, trim: true },
    optionLabel: { type: String, required: true, trim: true },
    valueId: { type: String, required: true, trim: true },
    valueLabel: { type: String, required: true, trim: true }
  },
  {
    _id: false
  }
);

const orderItemSchema = new Schema(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    image: {
      type: String,
      default: "",
      trim: true
    },
    price: {
      type: Number,
      required: true,
      min: 0
    },
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    total: {
      type: Number,
      required: true,
      min: 0
    },
    selectedOptions: {
      type: [selectedOptionSchema],
      default: []
    },
    variantId: {
      type: String,
      default: "",
      trim: true
    },
    variantTitle: {
      type: String,
      default: "",
      trim: true
    },
    sku: {
      type: String,
      default: "",
      trim: true
    }
  },
  {
    _id: false
  }
);

const orderSchema = new Schema(
  {
    storeId: {
      type: Schema.Types.ObjectId,
      ref: "Store",
      required: true,
      index: true
    },
    /** Came after the shop wrote about a bag that was left behind. */
    broughtBack: { type: Boolean },
    /** The account that placed the order. Empty for guests, and for orders older than this field. */
    customer: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    /** Placed without an account. Nobody proved that the email is theirs, so it never unlocks this order. */
    isGuest: {
      type: Boolean,
      default: false
    },
    customerName: {
      type: String,
      required: true,
      trim: true
    },
    /** Empty for an order by phone, when nobody gave one. Then `person` says who it is. */
    customerEmail: {
      type: String,
      default: "",
      lowercase: true,
      trim: true,
      index: true
    },
    /** See utils/person.ts. Only on orders without an email. */
    person: { type: String },
    /** Empty only for a sale at the counter. */
    customerPhone: {
      type: String,
      default: "",
      trim: true,
      index: true
    },
    shippingAddress: {
      type: String,
      default: "",
      trim: true
    },
    /** Also the last part of the address. By itself for the courier's file. Empty on older orders. */
    city: {
      type: String,
      default: "",
      trim: true
    },
    /** The parts that `shippingAddress` is made of (utils/address.ts). Empty on older orders, and where a country has no such part. */
    street: { type: String, default: "", trim: true },
    region: { type: String, default: "", trim: true },
    postcode: { type: String, default: "", trim: true },
    addressCode: { type: String, default: "", trim: true },
    country: { type: String, default: "", trim: true },
    /** What the shopper wrote for the courier, such as a landmark. */
    deliveryNote: {
      type: String,
      default: "",
      trim: true,
      maxlength: 300
    },
    /** Wrap it, and what to write on the card. Null when it is no gift. */
    gift: {
      type: new Schema({ isWrapped: { type: Boolean, default: false }, message: { type: String, default: "" }, price: { type: Number, default: 0, min: 0 } }, { _id: false }),
      default: null
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (items: unknown[]) => items.length > 0,
        message: "Order must include at least one item"
      }
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0
    },
    deliveryFee: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },
    discount: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },
    /** The coupon behind the discount. Empty without one, and on orders older than this field. */
    couponCode: {
      type: String,
      default: "",
      trim: true
    },
    /** Why it is cheaper, one line for each reason; together they are the discount. Empty on older orders. */
    discountLines: {
      type: [new Schema({ label: { type: String, required: true }, amount: { type: Number, required: true, min: 0 } }, { _id: false })],
      default: []
    },
    /** Taxes and extra charges as the customer saw them. "included" ones were already in the prices. */
    taxLines: {
      type: [new Schema({ label: { type: String, required: true }, amount: { type: Number, required: true, min: 0 }, included: { type: Boolean, default: false }, /** A tax belongs to the state, a fee to the shop. Missing on older orders. */ isTax: { type: Boolean } }, { _id: false })],
      default: []
    },
    /** The part of taxLines that was added to totalAmount. */
    taxTotal: {
      type: Number,
      default: 0,
      min: 0
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0
    },
    paymentMethod: {
      type: String,
      enum: paymentMethods,
      required: true
    },
    paymentStatus: {
      type: String,
      enum: paymentStatuses,
      default: "unpaid",
      required: true
    },
    /** Money given back so far, added up from the order's payments. */
    refundedAmount: {
      type: Number,
      default: 0,
      min: 0
    },
    status: {
      type: String,
      enum: orderStatuses,
      default: "pending",
      required: true,
      index: true
    },
    /** What gift cards pay for, and what was given back as credit. See utils/order-credits.ts. */
    credits: {
      type: [new Schema({ card: { type: Schema.Types.ObjectId, ref: "GiftCard", required: true }, end: { type: String, required: true }, amount: { type: Number, required: true }, why: { type: String, enum: creditReasons, required: true }, isPresent: { type: Boolean, default: false }, at: { type: Date, required: true } }, { _id: false })],
      default: []
    },
    /** Received so far: the order's payments and its gift cards. Before the rest is paid, it is a part in advance. */
    paidSoFar: {
      type: Number,
      default: 0,
      min: 0
    },
    /** Ordered with a card that has not paid yet. Until then it is not packed, and nobody hears about it. */
    waitsForCard: { type: Boolean },
    /** A part the shop has asked for before it sends the parcel. */
    askedInAdvance: { type: Number, default: 0, min: 0 },
    /** What the shopper says about their transfer, until the shop has looked. The payment itself waits under "To check". */
    saysPaid: {
      type: new Schema({ at: { type: Date, required: true }, amount: { type: Number, required: true, min: 0 }, reference: { type: String, default: "" }, payTo: { type: String, default: "" }, state: { type: String, enum: ["waiting", "notFound"], required: true } }, { _id: false })
    },
    /** The parcel came back unopened. Such an order is cancelled too. */
    cameBack: {
      type: new Schema({ at: { type: Date, required: true }, reason: { type: String, enum: comeBackReasons, required: true }, /** Its pieces can be sold again. */ isSellable: { type: Boolean, required: true } }, { _id: false })
    },
    /** When each status was set. Missing on orders older than this field. */
    statusHistory: {
      type: [new Schema({ status: { type: String, enum: orderStatuses, required: true }, at: { type: Date, required: true } }, { _id: false })],
      default: []
    },
    /** What the shop wrote to the customer afterwards: how is it, thank you, or that something runs out. Only for the shop. */
    dayMessages: {
      type: [new Schema({ kind: { type: String, enum: dayMessageKinds, required: true }, products: { type: [{ type: Schema.Types.ObjectId, ref: "Product" }], default: [] }, at: { type: Date, required: true }, by: { type: Schema.Types.ObjectId, ref: "User" }, /** Left out on purpose. */ isSkipped: { type: Boolean, default: false } }, { _id: false })],
      default: undefined,
      select: false
    },
    /**
     * What this order costs the shop, as it was on that day. Never for shoppers, so it is only read by name.
     * Whoever wrote no costs down until later gets the ones of today instead (earnings.service.ts).
     */
    costs: {
      type: new Schema({
        lines: { type: [new Schema({ product: { type: Schema.Types.ObjectId, ref: "Product", required: true }, variantId: { type: String, default: "" }, cost: { type: Number, required: true, min: 0 } }, { _id: false })], default: undefined },
        parcel: { type: Number, min: 0 },
        back: { type: Number, min: 0 },
        /** What the courier really took for this one, all together. */
        paid: { type: Number, min: 0 }
      }, { _id: false }),
      select: false
    },
    /** What the customer needs to follow the parcel with the courier. */
    tracking: {
      courier: { type: String, default: "", trim: true },
      number: { type: String, default: "", trim: true },
      url: { type: String, default: "", trim: true }
    },
    /** Set when a cancelled order's items went back on sale, so they are never returned twice. */
    stockReturned: {
      type: Boolean,
      default: false
    },
    source: {
      type: String,
      enum: orderSources,
      default: "storefront",
      required: true,
      index: true
    },
    /** The second language of the shop, when the shopper used it. Emails about the order are in it too. A field called "language" would mean something else to the search index below. */
    shopperLanguage: { type: String, enum: ["", ...shopLanguageCodes], default: "" },
    /** Who in the shop wrote it down. */
    takenBy: {
      type: new Schema({ user: { type: Schema.Types.ObjectId, ref: "User", required: true }, name: { type: String, default: "" } }, { _id: false }),
      default: null
    },
    /** Made by the page for an order by hand: the same one twice is the same order. */
    ticket: { type: String }
  },
  {
    timestamps: true
  }
);

orderSchema.index({
  customerName: "text",
  customerEmail: "text",
  customerPhone: "text"
});
orderSchema.index({ status: 1, createdAt: -1 });
// Every tenant-scoped query on this collection carries an implicit storeId
// filter (see tenant-scope.plugin.ts) on top of whatever the caller matches.
// Without storeId leading a compound index, analytics queries that filter by
// status/createdAt (revenue sums, recent-activity feeds) can only use a
// single-field index and fall back to scanning + in-memory filtering once the
// platform has real order volume across many stores. These two cover the
// dashboard/analytics access patterns directly.
orderSchema.index({ storeId: 1, status: 1, createdAt: -1 });
orderSchema.index({ storeId: 1, createdAt: -1 });
orderSchema.index({ storeId: 1, ticket: 1 }, { unique: true, partialFilterExpression: { ticket: { $type: "string" } } });
orderSchema.index({ storeId: 1, "saysPaid.state": 1 }, { partialFilterExpression: { "saysPaid.state": { $type: "string" } } });
orderSchema.index({ storeId: 1, "cameBack.at": 1 }, { partialFilterExpression: { "cameBack.at": { $type: "date" } } });
orderSchema.index({ storeId: 1, "dayMessages.at": 1 }, { partialFilterExpression: { "dayMessages.at": { $type: "date" } } });
orderSchema.index({ storeId: 1, person: 1 }, { partialFilterExpression: { person: { $type: "string" } } });

orderSchema.plugin(tenantScopePlugin);

export type Order = InferSchemaType<typeof orderSchema> & {
  _id: Types.ObjectId;
};

export const OrderModel = model("Order", orderSchema);
