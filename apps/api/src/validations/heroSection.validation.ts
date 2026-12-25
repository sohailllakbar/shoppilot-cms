import { z } from "zod";
import {
  heroBorderRadii,
  heroButtonStyles,
  heroContentWidths,
  heroDeviceVisibility,
  heroGradientDirections,
  heroHeadingSizes,
  heroHeadingTags,
  heroHeights,
  heroDesignedBannerDisplays,
  heroImageCropModes,
  heroImageFits,
  heroImagePositions,
  heroImageRatios,
  heroLinkTargets,
  heroSectionSpacings,
  heroSizes,
  heroSideImagePositions,
  heroStyles,
  heroSubtitleSizes,
  heroTextAlignments,
  heroTextPositions,
  heroTransitionEffects
} from "../models/heroSection.model.js";

const hexColorSchema = z.string().trim().regex(/^#(?:[0-9a-fA-F]{3}){1,2}$/, "Color must be a valid hex color");
const colorValueSchema = z.string().trim().refine((value) => value === "transparent" || /^#(?:[0-9a-fA-F]{3}){1,2}$/.test(value), "Color must be a valid hex color or transparent");
const keySchema = z.string().trim().toLowerCase().regex(/^[a-z0-9-]+$/, "Key can only contain letters, numbers, and hyphens");
const plainTextSchema = (label: string) =>
  z
    .string()
    .trim()
    .refine((value) => !/<\/?[a-z][\s\S]*>/i.test(value), `${label} must be plain text`);
// "//evil.com" also starts with "/" but browsers resolve it as an absolute,
// cross-origin URL (protocol-relative) — excluding a second leading slash
// is what actually restricts this to a same-origin path.
const isInternalPath = (value: string) => value.startsWith("/") && !value.startsWith("//");
const linkSchema = z
  .string()
  .trim()
  .refine((value) => !value || isInternalPath(value) || /^https?:\/\/[^\s]+$/i.test(value), "Link must be an internal path or full URL");
const mediaUrlSchema = z
  .string()
  .trim()
  .refine((value) => !value || isInternalPath(value) || /^https?:\/\/[^\s]+$/i.test(value), "Media must be an uploaded path or full URL");

const heroSlideSchema = z.object({
  title: plainTextSchema("Slide title").default(""),
  subtitle: plainTextSchema("Slide subtitle").default(""),
  eyebrowText: plainTextSchema("Slide label").default(""),
  badgeText: plainTextSchema("Slide badge").default(""),
  desktopImage: mediaUrlSchema.default(""),
  mobileImage: mediaUrlSchema.default(""),
  imageAlt: plainTextSchema("Slide image alt text").default(""),
  primaryButtonText: plainTextSchema("Primary button text").default("Shop Now"),
  primaryButtonLink: linkSchema.default("/products"),
  // Explicit per-slide "show this button" flags, independent of the
  // hero-level primary/secondary button config — without these, a slide
  // whose own button text is cleared falls back to the hero's global
  // button text/link instead of actually hiding it, so a merchant clearing
  // a slide's CTA to intentionally drop it sees the wrong button reappear.
  showPrimaryButton: z.boolean().default(true),
  secondaryButtonText: plainTextSchema("Secondary button text").default(""),
  secondaryButtonLink: linkSchema.default(""),
  showSecondaryButton: z.boolean().default(false),
  sortOrder: z.number().min(0, "Slide order cannot be negative").default(0),
  isActive: z.boolean().default(true)
});

const heroBodySchema = z
  .object({
    sectionName: plainTextSchema("Section name").default("Homepage Hero"),
    isEnabled: z.boolean().default(true),
    heroStyle: z.enum(heroStyles).default("background_image"),
    heroHeight: z.enum(heroHeights).default("large"),
    contentWidth: z.enum(heroContentWidths).default("contained"),
    textPosition: z.enum(heroTextPositions).default("center_left"),
    textAlign: z.enum(heroTextAlignments).default("left"),
    eyebrowText: plainTextSchema("Small label").default(""),
    title: plainTextSchema("Main heading").default(""),
    highlightedText: plainTextSchema("Highlighted text").default(""),
    subtitle: plainTextSchema("Subtitle").default(""),
    badgeText: plainTextSchema("Badge text").default(""),
    badgeColor: hexColorSchema.default("#111827"),
    badgeTextColor: hexColorSchema.default("#ffffff"),
    textColor: hexColorSchema.default("#ffffff"),
    headingSize: z.enum(heroHeadingSizes).default("large"),
    subtitleSize: z.enum(heroSubtitleSizes).default("medium"),
    desktopImage: mediaUrlSchema.default(""),
    mobileImage: mediaUrlSchema.default(""),
    tabletImage: mediaUrlSchema.default(""),
    imageAlt: plainTextSchema("Image alt text").default(""),
    imagePosition: z.enum(heroImagePositions).default("center"),
    imageFit: z.enum(heroImageFits).default("cover"),
    imageRatio: z.enum(heroImageRatios).default("ecommerce_16_7"),
    heroSize: z.enum(heroSizes).default("standard"),
    imageCropMode: z.enum(heroImageCropModes).default("cover"),
    imageFocalPoint: z.enum(heroImagePositions).default("center"),
    designedBannerDisplay: z.enum(heroDesignedBannerDisplays).default("full_bleed"),
    desktopImageWidth: z.number().min(0).default(0),
    desktopImageHeight: z.number().min(0).default(0),
    mobileImageWidth: z.number().min(0).default(0),
    mobileImageHeight: z.number().min(0).default(0),
    sideImage: mediaUrlSchema.default(""),
    sideImagePosition: z.enum(heroSideImagePositions).default("right"),
    bannerImage: mediaUrlSchema.default(""),
    mobileBannerImage: mediaUrlSchema.default(""),
    videoUrl: mediaUrlSchema.default(""),
    videoFallbackImage: mediaUrlSchema.default(""),
    showPrimaryButton: z.boolean().default(true),
    primaryButtonText: plainTextSchema("Primary button text").default("Shop Now"),
    primaryButtonLink: linkSchema.default("/products"),
    primaryButtonStyle: z.enum(heroButtonStyles).default("solid"),
    primaryButtonBackgroundColor: colorValueSchema.default("#ffffff"),
    primaryButtonTextColor: hexColorSchema.default("#111827"),
    primaryButtonTarget: z.enum(heroLinkTargets).default("same_tab"),
    showSecondaryButton: z.boolean().default(false),
    secondaryButtonText: plainTextSchema("Secondary button text").default("View Collection"),
    secondaryButtonLink: linkSchema.default("/collections"),
    secondaryButtonStyle: z.enum(heroButtonStyles).default("outline"),
    secondaryButtonBackgroundColor: colorValueSchema.default("transparent"),
    secondaryButtonTextColor: hexColorSchema.default("#ffffff"),
    secondaryButtonTarget: z.enum(heroLinkTargets).default("same_tab"),
    useMobileContent: z.boolean().default(false),
    mobileTitle: plainTextSchema("Mobile heading").default(""),
    mobileSubtitle: plainTextSchema("Mobile subtitle").default(""),
    mobilePrimaryButtonText: plainTextSchema("Mobile primary button text").default(""),
    mobileSecondaryButtonText: plainTextSchema("Mobile secondary button text").default(""),
    enableOverlay: z.boolean().default(true),
    overlayColor: hexColorSchema.default("#000000"),
    overlayOpacity: z.number().min(0, "Overlay opacity must be between 0 and 100").max(100, "Overlay opacity must be between 0 and 100").default(40),
    backgroundColor: hexColorSchema.default("#f8fafc"),
    enableGradient: z.boolean().default(false),
    gradientDirection: z.enum(heroGradientDirections).default("left_to_right"),
    gradientStartColor: hexColorSchema.default("#000000"),
    gradientEndColor: colorValueSchema.default("transparent"),
    borderRadius: z.enum(heroBorderRadii).default("none"),
    sectionSpacing: z.enum(heroSectionSpacings).default("normal"),
    autoSlide: z.boolean().default(true),
    slideDuration: z.number().min(1000, "Slide duration must be at least 1000ms").default(5000),
    transitionEffect: z.enum(heroTransitionEffects).default("fade"),
    showDots: z.boolean().default(true),
    showArrows: z.boolean().default(true),
    slides: z.array(heroSlideSchema).default([]),
    alwaysShow: z.boolean().default(true),
    startDate: z.coerce.date().nullable().default(null),
    endDate: z.coerce.date().nullable().default(null),
    deviceVisibility: z.array(z.enum(heroDeviceVisibility)).min(1, "Choose at least one device").default(["desktop", "tablet", "mobile"]),
    headingTag: z.enum(heroHeadingTags).default("h1"),
    buttonAriaLabel: plainTextSchema("Button aria label").default(""),
    // Optimistic concurrency: the admin sends back the updatedAt it loaded
    // the hero with. If another save has landed since, this won't match the
    // document's current updatedAt and the service rejects with a conflict
    // instead of silently overwriting the newer save (e.g. two admin tabs,
    // or two staff editing the same page).
    expectedUpdatedAt: z.coerce.date().optional()
  })
  .superRefine((body, context) => {
    const isDesignedBanner = body.heroStyle === "designed_banner";
    const titleRequired = !(isDesignedBanner && body.bannerImage);
    if (titleRequired && !body.title) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["title"], message: "Main heading is required" });
    }

    if (isDesignedBanner && !body.bannerImage) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["bannerImage"], message: "Please upload a designed banner image" });
    }

    if (body.heroStyle === "split_layout" && !body.sideImage) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["sideImage"], message: "Please upload a side image" });
    }

    if (body.heroStyle === "video" && !body.videoUrl) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["videoUrl"], message: "Please add a video URL" });
    }

    // The designed_banner style's "Banner Click Link" is genuinely optional
    // in the admin UI (the whole banner can simply not be a link) — and that
    // style also hides the only toggle that could otherwise flip
    // showPrimaryButton off, so requiring a link here left merchants with no
    // way to actually clear it despite the field being labeled optional.
    if (!isDesignedBanner && body.showPrimaryButton && !body.primaryButtonLink) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["primaryButtonLink"], message: "Please enter a valid primary button link" });
    }

    if (!isDesignedBanner && body.showPrimaryButton && !body.primaryButtonText) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["primaryButtonText"], message: "Please enter primary button text" });
    }

    if (body.showSecondaryButton && !body.secondaryButtonLink) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["secondaryButtonLink"], message: "Please enter a valid secondary button link" });
    }

    if (body.showSecondaryButton && !body.secondaryButtonText) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["secondaryButtonText"], message: "Please enter secondary button text" });
    }

    // designed_banner stores its image in bannerImage/mobileBannerImage, not
    // desktopImage/mobileImage — checking only the latter meant an
    // under-1000px designed banner silently skipped this rule entirely.
    const effectiveDesktopImage = isDesignedBanner ? body.bannerImage : body.desktopImage;
    const effectiveMobileImage = isDesignedBanner ? body.mobileBannerImage || body.bannerImage : body.mobileImage || body.mobileBannerImage;

    if (effectiveDesktopImage && body.desktopImageWidth > 0 && body.desktopImageWidth < 1000) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["desktopImageWidth"], message: "Desktop hero image is too small. Use at least 1000px wide; 1920px is recommended." });
    }

    if (effectiveMobileImage && body.mobileImageWidth > 0 && body.mobileImageWidth < 500) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["mobileImageWidth"], message: "Mobile hero image is too small. Use at least 500px wide; 900 x 1200 is recommended." });
    }

    if (!body.alwaysShow && (!body.startDate || !body.endDate || body.endDate < body.startDate)) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["endDate"], message: "Start date and end date are required, and end date cannot be before start date" });
    }

    if (body.heroStyle === "slider") {
      const activeSlides = body.slides.filter((slide) => slide.isActive);
      if (!activeSlides.length) {
        context.addIssue({ code: z.ZodIssueCode.custom, path: ["slides"], message: "Please add at least one active slide" });
      } else if (activeSlides.some((slide) => !slide.desktopImage)) {
        context.addIssue({ code: z.ZodIssueCode.custom, path: ["slides"], message: "Every active slide needs a desktop image" });
      }
    }
  });

export const heroSectionParamsSchema = z.object({
  params: z.object({
    pageKey: keySchema
  })
});

export const updateHeroSectionSchema = z.object({
  params: z.object({
    pageKey: keySchema
  }),
  body: heroBodySchema
});

export type UpdateHeroSectionInput = z.infer<typeof updateHeroSectionSchema>["body"];
