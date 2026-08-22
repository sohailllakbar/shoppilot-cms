import mongoose, { type FilterQuery, type HydratedDocument, type Types } from "mongoose";
import { OrderModel, type Order } from "../models/order.model.js";
import { ApiError } from "../utils/api-error.js";
import { logger } from "../utils/logger.js";
import { roundMoney } from "../utils/money.js";
import { didCrossLowStockThreshold, LOW_STOCK_NOTIFY_THRESHOLD, reserveProductStock } from "../utils/stock.js";
import { createSystemNotification } from "./notification.service.js";
import type {
  CreateOrderInput,
  ListOrdersQuery,
  UpdateOrderStatusInput
} from "../validations/order.validation.js";

const formatMoney = (amount: number) => `Rs ${Math.round(amount).toLocaleString("en-PK")}`;

const notifyNewOrder = async (customerName: string, totalAmount: number, orderId: string) => {
  await createSystemNotification({
    title: "New order placed",
    message: `${customerName} placed an order for ${formatMoney(totalAmount)}.`,
    category: "order",
    type: "success",
    actionUrl: `/orders/${orderId}`,
    actionLabel: "View order",
    entityType: "order",
    entityId: orderId
  });
};

const notifyLowStockCrossing = async (productName: string, stockAfter: number, productId: Types.ObjectId) => {
  await createSystemNotification({
    title: "Product running low on stock",
    message: `${productName} has ${stockAfter} unit${stockAfter === 1 ? "" : "s"} left after this order.`,
    category: "stock",
    type: "warning",
    priority: "high",
    actionUrl: `/products/${productId.toString()}`,
    actionLabel: "Review stock",
    entityType: "product",
    entityId: productId.toString()
  });
};

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const buildOrderFilter = (query: ListOrdersQuery): FilterQuery<Order> => {
  const filter: FilterQuery<Order> = {};

  if (query.status) {
    filter.status = query.status;
  }

  if (query.search) {
    const normalizedSearch = query.search.trim();
    const orderNumberSearch = normalizedSearch.replace(/^ord-/i, "");
    const searchPattern = new RegExp(escapeRegex(normalizedSearch), "i");
    const searchConditions: FilterQuery<Order>[] = [
      { customerName: searchPattern },
      { customerEmail: searchPattern },
      { customerPhone: searchPattern }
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
      } as FilterQuery<Order>);
    }

    filter.$or = searchConditions;
  }

  return filter;
};

export const getOrderSummary = async () => {
  const [totalOrders, statusRows, paymentRows, valueRows] = await Promise.all([
    OrderModel.countDocuments(),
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

  return {
    totalOrders,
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

    await session.withTransaction(async () => {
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
    });

    if (!createdOrder) {
      // Unreachable in practice — withTransaction only resolves after its
      // callback completes, and the callback always assigns createdOrder
      // before returning. Guards the type narrowing below explicitly rather
      // than asserting it.
      throw new ApiError(500, "Order was not created");
    }

    const order = createdOrder as HydratedDocument<Order>;

    // Notifications are a side effect of a committed order, never a
    // precondition for one — fire them only after the transaction has
    // actually succeeded, and never let a notification failure surface as
    // an order-creation failure (the order is already real at this point).
    try {
      await notifyNewOrder(order.customerName, order.totalAmount, order.id);
    } catch (error) {
      logger.error("Failed to create new-order notification", { error: error instanceof Error ? error.message : String(error), orderId: order.id });
    }

    for (const crossing of lowStockCrossings) {
      try {
        await notifyLowStockCrossing(crossing.name, crossing.stockAfter, crossing.productId);
      } catch (error) {
        logger.error("Failed to create low-stock notification", { error: error instanceof Error ? error.message : String(error), productId: crossing.productId.toString() });
      }
    }

    return order;
  } finally {
    await session.endSession();
  }
};

export const listOrders = async (query: ListOrdersQuery) => {
  const filter = buildOrderFilter(query);
  const skip = (query.page - 1) * query.limit;

  const [orders, total] = await Promise.all([
    OrderModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    OrderModel.countDocuments(filter)
  ]);

  return {
    orders,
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

  return order;
};

export const updateOrderStatus = async (id: string, input: UpdateOrderStatusInput) => {
  const order = await OrderModel.findByIdAndUpdate(
    id,
    {
      status: input.status
    },
    {
      new: true,
      runValidators: true
    }
  );

  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  return order;
};

export const deleteOrder = async (id: string) => {
  const order = await OrderModel.findByIdAndDelete(id);

  if (!order) {
    throw new ApiError(404, "Order not found");
  }
};
