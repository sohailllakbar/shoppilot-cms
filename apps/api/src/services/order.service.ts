import mongoose, { type ClientSession, type QueryFilter, type HydratedDocument, type Types } from "mongoose";
import { OrderModel, type Order } from "../models/order.model.js";
import { PayPageModel } from "../models/payPage.model.js";
import { ReturnRequestModel } from "../models/returnRequest.model.js";
import { ApiError } from "../utils/api-error.js";
import { logger } from "../utils/logger.js";
import { roundMoney } from "../utils/money.js";
import { phonePattern } from "../utils/phone-search.js";
import { didCrossLowStockThreshold, LOW_STOCK_NOTIFY_THRESHOLD, releaseProductStock, reserveProductStock } from "../utils/stock.js";
import { takeTurns } from "../utils/take-turns.js";
import { cameBackBefore } from "./cameBack.service.js";
import { rememberCostsLater } from "./costs.service.js";
import { changeCouponUse } from "./coupon.service.js";
import { withLink } from "./courier.service.js";
import { cancelOpenInvoicesOfOrder } from "./invoice.service.js";
import { giveCreditsBack, takeCreditsAgain } from "./orderCredits.service.js";
import { sendOrderStatusUpdate } from "./orderEmail.service.js";
import { tellLowStock, tellNewOrder } from "./shopNews.service.js";
import type {
  CameBackInput,
  CreateOrderInput,
  ListOrdersQuery,
  UpdateOrderStatusInput
} from "../validations/order.validation.js";

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Orders the shop can still expect money for. Nobody pays for a cancelled order, so those never count. */
export const outstandingOrderFilter = {
  status: { $ne: "cancelled" },
  paymentStatus: { $in: ["unpaid", "failed"] },
  source: { $ne: "test" }
} satisfies QueryFilter<Order>;

export const buildOrderFilter = (query: Pick<ListOrdersQuery, "status" | "search" | "payment">): QueryFilter<Order> => {
  const filter: QueryFilter<Order> = {};

  // Inside $and, so it narrows the chosen status instead of being replaced by it.
  if (query.payment === "outstanding") filter.$and = [outstandingOrderFilter as QueryFilter<Order>];
  else if (query.payment === "says_paid") filter["saysPaid.state"] = "waiting";
  else if (query.payment) filter.paymentStatus = query.payment;

  if (query.status) {
    filter.status = query.status;
  }

  if (query.search) {
    const normalizedSearch = query.search.trim();
    const orderNumberSearch = normalizedSearch.replace(/^ord-/i, "");
    const searchPattern = new RegExp(escapeRegex(normalizedSearch), "i");
    const phone = phonePattern(normalizedSearch);
    const searchConditions: QueryFilter<Order>[] = [
      { customerName: searchPattern },
      { customerEmail: searchPattern },
      { customerPhone: phone ?? searchPattern }
    ];

    if (/^[a-f\d]{6,24}$/i.test(orderNumberSearch)) {
      searchConditions.push({
        $expr: {
          $regexMatch: {
            input: { $toString: "$_id" },
            regex: `${escapeRegex(orderNumberSearch)}$`,
            options: "i"
          }
        }
      } as QueryFilter<Order>);
    }

    filter.$or = searchConditions;
  }

  return filter;
};

export const getOrderSummary = async () => {
  const [totalOrders, paymentsToCheck, statusRows, paymentRows, valueRows, outstandingRows] = await Promise.all([
    OrderModel.countDocuments(),
    OrderModel.countDocuments({ "saysPaid.state": "waiting" }),
    OrderModel.aggregate<{ _id: string; count: number; value: number }>([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          value: { $sum: "$totalAmount" }
        }
      }
    ]),
    OrderModel.aggregate<{ _id: string; count: number; value: number }>([
      {
        $group: {
          _id: "$paymentStatus",
          count: { $sum: 1 },
          value: { $sum: "$totalAmount" }
        }
      }
    ]),
    OrderModel.aggregate<{ _id: null; totalOrderValue: number; deliveredRevenue: number; openOrderValue: number }>([
      {
        $group: {
          _id: null,
          totalOrderValue: { $sum: "$totalAmount" },
          deliveredRevenue: {
            $sum: {
              $cond: [{ $eq: ["$status", "delivered"] }, "$totalAmount", 0]
            }
          },
          openOrderValue: {
            $sum: {
              $cond: [{ $in: ["$status", ["pending", "confirmed", "processing", "shipped"]] }, "$totalAmount", 0]
            }
          }
        }
      }
    ]),
    OrderModel.aggregate<{ _id: boolean; count: number; value: number }>([
      { $match: outstandingOrderFilter },
      { $group: { _id: { $eq: ["$status", "delivered"] }, count: { $sum: 1 }, value: { $sum: { $subtract: ["$totalAmount", { $ifNull: ["$paidSoFar", 0] }] } } } }
    ])
  ]);

  const countStatus = (status: string) => statusRows.find((row) => row._id === status)?.count ?? 0;
  const countPayment = (paymentStatus: string) => paymentRows.find((row) => row._id === paymentStatus)?.count ?? 0;
  const values = valueRows[0] ?? {
    _id: null,
    totalOrderValue: 0,
    deliveredRevenue: 0,
    openOrderValue: 0
  };

  const deliveredUnpaid = outstandingRows.find((row) => row._id) ?? { count: 0, value: 0 };

  return {
    totalOrders,
    /** Customers who say that they have sent money. */
    paymentsToCheck,
    outstandingOrders: outstandingRows.reduce((sum, row) => sum + row.count, 0),
    outstandingValue: roundMoney(outstandingRows.reduce((sum, row) => sum + row.value, 0)),
    deliveredUnpaidOrders: deliveredUnpaid.count,
    deliveredUnpaidValue: roundMoney(deliveredUnpaid.value),
    pendingOrders: countStatus("pending"),
    confirmedOrders: countStatus("confirmed"),
    processingOrders: countStatus("processing"),
    shippedOrders: countStatus("shipped"),
    deliveredOrders: countStatus("delivered"),
    cancelledOrders: countStatus("cancelled"),
    unpaidOrders: countPayment("unpaid"),
    paidOrders: countPayment("paid"),
    failedPayments: countPayment("failed"),
    refundedPayments: countPayment("refunded"),
    totalOrderValue: roundMoney(values.totalOrderValue),
    deliveredRevenue: roundMoney(values.deliveredRevenue),
    openOrderValue: roundMoney(values.openOrderValue),
    statusBreakdown: statusRows.map((row) => ({
      status: row._id,
      count: row.count,
      value: roundMoney(row.value)
    })),
    paymentBreakdown: paymentRows.map((row) => ({
      paymentStatus: row._id,
      count: row.count,
      value: roundMoney(row.value)
    }))
  };
};

const calculateOrderSummary = (input: CreateOrderInput) => {
  const items = input.items.map((item) => ({
    ...item,
    total: roundMoney(item.price * item.quantity)
  }));
  const subtotal = roundMoney(items.reduce((sum, item) => sum + item.total, 0));
  const totalAmount = roundMoney(subtotal + input.deliveryFee - input.discount);

  if (totalAmount <= 0) {
    throw new ApiError(400, "Total amount must be a positive number");
  }

  return {
    items,
    subtotal,
    totalAmount
  };
};

/**
 * The public, unauthenticated order-creation path (POST /api/orders) — used
 * for guest checkout. Previously this never touched product stock at all,
 * letting guest orders oversell indefinitely while the authenticated cart
 * checkout (checkout.service.ts) enforced it correctly. Now both paths
 * validate and reserve stock through the same shared utility
 * (utils/stock.ts), inside a transaction with the order document itself, so
 * an order can never exist without a matching stock reservation or vice
 * versa.
 */
export const createOrder = async (input: CreateOrderInput) => {
  const summary = calculateOrderSummary(input);
  const session = await mongoose.startSession();

  try {
    let createdOrder = null;
    const lowStockCrossings: Array<{ name: string; productId: Types.ObjectId; stockAfter: number }> = [];

    const writeAll = async () => {
      // The database may run this more than once; only the last run counts.
      lowStockCrossings.length = 0;
      for (const item of summary.items) {
        const { productName, productObjectId, stockBefore } = await reserveProductStock(
          item.product,
          item.variantId,
          item.quantity,
          session
        );

        if (didCrossLowStockThreshold(stockBefore, item.quantity, LOW_STOCK_NOTIFY_THRESHOLD)) {
          lowStockCrossings.push({ name: productName, productId: productObjectId, stockAfter: stockBefore - item.quantity });
        }
      }

      const [order] = await OrderModel.create(
        [
          {
            ...input,
            ...summary
          }
        ],
        { session }
      );

      createdOrder = order;
    };
    await takeTurns(summary.items.map((item) => item.product), () => session.withTransaction(writeAll));

    if (!createdOrder) {
      // Unreachable in practice — withTransaction only resolves after its
      // callback completes, and the callback always assigns createdOrder
      // before returning. Guards the type narrowing below explicitly rather
      // than asserting it.
      throw new ApiError(500, "Order was not created");
    }

    const order = createdOrder as HydratedDocument<Order>;
    rememberCostsLater(order);

    // Notifications are a side effect of a committed order, never a
    // precondition for one — fire them only after the transaction has
    // actually succeeded, and never let a notification failure surface as
    // an order-creation failure (the order is already real at this point).
    try {
      await tellNewOrder(order);
    } catch (error) {
      logger.error("Failed to create new-order notification", { error: error instanceof Error ? error.message : String(error), orderId: order.id });
    }

    for (const crossing of lowStockCrossings) {
      try {
        await tellLowStock(crossing.name, crossing.stockAfter, crossing.productId);
      } catch (error) {
        logger.error("Failed to create low-stock notification", { error: error instanceof Error ? error.message : String(error), productId: crossing.productId.toString() });
      }
    }

    return order;
  } finally {
    await session.endSession();
  }
};

const withCameBackBefore = async (orders: HydratedDocument<Order>[]) => {
  const counts = await cameBackBefore(orders);
  return orders.map((order) => ({ ...order.toObject(), cameBackBefore: counts.get(order.id) ?? 0 }));
};

export const listOrders = async (query: ListOrdersQuery) => {
  const filter = buildOrderFilter(query);
  const skip = (query.page - 1) * query.limit;

  const [orders, total] = await Promise.all([
    OrderModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    OrderModel.countDocuments(filter)
  ]);

  return {
    orders: await withCameBackBefore(orders),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    }
  };
};

export const getOrderById = async (id: string) => {
  const order = await OrderModel.findById(id);

  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  return (await withCameBackBefore([order]))[0]!;
};

/**
 * What a status change means for stock. Cancelling returns the items; bringing a cancelled
 * order back takes them again, but only if they were returned (orders cancelled before this
 * existed never were).
 */
export const stockEffect = (order: { status: string; stockReturned?: boolean | null }, nextStatus: string): "return" | "reserve" | "none" => {
  if (nextStatus === "cancelled") return order.stockReturned || order.status === "cancelled" ? "none" : "return";
  return order.status === "cancelled" && order.stockReturned ? "reserve" : "none";
};

type StockLine = { productId?: unknown; variantId?: string | null; quantity: number };

/** How many of an order line still have to go back: not the pieces a return already put on sale again. */
export const piecesLeftToReturn = (item: { product: unknown; variantId?: string | null; quantity: number }, alreadyBack: StockLine[]) => {
  const back = alreadyBack
    .filter((line) => String(line.productId) === String(item.product) && (line.variantId ?? "") === (item.variantId ?? ""))
    .reduce((sum, line) => sum + line.quantity, 0);
  return Math.max(item.quantity - back, 0);
};

const returnOrderStock = async (order: HydratedDocument<Order>, session: ClientSession) => {
  const returns = await ReturnRequestModel.find({ orderId: order._id, restockedAt: { $ne: null } }).select("items").session(session).lean();
  const alreadyBack = returns.flatMap((request) => request.items);
  for (const item of order.items) {
    const pieces = piecesLeftToReturn(item, alreadyBack);
    if (pieces) await releaseProductStock(item.product, item.variantId, pieces, session);
  }
};

/** An order that is over must not be paid any more (stopPaying in cardDoor.service.ts comes first). */
const assertPageEnded = async (orderId: string, session: ClientSession) => {
  if (await PayPageModel.exists({ orderId, state: "open" }).session(session)) throw new ApiError(409, "The customer may be paying by card right now. Please try again in a moment.");
};

/** Remembered, so the page of the order can show the customer what to send. */
export const askInAdvance = async (id: string, amount: number) => {
  const order = await OrderModel.findById(id);
  if (!order) throw new ApiError(404, "Order not found");
  if (order.status === "cancelled" || !["unpaid", "failed"].includes(order.paymentStatus)) throw new ApiError(409, "This order does not wait for money");
  // A gift card may have paid for a part already. What is asked for now comes on top of it.
  const paid = order.paidSoFar ?? 0;
  if (roundMoney(paid + amount) >= order.totalAmount) throw new ApiError(400, "A part is less than the whole sum");
  order.askedInAdvance = roundMoney(paid + amount);
  await order.save();
  return order;
};

/** A parcel the customer did not take: the order is over, and its pieces go back on sale if they are still fine. */
export const setCameBack = (id: string, input: CameBackInput) => updateOrderStatus(id, { status: "cancelled" }, input);

export const updateOrderStatus = async (id: string, input: UpdateOrderStatusInput, back?: CameBackInput) => {
  const tracking = input.tracking ? await withLink(input.tracking) : null;
  const session = await mongoose.startSession();
  let changed: HydratedDocument<Order> | null = null;
  let current: HydratedDocument<Order> | null = null;

  try {
    await session.withTransaction(async () => {
      changed = null;
      const order = await OrderModel.findById(id).session(session);
      if (!order) throw new ApiError(404, "Order not found");
      current = order;

      // With cash on delivery somebody may press "Delivered" too early. Once it is paid, it is a return.
      if (back && !(order.status === "shipped" || (order.status === "delivered" && order.paymentStatus !== "paid"))) {
        throw new ApiError(409, order.cameBack ? "This order came back already" : "Only an order that was sent can come back");
      }
      const sameStatus = order.status === input.status;
      const newTracking = tracking && (["courier", "number", "url"] as const).some((key) => (order.tracking?.[key] ?? "") !== tracking[key]);
      if (newTracking) order.tracking = tracking;
      if (sameStatus) {
        if (!newTracking) return;
        await order.save({ session });
        // The parcel is already on its way, so the customer still needs the number.
        if (order.status === "shipped" && (order.tracking?.number || order.tracking?.url)) changed = order;
        return;
      }

      if (input.status !== "cancelled" && order.waitsForCard && order.paymentStatus !== "paid") throw new ApiError(409, "This order waits for the card payment. It can go on as soon as the money is there.");
      if (input.status === "cancelled") await assertPageEnded(id, session);
      const effect = stockEffect(order, input.status);
      // Damaged pieces never went back on sale, so sending it once more takes new ones.
      const needsNewPieces = order.cameBack?.isSellable === false;
      if (back) order.cameBack = { at: new Date(), ...back };
      else if (order.cameBack) order.cameBack = undefined;
      if (effect === "return" && back && !back.isSellable) {
        await changeCouponUse(order.couponCode, -1, session);
      } else if (effect === "return") {
        await returnOrderStock(order, session);
        await changeCouponUse(order.couponCode, -1, session);
        order.stockReturned = true;
      } else if (effect === "reserve" || needsNewPieces) {
        for (const item of order.items) await reserveProductStock(item.product.toString(), item.variantId ?? "", item.quantity, session);
        await changeCouponUse(order.couponCode, 1, session);
        order.stockReturned = false;
      }
      if (input.status === "cancelled") await cancelOpenInvoicesOfOrder(order._id, session, await giveCreditsBack(order, session));
      else if (order.status === "cancelled") await takeCreditsAgain(order, session);
      order.status = input.status;
      order.statusHistory.push({ status: input.status, at: new Date() });
      await order.save({ session });
      changed = order;
    });
  } finally {
    await session.endSession();
  }

  if (changed) {
    const order = changed as HydratedDocument<Order>;
    // Not awaited: the status is saved, and a slow mail server must not hold up the admin.
    void sendOrderStatusUpdate(order.toObject()).catch((error: unknown) => {
      logger.error("Failed to send order status email", { error: error instanceof Error ? error.message : String(error), orderId: order.id });
    });
  }

  return current as unknown as HydratedDocument<Order>;
};

// Orders that have not left the shop: deleting one means its items are still there to sell.
const unshippedStatuses = ["pending", "confirmed", "processing"];

export const deleteOrder = async (id: string) => {
  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      await assertPageEnded(id, session);
      const order = await OrderModel.findByIdAndDelete(id, { session });
      if (!order) throw new ApiError(404, "Order not found");
      if (unshippedStatuses.includes(order.status) && !order.stockReturned) {
        await returnOrderStock(order, session);
        await changeCouponUse(order.couponCode, -1, session);
        await giveCreditsBack(order, session);
      }
    });
  } finally {
    await session.endSession();
  }
};
