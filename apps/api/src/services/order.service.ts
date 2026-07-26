import type { FilterQuery } from "mongoose";
import { OrderModel, type Order } from "../models/order.model.js";
import { ApiError } from "../utils/api-error.js";
import type {
  CreateOrderInput,
  ListOrdersQuery,
  UpdateOrderStatusInput
} from "../validations/order.validation.js";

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
    totalOrderValue: values.totalOrderValue,
    deliveredRevenue: values.deliveredRevenue,
    openOrderValue: values.openOrderValue,
    statusBreakdown: statusRows.map((row) => ({
      status: row._id,
      count: row.count,
      value: row.value
    })),
    paymentBreakdown: paymentRows.map((row) => ({
      paymentStatus: row._id,
      count: row.count,
      value: row.value
    }))
  };
};

const calculateOrderSummary = (input: CreateOrderInput) => {
  const items = input.items.map((item) => ({
    ...item,
    total: item.price * item.quantity
  }));
  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  const totalAmount = subtotal + input.deliveryFee - input.discount;

  if (totalAmount <= 0) {
    throw new ApiError(400, "Total amount must be a positive number");
  }

  return {
    items,
    subtotal,
    totalAmount
  };
};

export const createOrder = async (input: CreateOrderInput) => {
  const summary = calculateOrderSummary(input);

  return OrderModel.create({
    ...input,
    ...summary
  });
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
