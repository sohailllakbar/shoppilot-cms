import { z } from "zod";

/**
 * Strict validation building blocks every hero style's schema is made from.
 *
 * The storefront and admin share one TypeScript model (`@shoppilot/shared`), but
 * the API is built and deployed on its own and can't import it. So each style's
 * schema mirrors its model here, and a contract test per style fails the moment
 * the two disagree. The schemas are deliberately strict: unknown keys are
 * rejected, numbers are range-checked rather than clamped, and every colour, URL
 * and string is held to a closed grammar. The storefront turns this data into
 * CSS and links, so "valid" has to mean "safe to render".
 */

const hexPattern = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
export const hexColor = z.string().regex(hexPattern, "Colour must be a hex value like #1a2b3c");
export const colorValue = z.string().refine((value) => value === "transparent" || hexPattern.test(value), "Colour must be a hex value like #1a2b3c");

export const plainText = (label: string, max: number) =>
  z
    .string()
    .max(max, `${label} can be at most ${max} characters`)
    .refine((value) => !/<\/?[a-z][\s\S]*>/i.test(value), `${label} must be plain text`);

export const int = (label: string, min: number, max: number) =>
  z.number({ invalid_type_error: `${label} must be a number` }).int(`${label} must be a whole number`).min(min, `${label} must be at least ${min}`).max(max, `${label} must be at most ${max}`);

export const position = z.enum([
  "top_left",
  "top_center",
  "top_right",
  "center_left",
  "center",
  "center_right",
  "bottom_left",
  "bottom_center",
  "bottom_right"
]);
export const textAlign = z.enum(["left", "center", "right"]);

// --- links --------------------------------------------------------------

const slugPattern = /^[A-Za-z0-9][A-Za-z0-9_-]{0,120}$/;
const anchorPattern = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
export const isInternalPath = (value: string) => value.startsWith("/") && !value.startsWith("//") && !/[\s\\]/.test(value) && value.length <= 300;
const isSafeExternalUrl = (value: string) =>
  (/^https?:\/\/[^\s]+$/i.test(value) && value.length <= 2000) ||
  (/^mailto:[^\s]+$/i.test(value) && value.length <= 320) ||
  (/^tel:[+0-9().\-\s]+$/i.test(value) && value.length <= 40);

export const linkResolves = (type: string, rawValue: string): boolean => {
  const value = rawValue.trim();
  switch (type) {
    case "none":
      return true;
    case "page":
      return value.startsWith("/") ? isInternalPath(value) : slugPattern.test(value);
    case "product":
    case "collection":
    case "category":
      return slugPattern.test(value);
    case "custom":
      return isInternalPath(value) || isSafeExternalUrl(value);
    case "anchor":
      return anchorPattern.test(value.replace(/^#/, ""));
    default:
      return false;
  }
};

/** The `href` a stored destination resolves to, or null. Mirrors `hrefForLink` in @shoppilot/shared. */
export const resolveLinkHref = (type: string, rawValue: string): string | null => {
  const value = rawValue.trim();
  if (!linkResolves(type, value) || type === "none" || !value) return null;
  switch (type) {
    case "page":
      return value.startsWith("/") ? value : `/pages/${value}`;
    case "product":
      return `/products/${value}`;
    case "collection":
      return `/collections/${value}`;
    case "category":
      return `/categories/${value}`;
    case "anchor":
      return `#${value.replace(/^#/, "")}`;
    default:
      return value;
  }
};

export const linkSchema = z
  .object({
    type: z.enum(["none", "page", "product", "collection", "category", "custom", "anchor"]),
    value: z.string().max(2000, "Link is too long"),
    label: plainText("Link label", 160)
  })
  .strict()
  .superRefine((link, context) => {
    if (link.type !== "none" && link.value.trim() && !linkResolves(link.type, link.value)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["value"],
        message:
          link.type === "custom"
            ? "Use a full web address starting with https://, or a path starting with a single /"
            : "That link destination isn't valid"
      });
    }
  });

// --- building blocks -----------------------------------------------------

export const imageSchema = z
  .object({
    url: z
      .string()
      .max(2000, "Image address is too long")
      .refine((value) => isInternalPath(value) || /^https?:\/\/[^\s]+$/i.test(value), "Images must be uploaded files or full web addresses (inline data is not allowed)"),
    width: int("Image width", 0, 20000),
    height: int("Image height", 0, 20000)
  })
  .strict()
  .nullable();

export const buttonSchema = z
  .object({
    label: plainText("Button label", 40),
    link: linkSchema,
    variant: z.enum(["solid", "outline", "text"]),
    size: z.enum(["sm", "md", "lg"]),
    background: colorValue,
    color: hexColor,
    borderColor: colorValue,
    borderWidth: int("Border width", 0, 8),
    radius: int("Corner radius", 0, 999),
    icon: z.enum(["none", "arrow_right", "arrow_up_right", "bag", "cart", "heart", "play", "sparkle"]),
    iconPosition: z.enum(["left", "right"]),
    hover: z.enum(["lift", "darken", "fill", "none"]),
    newTab: z.boolean()
  })
  .strict();

export const heightSchema = z
  .object({
    preset: z.enum(["compact", "medium", "large", "screen", "image", "custom"]),
    custom: int("Custom height", 200, 1600)
  })
  .strict();

export const focalSchema = z.object({ x: int("Focal point X", 0, 100), y: int("Focal point Y", 0, 100) }).strict();

/** Words written for one smaller device. Blank values are allowed (a box being retyped); readers ignore them. */
export const copyOverridesSchema = z
  .object({
    heading: plainText("Heading", 140),
    highlight: plainText("Highlighted text", 60),
    description: plainText("Description", 400),
    primaryLabel: plainText("Main button text", 40),
    secondaryLabel: plainText("Second button text", 40)
  })
  .partial()
  .strict();

export const typographyShape = {
  fontFamily: z.enum(["theme", "serif", "sans", "playfair", "cormorant", "bodoni", "inter", "montserrat", "dm_sans"]),
  headingWeight: z.union([z.literal(300), z.literal(400), z.literal(500), z.literal(600), z.literal(700), z.literal(800), z.literal(900)]),
  headingLineHeight: z.number().min(0.9, "Line height must be at least 0.9").max(1.6, "Line height must be at most 1.6"),
  headingLetterSpacing: int("Letter spacing", -60, 200),
  headingColor: hexColor,
  descriptionColor: hexColor,
  eyebrowSize: int("Small label size", 10, 24),
  eyebrowColor: hexColor,
  eyebrowUppercase: z.boolean(),
  highlightColor: hexColor
};

export const advancedSchema = z
  .object({
    anchorId: z.string().max(64).regex(/^$|^[A-Za-z][A-Za-z0-9_-]*$/, "Section ID must start with a letter and use only letters, numbers, - and _"),
    className: z
      .string()
      .max(120)
      .regex(/^$|^[A-Za-z_][A-Za-z0-9_-]{0,39}(?: [A-Za-z_][A-Za-z0-9_-]{0,39}){0,4}$/, "Use up to five class names with letters, numbers, - and _"),
    headingTag: z.enum(["h1", "h2", "h3"]),
    ariaLabel: plainText("Accessible label", 120)
  })
  .strict();

export const visibilitySchema = z
  .object({
    enabled: z.boolean(),
    devices: z.object({ desktop: z.boolean(), tablet: z.boolean(), mobile: z.boolean() }).strict()
  })
  .strict();

const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Dates must look like 2026-12-25")
  .refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)), "That date doesn't exist");

export const scheduleSchema = z
  .object({
    alwaysShow: z.boolean(),
    startDate: dateOnly.nullable(),
    endDate: dateOnly.nullable()
  })
  .strict();

/** The rules every style shares about when a hero may show: a complete schedule, and at least one device. */
export const checkScheduleAndVisibility = (
  config: { schedule: { alwaysShow: boolean; startDate: string | null; endDate: string | null }; visibility: { enabled: boolean; devices: { desktop: boolean; tablet: boolean; mobile: boolean } } },
  context: z.RefinementCtx
) => {
  if (!config.schedule.alwaysShow) {
    const { startDate, endDate } = config.schedule;
    if (!startDate || !endDate) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["schedule", "endDate"], message: "Choose both a start and an end date" });
    } else if (endDate < startDate) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["schedule", "endDate"], message: "The end date can't be before the start date" });
    }
  }

  const { devices } = config.visibility;
  if (config.visibility.enabled && !devices.desktop && !devices.tablet && !devices.mobile) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["visibility", "devices"], message: "Show the hero on at least one device" });
  }
};

/** A button that is shown must have a label and a link that resolves. */
export const checkShownButton = (
  button: { label: string; link: { type: string; value: string } },
  shown: boolean,
  name: string,
  path: Array<string | number>,
  context: z.RefinementCtx
) => {
  if (!shown) return;
  if (!button.label.trim()) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: [...path, "label"], message: `${name} needs a label` });
  }
  if (button.link.type === "none" || !linkResolves(button.link.type, button.link.value) || !button.link.value.trim()) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: [...path, "link", "value"], message: `${name} needs a valid link` });
  }
};

// --- route schemas ---------------------------------------------------------

const pageKey = z.string().trim().toLowerCase().regex(/^[a-z0-9-]+$/, "Key can only contain letters, numbers, and hyphens");
const revision = z.number().int().min(0).optional();

/** The four requests every layout's draft/publish flow answers, built around that layout's config schemas. */
export const layoutRouteSchemas = <TDraft extends z.ZodTypeAny, TPublish extends z.ZodTypeAny>(config: TDraft, publishable: TPublish) => ({
  params: z.object({ params: z.object({ pageKey }) }),
  saveDraft: z.object({
    params: z.object({ pageKey }),
    body: z.object({ config, expectedRevision: revision }).strict()
  }),
  publish: z.object({
    params: z.object({ pageKey }),
    body: z.object({ config: publishable.optional(), expectedRevision: revision }).strict()
  }),
  history: z.object({ params: z.object({ pageKey }) }),
  restore: z.object({
    params: z.object({ pageKey, versionId: z.string().regex(/^[a-f0-9]{24}$/, "Invalid version") }),
    body: z.object({ expectedRevision: revision }).strict().optional().default({})
  }),
  discardDraft: z.object({
    params: z.object({ pageKey }),
    body: z.object({ expectedRevision: revision }).strict().optional().default({})
  })
});

/** The sale toolkit pieces shared by every layout's words: badge, countdown, reassurances. */
export const promoPartsSchema = z
  .object({
    badge: z
      .object({
        enabled: z.boolean(),
        text: plainText("Badge text", 24),
        style: z.enum(["solid", "outline"]),
        background: hexColor,
        color: hexColor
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
    trust: z.object({ enabled: z.boolean(), items: z.array(plainText("Reassurance", 40)).max(4, "Up to 4 reassurances") }).strict()
  })
  .strict();
