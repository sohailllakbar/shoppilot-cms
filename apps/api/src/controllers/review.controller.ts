import type { Request, RequestHandler } from "express";
import {
  createReview,
  deleteReview,
  getReviewById,
  listPublicTestimonials,
  listReviews,
  listReviewsByProduct,
  updateReview,
  updateReviewStatus
} from "../services/review.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import type {
  ListPublicTestimonialsQuery,
  ListProductReviewsQuery,
  ListReviewsQuery
} from "../validations/review.validation.js";

const readIdParam = (req: Request) => {
  const id = req.params.id;

  if (!id) {
    throw new ApiError(400, "Invalid review ID");
  }

  return id;
};

const readProductIdParam = (req: Request) => {
  const productId = req.params.productId;

  if (!productId) {
    throw new ApiError(400, "Invalid product ID");
  }

  return productId;
};

export const createReviewController: RequestHandler = async (req, res, next) => {
  try {
    const review = await createReview(req.body);

    sendSuccess(res, 201, "Review submitted successfully", { review });
  } catch (error) {
    next(error);
  }
};

export const createStaffReviewController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 201, "Review added successfully", { review: await createReview(req.body, { byStaff: true }) });
  } catch (error) {
    next(error);
  }
};

export const listReviewsController: RequestHandler = async (req, res, next) => {
  try {
    const result = await listReviews(req.query as unknown as ListReviewsQuery);

    sendSuccess(res, 200, "Reviews fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const listPublicTestimonialsController: RequestHandler = async (req, res, next) => {
  try {
    const result = await listPublicTestimonials(req.query as unknown as ListPublicTestimonialsQuery);

    sendSuccess(res, 200, "Testimonials fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const listProductReviewsController: RequestHandler = async (req, res, next) => {
  try {
    const result = await listReviewsByProduct(
      readProductIdParam(req),
      req.query as unknown as ListProductReviewsQuery
    );

    sendSuccess(res, 200, "Product reviews fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

export const getReviewController: RequestHandler = async (req, res, next) => {
  try {
    const review = await getReviewById(readIdParam(req));

    sendSuccess(res, 200, "Review fetched successfully", { review });
  } catch (error) {
    next(error);
  }
};

export const updateReviewController: RequestHandler = async (req, res, next) => {
  try {
    const review = await updateReview(readIdParam(req), req.body);

    sendSuccess(res, 200, "Review updated successfully", { review });
  } catch (error) {
    next(error);
  }
};

export const updateReviewStatusController: RequestHandler = async (req, res, next) => {
  try {
    const review = await updateReviewStatus(readIdParam(req), req.body);

    sendSuccess(res, 200, "Review status updated successfully", { review });
  } catch (error) {
    next(error);
  }
};

export const deleteReviewController: RequestHandler = async (req, res, next) => {
  try {
    await deleteReview(readIdParam(req));

    sendSuccess(res, 200, "Review deleted successfully");
  } catch (error) {
    next(error);
  }
};
