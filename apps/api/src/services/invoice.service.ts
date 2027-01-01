import type { ClientSession, QueryFilter, SortOrder, Types } from "mongoose";
import { InvoiceHistoryModel, type InvoiceHistory } from "../models/invoiceHistory.model.js";
import { InvoiceModel, type Invoice } from "../models/invoice.model.js";
import { OrderModel, type Order } from "../models/order.model.js";
import { PaymentTransactionModel } from "../models/paymentTransaction.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { ApiError } from "../utils/api-error.js";
import { discountLinesOf } from "../utils/discountLines.js";
import { nextDocumentNumber, saveWithNumber } from "../utils/document-number.js";
import { roundMoney } from "../utils/money.js";
import { creditMoney } from "../utils/order-credits.js";
import { phonePattern } from "../utils/phone-search.js";
import type {
  CancelInvoiceInput,
  CreateInvoiceInput,
  DeleteInvoiceQuery,
  ListInvoicesQuery,
  MarkInvoicePaidInput,
  MarkInvoiceUnpaidInput,
  UpdateInvoiceInput,
  UpdateInvoiceStatusInput
} from "../validations/invoice.validation.js";

type InvoiceHistorySnapshot = Pick<
  Invoice,
  "invoiceStatus" | "paymentStatus" | "amountPaid" | "amountDue"
>;

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const generateInvoiceNumber = async (prefix = "INV") => {
  return nextDocumentNumber(prefix, async (pattern) => (await InvoiceModel.findOne({ invoiceNumber: pattern }).sort({ invoiceNumber: -1 }).select("invoiceNumber").lean())?.invoiceNumber);
};

export const calculateInvoiceTotals = (input: CreateInvoiceInput) => {
  const items = input.items.map((item) => ({
    ...item,
    total: roundMoney(item.total ?? item.quantity * item.unitPrice - item.discountAmount + item.taxAmount)
  }));
  const subtotal = roundMoney(input.subtotal ?? items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0));
  const grandTotal = roundMoney(subtotal - input.discountAmount + input.shippingFee + input.taxAmount + input.serviceFee + input.totalFees);
  const amountPaid = roundMoney(input.amountPaid);
  if (amountPaid > grandTotal) throw new ApiError(400, "Amount paid cannot exceed grand total");
  return { items, subtotal, grandTotal, amountPaid, amountDue: roundMoney(grandTotal - amountPaid) };
};

export const createInvoiceHistory = async (input: {
  invoice: Invoice;
  actionType: InvoiceHistory["actionType"];
  performedBy: string;
  reason?: string;
  note?: string;
  before?: InvoiceHistorySnapshot;
}) => {
  return InvoiceHistoryModel.create({
    invoice: input.invoice._id,
    invoiceNumber: input.invoice.invoiceNumber,
    orderId: input.invoice.orderId,
    actionType: input.actionType,
    statusBefore: input.before?.invoiceStatus ?? "",
    statusAfter: input.invoice.invoiceStatus,
    paymentStatusBefore: input.before?.paymentStatus ?? "",
    paymentStatusAfter: input.invoice.paymentStatus,
    amountPaidBefore: input.before?.amountPaid ?? 0,
    amountPaidAfter: input.invoice.amountPaid,
    amountDueBefore: input.before?.amountDue ?? 0,
    amountDueAfter: input.invoice.amountDue,
    reason: input.reason ?? "",
    note: input.note ?? "",
    performedBy: input.performedBy
  });
};

const getInvoiceOrThrow = async (id: string) => {
  const invoice = await InvoiceModel.findById(id);
  if (!invoice) throw new ApiError(404, "Invoice not found");
  return invoice;
};

const ensureInvoiceNumberUnique = async (invoiceNumber: string, invoiceId?: string) => {
  const exists = await InvoiceModel.exists({ ...(invoiceId ? { _id: { $ne: invoiceId } } : {}), invoiceNumber });
  if (exists) throw new ApiError(409, "Invoice number already exists");
};

export const createInvoice = async (input: CreateInvoiceInput, userId: string) => {
  if (input.orderId && !(await OrderModel.exists({ _id: input.orderId }))) throw new ApiError(404, "Order not found");
  if (input.invoiceNumber) await ensureInvoiceNumberUnique(input.invoiceNumber);
  const totals = calculateInvoiceTotals(input);
  const invoice = await saveWithNumber("invoiceNumber", input.invoiceNumber, () => generateInvoiceNumber(input.invoicePrefix), (invoiceNumber) => InvoiceModel.create({
    ...input,
    invoiceNumber,
    items: totals.items,
    subtotal: totals.subtotal,
    grandTotal: totals.grandTotal,
    amountPaid: totals.amountPaid,
    amountDue: totals.amountDue,
    paymentStatus: totals.amountDue === 0 ? "paid" : input.paymentStatus,
    invoiceStatus: totals.amountDue === 0 ? "paid" : input.invoiceStatus,
    paidAt: totals.amountDue === 0 ? new Date() : null,
    createdBy: userId,
    issuedBy: userId,
    updatedBy: userId
  }));
  await createInvoiceHistory({ invoice, actionType: "create", performedBy: userId });
  return invoice;
};

const invoicePaymentMethodOf = { cash_on_delivery: "cod", bank_transfer: "bank_transfer", card: "card", cash: "cash", store_credit: "other" } as const;

/** An invoice that says exactly what the order says. */
export const invoiceInputFromOrder = (order: Order, { currency, received }: { currency: string; received: number }): CreateInvoiceInput => {
  const amountPaid = roundMoney(Math.min(received, order.totalAmount));
  const address = {
    fullName: order.customerName,
    phone: order.customerPhone,
    addressLine1: order.shippingAddress,
    addressLine2: "",
    city: "",
    province: "",
    postalCode: "",
    country: ""
  };
  return {
    invoicePrefix: "INV",
    invoiceDate: new Date(),
    dueDate: null,
    orderId: String(order._id),
    customerId: order.customer ? String(order.customer) : null,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    customerPhone: order.customerPhone,
    billingAddress: address,
    shippingAddress: address,
    items: order.items.map((item) => {
      const options = (item.selectedOptions ?? []).map((option) => `${option.optionLabel}: ${option.valueLabel}`).join(", ");
      return {
        productId: String(item.product),
        name: options ? `${item.name} (${options})` : item.name,
        sku: item.sku ?? "",
        quantity: item.quantity,
        unitPrice: item.price,
        discountAmount: 0,
        taxAmount: 0,
        total: item.total,
        snapshot: {}
      };
    }),
    subtotal: order.subtotal,
    discountAmount: order.discount,
    discountLines: discountLinesOf(order).map(({ label, amount }) => ({ label, amount })),
    shippingFee: order.deliveryFee,
    taxAmount: order.taxTotal ?? 0,
    serviceFee: 0,
    totalFees: 0,
    amountPaid,
    currency,
    taxBreakdown: (order.taxLines ?? []).map(({ label, amount, included }) => ({ label, amount, included })),
    shippingSnapshot: {},
    paymentStatus: amountPaid > 0 ? "partially_paid" : "unpaid",
    paymentMethod: invoicePaymentMethodOf[order.paymentMethod],
    paymentReference: "",
    invoiceStatus: amountPaid > 0 ? "partially_paid" : "issued",
    notes: "",
    termsAndConditions: "",
    internalNotes: ""
  };
};

/** The invoice of an order: the one it has already, or a new one. */
export const createInvoiceForOrder = async (orderId: string, userId: string) => {
  const order = await OrderModel.findById(orderId).lean<Order>();
  if (!order) throw new ApiError(404, "Order not found");

  const existing = await InvoiceModel.findOne({ orderId, invoiceStatus: { $nin: ["cancelled", "void"] } }).sort({ createdAt: -1 });
  if (existing) return { invoice: existing, created: false };
  if (order.status === "cancelled") throw new ApiError(400, "This order was called off, so it needs no invoice");
  if (order.paymentStatus === "refunded") throw new ApiError(400, "The money for this order was given back, so it needs no invoice");

  const [payments, settings] = await Promise.all([
    PaymentTransactionModel.find({ orderId, paymentStatus: { $in: ["paid", "verified", "partially_refunded"] } }).select("amount invoiceId").lean(),
    SettingsModel.findOne().select("currency").lean()
  ]);
  const received = order.paymentStatus === "paid" ? order.totalAmount : payments.reduce((sum, payment) => sum + payment.amount, creditMoney(order).paid);
  const invoice = await createInvoice(invoiceInputFromOrder(order, { currency: settings?.currency || "PKR", received }), userId);

  // So a refund of this money later reaches the invoice too.
  // And one that waits to be checked now.
  await PaymentTransactionModel.updateMany({ orderId, invoiceId: null, paymentStatus: { $in: ["pending", "paid", "verified", "partially_refunded"] } }, { invoiceId: invoice._id });
  return { invoice, created: true };
};

/** Nobody pays for a cancelled order. An invoice with money on it stays, because that money has to go back first. */
export const cancelOpenInvoicesOfOrder = async (orderId: Types.ObjectId, session: ClientSession, /** What went back to gift cards. */ creditBack = 0) => {
  await InvoiceModel.updateMany(
    { orderId, amountPaid: { $lte: creditBack }, invoiceStatus: { $in: ["draft", "issued", "sent", "overdue", ...(creditBack ? (["paid", "partially_paid"] as const) : [])] } },
    { invoiceStatus: "cancelled", paymentStatus: "cancelled", isCancelled: true, cancelledAt: new Date(), cancellationReason: "Order cancelled" },
    { session }
  );
};

const goneStatuses: Invoice["invoiceStatus"][] = ["cancelled", "void", "refunded"];
/** A cancelled invoice is in neither of the first two, whatever was paid on it. */
const folders: Record<NonNullable<ListInvoicesQuery["folder"]>, QueryFilter<Invoice>> = {
  unpaid: { invoiceStatus: { $nin: goneStatuses }, paymentStatus: { $ne: "paid" } },
  paid: { invoiceStatus: { $nin: goneStatuses }, paymentStatus: "paid" },
  cancelled: { invoiceStatus: { $in: goneStatuses } }
};

const countFolders = async () => {
  const [unpaid, paid, cancelled] = await Promise.all([folders.unpaid, folders.paid, folders.cancelled].map((filter) => InvoiceModel.countDocuments(filter)));
  return { unpaid, paid, cancelled };
};

const buildInvoiceFilter = (query: ListInvoicesQuery): QueryFilter<Invoice> => {
  const filter: QueryFilter<Invoice> = {};
  if (query.invoiceStatus) filter.invoiceStatus = query.invoiceStatus;
  if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;
  if (query.paymentMethod) filter.paymentMethod = query.paymentMethod;
  if (query.customerEmail) filter.customerEmail = query.customerEmail.toLowerCase();
  if (query.orderId) filter.orderId = query.orderId;
  if (query.dateFrom || query.dateTo) filter.invoiceDate = { ...(query.dateFrom ? { $gte: query.dateFrom } : {}), ...(query.dateTo ? { $lte: query.dateTo } : {}) };
  if (query.minAmount || query.maxAmount) filter.grandTotal = { ...(query.minAmount ? { $gte: query.minAmount } : {}), ...(query.maxAmount ? { $lte: query.maxAmount } : {}) };
  if (query.search) {
    const pattern = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [{ invoiceNumber: pattern }, { customerName: pattern }, { customerEmail: pattern }, { customerPhone: phonePattern(query.search) ?? pattern }, { paymentReference: pattern }, { notes: pattern }, { internalNotes: pattern }];
  }
  return filter;
};

const invoiceSort = (query: ListInvoicesQuery): Record<string, SortOrder> => ({ [query.sortBy]: query.sortOrder === "asc" ? 1 : -1 });

const invoiceSummary = async (filter: QueryFilter<Invoice> = {}) => {
  const invoices = await InvoiceModel.find(filter).select("invoiceStatus paymentStatus grandTotal amountPaid amountDue");
  return invoices.reduce((summary, invoice) => {
    summary.total += 1;
    if (invoice.invoiceStatus === "draft") summary.draft += 1;
    if (invoice.invoiceStatus === "issued") summary.issued += 1;
    if (invoice.paymentStatus === "paid") summary.paid += 1;
    if (invoice.paymentStatus === "unpaid") summary.unpaid += 1;
    if (invoice.invoiceStatus === "cancelled") summary.cancelled += 1;
    // Nobody owes or paid anything on these any more.
    if (["cancelled", "void", "refunded"].includes(invoice.invoiceStatus)) return summary;
    summary.totalAmount = roundMoney(summary.totalAmount + invoice.grandTotal);
    summary.totalPaid = roundMoney(summary.totalPaid + invoice.amountPaid);
    summary.totalDue = roundMoney(summary.totalDue + invoice.amountDue);
    return summary;
  }, { total: 0, draft: 0, issued: 0, paid: 0, unpaid: 0, cancelled: 0, totalAmount: 0, totalPaid: 0, totalDue: 0 });
};

export const listInvoices = async (query: ListInvoicesQuery) => {
  const filter = buildInvoiceFilter(query);
  const skip = (query.page - 1) * query.limit;
  const [invoices, total, summary, folderCounts] = await Promise.all([
    InvoiceModel.find(filter).sort(invoiceSort(query)).skip(skip).limit(query.limit),
    InvoiceModel.countDocuments(filter),
    invoiceSummary(filter),
    countFolders()
  ]);
  return { invoices, pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) }, summary, folders: folderCounts };
};

export const getInvoiceById = async (id: string) => getInvoiceOrThrow(id);
export const getInvoiceByNumber = async (invoiceNumber: string) => {
  const invoice = await InvoiceModel.findOne({ invoiceNumber });
  if (!invoice) throw new ApiError(404, "Invoice not found");
  return invoice;
};
export const getInvoicesByOrder = async (orderId: string) => ({ invoices: await InvoiceModel.find({ orderId }).sort({ createdAt: -1 }) });

export const updateInvoice = async (id: string, input: UpdateInvoiceInput, userId: string) => {
  const before = await getInvoiceOrThrow(id);
  const previousInvoice = before.toObject();
  const invoice = await InvoiceModel.findByIdAndUpdate(id, { ...input, updatedBy: userId }, { returnDocument: "after", runValidators: true });
  if (!invoice) throw new ApiError(404, "Invoice not found");
  await createInvoiceHistory({ invoice, before: previousInvoice, actionType: "update", performedBy: userId });
  return invoice;
};

export const updateInvoiceStatus = async (id: string, input: UpdateInvoiceStatusInput, userId: string) => {
  const invoice = await getInvoiceOrThrow(id);
  const previousInvoice = invoice.toObject();
  if (["cancelled", "void"].includes(invoice.invoiceStatus)) throw new ApiError(400, "An invoice that no longer counts cannot be changed");
  invoice.invoiceStatus = input.invoiceStatus;
  invoice.set({ updatedBy: userId });
  if (input.invoiceStatus === "cancelled") {
    invoice.isCancelled = true;
    invoice.cancelledAt = new Date();
  }
  await invoice.save();
  const history = await createInvoiceHistory({ invoice, before: previousInvoice, actionType: "status_change", performedBy: userId, reason: input.reason, note: input.note });
  return { invoice, history };
};

export const markInvoicePaid = async (id: string, input: MarkInvoicePaidInput, userId: string) => {
  const invoice = await getInvoiceOrThrow(id);
  const previousInvoice = invoice.toObject();
  const newPaid = roundMoney(invoice.amountPaid + input.amountPaid);
  if (newPaid > invoice.grandTotal) throw new ApiError(400, "Amount paid cannot exceed grand total");
  invoice.amountPaid = newPaid;
  invoice.amountDue = roundMoney(invoice.grandTotal - newPaid);
  invoice.paymentStatus = invoice.amountDue === 0 ? "paid" : "partially_paid";
  invoice.invoiceStatus = invoice.amountDue === 0 ? "paid" : "partially_paid";
  invoice.paidAt = invoice.amountDue === 0 ? new Date() : invoice.paidAt;
  invoice.paymentMethod = input.paymentMethod ?? invoice.paymentMethod;
  invoice.paymentReference = input.paymentReference || invoice.paymentReference;
  invoice.set({ updatedBy: userId });
  await invoice.save();
  const history = await createInvoiceHistory({ invoice, before: previousInvoice, actionType: invoice.amountDue === 0 ? "mark_paid" : "partial_payment", performedBy: userId, note: input.note });
  return { invoice, history };
};

export const markInvoiceUnpaid = async (id: string, input: MarkInvoiceUnpaidInput, userId: string) => {
  const invoice = await getInvoiceOrThrow(id);
  const previousInvoice = invoice.toObject();
  invoice.amountPaid = 0;
  invoice.amountDue = invoice.grandTotal;
  invoice.paymentStatus = "unpaid";
  if (!["cancelled", "void"].includes(invoice.invoiceStatus)) invoice.invoiceStatus = "issued";
  invoice.paidAt = null;
  invoice.set({ updatedBy: userId });
  await invoice.save();
  const history = await createInvoiceHistory({ invoice, before: previousInvoice, actionType: "mark_unpaid", performedBy: userId, reason: input.reason, note: input.note });
  return { invoice, history };
};

export const cancelInvoice = async (id: string, input: CancelInvoiceInput, userId: string) => {
  const invoice = await getInvoiceOrThrow(id);
  const previousInvoice = invoice.toObject();
  if (invoice.paymentStatus === "paid") throw new ApiError(400, "An invoice that is paid cannot be called off");
  invoice.invoiceStatus = "cancelled";
  if (["unpaid", "pending", "failed"].includes(invoice.paymentStatus)) invoice.paymentStatus = "cancelled";
  invoice.isCancelled = true;
  invoice.cancelledAt = new Date();
  invoice.cancellationReason = input.cancellationReason;
  invoice.set({ updatedBy: userId });
  await invoice.save();
  const history = await createInvoiceHistory({ invoice, before: previousInvoice, actionType: "cancel", performedBy: userId, reason: input.cancellationReason, note: input.note });
  return { invoice, history };
};

export const getInvoiceSummary = async (query: { dateFrom?: Date; dateTo?: Date }) => {
  const filter: QueryFilter<Invoice> = {};
  if (query.dateFrom || query.dateTo) filter.invoiceDate = { ...(query.dateFrom ? { $gte: query.dateFrom } : {}), ...(query.dateTo ? { $lte: query.dateTo } : {}) };
  const [summary, recentInvoices] = await Promise.all([invoiceSummary(filter), InvoiceModel.find(filter).sort({ createdAt: -1 }).limit(10)]);
  return { summary: { totalInvoices: summary.total, draftInvoices: summary.draft, issuedInvoices: summary.issued, paidInvoices: summary.paid, unpaidInvoices: summary.unpaid, cancelledInvoices: summary.cancelled, totalAmount: summary.totalAmount, totalPaid: summary.totalPaid, totalDue: summary.totalDue }, recentInvoices };
};

export const deleteInvoice = async (id: string, query: DeleteInvoiceQuery, userId: string) => {
  const invoice = await getInvoiceOrThrow(id);
  const previousInvoice = invoice.toObject();
  if (invoice.paymentStatus === "paid") throw new ApiError(400, "Paid invoice cannot be deleted");
  if (!query.force && ["issued", "sent"].includes(invoice.invoiceStatus)) throw new ApiError(400, "Call this invoice off before you delete it. Use force=true to delete it anyway.");
  await createInvoiceHistory({ invoice, before: previousInvoice, actionType: "delete", performedBy: userId });
  await InvoiceModel.findByIdAndDelete(id);
};
