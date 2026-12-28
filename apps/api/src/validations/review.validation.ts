import { z } from "zod";
import { paginationQuerySchema } from "../validators/common.validation.js";
import { reviewStatuses } from "../models/review.model.js";

const objectIdWithMessage = (message: string) => z.string().regex(/^[a-f\d]{24}$/i, message);

const ratingSchema = z
  .number({
    required_error: "Rating is required",
    invalid_type_error: "Rating must be a number"
  })
  .min(1, "Rating must be between 1 and 5")
  .max(5, "Rating must be between 1 and 5");

const reviewBodySchema = z.object({
  product: z
    .string({
      required_error: "Product ID is required",
      invalid_type_error: "Product ID must be a string"
    })
    .regex(/^[a-f\d]{24}$/i, "Invalid product ID"),
  customerName: z
    .string({
      required_error: "Customer name is required",
      invalid_type_error: "Customer name must be a string"
    })
    .trim()
    .min(1, "Customer name is required"),
  customerEmail: z
    .string({
      required_error: "Customer email is required",
      invalid_type_error: "Customer email must be a string"
    })
    .trim()
    .email("Customer email must be a valid email")
    .toLowerCase(),
  rating: ratingSchema,
  title: z.string().trim().optional().default(""),
  comment: z
    .string({
      required_error: "Review comment is required",
      invalid_type_error: "Review comment must be a string"
    })
    .trim()
    .min(1, "Review comment is required"),
  images: z.array(z.string().trim().url("Image must be a valid URL")).optional().default([]),
  status: z.enum(reviewStatuses).optional().default("pending"),
  isFeatured: z.boolean().optional().default(false)
});

const updateReviewBodySchema = reviewBodySchema
  .omit({
    product: true,
    status: true
  })
  // Buyers who came from a message may have given only stars, and no email.
  .extend({ customerEmail: z.string().trim().toLowerCase().email("Customer email must be a valid email").or(z.literal("")), comment: z.string().trim() })
  .partial()
  .refine((body) => Object.keys(body).length > 0, {
    message: "At least one review field is required"
  });

export const createReviewSchema = z.object({
  body: reviewBodySchema
});

export const listReviewsSchema = z.object({
  query: z.object({
    ...paginationQuerySchema,
    product: objectIdWithMessage("Invalid product ID").optional(),
    search: z.string().trim().max(120).optional(),
    status: z.enum(reviewStatuses).optional()
  })
});

export const listProductReviewsSchema = z.object({
  params: z.object({
    productId: objectIdWithMessage("Invalid product ID")
  }),
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10)
  })
});

export const listPublicTestimonialsSchema = z.object({
  query: z.object({
    limit: z.coerce.number().int().positive().max(12).default(6)
  })
});

export const getReviewByIdSchema = z.object({
  params: z.object({
    id: objectIdWithMessage("Invalid review ID")
  })
});

export const updateReviewSchema = z.object({
  params: z.object({
    id: objectIdWithMessage("Invalid review ID")
  }),
  body: updateReviewBodySchema
});

export const updateReviewStatusSchema = z.object({
  params: z.object({
    id: objectIdWithMessage("Invalid review ID")
  }),
  body: z.object({
    status: z.enum(reviewStatuses, {
      required_error: "Review status is required",
      invalid_type_error: "Review status is invalid"
    })
  })
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>["body"];
export type ListPublicTestimonialsQuery = z.infer<typeof listPublicTestimonialsSchema>["query"];
export type ListProductReviewsQuery = z.infer<typeof listProductReviewsSchema>["query"];
export type ListReviewsQuery = z.infer<typeof listReviewsSchema>["query"];
export type UpdateReviewInput = z.infer<typeof updateReviewSchema>["body"];
export type UpdateReviewStatusInput = z.infer<typeof updateReviewStatusSchema>["body"];
