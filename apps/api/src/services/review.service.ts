import type { QueryFilter, Types } from "mongoose";
import { ProductModel } from "../models/product.model.js";
import { ReviewModel, type Review } from "../models/review.model.js";
import { ApiError } from "../utils/api-error.js";
import { logger } from "../utils/logger.js";
import { createSystemNotification } from "./notification.service.js";
import type {
  CreateReviewInput,
  ListPublicTestimonialsQuery,
  ListProductReviewsQuery,
  ListReviewsQuery,
  UpdateReviewInput,
  UpdateReviewStatusInput
} from "../validations/review.validation.js";

type RatingBreakdown = {
  5: number;
  4: number;
  3: number;
  2: number;
  1: number;
};

const emptyRatingBreakdown = (): RatingBreakdown => ({
  5: 0,
  4: 0,
  3: 0,
  2: 0,
  1: 0
});

// Shoppers' emails and moderation details are for the admin only, never for public responses.
const publicReviewFields = "-customerEmail -status -storeId -order -__v";

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const ensureProductExists = async (productId: string) => {
  const product = await ProductModel.exists({ _id: productId });

  if (!product) {
    throw new ApiError(404, "Product not found");
  }
};

const buildReviewFilter = async (query: ListReviewsQuery): Promise<QueryFilter<Review>> => {
  const filter: QueryFilter<Review> = {};

  if (query.status) {
    filter.status = query.status;
  }

  if (query.product) {
    filter.product = query.product;
  }

  if (query.search) {
    const searchPattern = new RegExp(escapeRegex(query.search), "i");
    const matchingProducts = await ProductModel.find({
      $or: [{ name: searchPattern }, { slug: searchPattern }, { sku: searchPattern }]
    })
      .select("_id")
      .limit(100)
      .lean<{ _id: Types.ObjectId }[]>();
    const productIds = matchingProducts.map((product) => product._id);

    filter.$or = [
      { customerName: searchPattern },
      { customerEmail: searchPattern },
      { title: searchPattern },
      { comment: searchPattern },
      ...(productIds.length ? [{ product: { $in: productIds } }] : [])
    ];
  }

  return filter;
};

const getReviewSummary = async () => {
  const reviews = await ReviewModel.aggregate<{
    rating: number;
    status: "pending" | "approved" | "rejected";
    isFeatured: boolean;
    linkedProductCount: number;
  }>([
    {
      $lookup: {
        from: "products",
        localField: "product",
        foreignField: "_id",
        as: "linkedProduct"
      }
    },
    {
      $project: {
        rating: 1,
        status: 1,
        isFeatured: 1,
        linkedProductCount: { $size: "$linkedProduct" }
      }
    }
  ]);

  const summary = reviews.reduce(
    (result, review) => {
      result.total += 1;
      result.ratingTotal += Number.isFinite(review.rating) ? review.rating : 0;
      if (review.status === "pending") result.pending += 1;
      if (review.status === "approved") result.approved += 1;
      if (review.status === "rejected") result.rejected += 1;
      if (review.isFeatured) result.featured += 1;
      if (review.linkedProductCount === 0) result.missingProducts += 1;
      return result;
    },
    {
      total: 0,
      pending: 0,
      approved: 0,
      rejected: 0,
      featured: 0,
      missingProducts: 0,
      ratingTotal: 0
    }
  );

  return {
    total: summary.total,
    pending: summary.pending,
    approved: summary.approved,
    rejected: summary.rejected,
    featured: summary.featured,
    missingProducts: summary.missingProducts,
    averageRating: summary.total === 0 ? 0 : Number((summary.ratingTotal / summary.total).toFixed(1))
  };
};

const calculateProductReviewStats = async (productId: string) => {
  const approvedReviews = await ReviewModel.find({ product: productId, status: "approved" }).select("rating");
  const ratingBreakdown = emptyRatingBreakdown();

  for (const review of approvedReviews) {
    const rating = review.rating as keyof RatingBreakdown;
    ratingBreakdown[rating] += 1;
  }

  const totalReviews = approvedReviews.length;
  const ratingTotal = approvedReviews.reduce((sum, review) => sum + review.rating, 0);
  const averageRating = totalReviews === 0 ? 0 : Number((ratingTotal / totalReviews).toFixed(1));

  return {
    averageRating,
    totalReviews,
    ratingBreakdown
  };
};

/** `order` for the buyer of that order, who came from a link only they have. */
export const createReview = async (input: CreateReviewInput, { byStaff = false, order }: { byStaff?: boolean; order?: Types.ObjectId } = {}) => {
  await ensureProductExists(input.product);

  const review = await ReviewModel.create({
    ...input,
    status: "pending",
    // Only staff choose which reviews are featured on the home page.
    isFeatured: byStaff ? input.isFeatured : false,
    ...(order ? { order, isBuyer: true } : {})
  });
  // Staff do not need to be told about a review they just added.
  if (byStaff) return review;

  // Side effect of a committed review, not a precondition for one.
  try {
    await createSystemNotification({
      title: `New review: ${input.rating} of 5 stars`,
      message: `From ${input.customerName}. Read it, and show it in your store.`,
      category: "review",
      type: "info",
      actionUrl: `/reviews?status=pending`,
      actionLabel: "Moderate reviews",
      entityType: "review",
      entityId: review.id
    });
  } catch (error) {
    logger.error("Failed to create new-review notification", { error: error instanceof Error ? error.message : String(error), reviewId: review.id });
  }

  return review;
};

export const listReviews = async (query: ListReviewsQuery) => {
  const filter = await buildReviewFilter(query);
  const skip = (query.page - 1) * query.limit;

  const [reviews, total, summary] = await Promise.all([
    ReviewModel.find(filter)
      .populate("product", "name slug images")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit),
    ReviewModel.countDocuments(filter),
    getReviewSummary()
  ]);

  return {
    reviews,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    },
    summary
  };
};

export const listPublicTestimonials = async (query: ListPublicTestimonialsQuery) => {
  const read = (filter: QueryFilter<Review>) =>
    ReviewModel.find({ status: "approved", ...filter })
      .select(publicReviewFields)
      .populate("product", "name slug images")
      .sort({ createdAt: -1 })
      .limit(query.limit);

  const chosen = await read({ isFeatured: true });
  // Until the owner chooses some, the newest good ones with words speak for the shop.
  return { reviews: chosen.length ? chosen : await read({ rating: { $gte: 4 }, comment: { $nin: ["", null] } }) };
};

export const listReviewsByProduct = async (productId: string, query: ListProductReviewsQuery) => {
  await ensureProductExists(productId);

  const skip = (query.page - 1) * query.limit;
  const filter: QueryFilter<Review> = {
    product: productId,
    status: "approved"
  };

  const [reviews, stats] = await Promise.all([
    ReviewModel.find(filter).select(publicReviewFields).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    calculateProductReviewStats(productId)
  ]);

  return {
    reviews,
    ...stats
  };
};

export const getReviewById = async (id: string) => {
  const review = await ReviewModel.findById(id).populate("product", "name slug images");

  if (!review) {
    throw new ApiError(404, "Review not found");
  }

  return review;
};

export const updateReview = async (id: string, input: UpdateReviewInput) => {
  const review = await ReviewModel.findByIdAndUpdate(id, input, {
    returnDocument: "after",
    runValidators: true
  }).populate("product", "name slug images");

  if (!review) {
    throw new ApiError(404, "Review not found");
  }

  return review;
};

export const updateReviewStatus = async (id: string, input: UpdateReviewStatusInput) => {
  const review = await ReviewModel.findByIdAndUpdate(
    id,
    {
      status: input.status
    },
    {
      returnDocument: "after",
      runValidators: true
    }
  ).populate("product", "name slug images");

  if (!review) {
    throw new ApiError(404, "Review not found");
  }

  return review;
};

export const deleteReview = async (id: string) => {
  const review = await ReviewModel.findByIdAndDelete(id);

  if (!review) {
    throw new ApiError(404, "Review not found");
  }
};
