export type CouponDiscountType = "percentage" | "fixed";

export type Coupon = {
  _id: string;
  code: string;
  title: string;
  description: string;
  discountType: CouponDiscountType;
  discountValue: number;
  minimumOrderAmount: number;
  maximumDiscountAmount: number | null;
  usageLimit: number | null;
  usedCount: number;
  startDate: string | null;
  endDate: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CouponListResponse = {
  coupons: Coupon[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  summary?: {
    total: number;
    active: number;
    scheduled: number;
    expired: number;
    inactive: number;
    usedUp: number;
    totalUsage: number;
    limitedUsage: number;
  };
};

export type CouponDetailResponse = {
  coupon: Coupon;
};

export type CouponValidationResponse = {
  code: string;
  discountType: CouponDiscountType;
  discountValue: number;
  discountAmount: number;
  finalAmount: number;
};
