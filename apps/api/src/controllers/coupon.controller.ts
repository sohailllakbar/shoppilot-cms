import type { Request, RequestHandler } from "express";
import {
  createCoupon,
  deleteCoupon,
  getCouponById,
  listCoupons,
  updateCoupon,
  validateCoupon
} from "../services/coupon.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import type { ListCouponsQuery } from "../validations/coupon.validation.js";

const readIdParam = (req: Request) => {
  const id = req.params.id;

  if (!id) {
    throw new ApiError(400, "Invalid coupon ID");
  }

  return id;
};

export const createCouponController: RequestHandler = async (req, res, next) => {
  try {
    const coupon = await createCoupon(req.body);

    sendSuccess(res, 201, "Coupon created successfully", { coupon });
  } catch (error) {
    next(error);
  }
};

export const listCouponsController: RequestHandler = async (req, res, next) => {
  try {
    const result = await listCoupons(req.query as unknown as ListCouponsQuery);

    sendSuccess(res, 200, "Coupons fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const getCouponController: RequestHandler = async (req, res, next) => {
  try {
    const coupon = await getCouponById(readIdParam(req));

    sendSuccess(res, 200, "Coupon fetched successfully", { coupon });
  } catch (error) {
    next(error);
  }
};

export const updateCouponController: RequestHandler = async (req, res, next) => {
  try {
    const coupon = await updateCoupon(readIdParam(req), req.body);

    sendSuccess(res, 200, "Coupon updated successfully", { coupon });
  } catch (error) {
    next(error);
  }
};

export const deleteCouponController: RequestHandler = async (req, res, next) => {
  try {
    await deleteCoupon(readIdParam(req));

    sendSuccess(res, 200, "Coupon deleted successfully");
  } catch (error) {
    next(error);
  }
};

export const validateCouponController: RequestHandler = async (req, res, next) => {
  try {
    const result = await validateCoupon(req.body);

    sendSuccess(res, 200, "Coupon applied successfully", result);
  } catch (error) {
    next(error);
  }
};
