import type { QueryFilter, SortOrder } from "mongoose";
import { CartModel } from "../models/cart.model.js";
import { ContactMessageModel } from "../models/contactMessage.model.js";
import { CustomerProfileModel } from "../models/customerProfile.model.js";
import { InvoiceModel } from "../models/invoice.model.js";
import { NewsletterSubscriberModel } from "../models/newsletter.model.js";
import { OrderModel } from "../models/order.model.js";
import { ReturnRequestModel } from "../models/returnRequest.model.js";
import { ReviewModel } from "../models/review.model.js";
import { UserModel, type UserDocument } from "../models/user.model.js";
import { WishlistModel } from "../models/wishlist.model.js";
import { ApiError } from "../utils/api-error.js";
import { roundMoney } from "../utils/money.js";
import type {
  CustomerActivityQuery,
  CustomerMeQuery,
  CustomerSummaryQuery,
  ListCustomersQuery,
  UpdateCustomerInput,
  UpdateCustomerStatusInput
} from "../validations/customer.validation.js";

const normalizeEmail = (email: string) => email.trim().toLowerCase();

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getCustomerOrThrow = async (id: string) => {
  const customer = await UserModel.findOne({ _id: id, role: "customer" });
  if (!customer) throw new ApiError(404, "Customer not found");
  return customer;
};

const ensureCustomerProfile = async (customer: UserDocument, adminId?: string | null) => {
  return CustomerProfileModel.findOneAndUpdate(
    { email: customer.email },
    {
      $setOnInsert: {
        email: customer.email,
        status: customer.isActive ? "active" : "blocked",
        createdBy: adminId ?? null
      },
      $set: {
        user: customer._id,
        updatedBy: adminId ?? null
      }
    },
    { new: true, upsert: true, runValidators: true }
  );
};

const getCustomerStatsByEmail = async (email: string, userId?: string) => {
  const normalizedEmail = normalizeEmail(email);
  const [orders, invoices, returns, reviews, contacts, newsletter, wishlistCount, cart] = await Promise.all([
    OrderModel.find({ customerEmail: normalizedEmail }).sort({ createdAt: -1 }),
    InvoiceModel.find({ customerEmail: normalizedEmail }).sort({ createdAt: -1 }),
    ReturnRequestModel.find({ customerEmail: normalizedEmail }).sort({ createdAt: -1 }),
    ReviewModel.find({ customerEmail: normalizedEmail }).sort({ createdAt: -1 }),
    ContactMessageModel.find({ email: normalizedEmail }).sort({ createdAt: -1 }),
    NewsletterSubscriberModel.findOne({ email: normalizedEmail }),
    userId ? WishlistModel.countDocuments({ user: userId }) : Promise.resolve(0),
    userId ? CartModel.findOne({ user: userId }) : Promise.resolve(null)
  ]);

  const totalSpent = orders
    .filter((order) => order.status !== "cancelled")
    .reduce((total, order) => roundMoney(total + order.totalAmount), 0);
  const paidInvoices = invoices.filter((invoice) => invoice.paymentStatus === "paid");
  const totalPaid = invoices.reduce((total, invoice) => roundMoney(total + invoice.amountPaid), 0);
  const totalDue = invoices.reduce((total, invoice) => roundMoney(total + invoice.amountDue), 0);
  const totalRefunded = returns.reduce((total, request) => roundMoney(total + request.refundedAmount), 0);

  return {
    totalOrders: orders.length,
    totalSpent,
    averageOrderValue: orders.length ? roundMoney(totalSpent / orders.length) : 0,
    lastOrderAt: orders[0]?.createdAt ?? null,
    totalInvoices: invoices.length,
    paidInvoices: paidInvoices.length,
    totalPaid,
    totalDue,
    totalReturns: returns.length,
    totalRefunded,
    totalReviews: reviews.length,
    totalContactMessages: contacts.length,
    wishlistItems: wishlistCount,
    cartItems: cart?.totalItems ?? 0,
    cartSubtotal: cart?.subtotal ?? 0,
    newsletter: newsletter
      ? {
          status: newsletter.status,
          acceptsMarketing: newsletter.acceptsMarketing,
          subscribedAt: newsletter.subscribedAt,
          unsubscribedAt: newsletter.unsubscribedAt
        }
      : null
  };
};

const buildCustomerResponse = async (customer: UserDocument, adminId?: string | null) => {
  const [profile, stats] = await Promise.all([
    ensureCustomerProfile(customer, adminId),
    getCustomerStatsByEmail(customer.email, customer.id)
  ]);

  return {
    id: customer.id,
    name: customer.name,
    email: customer.email,
    role: customer.role,
    isActive: customer.isActive,
    status: profile?.status ?? (customer.isActive ? "active" : "blocked"),
    lastLoginAt: customer.lastLoginAt,
    createdAt: customer.createdAt,
    updatedAt: customer.updatedAt,
    profile: {
      id: profile?.id,
      phone: profile?.phone ?? "",
      tags: profile?.tags ?? [],
      internalNotes: profile?.internalNotes ?? "",
      lastContactedAt: profile?.lastContactedAt ?? null
    },
    stats
  };
};

const buildEmailCustomerResponse = async (email: string, adminId?: string | null) => {
  const normalizedEmail = normalizeEmail(email);
  const customer = await UserModel.findOne({ email: normalizedEmail, role: "customer" });
  if (customer) return buildCustomerResponse(customer, adminId);

  const [profile, hasOrder, hasInvoice, hasReturn, hasReview, hasContact, newsletter] = await Promise.all([
    CustomerProfileModel.findOne({ email: normalizedEmail }),
    OrderModel.exists({ customerEmail: normalizedEmail }),
    InvoiceModel.exists({ customerEmail: normalizedEmail }),
    ReturnRequestModel.exists({ customerEmail: normalizedEmail }),
    ReviewModel.exists({ customerEmail: normalizedEmail }),
    ContactMessageModel.exists({ email: normalizedEmail }),
    NewsletterSubscriberModel.findOne({ email: normalizedEmail })
  ]);

  if (!profile && !hasOrder && !hasInvoice && !hasReturn && !hasReview && !hasContact && !newsletter) {
    throw new ApiError(404, "Customer not found");
  }

  return {
    id: null,
    name: newsletter?.name || normalizedEmail,
    email: normalizedEmail,
    role: "guest",
    isActive: profile?.status !== "blocked",
    status: profile?.status ?? "active",
    lastLoginAt: null,
    createdAt: profile?.createdAt ?? newsletter?.createdAt ?? null,
    updatedAt: profile?.updatedAt ?? newsletter?.updatedAt ?? null,
    profile: {
      id: profile?.id,
      phone: profile?.phone || newsletter?.phone || "",
      tags: profile?.tags ?? [],
      internalNotes: profile?.internalNotes ?? "",
      lastContactedAt: profile?.lastContactedAt ?? null
    },
    stats: await getCustomerStatsByEmail(normalizedEmail)
  };
};

export const listCustomers = async (query: ListCustomersQuery, adminId?: string | null) => {
  const filter: QueryFilter<UserDocument> = { role: "customer" };
  if (query.search) {
    const pattern = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [{ name: pattern }, { email: pattern }];
  }
  if (query.isActive !== undefined) filter.isActive = query.isActive;

  if (query.status || query.tag) {
    const profileFilter: QueryFilter<unknown> = {};
    if (query.status) profileFilter.status = query.status;
    if (query.tag) profileFilter.tags = query.tag;
    const profiles = await CustomerProfileModel.find(profileFilter).select("email");
    filter.email = { $in: profiles.map((profile) => profile.email) };
  }

  const skip = (query.page - 1) * query.limit;
  const sort: Record<string, SortOrder> = { [query.sortBy]: query.sortOrder === "asc" ? 1 : -1 };
  const [customers, total] = await Promise.all([
    UserModel.find(filter).sort(sort).skip(skip).limit(query.limit),
    UserModel.countDocuments(filter)
  ]);

  return {
    customers: await Promise.all(customers.map((customer) => buildCustomerResponse(customer, adminId))),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    }
  };
};

export const getCustomerById = async (id: string, adminId?: string | null) => {
  const customer = await getCustomerOrThrow(id);
  return buildCustomerResponse(customer, adminId);
};

export const getCustomerByEmail = (email: string, adminId?: string | null) => buildEmailCustomerResponse(email, adminId);

export const getAuthenticatedCustomerAccount = async (userId: string, query: CustomerMeQuery) => {
  const customer = await getCustomerOrThrow(userId);
  const [cart, wishlistItems, orders] = await Promise.all([
    CartModel.findOne({ user: customer._id }).select("totalItems subtotal").lean(),
    WishlistModel.countDocuments({ user: customer._id }),
    // Anyone can register with somebody else's email, so an email alone only matches old orders,
    // which could only be placed with an account.
    OrderModel.find({ $or: [{ customer: customer._id }, { customer: null, isGuest: { $ne: true }, customerEmail: normalizeEmail(customer.email) }] })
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

export const updateCustomer = async (id: string, input: UpdateCustomerInput, adminId: string) => {
  const customer = await getCustomerOrThrow(id);
  const profile = await CustomerProfileModel.findOneAndUpdate(
    { email: customer.email },
    {
      $set: {
        user: customer._id,
        email: customer.email,
        ...(input.phone !== undefined ? { phone: input.phone } : {}),
        ...(input.tags !== undefined ? { tags: input.tags } : {}),
        ...(input.internalNotes !== undefined ? { internalNotes: input.internalNotes } : {}),
        ...(input.lastContactedAt !== undefined ? { lastContactedAt: input.lastContactedAt } : {}),
        updatedBy: adminId
      },
      $setOnInsert: {
        status: customer.isActive ? "active" : "blocked",
        createdBy: adminId
      }
    },
    { new: true, upsert: true, runValidators: true }
  );

  return {
    customer: await buildCustomerResponse(customer, adminId),
    profile
  };
};

export const updateCustomerStatus = async (id: string, input: UpdateCustomerStatusInput, adminId: string) => {
  const customer = await getCustomerOrThrow(id);
  customer.isActive = input.status === "active";
  await customer.save();

  const profile = await CustomerProfileModel.findOneAndUpdate(
    { email: customer.email },
    {
      $set: {
        user: customer._id,
        email: customer.email,
        status: input.status,
        updatedBy: adminId,
        ...(input.reason ? { internalNotes: input.reason } : {})
      },
      $setOnInsert: {
        createdBy: adminId
      }
    },
    { new: true, upsert: true, runValidators: true }
  );

  return {
    customer: await buildCustomerResponse(customer, adminId),
    profile
  };
};

export const getCustomerOrders = async (id: string) => {
  const customer = await getCustomerOrThrow(id);
  return { orders: await OrderModel.find({ customerEmail: customer.email }).sort({ createdAt: -1 }) };
};

export const getCustomerInvoices = async (id: string) => {
  const customer = await getCustomerOrThrow(id);
  return { invoices: await InvoiceModel.find({ customerEmail: customer.email }).sort({ createdAt: -1 }) };
};

export const getCustomerReturns = async (id: string) => {
  const customer = await getCustomerOrThrow(id);
  return { requests: await ReturnRequestModel.find({ customerEmail: customer.email }).sort({ createdAt: -1 }) };
};

export const getCustomerReviews = async (id: string) => {
  const customer = await getCustomerOrThrow(id);
  return { reviews: await ReviewModel.find({ customerEmail: customer.email }).sort({ createdAt: -1 }) };
};

export const getCustomerActivity = async (id: string, query: CustomerActivityQuery) => {
  const customer = await getCustomerOrThrow(id);
  const limit = query.limit;
  const [orders, invoices, returns, reviews, contacts] = await Promise.all([
    OrderModel.find({ customerEmail: customer.email }).sort({ createdAt: -1 }).limit(limit),
    InvoiceModel.find({ customerEmail: customer.email }).sort({ createdAt: -1 }).limit(limit),
    ReturnRequestModel.find({ customerEmail: customer.email }).sort({ createdAt: -1 }).limit(limit),
    ReviewModel.find({ customerEmail: customer.email }).sort({ createdAt: -1 }).limit(limit),
    ContactMessageModel.find({ email: customer.email }).sort({ createdAt: -1 }).limit(limit)
  ]);

  const activity = [
    ...orders.map((order) => ({ type: "order", title: `Order ${order.id}`, date: order.createdAt, data: order })),
    ...invoices.map((invoice) => ({ type: "invoice", title: invoice.invoiceNumber, date: invoice.createdAt, data: invoice })),
    ...returns.map((request) => ({ type: "return", title: request.requestNumber, date: request.createdAt, data: request })),
    ...reviews.map((review) => ({ type: "review", title: review.title || "Product review", date: review.createdAt, data: review })),
    ...contacts.map((message) => ({ type: "contact", title: message.subject, date: message.createdAt, data: message }))
  ]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, limit);

  return { activity };
};

export const getCustomerSummary = async (query: CustomerSummaryQuery) => {
  const dateFilter = query.dateFrom || query.dateTo ? { createdAt: { ...(query.dateFrom ? { $gte: query.dateFrom } : {}), ...(query.dateTo ? { $lte: query.dateTo } : {}) } } : {};
  const [totalCustomers, activeCustomers, blockedProfiles, orders, returns, newsletterSubscribers, recentCustomers] = await Promise.all([
    UserModel.countDocuments({ role: "customer", ...dateFilter }),
    UserModel.countDocuments({ role: "customer", isActive: true, ...dateFilter }),
    CustomerProfileModel.countDocuments({ status: "blocked" }),
    OrderModel.find(dateFilter).select("totalAmount status"),
    ReturnRequestModel.find(dateFilter).select("requestedRefundAmount refundedAmount"),
    NewsletterSubscriberModel.countDocuments({ status: "subscribed" }),
    UserModel.find({ role: "customer" }).sort({ createdAt: -1 }).limit(10)
  ]);

  const totalRevenue = orders.filter((order) => order.status !== "cancelled").reduce((total, order) => roundMoney(total + order.totalAmount), 0);
  const totalRefunded = returns.reduce((total, request) => roundMoney(total + request.refundedAmount), 0);

  return {
    summary: {
      totalCustomers,
      activeCustomers,
      inactiveCustomers: totalCustomers - activeCustomers,
      blockedCustomers: blockedProfiles,
      newsletterSubscribers,
      totalOrders: orders.length,
      totalRevenue,
      totalReturnRequests: returns.length,
      totalRefunded
    },
    recentCustomers
  };
};
