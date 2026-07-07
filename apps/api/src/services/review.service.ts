import type { FilterQuery } from "mongoose";
import { ProductModel } from "../models/product.model.js";
import { ReviewModel, type Review } from "../models/review.model.js";
import { ApiError } from "../utils/api-error.js";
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

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const ensureProductExists = async (productId: string) => {
  const product = await ProductModel.exists({ _id: productId });

  if (!product) {
    throw new ApiError(404, "Product not found");
  }
};

const buildReviewFilter = (query: ListReviewsQuery): FilterQuery<Review> => {
  const filter: FilterQuery<Review> = {};

  if (query.status) {
    filter.status = query.status;
  }

  if (query.product) {
    filter.product = query.product;
  }

  if (query.search) {
    const searchPattern = new RegExp(escapeRegex(query.search), "i");

    filter.$or = [
      { customerName: searchPattern },
      { customerEmail: searchPattern },
      { title: searchPattern },
      { comment: searchPattern }
    ];
  }

  return filter;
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

export const createReview = async (input: CreateReviewInput) => {
  await ensureProductExists(input.product);

  return ReviewModel.create({
    ...input,
    status: "pending"
  });
};

export const listReviews = async (query: ListReviewsQuery) => {
  const filter = buildReviewFilter(query);
  const skip = (query.page - 1) * query.limit;

  const [reviews, total] = await Promise.all([
    ReviewModel.find(filter)
      .populate("product", "name slug images")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit),
    ReviewModel.countDocuments(filter)
  ]);

  return {
    reviews,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    }
  };
};

export const listPublicTestimonials = async (query: ListPublicTestimonialsQuery) => {
  const reviews = await ReviewModel.find({
    status: "approved",
    isFeatured: true
  })
    .populate("product", "name slug images")
    .sort({ createdAt: -1 })
    .limit(query.limit);

  return { reviews };
};

export const listReviewsByProduct = async (productId: string, query: ListProductReviewsQuery) => {
  await ensureProductExists(productId);

  const skip = (query.page - 1) * query.limit;
  const filter: FilterQuery<Review> = {
    product: productId,
    status: query.status
  };

  const [reviews, stats] = await Promise.all([
    ReviewModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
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
    new: true,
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
      new: true,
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
