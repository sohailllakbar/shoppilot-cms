import { z } from "zod";
import {
  announcementBarHeights,
  announcementBarStyles,
  announcementDirections,
  announcementFontSizes,
  announcementPositions,
  announcementScrollSpeeds,
  announcementTargets
} from "../models/announcementBar.model.js";

const objectIdRegex = /^[a-f\d]{24}$/i;
const hexColorSchema = z.string().trim().regex(/^#(?:[0-9a-fA-F]{3}){1,2}$/, "Color must be a valid hex color");
const plainTextSchema = (label: string, maxLength: number) =>
  z
    .string({
      required_error: `${label} is required`,
      invalid_type_error: `${label} must be text`
    })
    .trim()
    .min(1, `${label} is required`)
    .max(maxLength, `${label} must be ${maxLength} characters or fewer`)
    .refine((value) => !/<\/?[a-z][\s\S]*>/i.test(value), `${label} must be plain text`);
const optionalPlainTextSchema = (label: string, maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength, `${label} must be ${maxLength} characters or fewer`)
    .refine((value) => !/<\/?[a-z][\s\S]*>/i.test(value), `${label} must be plain text`)
    .optional();
const linkSchema = z
  .string()
  .trim()
  .refine((value) => !value || value.startsWith("/") || /^https?:\/\/[^\s]+$/i.test(value), "Link URL must be an internal path or full URL")
  .default("");

const dateRangeRefinement = <T extends { alwaysShow?: boolean; startDate?: Date | null; endDate?: Date | null }>(body: T) => {
  if (body.alwaysShow !== false) return true;
  if (!body.startDate || !body.endDate) return false;
  return body.endDate >= body.startDate;
};

export const updateAnnouncementBarSettingsSchema = z.object({
  body: z
    .object({
      isEnabled: z.boolean().optional(),
      enableMarquee: z.boolean().optional(),
      scrollSpeed: z.enum(announcementScrollSpeeds).optional(),
      direction: z.enum(announcementDirections).optional(),
      pauseOnHover: z.boolean().optional(),
      showSeparator: z.boolean().optional(),
      separator: optionalPlainTextSchema("Separator", 4).default("\u2022"),
      backgroundColor: hexColorSchema.optional(),
      textColor: hexColorSchema.optional(),
      fontSize: z.enum(announcementFontSizes).optional(),
      barHeight: z.enum(announcementBarHeights).optional(),
      isFullWidth: z.boolean().optional(),
      showCloseButton: z.boolean().optional(),
      rememberClose: z.boolean().optional(),
      position: z.enum(announcementPositions).optional(),
      barStyle: z.enum(announcementBarStyles).optional(),
      countdownEndDate: z.coerce.date().nullable().optional(),
      countdownLabel: optionalPlainTextSchema("Countdown label", 40).default("Offer ends in")
    })
    .refine((body) => Object.keys(body).length > 0, "At least one setting is required")
});

const announcementItemBodySchema = z.object({
  text: plainTextSchema("Announcement message", 120),
  icon: optionalPlainTextSchema("Icon", 8).default(""),
  href: linkSchema,
  target: z.enum(announcementTargets).optional().default("same_tab"),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.number().min(0, "Display order cannot be negative").optional().default(0),
  alwaysShow: z.boolean().optional().default(true),
  startDate: z.coerce.date().nullable().optional().default(null),
  endDate: z.coerce.date().nullable().optional().default(null),
  isHighlighted: z.boolean().optional().default(false),
  badgeText: optionalPlainTextSchema("Message badge", 24).default(""),
  badgeBackgroundColor: hexColorSchema.optional().default("#ef4444"),
  badgeTextColor: hexColorSchema.optional().default("#ffffff")
});

const createAnnouncementItemBodySchema = announcementItemBodySchema.refine(dateRangeRefinement, {
  path: ["endDate"],
  message: "Start date and end date are required, and end date cannot be before start date"
});

const updateAnnouncementItemBodySchema = announcementItemBodySchema
  .partial()
  .refine((body) => Object.keys(body).length > 0, "At least one announcement field is required")
  .refine(dateRangeRefinement, {
    path: ["endDate"],
    message: "Start date and end date are required, and end date cannot be before start date"
  });

export const createAnnouncementItemSchema = z.object({
  body: createAnnouncementItemBodySchema
});

export const listAnnouncementItemsSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    isActive: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .optional()
  })
});

export const announcementItemIdSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid announcement ID")
  })
});

export const updateAnnouncementItemSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid announcement ID")
  }),
  body: updateAnnouncementItemBodySchema
});

export const updateAnnouncementItemStatusSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid announcement ID")
  }),
  body: z.object({
    isActive: z.boolean({
      required_error: "Announcement status is required",
      invalid_type_error: "Announcement status must be true or false"
    })
  })
});

export const reorderAnnouncementItemsSchema = z.object({
  body: z.object({
    items: z
      .array(
        z.object({
          id: z.string().regex(objectIdRegex, "Invalid announcement ID"),
          sortOrder: z.number().min(0, "Display order cannot be negative")
        })
      )
      .min(1, "At least one announcement is required")
  })
});

export type UpdateAnnouncementBarSettingsInput = z.infer<typeof updateAnnouncementBarSettingsSchema>["body"];
export type CreateAnnouncementItemInput = z.infer<typeof createAnnouncementItemSchema>["body"];
export type ListAnnouncementItemsQuery = z.infer<typeof listAnnouncementItemsSchema>["query"];
export type UpdateAnnouncementItemInput = z.infer<typeof updateAnnouncementItemSchema>["body"];
export type UpdateAnnouncementItemStatusInput = z.infer<typeof updateAnnouncementItemStatusSchema>["body"];
export type ReorderAnnouncementItemsInput = z.infer<typeof reorderAnnouncementItemsSchema>["body"];
