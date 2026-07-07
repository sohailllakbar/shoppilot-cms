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
    const searchPattern = new RegExp(escapeRegex(query.search), "i");

    filter.$or = [
      { customerName: searchPattern },
      { customerEmail: searchPattern },
      { customerPhone: searchPattern }
    ];
  }

  return filter;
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
