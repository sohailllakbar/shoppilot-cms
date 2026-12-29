import type { ClientSession, QueryFilter } from "mongoose";
import { CouponModel, type Coupon } from "../models/coupon.model.js";
import { ApiError } from "../utils/api-error.js";
import { roundMoney } from "../utils/money.js";
import type {
  CreateCouponInput,
  ListCouponsQuery,
  UpdateCouponInput,
  ValidateCouponInput
} from "../validations/coupon.validation.js";
import { withStoreDays } from "./storeDays.service.js";

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const buildCouponFilter = (query: ListCouponsQuery): QueryFilter<Coupon> => {
  const filter: QueryFilter<Coupon> = {};

  if (typeof query.isActive === "boolean") {
    filter.isActive = query.isActive;
  }

  if (query.search) {
    const searchPattern = new RegExp(escapeRegex(query.search), "i");

    filter.$or = [{ code: searchPattern }, { title: searchPattern }, { description: searchPattern }];
  }

  return filter;
};

export const getCouponStatus = (coupon: Pick<Coupon, "isActive" | "startDate" | "endDate" | "usageLimit" | "usedCount">) => {
  const now = Date.now();
  if (!coupon.isActive) return "inactive";
  if (coupon.startDate && coupon.startDate.getTime() > now) return "scheduled";
  if (coupon.endDate && coupon.endDate.getTime() < now) return "expired";
  if (coupon.usageLimit != null && coupon.usedCount >= coupon.usageLimit) return "usedUp";
  return "active";
};

const getCouponSummary = async () => {
  const coupons = await CouponModel.find().select("isActive startDate endDate usageLimit usedCount").lean();

  return coupons.reduce(
    (summary, coupon) => {
      const status = getCouponStatus(coupon);
      summary.total += 1;
      summary.totalUsage += coupon.usedCount ?? 0;
      if (coupon.usageLimit != null) summary.limitedUsage += 1;
      if (status === "active") summary.active += 1;
      if (status === "scheduled") summary.scheduled += 1;
      if (status === "expired") summary.expired += 1;
      if (status === "inactive") summary.inactive += 1;
      if (status === "usedUp") summary.usedUp += 1;
      return summary;
    },
    {
      total: 0,
      active: 0,
      scheduled: 0,
      expired: 0,
      inactive: 0,
      usedUp: 0,
      totalUsage: 0,
      limitedUsage: 0
    }
  );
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

export const calculateDiscount = (coupon: Coupon, orderAmount: number) => {
  const rawDiscount =
    coupon.discountType === "percentage" ? roundMoney((orderAmount * coupon.discountValue) / 100) : coupon.discountValue;
  const cappedDiscount = coupon.maximumDiscountAmount
    ? Math.min(rawDiscount, coupon.maximumDiscountAmount)
    : rawDiscount;
  const discountAmount = roundMoney(Math.min(cappedDiscount, orderAmount));

  return {
    discountAmount,
    finalAmount: roundMoney(Math.max(orderAmount - discountAmount, 0))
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

/** A cancelled order gives its coupon use back; bringing the order back uses it again. */
export const changeCouponUse = async (code: string | null | undefined, change: 1 | -1, session: ClientSession) => {
  if (!code) return;
  await CouponModel.updateOne({ code, usedCount: { $gte: change < 0 ? 1 : 0 } }, { $inc: { usedCount: change } }, { session });
};

export const createCoupon = async (input: CreateCouponInput) => {
  await ensureCouponCodeIsUnique(input.code);

  return CouponModel.create(await withStoreDays(input));
};

export const listCoupons = async (query: ListCouponsQuery) => {
  const filter = buildCouponFilter(query);
  const skip = (query.page - 1) * query.limit;

  const [coupons, total, summary] = await Promise.all([
    CouponModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    CouponModel.countDocuments(filter),
    getCouponSummary()
  ]);

  return {
    coupons,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    },
    summary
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

  const coupon = await CouponModel.findByIdAndUpdate(id, await withStoreDays(input), {
    returnDocument: "after",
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
