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
  promoPartsSchema,
  imageSchema,
  int,
  layoutRouteSchemas,
  plainText,
  scheduleSchema,
  textAlign,
  typographyShape,
  visibilitySchema
} from "./heroCore.validation.js";

/**
 * Strict validation for the Split hero configuration.
 *
 * A split is a row of 2 or 3 panels, each a Photo or Words. The storefront and
 * admin share one TypeScript model (`@shoppilot/shared`), but the API can't
 * import it, so this schema mirrors that model and a contract test
 * (heroSplit.contract.test.ts) fails the moment the two disagree. The pieces
 * every hero style shares live in heroCore.validation.
 */

export const SPLIT_SCHEMA_VERSION = 2;

const rowValueShape = {
  arrangement: z.enum(["side_by_side", "stacked"]),
  ratio: z.enum(["50_50", "60_40", "40_60", "70_30", "30_70", "33_67", "67_33", "equal"]),
  height: heightSchema,
  stackOrder: z.enum(["photo_first", "words_first"])
};

const photoValueShape = {
  focal: focalSchema,
  zoom: int("Photo zoom", 100, 200)
};

const wordsValueShape = {
  align: textAlign,
  position: z.enum(["top", "middle", "bottom"]),
  paddingX: int("Side padding", 0, 240),
  paddingY: int("Top/bottom padding", 0, 320),
  contentMaxWidth: int("Text block width", 240, 1400),
  contentGap: int("Text spacing", 0, 80),
  headingSize: int("Heading size", 20, 140),
  descriptionSize: int("Description size", 12, 40),
  buttonsLayout: z.enum(["inline", "stacked"]),
  buttonsFullWidth: z.boolean(),
  showEyebrow: z.boolean(),
  showHighlight: z.boolean(),
  showDescription: z.boolean(),
  showPrimaryButton: z.boolean(),
  showSecondaryButton: z.boolean()
};

/** `{ base, tablet, mobile }`: base is desktop, the others hold only what the merchant changed for that device. */
const cascade = <T extends z.ZodRawShape>(shape: T) =>
  z
    .object({
      base: z.object(shape).strict(),
      tablet: z.object(shape).partial().strict(),
      mobile: z.object(shape).partial().strict()
    })
    .strict();

const panelId = z.string().regex(/^[a-z0-9][a-z0-9-]{0,23}$/, "A panel id uses lower-case letters, digits and - (up to 24 characters)");

const photoPanelSchema = z
  .object({
    id: panelId,
    kind: z.literal("photo"),
    images: z.object({ desktop: imageSchema, tablet: imageSchema, mobile: imageSchema }).strict(),
    altText: plainText("Photo description", 200),
    fit: z.enum(["cover", "contain"]),
    fallbackColor: hexColor,
    radius: int("Corner radius", 0, 64),
    look: z.object({ filter: z.enum(["none", "mono", "warm", "cool", "faded", "vivid"]), kenBurns: z.boolean() }).strict(),
    responsive: cascade(photoValueShape)
  })
  .strict();

const wordsPanelSchema = z
  .object({
    id: panelId,
    kind: z.literal("words"),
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
        eyebrowStyle: z.enum(["plain", "pill", "outline"])
      })
      .strict(),
    promo: promoPartsSchema,
    buttons: z
      .object({
        primary: buttonSchema,
        secondary: buttonSchema,
        gap: int("Button spacing", 0, 40),
        align: z.enum(["auto", "left", "center", "right"])
      })
      .strict(),
    background: z.object({ color: hexColor }).strict(),
    radius: int("Corner radius", 0, 64),
    responsive: cascade(wordsValueShape),
    copy: z.object({ tablet: copyOverridesSchema, mobile: copyOverridesSchema }).strict()
  })
  .strict();

const panelSchema = z.discriminatedUnion("kind", [photoPanelSchema, wordsPanelSchema]);

export const splitConfigSchema = z
  .object({
    schemaVersion: z.literal(SPLIT_SCHEMA_VERSION),
    layout: z.literal("split"),
    panels: z.array(panelSchema).min(2, "A split needs at least two panels").max(3, "A split can have at most three panels"),
    row: z
      .object({
        frame: z
          .object({
            width: z.enum(["full", "contained", "custom"]),
            customWidth: int("Custom width", 320, 2400),
            marginTop: int("Top margin", 0, 200),
            marginBottom: int("Bottom margin", 0, 200)
          })
          .strict(),
        gap: int("Gap between panels", 0, 80),
        responsive: cascade(rowValueShape)
      })
      .strict(),
    advanced: advancedSchema,
    visibility: visibilitySchema,
    schedule: scheduleSchema
  })
  .strict()
  .superRefine((config, context) => {
    const seen = new Set<string>();
    config.panels.forEach((panel, index) => {
      if (seen.has(panel.id)) {
        context.addIssue({ code: z.ZodIssueCode.custom, path: ["panels", index, "id"], message: "Every panel needs its own id" });
      }
      seen.add(panel.id);
    });

    checkScheduleAndVisibility(config, context);
  });

export type SplitConfigInput = z.infer<typeof splitConfigSchema>;

/**
 * Publishing is stricter than drafting: a draft may be half-written, but what
 * goes live needs a photo in every photo panel, a heading, and working buttons.
 */
export const publishableSplitSchema = splitConfigSchema.superRefine((config, context) => {
  const photoCount = config.panels.filter((panel) => panel.kind === "photo").length;
  let photoNumber = 0;

  config.panels.forEach((panel, index) => {
    if (panel.kind === "photo") {
      photoNumber += 1;
      if (!panel.images.desktop) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["panels", index, "images", "desktop"],
          message: photoCount > 1 ? `Add a photo to photo panel ${photoNumber} before publishing` : "Add a photo before publishing"
        });
      }
      return;
    }

    if (!panel.content.heading.trim()) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["panels", index, "content", "heading"], message: "Add a main heading before publishing" });
    }
    checkShownButton(panel.buttons.primary, panel.responsive.base.showPrimaryButton, "Main button", ["panels", index, "buttons", "primary"], context);
    checkShownButton(panel.buttons.secondary, panel.responsive.base.showSecondaryButton, "Second button", ["panels", index, "buttons", "secondary"], context);
  });
});

// Re-exported so the service can resolve button links the same way the schema checks them.
export { linkResolves, resolveLinkHref } from "./heroCore.validation.js";

// --- route schemas ---------------------------------------------------------

const routes = layoutRouteSchemas(splitConfigSchema, publishableSplitSchema);

export const splitParamsSchema = routes.params;
export const splitHistorySchema = routes.history;
export const restoreSplitVersionSchema = routes.restore;
export const saveSplitDraftSchema = routes.saveDraft;
export const publishSplitSchema = routes.publish;
export const discardSplitDraftSchema = routes.discardDraft;
