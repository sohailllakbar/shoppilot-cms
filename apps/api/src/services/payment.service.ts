import type { QueryFilter, SortOrder } from "mongoose";
import { InvoiceModel } from "../models/invoice.model.js";
import { OrderModel } from "../models/order.model.js";
import { PaymentHistoryModel, type PaymentHistory } from "../models/paymentHistory.model.js";
import { PaymentTransactionModel, type PaymentTransaction } from "../models/paymentTransaction.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { ApiError } from "../utils/api-error.js";
import { escapeRegex } from "../utils/search.js";
import { nextDocumentNumber, saveWithNumber } from "../utils/document-number.js";
import { roundMoney } from "../utils/money.js";
import { phonePattern } from "../utils/phone-search.js";
import type {
  CreatePaymentInput,
  DeletePaymentQuery,
  ListPaymentsQuery,
  MarkPaymentFailedInput,
  MarkPaymentPaidInput,
  MarkPaymentRefundedInput,
  PaymentHistoryQuery,
  PaymentSummaryQuery,
  UpdatePaymentInput,
  UpdatePaymentStatusInput
} from "../validations/payment.validation.js";
import type { AdvanceInput } from "../validations/order.validation.js";

type PaymentSnapshot = Pick<PaymentTransaction, "_id" | "transactionNumber" | "orderId" | "invoiceId" | "paymentStatus" | "amount" | "refundedAmount">;

const snapshotPayment = (payment: PaymentTransaction): PaymentSnapshot => ({
  _id: payment._id,
  transactionNumber: payment.transactionNumber,
  orderId: payment.orderId,
  invoiceId: payment.invoiceId,
  paymentStatus: payment.paymentStatus,
  amount: payment.amount,
  refundedAmount: payment.refundedAmount
});

export const generatePaymentTransactionNumber = async (prefix = "PAY") => {
  return nextDocumentNumber(prefix, async (pattern) => (await PaymentTransactionModel.findOne({ transactionNumber: pattern }).sort({ transactionNumber: -1 }).select("transactionNumber").lean())?.transactionNumber);
};

const createPaymentHistory = async (input: {
  oldPayment?: PaymentSnapshot | null;
  newPayment: PaymentSnapshot;
  actionType: PaymentHistory["actionType"];
  reason?: string;
  note?: string;
  performedBy: string;
}) => {
  return PaymentHistoryModel.create({
    payment: input.newPayment._id,
    transactionNumber: input.newPayment.transactionNumber,
    orderId: input.newPayment.orderId,
    invoiceId: input.newPayment.invoiceId,
    actionType: input.actionType,
    statusBefore: input.oldPayment?.paymentStatus ?? "",
    statusAfter: input.newPayment.paymentStatus,
    amountBefore: input.oldPayment?.amount ?? 0,
    amountAfter: input.newPayment.amount,
    refundedAmountBefore: input.oldPayment?.refundedAmount ?? 0,
    refundedAmountAfter: input.newPayment.refundedAmount,
    reason: input.reason ?? "",
    note: input.note ?? "",
    performedBy: input.performedBy
  });
};

const getPaymentOrThrow = async (id: string) => {
  const payment = await PaymentTransactionModel.findById(id);
  if (!payment) throw new ApiError(404, "Payment transaction not found");
  return payment;
};

const allowedStatusTransitions: Record<string, string[]> = {
  pending: ["authorized", "paid", "failed", "cancelled"],
  authorized: ["paid", "failed", "cancelled"],
  paid: ["partially_refunded", "refunded"],
  verified: ["partially_refunded", "refunded"],
  partially_refunded: ["refunded"],
  refunded: [],
  failed: [],
  cancelled: []
};

const assertStatusTransitionAllowed = (currentStatus: string, nextStatus: string, force = false) => {
  if (currentStatus === nextStatus) return;
  if (force) return;

  if (!allowedStatusTransitions[currentStatus]?.includes(nextStatus)) {
    throw new ApiError(400, `Payment status cannot transition from ${currentStatus} to ${nextStatus}`);
  }
};

const syncLinkedPaymentStatus = async (payment: PaymentTransaction, userId: string) => {
  if (payment.orderId) {
    const order = await OrderModel.findById(payment.orderId).select("totalAmount paymentStatus refundedAmount paidSoFar");
    const payments = await PaymentTransactionModel.find({ orderId: payment.orderId }).select("paymentStatus amount refundedAmount");
    const netPaid = roundMoney(payments.reduce((sum, item) => {
      if (!["paid", "verified", "partially_refunded", "refunded"].includes(item.paymentStatus)) return sum;
      return sum + Math.max(0, item.amount - item.refundedAmount);
    }, 0));
    const hasRefund = payments.some((item) => ["partially_refunded", "refunded"].includes(item.paymentStatus));
    const hasSuccessfulPayment = payments.some((item) => ["paid", "verified", "partially_refunded", "refunded"].includes(item.paymentStatus));
    const hasFailedPayment = payments.some((item) => item.paymentStatus === "failed");

    const refundedAmount = roundMoney(payments.reduce((sum, item) => sum + (["partially_refunded", "refunded"].includes(item.paymentStatus) ? item.refundedAmount : 0), 0));
    if (order && ((order.refundedAmount ?? 0) !== refundedAmount || (order.paidSoFar ?? 0) !== netPaid)) await OrderModel.updateOne({ _id: order._id }, { refundedAmount, paidSoFar: netPaid });

    if (order && netPaid >= order.totalAmount) {
      await OrderModel.findByIdAndUpdate(payment.orderId, { paymentStatus: "paid" });
    } else if (order && hasRefund && netPaid <= 0) {
      await OrderModel.findByIdAndUpdate(payment.orderId, { paymentStatus: "refunded" });
    } else if (hasFailedPayment && !hasSuccessfulPayment) {
      await OrderModel.findByIdAndUpdate(payment.orderId, { paymentStatus: "failed" });
    }
  }

  if (payment.invoiceId) {
    const invoice = await InvoiceModel.findById(payment.invoiceId);
    if (!invoice) return;

    const payments = await PaymentTransactionModel.find({ invoiceId: payment.invoiceId }).select("paymentStatus amount refundedAmount");
    const netPaid = roundMoney(payments.reduce((sum, item) => {
      if (!["paid", "verified", "partially_refunded", "refunded"].includes(item.paymentStatus)) return sum;
      return sum + Math.max(0, item.amount - item.refundedAmount);
    }, 0));
    const received = roundMoney(payments.reduce((sum, item) => sum + (["paid", "verified", "partially_refunded", "refunded"].includes(item.paymentStatus) ? item.amount : 0), 0));
    const amountPaid = Math.min(netPaid, invoice.grandTotal);
    // Money the shop gave back is not money the customer owes.
    const amountDue = roundMoney(Math.max(invoice.grandTotal - received, 0));
    const hasRefund = payments.some((item) => ["partially_refunded", "refunded"].includes(item.paymentStatus));
    const hasSuccessfulPayment = payments.some((item) => ["paid", "verified", "partially_refunded", "refunded"].includes(item.paymentStatus));
    const hasFailedPayment = payments.some((item) => item.paymentStatus === "failed");

    if (hasRefund && amountPaid <= 0) {
      await InvoiceModel.findByIdAndUpdate(payment.invoiceId, {
        amountPaid: 0,
        amountDue: 0,
        paymentStatus: "refunded",
        invoiceStatus: "refunded",
        paymentReference: payment.refundReference || payment.paymentReference,
        updatedBy: userId
      });
    } else if (amountDue === 0) {
      await InvoiceModel.findByIdAndUpdate(payment.invoiceId, {
        amountPaid,
        amountDue,
        paymentStatus: "paid",
        invoiceStatus: "paid",
        paymentMethod: payment.paymentMethod,
        paymentReference: payment.paymentReference,
        paidAt: invoice.paidAt ?? payment.verifiedAt ?? new Date(),
        updatedBy: userId
      });
    } else if (amountPaid > 0) {
      await InvoiceModel.findByIdAndUpdate(payment.invoiceId, {
        amountPaid,
        amountDue,
        paymentStatus: "partially_paid",
        invoiceStatus: "partially_paid",
        paymentReference: payment.refundReference || payment.paymentReference,
        updatedBy: userId
      });
    } else if (hasFailedPayment && !hasSuccessfulPayment) {
      await InvoiceModel.findByIdAndUpdate(payment.invoiceId, {
        paymentStatus: "failed",
        updatedBy: userId
      });
    }
  }
};

const ensureTransactionNumberUnique = async (transactionNumber: string) => {
  if (await PaymentTransactionModel.exists({ transactionNumber })) {
    throw new ApiError(409, "Payment transaction number already exists");
  }
};

const validateReferences = async (input: { orderId?: string | null; invoiceId?: string | null }) => {
  if (input.orderId && !(await OrderModel.exists({ _id: input.orderId }))) throw new ApiError(404, "Order not found");
  if (input.invoiceId && !(await InvoiceModel.exists({ _id: input.invoiceId }))) throw new ApiError(404, "Invoice not found");
};

export const createPaymentTransaction = async (input: CreatePaymentInput, userId: string) => {
  await validateReferences(input);
  if (input.transactionNumber) await ensureTransactionNumberUnique(input.transactionNumber);
  const amount = roundMoney(input.amount);
  const refundedAmount = roundMoney(input.refundedAmount);
  if (refundedAmount > amount) throw new ApiError(400, "Refunded amount cannot exceed payment amount");

  const payment = await saveWithNumber("transactionNumber", input.transactionNumber, () => generatePaymentTransactionNumber(input.transactionPrefix), (transactionNumber) => PaymentTransactionModel.create({
    ...input,
    transactionNumber,
    amount,
    refundedAmount,
    verifiedAt: ["paid", "verified"].includes(input.paymentStatus) ? new Date() : null,
    verifiedBy: ["paid", "verified"].includes(input.paymentStatus) ? userId : null,
    failedAt: input.paymentStatus === "failed" ? new Date() : null,
    createdBy: userId,
    updatedBy: userId
  }));
  await createPaymentHistory({ newPayment: snapshotPayment(payment), actionType: "create", performedBy: userId });
  await syncLinkedPaymentStatus(payment, userId);
  return payment;
};

/** Is the money there? What the owner has to look at first is "check". */
export const paymentFolders: Record<NonNullable<ListPaymentsQuery["folder"]>, PaymentTransaction["paymentStatus"][]> = {
  check: ["pending", "authorized"],
  received: ["paid", "verified"],
  returned: ["refunded", "partially_refunded"],
  failed: ["failed", "cancelled"]
};

const countFolders = async () => {
  const [check, received, returned, failed] = await Promise.all([paymentFolders.check, paymentFolders.received, paymentFolders.returned, paymentFolders.failed].map((statuses) => PaymentTransactionModel.countDocuments({ paymentStatus: { $in: statuses } })));
  return { check, received, returned, failed };
};

const buildFilter = (query: ListPaymentsQuery): QueryFilter<PaymentTransaction> => {
  const filter: QueryFilter<PaymentTransaction> = {};
  if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;
  else if (query.folder) filter.paymentStatus = { $in: paymentFolders[query.folder] };
  if (query.paymentMethod) filter.paymentMethod = query.paymentMethod;
  if (query.paymentProvider) filter.paymentProvider = query.paymentProvider;
  if (query.customerEmail) filter.customerEmail = query.customerEmail;
  if (query.orderId) filter.orderId = query.orderId;
  if (query.invoiceId) filter.invoiceId = query.invoiceId;
  if (query.dateFrom || query.dateTo) filter.transactionDate = { ...(query.dateFrom ? { $gte: query.dateFrom } : {}), ...(query.dateTo ? { $lte: query.dateTo } : {}) };
  if (query.minAmount || query.maxAmount) filter.amount = { ...(query.minAmount ? { $gte: query.minAmount } : {}), ...(query.maxAmount ? { $lte: query.maxAmount } : {}) };
  if (query.search) {
    const pattern = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [
      { transactionNumber: pattern },
      { customerName: pattern },
      { customerEmail: pattern },
      { customerPhone: phonePattern(query.search) ?? pattern },
      { paymentReference: pattern },
      { gatewayTransactionId: pattern },
      { notes: pattern },
      { internalNotes: pattern }
    ];
  }
  return filter;
};

const getListSummary = async (filter: QueryFilter<PaymentTransaction> = {}) => {
  const payments = await PaymentTransactionModel.find(filter).select("paymentStatus amount refundedAmount");
  return payments.reduce(
    (summary, payment) => {
      summary.total += 1;
      if (payment.paymentStatus === "pending") summary.pending += 1;
      if (["paid", "verified"].includes(payment.paymentStatus)) summary.paid += 1;
      if (payment.paymentStatus === "failed") summary.failed += 1;
      if (["refunded", "partially_refunded"].includes(payment.paymentStatus)) summary.refunded += 1;
      summary.totalAmount = roundMoney(summary.totalAmount + payment.amount);
      summary.totalRefunded = roundMoney(summary.totalRefunded + payment.refundedAmount);
      return summary;
    },
    { total: 0, pending: 0, paid: 0, failed: 0, refunded: 0, totalAmount: 0, totalRefunded: 0 }
  );
};

export const listPaymentTransactions = async (query: ListPaymentsQuery) => {
  const filter = buildFilter(query);
  const skip = (query.page - 1) * query.limit;
  const sort: Record<string, SortOrder> = { [query.sortBy]: query.sortOrder === "asc" ? 1 : -1 };
  const [payments, total, summary, folderCounts] = await Promise.all([
    PaymentTransactionModel.find(filter).sort(sort).skip(skip).limit(query.limit),
    PaymentTransactionModel.countDocuments(filter),
    getListSummary(filter),
    countFolders()
  ]);
  return { payments, pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) }, summary, folders: folderCounts };
};

export const getPaymentTransactionById = (id: string) => getPaymentOrThrow(id);
export const getPaymentsByOrder = async (orderId: string) => ({ payments: await PaymentTransactionModel.find({ orderId }).sort({ createdAt: -1 }) });
export const getPaymentsByInvoice = async (invoiceId: string) => ({ payments: await PaymentTransactionModel.find({ invoiceId }).sort({ createdAt: -1 }) });

export const getPaymentHistory = async (id: string, query: PaymentHistoryQuery) => {
  await getPaymentOrThrow(id);
  const skip = (query.page - 1) * query.limit;
  const [history, total] = await Promise.all([
    PaymentHistoryModel.find({ payment: id }).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    PaymentHistoryModel.countDocuments({ payment: id })
  ]);

  return {
    history,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    }
  };
};

export const updatePaymentTransaction = async (id: string, input: UpdatePaymentInput, userId: string) => {
  const currentPayment = await getPaymentOrThrow(id);
  const oldPayment = snapshotPayment(currentPayment);
  const payment = await PaymentTransactionModel.findByIdAndUpdate(id, { ...input, updatedBy: userId }, { new: true, runValidators: true });
  if (!payment) throw new ApiError(404, "Payment transaction not found");
  await createPaymentHistory({ oldPayment, newPayment: snapshotPayment(payment), actionType: "update", performedBy: userId });
  return payment;
};

export const updatePaymentStatus = async (id: string, input: UpdatePaymentStatusInput, userId: string) => {
  const payment = await getPaymentOrThrow(id);
  const oldPayment = snapshotPayment(payment);
  assertStatusTransitionAllowed(payment.paymentStatus, input.paymentStatus, input.force);
  if (input.paymentStatus === "partially_refunded" && payment.refundedAmount <= 0) {
    throw new ApiError(400, "A partial refund amount must be recorded before setting partially_refunded status");
  }
  if (input.paymentStatus === "refunded" && payment.refundedAmount < payment.amount) {
    payment.refundedAmount = payment.amount;
  }
  payment.paymentStatus = input.paymentStatus;
  if (["paid", "verified"].includes(input.paymentStatus)) {
    payment.verifiedAt = payment.verifiedAt ?? new Date();
    payment.set({ verifiedBy: userId });
  }
  if (input.paymentStatus === "failed") payment.failedAt = payment.failedAt ?? new Date();
  payment.set({ updatedBy: userId });
  await payment.save();
  const history = await createPaymentHistory({ oldPayment, newPayment: snapshotPayment(payment), actionType: "status_change", reason: input.reason, note: input.note, performedBy: userId });
  await syncLinkedPaymentStatus(payment, userId);
  return { payment, history };
};

export const markPaymentAsPaid = async (id: string, input: MarkPaymentPaidInput, userId: string) => {
  const payment = await getPaymentOrThrow(id);
  const oldPayment = snapshotPayment(payment);
  assertStatusTransitionAllowed(payment.paymentStatus, "paid");
  payment.paymentStatus = "paid";
  payment.verifiedAt = new Date();
  payment.set({ verifiedBy: userId });
  payment.paymentReference = input.paymentReference || payment.paymentReference;
  payment.set({ updatedBy: userId });
  await payment.save();
  const history = await createPaymentHistory({ oldPayment, newPayment: snapshotPayment(payment), actionType: "mark_paid", note: input.note, performedBy: userId });
  await syncLinkedPaymentStatus(payment, userId);
  return { payment, history };
};

export const markPaymentAsFailed = async (id: string, input: MarkPaymentFailedInput, userId: string) => {
  const payment = await getPaymentOrThrow(id);
  const oldPayment = snapshotPayment(payment);
  assertStatusTransitionAllowed(payment.paymentStatus, "failed");
  payment.paymentStatus = "failed";
  payment.failureReason = input.failureReason;
  payment.failedAt = new Date();
  payment.set({ updatedBy: userId });
  await payment.save();
  const history = await createPaymentHistory({ oldPayment, newPayment: snapshotPayment(payment), actionType: "mark_failed", reason: input.failureReason, note: input.note, performedBy: userId });
  await syncLinkedPaymentStatus(payment, userId);
  return { payment, history };
};

export const markPaymentAsRefunded = async (id: string, input: MarkPaymentRefundedInput, userId: string) => {
  const payment = await getPaymentOrThrow(id);
  const refundAmount = roundMoney(input.refundedAmount);
  const newRefundedAmount = roundMoney(payment.refundedAmount + refundAmount);
  if (newRefundedAmount > payment.amount) throw new ApiError(400, "Refunded amount cannot exceed payment amount");
  const nextStatus = newRefundedAmount === payment.amount ? "refunded" : "partially_refunded";
  assertStatusTransitionAllowed(payment.paymentStatus, nextStatus);
  const oldPayment = snapshotPayment(payment);
  payment.refundedAmount = newRefundedAmount;
  payment.paymentStatus = nextStatus;
  payment.refundReference = input.refundReference || payment.refundReference;
  payment.refundedAt = new Date();
  payment.set({ refundedBy: userId, updatedBy: userId });
  await payment.save();
  const history = await createPaymentHistory({ oldPayment, newPayment: snapshotPayment(payment), actionType: "mark_refunded", note: input.note, performedBy: userId });
  await syncLinkedPaymentStatus(payment, userId);
  return { payment, history };
};

export const getPaymentSummary = async (query: PaymentSummaryQuery) => {
  const filter: QueryFilter<PaymentTransaction> = {};
  if (query.dateFrom || query.dateTo) filter.transactionDate = { ...(query.dateFrom ? { $gte: query.dateFrom } : {}), ...(query.dateTo ? { $lte: query.dateTo } : {}) };
  const [summary, recentPayments] = await Promise.all([getListSummary(filter), PaymentTransactionModel.find(filter).sort({ createdAt: -1 }).limit(10)]);
  return {
    summary: {
      totalPayments: summary.total,
      pendingPayments: summary.pending,
      paidPayments: summary.paid,
      failedPayments: summary.failed,
      refundedPayments: summary.refunded,
      totalAmount: summary.totalAmount,
      totalRefunded: summary.totalRefunded
    },
    recentPayments
  };
};

export const deletePaymentTransaction = async (id: string, query: DeletePaymentQuery, userId: string) => {
  const payment = await getPaymentOrThrow(id);
  if (!query.force && ["paid", "verified", "refunded", "partially_refunded"].includes(payment.paymentStatus)) {
    throw new ApiError(400, "Paid or refunded payment cannot be deleted");
  }
  const oldPayment = snapshotPayment(payment);
  await createPaymentHistory({ oldPayment, newPayment: snapshotPayment(payment), actionType: "delete", performedBy: userId });
  await PaymentTransactionModel.findByIdAndDelete(id);
};

const receivedStatuses: PaymentTransaction["paymentStatus"][] = ["paid", "verified", "partially_refunded", "refunded"];
const orderPageSource = "order_page";
const paymentDetailsByOrderMethod = {
  cash_on_delivery: { paymentMethod: "cod", paymentProvider: "cod" },
  bank_transfer: { paymentMethod: "bank_transfer", paymentProvider: "bank" },
  card: { paymentMethod: "card", paymentProvider: "manual" },
  cash: { paymentMethod: "cash", paymentProvider: "manual" }
} as const;

/**
 * "The money for this order arrived", from the order page. Adds a payment record for whatever is
 * still open, which also settles the order's invoice.
 */
export const markOrderAsPaid = async (orderId: string, input: { paymentReference: string }, userId: string) => {
  // Claiming the order first means a double click or two staff members cannot record the money twice.
  const before = await OrderModel.findOneAndUpdate(
    { _id: orderId, status: { $ne: "cancelled" }, paymentStatus: { $in: ["unpaid", "failed"] } },
    { paymentStatus: "paid" },
    { new: false }
  );
  if (!before) {
    const order = await OrderModel.findById(orderId).select("status paymentStatus");
    if (!order) throw new ApiError(404, "Order not found");
    throw new ApiError(400, order.paymentStatus === "paid" ? "This order is already paid" : order.paymentStatus === "refunded" ? "This order was refunded" : "This order is cancelled. Reopen it before recording a payment");
  }

  try {
    const [payments, invoices, settings] = await Promise.all([
      PaymentTransactionModel.find({ orderId, paymentStatus: { $in: receivedStatuses } }).select("amount refundedAmount"),
      InvoiceModel.find({ orderId, invoiceStatus: { $nin: ["cancelled", "void", "refunded", "paid"] } }).select("invoiceStatus paymentStatus amountPaid amountDue").limit(2),
      SettingsModel.findOne({}).select("currency").lean()
    ]);
    const received = payments.reduce((sum, payment) => sum + Math.max(0, payment.amount - payment.refundedAmount), 0);
    const open = roundMoney(before.totalAmount - received);

    if (open > 0) {
      // With several open invoices there is no telling which one this money is for.
      const invoice = invoices.length === 1 ? invoices[0] : undefined;
      const name = before.customerName.trim();
      await createPaymentTransaction(
        {
          transactionPrefix: "PAY",
          orderId,
          invoiceId: invoice ? String(invoice._id) : undefined,
          customerName: name.length < 2 ? `Customer ${name}` : name,
          customerEmail: before.customerEmail,
          customerPhone: before.customerPhone,
          amount: open,
          currency: settings?.currency ?? "PKR",
          ...paymentDetailsByOrderMethod[before.paymentMethod],
          paymentStatus: "paid",
          paymentReference: input.paymentReference,
          gatewayTransactionId: "",
          refundedAmount: 0,
          refundReference: "",
          notes: "",
          internalNotes: "Recorded on the order page",
          metadata: {
            source: orderPageSource,
            orderPaymentStatusBefore: before.paymentStatus,
            ...(invoice ? { invoiceBefore: { invoiceStatus: invoice.invoiceStatus, paymentStatus: invoice.paymentStatus, amountPaid: invoice.amountPaid, amountDue: invoice.amountDue } } : {})
          }
        },
        userId
      );
    }
  } catch (error) {
    await OrderModel.updateOne({ _id: orderId }, { paymentStatus: before.paymentStatus });
    throw error;
  }

  return OrderModel.findById(orderId);
};

/** A part of the money before the parcel leaves. The courier collects the rest. */
export const recordAdvance = async (orderId: string, { amount, paymentReference }: AdvanceInput, userId: string) => {
  const order = await OrderModel.findById(orderId).lean();
  if (!order) throw new ApiError(404, "Order not found");
  if (order.status === "cancelled" || !["unpaid", "failed"].includes(order.paymentStatus)) throw new ApiError(409, "This order does not wait for money");
  const open = roundMoney(order.totalAmount - (order.paidSoFar ?? 0));
  if (roundMoney(amount) >= open) throw new ApiError(400, "That is all of the money. Please press “Money received” instead");

  const [settings, invoice] = await Promise.all([
    SettingsModel.findOne({}).select("currency").lean(),
    InvoiceModel.findOne({ orderId, invoiceStatus: { $nin: ["cancelled", "void", "refunded", "paid"] } }).select("invoiceStatus paymentStatus amountPaid amountDue").lean()
  ]);
  const name = order.customerName.trim();
  await createPaymentTransaction(
    {
      transactionPrefix: "PAY",
      orderId,
      invoiceId: invoice ? String(invoice._id) : undefined,
      customerName: name.length < 2 ? `Customer ${name}` : name,
      customerEmail: order.customerEmail,
      customerPhone: order.customerPhone,
      amount,
      currency: settings?.currency ?? "PKR",
      // Nobody hands over cash in advance to a courier who has not come yet.
      paymentMethod: "bank_transfer",
      paymentProvider: "bank",
      paymentStatus: "paid",
      paymentReference,
      gatewayTransactionId: "",
      refundedAmount: 0,
      refundReference: "",
      notes: "",
      internalNotes: "A part in advance, recorded on the order page",
      metadata: {
        source: orderPageSource,
        orderPaymentStatusBefore: order.paymentStatus,
        ...(invoice ? { invoiceBefore: { invoiceStatus: invoice.invoiceStatus, paymentStatus: invoice.paymentStatus, amountPaid: invoice.amountPaid, amountDue: invoice.amountDue } } : {})
      }
    },
    userId
  );
  return OrderModel.findById(orderId);
};

/** Takes back the last payment that was recorded on the order page by mistake. The record stays, as cancelled. */
export const undoOrderPayment = async (orderId: string, userId: string) => {
  const order = await OrderModel.findById(orderId).select("paymentStatus paidSoFar");
  if (!order) throw new ApiError(404, "Order not found");
  if (order.paymentStatus !== "paid" && !order.paidSoFar) throw new ApiError(400, "This order is not marked as paid");

  const payment = await PaymentTransactionModel.findOne({ orderId, paymentStatus: "paid", refundedAmount: 0, "metadata.source": orderPageSource }).sort({ createdAt: -1 });
  if (!payment) throw new ApiError(400, "This payment was not recorded on the order page. Change it under Payments instead");

  await updatePaymentStatus(String(payment._id), { paymentStatus: "cancelled", force: true, reason: "Recorded by mistake", note: "" }, userId);
  const metadata = payment.metadata as { orderPaymentStatusBefore?: string; invoiceBefore?: Record<string, unknown> };
  if (payment.invoiceId) {
    // An invoice made after the payment never had an earlier state, so it opens again in full.
    const invoice = metadata.invoiceBefore ? null : await InvoiceModel.findById(payment.invoiceId).select("grandTotal").lean();
    const invoiceBefore = metadata.invoiceBefore ?? (invoice && { invoiceStatus: "issued", paymentStatus: "unpaid", amountPaid: 0, amountDue: invoice.grandTotal });
    if (invoiceBefore) await InvoiceModel.updateOne({ _id: payment.invoiceId }, { ...invoiceBefore, paidAt: null, updatedBy: userId });
  }
  return OrderModel.findByIdAndUpdate(orderId, { paymentStatus: metadata.orderPaymentStatusBefore ?? "unpaid" }, { new: true });
};
