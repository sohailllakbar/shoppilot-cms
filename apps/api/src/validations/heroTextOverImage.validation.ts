import { z } from "zod";
import {
  advancedSchema,
  buttonSchema,
  checkScheduleAndVisibility,
  checkShownButton,
  copyOverridesSchema,
  focalSchema,
  heightSchema,
  hexColor,
  imageSchema,
  int,
  layoutRouteSchemas,
  linkSchema,
  plainText,
  position,
  scheduleSchema,
  textAlign,
  typographyShape,
  visibilitySchema
} from "./heroCore.validation.js";

/**
 * Strict validation for the Text Over Image hero configuration.
 *
 * The storefront and admin share one TypeScript model (`@shoppilot/shared`),
 * but the API is built and deployed on its own and can't import it — so this
 * schema mirrors that model and a contract test
 * (heroTextOverImage.contract.test.ts) fails the moment the two disagree.
 * The pieces every hero style shares (links, buttons, colours, schedule…) live
 * in heroCore.validation.
 */

// Existing importers take the link resolver from here.
export { resolveLinkHref } from "./heroCore.validation.js";

/**
 * The current shape. Version 2 added `copy` (different words per device) and
 * `showHighlight`; both are optional on the way in, so a version 1 config that
 * was saved before they existed still validates and is filled with their
 * defaults.
 */
export const TEXT_OVER_IMAGE_SCHEMA_VERSION = 2;

// --- building blocks -----------------------------------------------------

const overlayStopSchema = z
  .object({
    color: hexColor,
    opacity: int("Stop opacity", 0, 100),
    position: int("Stop position", 0, 100)
  })
  .strict();

const overlaySchema = z
  .object({
    enabled: z.boolean(),
    preset: z.enum(["none", "light", "balanced", "strong", "left_gradient", "bottom_gradient", "custom"]),
    type: z.enum(["solid", "linear", "radial"]),
    color: hexColor,
    opacity: int("Overlay strength", 0, 100),
    angle: int("Gradient angle", 0, 360),
    radialPosition: position,
    stops: z.array(overlayStopSchema).min(2, "A gradient needs at least two colours").max(4, "A gradient can have at most four colours")
  })
  .strict();

const deviceValueShape = {
  height: heightSchema,
  contentPosition: position,
  textAlign,
  contentMaxWidth: int("Content width", 240, 1400),
  paddingX: int("Side padding", 0, 240),
  paddingY: int("Top/bottom padding", 0, 320),
  contentGap: int("Text spacing", 0, 80),
  imageFocal: focalSchema,
  imageZoom: int("Image zoom", 100, 200),
  headingSize: int("Heading size", 20, 140),
  descriptionSize: int("Description size", 12, 40),
  buttonsLayout: z.enum(["inline", "stacked"]),
  buttonsFullWidth: z.boolean(),
  showEyebrow: z.boolean(),
  // Added in version 2; absent in anything saved before, so it defaults.
  showHighlight: z.boolean().default(true),
  showDescription: z.boolean(),
  showPrimaryButton: z.boolean(),
  showSecondaryButton: z.boolean()
};

const deviceValuesSchema = z.object(deviceValueShape).strict();
const deviceOverridesSchema = z.object(deviceValueShape).partial().strict();

export const heroConfigSchema = z
  .object({
    schemaVersion: z.union([z.literal(1), z.literal(TEXT_OVER_IMAGE_SCHEMA_VERSION)]),
    layout: z.literal("text_over_image"),
    content: z
      .object({
        eyebrow: plainText("Small label", 60),
        heading: plainText("Main heading", 140),
        highlight: plainText("Highlighted text", 60),
        highlightPlacement: z.enum(["inline", "newline"]),
        description: plainText("Description", 400)
      })
      .strict(),
    typography: z
      .object({
        ...typographyShape,
        headingUppercase: z.boolean(),
        headingItalic: z.boolean(),
        highlightStyle: z.enum(["color", "underline", "marker", "italic"]),
        eyebrowStyle: z.enum(["plain", "pill", "outline"]),
        textShadow: z.enum(["none", "soft", "strong"])
      })
      .strict(),
    background: z
      .object({
        images: z.object({ desktop: imageSchema, tablet: imageSchema, mobile: imageSchema }).strict(),
        altText: plainText("Image description", 200),
        fit: z.enum(["cover", "contain", "original"]),
        fallbackColor: hexColor,
        filter: z.enum(["none", "mono", "warm", "cool", "faded", "vivid"]),
        kenBurns: z.boolean(),
        video: z
          .object({
            url: z
              .string()
              .trim()
              .max(500)
              .refine(
                (value) => /^https:\/\/[^\s]+$/i.test(value) && (/\.(mp4|webm|m4v|mov)(\?[^\s]*)?$/i.test(value) || /\/video\/upload\//i.test(value)),
                "The video must be an https link to an .mp4 or .webm file"
              ),
            mobile: z.enum(["video", "photo"])
          })
          .strict()
          .nullable()
      })
      .strict(),
    frame: z
      .object({
        width: z.enum(["full", "contained", "custom"]),
        customWidth: int("Custom width", 320, 2400),
        marginTop: int("Top margin", 0, 200),
        marginBottom: int("Bottom margin", 0, 200),
        radius: int("Corner radius", 0, 64),
        contentOffsetX: int("Horizontal nudge", -120, 120),
        contentOffsetY: int("Vertical nudge", -120, 120)
      })
      .strict(),
    overlay: overlaySchema,
    panel: z
      .object({
        enabled: z.boolean(),
        color: hexColor,
        opacity: int("Panel opacity", 0, 100),
        padding: int("Panel padding", 0, 96),
        radius: int("Panel corner radius", 0, 64)
      })
      .strict(),
    buttons: z
      .object({
        primary: buttonSchema,
        secondary: buttonSchema,
        gap: int("Button spacing", 0, 40),
        align: z.enum(["auto", "left", "center", "right"])
      })
      .strict(),
    animation: z
      .object({
        type: z.enum(["none", "fade", "slide_up", "zoom"]),
        duration: int("Animation duration", 100, 3000),
        delay: int("Animation delay", 0, 2000),
        stagger: z.boolean()
      })
      .strict(),
    advanced: advancedSchema,
    promo: z
      .object({
        badge: z
          .object({
            enabled: z.boolean(),
            text: plainText("Badge text", 24),
            style: z.enum(["solid", "outline"]),
            background: hexColor,
            color: hexColor,
            placement: z.enum(["above_label", "top_left", "top_right"])
          })
          .strict(),
        countdown: z
          .object({
            enabled: z.boolean(),
            endsAt: z
              .string()
              .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/, "Countdown end must be a UTC date and time")
              .refine((value) => !Number.isNaN(Date.parse(value)), "Countdown end is not a real date")
              .nullable(),
            label: plainText("Countdown label", 40),
            style: z.enum(["boxes", "inline"]),
            hideWhenEnded: z.boolean()
          })
          .strict(),
        trust: z.object({ enabled: z.boolean(), items: z.array(plainText("Reassurance", 40)).max(4, "Up to 4 reassurances") }).strict(),
        heroLink: linkSchema
      })
      .strict(),
    visibility: visibilitySchema,
    schedule: scheduleSchema,
    responsive: z
      .object({
        base: deviceValuesSchema,
        tablet: deviceOverridesSchema,
        mobile: deviceOverridesSchema
      })
      .strict(),
    copy: z.object({ tablet: copyOverridesSchema, mobile: copyOverridesSchema }).strict().default({ tablet: {}, mobile: {} })
  })
  .strict()
  .superRefine(checkScheduleAndVisibility);

export type HeroConfigInput = z.infer<typeof heroConfigSchema>;

/**
 * Publishing is stricter than drafting: a draft may be half-written, but what
 * goes live needs a heading and working buttons.
 */
export const publishableConfigSchema = heroConfigSchema.superRefine((config, context) => {
  if (!config.content.heading.trim()) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["content", "heading"], message: "Add a main heading before publishing" });
  }

  checkShownButton(config.buttons.primary, config.responsive.base.showPrimaryButton, "Main button", ["buttons", "primary"], context);
  checkShownButton(config.buttons.secondary, config.responsive.base.showSecondaryButton, "Second button", ["buttons", "secondary"], context);
});

// --- route schemas ---------------------------------------------------------

const routes = layoutRouteSchemas(heroConfigSchema, publishableConfigSchema);

export const textOverImageParamsSchema = routes.params;
export const saveTextOverImageDraftSchema = routes.saveDraft;
export const publishTextOverImageSchema = routes.publish;
export const discardTextOverImageDraftSchema = routes.discardDraft;
export const textOverImageHistorySchema = routes.history;
export const restoreTextOverImageVersionSchema = routes.restore;
