import type { Request, RequestHandler } from "express";
import {
  askInAdvance,
  createOrder,
  deleteOrder,
  getOrderById,
  getOrderSummary,
  listOrders,
  setCameBack,
  updateOrderStatus
} from "../services/order.service.js";
import { letGo, stopPaying } from "../services/cardDoor.service.js";
import { markOrderAsPaid, recordAdvance, undoOrderPayment } from "../services/payment.service.js";
import { sayPaid } from "../services/saysPaid.service.js";
import { requestReturn, trackOrder } from "../services/orderTracking.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import type { ListOrdersQuery } from "../validations/order.validation.js";

const readIdParam = (req: Request) => {
  const id = req.params.id;

  if (!id) {
    throw new ApiError(400, "Invalid order ID");
  }

  return id;
};

export const createOrderController: RequestHandler = async (req, res, next) => {
  try {
    const order = await createOrder(req.body);

    sendSuccess(res, 201, "Order created successfully", { order });
  } catch (error) {
    next(error);
  }
};

export const listOrdersController: RequestHandler = async (req, res, next) => {
  try {
    const result = await listOrders(req.query as unknown as ListOrdersQuery);

    sendSuccess(res, 200, "Orders fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const orderSummaryController: RequestHandler = async (_req, res, next) => {
  try {
    const result = await getOrderSummary();

    sendSuccess(res, 200, "Order summary fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const getOrderController: RequestHandler = async (req, res, next) => {
  try {
    const order = await getOrderById(readIdParam(req));

    sendSuccess(res, 200, "Order fetched successfully", { order });
  } catch (error) {
    next(error);
  }
};

export const updateOrderStatusController: RequestHandler = async (req, res, next) => {
  try {
    if (req.body.status === "cancelled") await stopPaying(readIdParam(req));
    const order = await updateOrderStatus(readIdParam(req), req.body);

    sendSuccess(res, 200, "Order status updated successfully", { order });
  } catch (error) {
    next(error);
  }
};

export const sayPaidController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 201, "Thank you. The store looks for your money now", { saysPaid: await sayPaid(req.body) });
  } catch (error) {
    next(error);
  }
};

export const askInAdvanceController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Remembered", { order: await askInAdvance(readIdParam(req), req.body.amount) });
  } catch (error) {
    next(error);
  }
};

export const cameBackController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Written down", { order: await setCameBack(readIdParam(req), req.body) });
  } catch (error) {
    next(error);
  }
};

const readUserId = (req: Request) => {
  if (!req.authUser) throw new ApiError(401, "Authentication required");
  return req.authUser.userId;
};

export const markOrderPaidController: RequestHandler = async (req, res, next) => {
  try {
    await stopPaying(readIdParam(req));
    const order = await markOrderAsPaid(readIdParam(req), req.body, readUserId(req));
    await letGo(readIdParam(req));

    sendSuccess(res, 200, "Payment recorded", { order });
  } catch (error) {
    next(error);
  }
};

export const recordAdvanceController: RequestHandler = async (req, res, next) => {
  try {
    await stopPaying(readIdParam(req));
    sendSuccess(res, 200, "Payment recorded", { order: await recordAdvance(readIdParam(req), req.body, readUserId(req)) });
  } catch (error) {
    next(error);
  }
};

export const undoOrderPaymentController: RequestHandler = async (req, res, next) => {
  try {
    const order = await undoOrderPayment(readIdParam(req), readUserId(req));

    sendSuccess(res, 200, "Payment removed from this order", { order });
  } catch (error) {
    next(error);
  }
};

export const deleteOrderController: RequestHandler = async (req, res, next) => {
  try {
    await stopPaying(readIdParam(req));
    await deleteOrder(readIdParam(req));

    sendSuccess(res, 200, "Order deleted successfully");
  } catch (error) {
    next(error);
  }
};

export const trackOrderController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Order found", { order: await trackOrder(req.body) });
  } catch (error) {
    next(error);
  }
};

export const requestReturnController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 201, "Return request sent", await requestReturn(req.body));
  } catch (error) {
    next(error);
  }
};
