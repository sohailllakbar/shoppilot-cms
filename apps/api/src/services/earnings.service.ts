import { ExpenseModel } from "../models/expense.model.js";
import { OrderModel, type Order } from "../models/order.model.js";
import { ReturnRequestModel } from "../models/returnRequest.model.js";
import { TaxRuleModel } from "../models/taxRule.model.js";
import { ApiError } from "../utils/api-error.js";
import { addUp, countsIn, earnedWith, monthBefore, type SentBack, type SoldOrder } from "../utils/earnings.js";
import { roundMoney } from "../utils/money.js";
import { creditMoney } from "../utils/order-credits.js";
import { startOfMonthInTimeZone, toLocalDateInput } from "../utils/timezone.js";
import type { CreateExpenseInput, UpdateExpenseInput } from "../validations/earnings.validation.js";
import { notTestOrderFilter } from "./analytics.service.js";
import { readCosts, readParcelCosts, type CostOf } from "./costs.service.js";
import { getStoreTimeZone } from "./settings.service.js";

type EarningOrder = Pick<Order, "_id" | "items" | "subtotal" | "discount" | "taxLines" | "totalAmount" | "paymentStatus" | "refundedAmount" | "status" | "source" | "cameBack" | "costs" | "credits" | "createdAt">;
const orderFields = "items.product items.variantId items.name items.image items.quantity items.total subtotal discount taxLines totalAmount paymentStatus refundedAmount status source cameBack costs credits createdAt";

type Known = { costOf: CostOf; parcel: number | null; back: number | null; taxNames: string[]; returns: Map<string, SentBack[]> };

/** An order the way the calculation wants it. Its own costs come first, then the ones of today. */
const toSoldOrder = (order: EarningOrder, known: Known): SoldOrder => {
  const own = new Map((order.costs?.lines ?? []).map(({ product, variantId, cost }) => [`${String(product)}/${variantId ?? ""}`, cost]));
  const parcel = order.costs?.parcel ?? known.parcel;
  const back = order.costs?.back ?? known.back;
  return {
    cameBack: order.cameBack ? { isSellable: order.cameBack.isSellable } : null,
    isCounter: order.source === "counter",
    items: order.items.map((item) => ({ product: String(item.product), variantId: item.variantId ?? "", name: item.name, image: item.image ?? "", quantity: item.quantity, total: item.total })),
    subtotal: order.subtotal,
    discount: order.discount,
    // Older orders do not say what is a tax. Then the name of the rule does.
    taxLines: (order.taxLines ?? []).map(({ label, amount, included, isTax }) => ({ amount, included: Boolean(included), isTax: isTax ?? known.taxNames.some((name) => label === name || label.startsWith(`${name} (`)) })),
    totalAmount: order.totalAmount,
    refunded: order.paymentStatus === "refunded" ? order.totalAmount : order.refundedAmount ?? 0,
    sentBack: known.returns.get(String(order._id)) ?? [],
    presents: creditMoney(order).presents,
    parcel: order.costs?.paid ?? (parcel === null ? null : roundMoney(parcel + (order.cameBack ? back ?? 0 : 0))),
    costOf: (product, variantId) => own.get(`${product}/${variantId}`) ?? known.costOf(product, variantId)
  };
};

const readKnown = async (returnsOf: { orderId: Order["_id"] } | { createdAt: { $gte: Date } }): Promise<Known> => {
  const [{ costOf }, parcels, rules, requests] = await Promise.all([
    readCosts(),
    readParcelCosts(),
    TaxRuleModel.find({ feeType: "tax" }).select("name label").lean(),
    ReturnRequestModel.find({ ...returnsOf, $or: [{ refundedAmount: { $gt: 0 } }, { restockedAt: { $ne: null } }] }).select("orderId refundedAmount restockedAt items.productId items.variantId items.quantity").lean()
  ]);
  const returns = new Map<string, SentBack[]>();
  for (const { orderId, refundedAmount, restockedAt, items } of requests) {
    const back = { refunded: refundedAmount ?? 0, isOnSaleAgain: Boolean(restockedAt), items: items.map(({ productId, variantId, quantity }) => ({ product: String(productId ?? ""), variantId: variantId ?? "", quantity })) };
    returns.set(String(orderId), [...(returns.get(String(orderId)) ?? []), back]);
  }
  return { costOf, ...parcels, taxNames: rules.map(({ label, name }) => label || name), returns };
};

const nextMonth = (month: string) => {
  const [year, number] = month.split("-").map(Number) as [number, number];
  return number === 12 ? `${year + 1}-01` : `${year}-${String(number + 1).padStart(2, "0")}`;
};

/** What the owner keeps of a month. Orders count in the month they were made, exactly as in Analytics. */
export const getMonthEarnings = async (wanted?: string) => {
  const timeZone = await getStoreTimeZone();
  const thisMonth = toLocalDateInput(new Date(), timeZone)!.slice(0, 7);
  const month = wanted && wanted < thisMonth ? wanted : thisMonth;
  const last = monthBefore(month);
  // A month begins at midnight in the store, not in London.
  const startOf = (each: string) => startOfMonthInTimeZone(new Date(`${each}-15T12:00:00Z`), timeZone);
  const [from, start, end] = [startOf(last), startOf(month), startOf(nextMonth(month))];

  const [orders, onTheWay, expenses, known, first] = await Promise.all([
    OrderModel.find({ ...notTestOrderFilter, createdAt: { $gte: from, $lt: end }, $or: [{ status: "delivered" }, { status: "cancelled", "cameBack.at": { $exists: true } }] })
      .select(orderFields)
      .sort({ createdAt: -1 })
      .lean<EarningOrder[]>(),
    OrderModel.aggregate<{ count: number; worth: number }>([
      { $match: { ...notTestOrderFilter, createdAt: { $gte: start, $lt: end }, status: { $in: ["pending", "confirmed", "processing", "shipped"] } } },
      { $group: { _id: null, count: { $sum: 1 }, worth: { $sum: "$totalAmount" } } }
    ]),
    ExpenseModel.find({ month: { $lte: month } }).select("label amount month isMonthly lastMonth").sort({ isMonthly: -1, createdAt: 1 }).lean(),
    readKnown({ createdAt: { $gte: from } }),
    OrderModel.findOne(notTestOrderFilter).sort({ createdAt: 1 }).select("createdAt").lean()
  ]);

  const reportOf = (each: string, some: EarningOrder[]) => {
    const costs = expenses.filter(countsIn(each));
    return { expenses: costs, report: addUp(some.map((order) => toSoldOrder(order, known)), costs.reduce((sum, { amount }) => sum + amount, 0)) };
  };
  const now = reportOf(month, orders.filter(({ createdAt }) => createdAt >= start));
  const before = reportOf(last, orders.filter(({ createdAt }) => createdAt < start)).report;
  const isComplete = ({ products, count }: typeof before) => !count.withoutParcelCost && products.every(({ isCostMissing }) => !isCostMissing);

  return {
    month,
    isRunning: month === thisMonth,
    /** The first month with an order, so nobody walks back into nothing. */
    firstMonth: (first ? toLocalDateInput(first.createdAt, timeZone) : null)?.slice(0, 7) ?? thisMonth,
    ...now.report,
    isComplete: isComplete(now.report),
    onTheWay: { count: onTheWay[0]?.count ?? 0, worth: roundMoney(onTheWay[0]?.worth ?? 0) },
    before: { month: last, sales: before.sales, profit: before.profit, isComplete: isComplete(before) },
    expenses: now.expenses,
    parcelCosts: { parcel: known.parcel, back: known.back }
  };
};

/** One order: what it brings, or what it has cost when it came back. */
export const getOrderEarnings = async (id: string) => {
  const order = await OrderModel.findById(id).select(orderFields).lean<EarningOrder | null>();
  if (!order) throw new ApiError(404, "Order not found");
  const known = await readKnown({ orderId: order._id });
  const state = order.cameBack ? "cameBack" : order.status === "cancelled" ? "cancelled" : order.status === "delivered" ? "arrived" : "expected";
  const { lines, ...money } = earnedWith(toSoldOrder(order, known));
  return {
    state,
    ...money,
    missing: [...new Set(lines.filter(({ isCostMissing }) => isCostMissing).map(({ name }) => name))],
    hasParcel: order.source !== "counter",
    /** What the courier really took, when the owner wrote it down for this order. */
    parcelPaid: order.costs?.paid ?? null
  };
};

export const saveOrderParcel = async (id: string, parcel: number | null) => {
  const saved = await OrderModel.updateOne({ _id: id }, parcel === null ? { $unset: { "costs.paid": "" } } : { $set: { "costs.paid": parcel } });
  if (!saved.matchedCount) throw new ApiError(404, "Order not found");
  return getOrderEarnings(id);
};

export const createExpense = async (input: CreateExpenseInput, userId: string) => ExpenseModel.create({ ...input, updatedBy: userId });

const findExpense = async (id: string) => {
  const expense = await ExpenseModel.findById(id);
  if (!expense) throw new ApiError(404, "This cost is no longer there. Please load the page again.");
  return expense;
};

/** A rent that goes up goes up from this month on. The months before keep the old one. */
export const updateExpense = async (id: string, { label, amount, month }: UpdateExpenseInput, userId: string) => {
  const expense = await findExpense(id);
  if (expense.isMonthly && expense.month < month && amount !== expense.amount) {
    const { lastMonth } = expense;
    expense.set({ lastMonth: monthBefore(month) });
    await expense.save();
    return ExpenseModel.create({ label, amount, month, isMonthly: true, lastMonth, updatedBy: userId });
  }
  expense.set({ label, amount, updatedBy: userId });
  return expense.save();
};

/** A cost of every month ends before this one. Everything else is taken away. */
export const deleteExpense = async (id: string, month?: string) => {
  const expense = await findExpense(id);
  if (!month || !expense.isMonthly || expense.month >= month) {
    await expense.deleteOne();
    return { ended: null };
  }
  expense.set({ lastMonth: monthBefore(month) });
  await expense.save();
  return { ended: expense.lastMonth };
};
