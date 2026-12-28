import { Types, type PipelineStage } from "mongoose";
import { requireStoreId } from "../context/tenant-context.js";
import { CartModel } from "../models/cart.model.js";
import { ContactMessageModel } from "../models/contactMessage.model.js";
import { CustomerProfileModel } from "../models/customerProfile.model.js";
import { OrderModel } from "../models/order.model.js";
import { ReturnRequestModel } from "../models/returnRequest.model.js";
import { ReviewModel } from "../models/review.model.js";
import { UserModel } from "../models/user.model.js";
import { WishlistModel } from "../models/wishlist.model.js";
import { ApiError } from "../utils/api-error.js";
import { roundMoney } from "../utils/money.js";
import { isEmailKey, ordersOfPerson, ordersOfSomebody, personKey } from "../utils/person.js";
import { phonePattern } from "../utils/phone-search.js";
import type { CustomerMeQuery, ListCustomersQuery, UpdateCustomerInput } from "../validations/customer.validation.js";
import { keptPart, notTestOrderFilter } from "./analytics.service.js";
import { allowMessages, readWhoSaidNo, sayNo } from "./saidNo.service.js";

const normalizeEmail = (email: string) => email.trim().toLowerCase();

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Somebody who bought here or has an account. The email is what makes two orders the same person, or the phone of somebody who gave none. */
type Person = {
  _id: string;
  name: string | null;
  phone: string | null;
  account: Types.ObjectId | null;
  isActive: boolean | null;
  joinedAt: Date | null;
  lastOrderAt: Date | null;
  /** Without cancelled ones. */
  orders: number;
  /** Not delivered yet. */
  open: number;
  cancelled: number;
  /** Parcels nobody took. They are cancelled ones too. */
  cameBack: number;
  spent: number;
};

const countIf = (condition: object) => ({ $sum: { $cond: [condition, 1, 0] } });

/**
 * Most people buy without an account, so the list is made from the orders and the accounts together.
 * Money counts as in the reports: delivered, and not given back.
 */
const people = (email?: string): PipelineStage[] => [
  { $match: { ...notTestOrderFilter, ...(email ? ordersOfPerson(email) : ordersOfSomebody) } },
  { $sort: { createdAt: 1 } },
  {
    $group: {
      _id: personKey,
      name: { $last: "$customerName" },
      phone: { $last: "$customerPhone" },
      lastOrderAt: { $last: "$createdAt" },
      orders: countIf({ $ne: ["$status", "cancelled"] }),
      open: countIf({ $not: [{ $in: ["$status", ["delivered", "cancelled"]] }] }),
      cancelled: countIf({ $eq: ["$status", "cancelled"] }),
      cameBack: countIf({ $gt: ["$cameBack.at", null] }),
      spent: { $sum: { $cond: [{ $eq: ["$status", "delivered"] }, keptPart, 0] } }
    }
  },
  {
    $unionWith: {
      coll: UserModel.collection.name,
      pipeline: [
        // The plugin that keeps shops apart does not reach in here.
        { $match: { storeId: new Types.ObjectId(requireStoreId()), role: "customer", ...(email ? { email } : {}) } },
        { $project: { _id: "$email", account: "$_id", accountName: "$name", isActive: "$isActive", joinedAt: "$createdAt" } }
      ]
    }
  },
  {
    $group: {
      _id: "$_id",
      ...Object.fromEntries(["name", "accountName", "phone", "account", "isActive", "joinedAt", "lastOrderAt"].map((field) => [field, { $max: `$${field}` }])),
      ...Object.fromEntries(["orders", "open", "cancelled", "cameBack", "spent"].map((field) => [field, { $sum: `$${field}` }]))
    }
  },
  { $set: { name: { $ifNull: ["$name", "$accountName"] }, seenAt: { $max: ["$lastOrderAt", "$joinedAt"] } } }
];

const shown = { all: {}, again: { orders: { $gte: 2 } }, none: { orders: 0 } } as const;
const sorted = { recent: { seenAt: -1 }, spent: { spent: -1 }, orders: { orders: -1 }, name: { lowerName: 1 } } as const;

type Profile = { phone?: string; tags?: string[] } | null | undefined;
const describePerson = (person: Person, profile: Profile) => ({
  /** For the address of their page. */
  key: person._id,
  email: isEmailKey(person._id) ? person._id : "",
  name: person.name || person._id,
  // What the owner typed is newer than what stood on an order.
  phone: profile?.phone || person.phone || "",
  tags: profile?.tags ?? [],
  hasAccount: Boolean(person.account),
  isBlocked: person.isActive === false,
  joinedAt: person.joinedAt,
  lastOrderAt: person.lastOrderAt,
  orders: person.orders,
  open: person.open,
  cancelled: person.cancelled,
  cameBack: person.cameBack,
  spent: roundMoney(person.spent)
});

export const listCustomers = async (query: ListCustomersQuery) => {
  let found: PipelineStage.Match["$match"] = {};
  if (query.search) {
    const words = new RegExp(escapeRegex(query.search), "i");
    const phone = phonePattern(query.search);
    // A tag or a note, such as "wholesale", finds its people too.
    const noted = await CustomerProfileModel.find({ $or: [{ tags: words }, { internalNotes: words }, ...(phone ? [{ phone }] : [])] }).distinct("email");
    found = { $or: [{ name: words }, { accountName: words }, { _id: words }, { _id: { $in: noted } }, ...(phone ? [{ phone }] : [])] };
  }

  const [result] = await OrderModel.aggregate<{ people: Person[]; counts: Array<{ all: number; again: number; none: number }> }>([
    ...people(),
    { $match: found },
    {
      $facet: {
        counts: [{ $group: { _id: null, all: { $sum: 1 }, again: countIf({ $gte: ["$orders", 2] }), none: countIf({ $eq: ["$orders", 0] }) } }],
        people: [
          { $match: shown[query.show] },
          ...(query.sort === "name" ? [{ $set: { lowerName: { $toLower: "$name" } } }] : []),
          { $sort: { ...sorted[query.sort], _id: 1 } },
          { $skip: (query.page - 1) * query.limit },
          { $limit: query.limit }
        ]
      }
    }
  ]);
  const { all = 0, again = 0, none = 0 } = result?.counts[0] ?? {};
  const counts = { all, again, none };
  const page = result?.people ?? [];
  const profiles = await CustomerProfileModel.find({ email: { $in: page.map(({ _id }) => _id) } }).select("email phone tags").lean();
  const profileOf = new Map(profiles.map((profile) => [profile.email, profile]));

  return {
    customers: page.map((person) => describePerson(person, profileOf.get(person._id))),
    counts,
    pagination: { page: query.page, limit: query.limit, total: counts[query.show], totalPages: Math.ceil(counts[query.show] / query.limit) }
  };
};

/** For the file with all people, in the order of their emails, so that no part misses or repeats somebody. */
export const listEverybody = async (page: number, atOnce: number) => {
  const found = await OrderModel.aggregate<Person>([...people(), { $sort: { _id: 1 } }, { $skip: (page - 1) * atOnce }, { $limit: atOnce }]);
  const profiles = await CustomerProfileModel.find({ email: { $in: found.map(({ _id }) => _id) } }).select("email phone tags").lean();
  const profileOf = new Map(profiles.map((profile) => [profile.email, profile]));
  return found.map((person) => describePerson(person, profileOf.get(person._id)));
};

const mostOrders = 50;

/** An invoice only knows the phone of somebody whose earlier order had an email. */
const findPerson = async (address: string) => {
  const key = normalizeEmail(address);
  if (isEmailKey(key) || (await OrderModel.exists({ person: key }))) return key;
  const order = await OrderModel.findOne({ customerPhone: phonePattern(key)! }).sort({ createdAt: -1 }).select("customerEmail person").lean();
  return order?.person || order?.customerEmail || key;
};

/** Everything the shop knows about one person. */
export const getCustomerByEmail = async (address: string) => {
  const email = await findPerson(address);
  const isEmail = isEmailKey(email);
  const [saidNo, [person], profile, orders, returns, reviews, messages] = await Promise.all([
    readWhoSaidNo(),
    OrderModel.aggregate<Person>(people(email)),
    CustomerProfileModel.findOne({ email }).select("phone tags internalNotes").lean(),
    OrderModel.find({ ...notTestOrderFilter, ...ordersOfPerson(email) }).sort({ createdAt: -1 }).limit(mostOrders).lean(),
    ReturnRequestModel.find(isEmail ? { customerEmail: email } : { customerPhone: phonePattern(email)! }).sort({ createdAt: -1 }).limit(10).select("requestNumber requestType requestStatus refundStatus returnStatus approvedRefundAmount createdAt").lean(),
    isEmail ? ReviewModel.find({ customerEmail: email }).sort({ createdAt: -1 }).limit(10).select("rating title comment status createdAt").lean() : [],
    ContactMessageModel.find(isEmail ? { email } : { phone: phonePattern(email)! }).sort({ createdAt: -1 }).limit(10).select("subject message status createdAt").lean()
  ]);
  if (!person) throw new ApiError(404, "Customer not found");

  const customer = describePerson(person, profile);
  return { customer: { ...customer, notes: profile?.internalNotes ?? "", noMessages: !customer.isBlocked && saidNo({ person: email, customerPhone: customer.phone }) }, orders, returns, reviews, messages };
};

export const getAuthenticatedCustomerAccount = async (userId: string, query: CustomerMeQuery) => {
  const customer = await UserModel.findOne({ _id: userId, role: "customer" });
  if (!customer) throw new ApiError(404, "Customer not found");
  const [cart, wishlistItems, orders] = await Promise.all([
    CartModel.findOne({ user: customer._id }).select("totalItems subtotal").lean(),
    WishlistModel.countDocuments({ user: customer._id }),
    // Anyone can register with somebody else's email, so an email alone only matches old orders,
    // which could only be placed with an account.
    OrderModel.find({ $or: [{ customer: customer._id }, { customer: null, isGuest: { $ne: true }, customerEmail: normalizeEmail(customer.email) }] })
      // Notes of the shop for itself.
      .select("-takenBy -ticket -person -cameBack")
      .sort({ createdAt: -1 })
      .limit(query.limit)
  ]);

  // Not the admin's view of a customer, which holds the shop's private notes and tags.
  return {
    customer: {
      id: customer.id,
      name: customer.name,
      email: customer.email,
      role: customer.role,
      isActive: customer.isActive,
      createdAt: customer.createdAt,
      stats: { cartItems: cart?.totalItems ?? 0, cartSubtotal: cart?.subtotal ?? 0, wishlistItems }
    },
    orders
  };
};

/** The shop's own notes about a person, and whether their account may sign in. */
export const updateCustomer = async (address: string, input: UpdateCustomerInput, adminId: string) => {
  const email = await findPerson(address);
  const account = await UserModel.findOne({ email, role: "customer" });
  if (!account && !(await OrderModel.exists(ordersOfPerson(email)))) throw new ApiError(404, "Customer not found");
  if (input.isBlocked !== undefined) {
    if (!account) throw new ApiError(400, "This person buys without an account, so there is no sign-in to block");
    account.isActive = !input.isBlocked;
    await account.save();
  }

  await CustomerProfileModel.findOneAndUpdate(
    { email },
    {
      $set: {
        ...(account ? { user: account._id } : {}),
        ...(input.phone !== undefined ? { phone: input.phone } : {}),
        ...(input.tags !== undefined ? { tags: input.tags } : {}),
        ...(input.notes !== undefined ? { internalNotes: input.notes } : {}),
        ...(input.isBlocked !== undefined ? { status: input.isBlocked ? "blocked" : "active" } : {}),
        updatedBy: adminId
      },
      $setOnInsert: { email, createdBy: adminId }
    },
    { upsert: true, runValidators: true }
  );
  if (input.noMessages !== undefined) {
    const { customer } = await getCustomerByEmail(email);
    if (input.noMessages) await sayNo({ person: email, customerPhone: customer.phone });
    else await allowMessages({ email, phone: customer.phone });
  }
  return getCustomerByEmail(email);
};
