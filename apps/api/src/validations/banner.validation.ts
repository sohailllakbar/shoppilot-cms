import { z } from "zod";
import { bannerPositions, bannerTypes } from "../models/banner.model.js";
import { booleanQuerySchema, paginationQuerySchema } from "../validators/common.validation.js";

const objectIdRegex = /^[a-f\d]{24}$/i;

const optionalString = z.string().trim().optional();

const optionalUrlOrEmpty = (message: string) =>
  z.string().trim().url(message).or(z.literal("")).optional();

const hexColorSchema = (message: string) =>
  z
    .string()
    .trim()
    .regex(/^#(?:[0-9a-fA-F]{3}){1,2}$/, message);

const optionalObjectId = (message: string) =>
  z.string().trim().regex(objectIdRegex, message).nullable().optional();

const dateRangeRefinement = <T extends { startDate?: Date | null; endDate?: Date | null }>(body: T) => {
  return !body.startDate || !body.endDate || body.endDate >= body.startDate;
};

const bannerBodySchema = z.object({
  title: z
    .string({
      required_error: "Banner title is required",
      invalid_type_error: "Banner title must be a string"
    })
    .trim()
    .min(1, "Banner title is required"),
  subtitle: optionalString.default(""),
  description: optionalString.default(""),
  image: z
    .string({
      required_error: "Banner image is required",
      invalid_type_error: "Banner image must be a string"
    })
    .trim()
    .url("Banner image must be a valid URL"),
  imagePublicId: optionalString.default(""),
  mobileImage: optionalUrlOrEmpty("Mobile image URL must be valid").default(""),
  mobileImagePublicId: optionalString.default(""),
  buttonText: optionalString.default(""),
  buttonLink: optionalString.default(""),
  secondaryButtonText: optionalString.default(""),
  secondaryButtonLink: optionalString.default(""),
  type: z.enum(bannerTypes, {
    required_error: "Banner type is required",
    invalid_type_error: "Banner type is invalid"
  }),
  position: z.enum(bannerPositions, {
    required_error: "Banner position is required",
    invalid_type_error: "Banner position is invalid"
  }),
  page: optionalString.default(""),
  linkedProduct: optionalObjectId("Invalid product ID").default(null),
  linkedCategory: optionalObjectId("Invalid category ID").default(null),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.number().min(0, "Sort order cannot be negative").optional().default(0),
  startDate: z.coerce.date().nullable().optional().default(null),
  endDate: z.coerce.date().nullable().optional().default(null),
  textColor: hexColorSchema("Text color must be a valid hex color").optional().default("#ffffff"),
  backgroundColor: hexColorSchema("Background color must be a valid hex color").optional().default("#111827"),
  overlayColor: hexColorSchema("Overlay color must be a valid hex color").optional().default("#000000"),
  overlayOpacity: z.number().min(0, "Overlay opacity cannot be less than 0").max(1, "Overlay opacity cannot be greater than 1").optional().default(0.3)
});

const createBannerBodySchema = bannerBodySchema.refine(dateRangeRefinement, {
  path: ["endDate"],
  message: "End date must be after start date"
});

const updateBannerBodySchema = bannerBodySchema
  .partial()
  .refine((body) => Object.keys(body).length > 0, {
    message: "At least one banner field is required"
  })
  .refine(dateRangeRefinement, {
    path: ["endDate"],
    message: "End date must be after start date"
  });

export const createBannerSchema = z.object({
  body: createBannerBodySchema
});

export const listBannersSchema = z.object({
  query: z.object({
    ...paginationQuerySchema,
    type: z.enum(bannerTypes).optional(),
    position: z.enum(bannerPositions).optional(),
    isActive: booleanQuerySchema,
    sortBy: z.enum(["createdAt", "updatedAt", "title", "sortOrder"]).optional().default("sortOrder"),
    sortOrder: z.enum(["asc", "desc"]).optional().default("asc")
  })
});

export const listActiveBannersSchema = z.object({
  query: z.object({
    type: z.enum(bannerTypes).optional(),
    position: z.enum(bannerPositions).optional(),
    page: z.string().trim().optional()
  })
});

export const getBannerByIdSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid banner ID")
  })
});

export const updateBannerSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid banner ID")
  }),
  body: updateBannerBodySchema
});

export const updateBannerStatusSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid banner ID")
  }),
  body: z.object({
    isActive: z.boolean({
      required_error: "Banner status is required",
      invalid_type_error: "Banner status must be a boolean"
    })
  })
});

export type CreateBannerInput = z.infer<typeof createBannerSchema>["body"];
export type ListBannersQuery = z.infer<typeof listBannersSchema>["query"];
export type ListActiveBannersQuery = z.infer<typeof listActiveBannersSchema>["query"];
export type UpdateBannerInput = z.infer<typeof updateBannerSchema>["body"];
export type UpdateBannerStatusInput = z.infer<typeof updateBannerStatusSchema>["body"];
