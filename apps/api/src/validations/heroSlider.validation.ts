import { z } from "zod";
import { advancedSchema, checkScheduleAndVisibility, imageSchema, int, layoutRouteSchemas, linkResolves, linkSchema, scheduleSchema, visibilitySchema, plainText } from "./heroCore.validation.js";

/**
 * Strict validation for the Banner Slider configuration. Mirrors the shared
 * model in `@shoppilot/shared`; heroSlider.contract.test.ts fails if they drift.
 */

export const SLIDER_SCHEMA_VERSION = 1;
export const SLIDER_MAX_SLIDES = 8;

const shape = z.enum(["standard", "wide", "ultra_wide", "classic", "portrait", "square"]);
const sizing = z.object({ shape }).strict();

const slideDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Dates must look like 2026-12-25")
  .refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)), "That date doesn't exist");

const slideSchema = z
  .object({
    id: z.string().regex(/^[A-Za-z0-9_-]{1,40}$/, "Slide id is invalid"),
    images: z.object({ desktop: imageSchema, tablet: imageSchema, mobile: imageSchema }).strict(),
    altText: plainText("Alt text", 300),
    link: linkSchema,
    newTab: z.boolean(),
    active: z.boolean(),
    startDate: slideDate.nullable(),
    endDate: slideDate.nullable()
  })
  .strict();

export const sliderConfigSchema = z
  .object({
    schemaVersion: z.literal(SLIDER_SCHEMA_VERSION),
    layout: z.literal("slider"),
    slides: z.array(slideSchema).min(1, "Add at least one slide").max(SLIDER_MAX_SLIDES, `A slider can have up to ${SLIDER_MAX_SLIDES} slides`),
    autoplay: z.object({ enabled: z.boolean(), seconds: int("Seconds per slide", 2, 20) }).strict(),
    transition: z.enum(["slide", "fade", "zoom"]),
    speed: z.number().min(0.2).max(2),
    controls: z.object({ arrows: z.boolean(), dots: z.boolean(), indicator: z.enum(["dots", "progress", "numbers"]) }).strict(),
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
    advanced: advancedSchema.omit({ headingTag: true }),
    visibility: visibilitySchema,
    schedule: scheduleSchema
  })
  .strict()
  .superRefine((config, context) => {
    checkScheduleAndVisibility(config, context);
    const ids = new Set<string>();
    config.slides.forEach((slide, index) => {
      if (ids.has(slide.id)) context.addIssue({ code: z.ZodIssueCode.custom, path: ["slides", index, "id"], message: "Slide ids must be unique" });
      ids.add(slide.id);
      if (slide.startDate && slide.endDate && slide.endDate < slide.startDate) {
        context.addIssue({ code: z.ZodIssueCode.custom, path: ["slides", index, "endDate"], message: `Slide ${index + 1}: the end date can't be before the start date` });
      }
    });
  });

export type SliderConfigInput = z.infer<typeof sliderConfigSchema>;

/** What goes live: at least one slide on, each with an image and a link that resolves. */
export const publishableSliderSchema = sliderConfigSchema.superRefine((config, context) => {
  if (!config.slides.some((slide) => slide.active)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["slides"], message: "Turn on at least one slide before publishing" });
  }
  config.slides.forEach((slide, index) => {
    if (slide.active && !slide.images.desktop) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["slides", index, "images", "desktop"], message: `Slide ${index + 1} needs a banner image` });
    }
    if (slide.link.type !== "none" && (!slide.link.value.trim() || !linkResolves(slide.link.type, slide.link.value))) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["slides", index, "link", "value"], message: `Slide ${index + 1}: the link needs a valid destination` });
    }
  });
});

export { linkResolves, resolveLinkHref } from "./heroCore.validation.js";

const routes = layoutRouteSchemas(sliderConfigSchema, publishableSliderSchema);

export const sliderParamsSchema = routes.params;
export const sliderHistorySchema = routes.history;
export const restoreSliderVersionSchema = routes.restore;
export const saveSliderDraftSchema = routes.saveDraft;
export const publishSliderSchema = routes.publish;
export const discardSliderDraftSchema = routes.discardDraft;
