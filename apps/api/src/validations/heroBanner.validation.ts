import { z } from "zod";
import {
  advancedSchema,
  checkScheduleAndVisibility,
  imageSchema,
  int,
  layoutRouteSchemas,
  linkResolves,
  linkSchema,
  plainText,
  scheduleSchema,
  visibilitySchema
} from "./heroCore.validation.js";

/**
 * Strict validation for the Full Banner configuration.
 *
 * The storefront and admin share one TypeScript model (`@shoppilot/shared`),
 * but the API can't import it, so this schema mirrors that model and a contract
 * test (heroBanner.contract.test.ts) fails the moment the two disagree.
 */

export const BANNER_SCHEMA_VERSION = 1;

const shape = z.enum(["natural", "wide", "ultra_wide", "classic", "portrait", "square"]);
const sizing = z.object({ shape }).strict();

export const bannerConfigSchema = z
  .object({
    schemaVersion: z.literal(BANNER_SCHEMA_VERSION),
    layout: z.literal("banner"),
    images: z.object({ desktop: imageSchema, tablet: imageSchema, mobile: imageSchema }).strict(),
    altText: plainText("Alt text", 300),
    link: linkSchema,
    newTab: z.boolean(),
    frame: z
      .object({
        width: z.enum(["full", "contained"]),
        radius: int("Corner radius", 0, 48),
        marginTop: int("Space above", 0, 200),
        marginBottom: int("Space below", 0, 200)
      })
      .strict(),
    sizing: z.object({ desktop: sizing, tablet: sizing, mobile: sizing }).strict(),
    focal: z.object({ x: int("Focal point X", 0, 100), y: int("Focal point Y", 0, 100) }).strict(),
    hover: z.enum(["none", "zoom"]),
    advanced: advancedSchema.omit({ headingTag: true }),
    visibility: visibilitySchema,
    schedule: scheduleSchema
  })
  .strict()
  .superRefine((config, context) => {
    checkScheduleAndVisibility(config, context);
  });

export type BannerConfigInput = z.infer<typeof bannerConfigSchema>;

/** What goes live needs a banner image, and a link (if one is set) that resolves. */
export const publishableBannerSchema = bannerConfigSchema.superRefine((config, context) => {
  if (!config.images.desktop) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["images", "desktop"], message: "Add your banner image before publishing" });
  }
  if (config.link.type !== "none" && (!config.link.value.trim() || !linkResolves(config.link.type, config.link.value))) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["link", "value"], message: "The banner link needs a valid destination" });
  }
});

export { linkResolves, resolveLinkHref } from "./heroCore.validation.js";

// --- route schemas ---------------------------------------------------------

const routes = layoutRouteSchemas(bannerConfigSchema, publishableBannerSchema);

export const bannerParamsSchema = routes.params;
export const bannerHistorySchema = routes.history;
export const restoreBannerVersionSchema = routes.restore;
export const saveBannerDraftSchema = routes.saveDraft;
export const publishBannerSchema = routes.publish;
export const discardBannerDraftSchema = routes.discardDraft;
