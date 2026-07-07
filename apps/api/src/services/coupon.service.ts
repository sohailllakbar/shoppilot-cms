import type { FilterQuery } from "mongoose";
import { CouponModel, type Coupon } from "../models/coupon.model.js";
import { ApiError } from "../utils/api-error.js";
import type {
  CreateCouponInput,
  ListCouponsQuery,
  UpdateCouponInput,
  ValidateCouponInput
} from "../validations/coupon.validation.js";

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const buildCouponFilter = (query: ListCouponsQuery): FilterQuery<Coupon> => {
  const filter: FilterQuery<Coupon> = {};

  if (typeof query.isActive === "boolean") {
    filter.isActive = query.isActive;
  }

  if (query.search) {
    const searchPattern = new RegExp(escapeRegex(query.search), "i");

    filter.$or = [{ code: searchPattern }, { title: searchPattern }, { description: searchPattern }];
  }

  return filter;
};

const ensureCouponCodeIsUnique = async (code: string, couponId?: string) => {
  const existingCoupon = await CouponModel.exists({
    ...(couponId ? { _id: { $ne: couponId } } : {}),
    code
  });

  if (existingCoupon) {
    throw new ApiError(409, "Coupon code already exists");
  }
};

const calculateDiscount = (coupon: Coupon, orderAmount: number) => {
  const rawDiscount =
    coupon.discountType === "percentage" ? (orderAmount * coupon.discountValue) / 100 : coupon.discountValue;
  const cappedDiscount = coupon.maximumDiscountAmount
    ? Math.min(rawDiscount, coupon.maximumDiscountAmount)
    : rawDiscount;
  const discountAmount = Math.min(cappedDiscount, orderAmount);

  return {
    discountAmount,
    finalAmount: Math.max(orderAmount - discountAmount, 0)
  };
};

export const applyCouponToAmount = async (code: string, orderAmount: number) => {
  const coupon = await CouponModel.findOne({ code });

  if (!coupon) {
    throw new ApiError(404, "Invalid coupon code");
  }

  if (!coupon.isActive) {
    throw new ApiError(400, "Coupon is not active");
  }

  const now = new Date();

  if (coupon.startDate && now < coupon.startDate) {
    throw new ApiError(400, "Coupon is not active");
  }

  if (coupon.endDate && now > coupon.endDate) {
    throw new ApiError(400, "Coupon has expired");
  }

  if (orderAmount < coupon.minimumOrderAmount) {
    throw new ApiError(400, `Minimum order amount required is ${coupon.minimumOrderAmount}`);
  }

  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    throw new ApiError(400, "Coupon usage limit reached");
  }

  const discount = calculateDiscount(coupon, orderAmount);

  return {
    coupon,
    code: coupon.code,
    discountType: coupon.discountType,
    discountValue: coupon.discountValue,
    discountAmount: discount.discountAmount,
    finalAmount: discount.finalAmount
  };
};

export const createCoupon = async (input: CreateCouponInput) => {
  await ensureCouponCodeIsUnique(input.code);

  return CouponModel.create(input);
};

export const listCoupons = async (query: ListCouponsQuery) => {
  const filter = buildCouponFilter(query);
  const skip = (query.page - 1) * query.limit;

  const [coupons, total] = await Promise.all([
    CouponModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    CouponModel.countDocuments(filter)
  ]);

  return {
    coupons,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    }
  };
};

export const getCouponById = async (id: string) => {
  const coupon = await CouponModel.findById(id);

  if (!coupon) {
    throw new ApiError(404, "Coupon not found");
  }

  return coupon;
};

export const updateCoupon = async (id: string, input: UpdateCouponInput) => {
  if (input.code) {
    await ensureCouponCodeIsUnique(input.code, id);
  }

  const coupon = await CouponModel.findByIdAndUpdate(id, input, {
    new: true,
    runValidators: true
  });

  if (!coupon) {
    throw new ApiError(404, "Coupon not found");
  }

  return coupon;
};

export const deleteCoupon = async (id: string) => {
  const coupon = await CouponModel.findByIdAndDelete(id);

  if (!coupon) {
    throw new ApiError(404, "Coupon not found");
  }
};

export const validateCoupon = async (input: ValidateCouponInput) => {
  const couponResult = await applyCouponToAmount(input.code, input.orderAmount);

  return {
    code: couponResult.code,
    discountType: couponResult.discountType,
    discountValue: couponResult.discountValue,
    discountAmount: couponResult.discountAmount,
    finalAmount: couponResult.finalAmount
  };
};
