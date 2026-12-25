import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

export const heroStyles = ["background_image", "split_layout", "designed_banner", "slider", "video"] as const;
export const heroHeights = ["small", "medium", "large", "full_screen"] as const;
export const heroContentWidths = ["contained", "full_width"] as const;
export const heroTextPositions = ["top_left", "top_center", "top_right", "center_left", "center", "center_right", "bottom_left", "bottom_center", "bottom_right"] as const;
export const heroTextAlignments = ["left", "center", "right"] as const;
export const heroHeadingSizes = ["small", "medium", "large", "extra_large"] as const;
export const heroSubtitleSizes = ["small", "medium", "large"] as const;
export const heroImagePositions = ["top", "center", "bottom", "left", "right"] as const;
export const heroImageFits = ["cover", "contain"] as const;
export const heroSideImagePositions = ["left", "right"] as const;
export const heroButtonStyles = ["solid", "outline", "ghost"] as const;
export const heroGradientDirections = ["left_to_right", "right_to_left", "top_to_bottom", "bottom_to_top"] as const;
export const heroBorderRadii = ["none", "small", "medium", "large", "rounded"] as const;
export const heroSectionSpacings = ["compact", "normal", "spacious"] as const;
export const heroTransitionEffects = ["fade", "slide", "zoom"] as const;
export const heroDeviceVisibility = ["desktop", "tablet", "mobile"] as const;
export const heroHeadingTags = ["h1", "h2"] as const;
export const heroImageRatios = ["ecommerce_16_7", "wide_21_9", "portrait_4_5", "square_1_1", "natural"] as const;
// "adapt" sizes the hero from the uploaded image's own aspect ratio instead of
// a fixed height bucket, so the photo is never cropped at any viewport width.
export const heroSizes = ["compact", "standard", "tall", "screen", "adapt"] as const;
export const heroImageCropModes = ["cover", "contain"] as const;
export const heroDesignedBannerDisplays = ["full_bleed", "contained", "fit_width"] as const;
export const heroLinkTargets = ["same_tab", "new_tab"] as const;

const heroSlideSchema = new Schema(
  {
    title: { type: String, default: "", trim: true },
    subtitle: { type: String, default: "", trim: true },
    eyebrowText: { type: String, default: "", trim: true },
    badgeText: { type: String, default: "", trim: true },
    desktopImage: { type: String, default: "", trim: true },
    mobileImage: { type: String, default: "", trim: true },
    imageAlt: { type: String, default: "", trim: true },
    primaryButtonText: { type: String, default: "Shop Now", trim: true },
    primaryButtonLink: { type: String, default: "/products", trim: true },
    showPrimaryButton: { type: Boolean, default: true, required: true },
    secondaryButtonText: { type: String, default: "", trim: true },
    secondaryButtonLink: { type: String, default: "", trim: true },
    showSecondaryButton: { type: Boolean, default: false, required: true },
    sortOrder: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true, required: true }
  },
  { _id: true }
);

/** The draft/published pair a builder-based layout keeps on the hero document. */
const layoutDraftFields = () => ({
  draft: { type: Schema.Types.Mixed, default: null },
  published: { type: Schema.Types.Mixed, default: null },
  // Bumped on every draft save / publish / discard; the editor sends back
  // the one it loaded so a stale tab can't silently overwrite a newer save.
  revision: { type: Number, default: 0, min: 0 },
  draftSavedAt: { type: Date, default: null },
  draftSavedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  publishedAt: { type: Date, default: null },
  publishedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  // The last few published versions, newest last, so a merchant can look back
  // and restore one (into the draft — never straight to live). Capped on write.
  history: {
    type: [
      new Schema(
        {
          config: { type: Schema.Types.Mixed, required: true },
          publishedAt: { type: Date, required: true },
          publishedBy: { type: Schema.Types.ObjectId, ref: "User", default: null }
        },
        // Keep empty objects (e.g. responsive overrides) exactly as published.
        { _id: true, minimize: false }
      )
    ],
    default: []
  }
});

const heroSectionSchema = new Schema(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true, index: true },
    pageKey: { type: String, default: "home", required: true, trim: true, lowercase: true, index: true },
    sectionKey: { type: String, default: "hero", required: true, trim: true, lowercase: true, index: true },
    sectionName: { type: String, default: "Homepage Hero", trim: true },
    isEnabled: { type: Boolean, default: true, required: true },
    heroStyle: { type: String, enum: heroStyles, default: "background_image", required: true },
    heroHeight: { type: String, enum: heroHeights, default: "large", required: true },
    contentWidth: { type: String, enum: heroContentWidths, default: "contained", required: true },
    textPosition: { type: String, enum: heroTextPositions, default: "center_left", required: true },
    textAlign: { type: String, enum: heroTextAlignments, default: "left", required: true },

    eyebrowText: { type: String, default: "", trim: true },
    title: { type: String, default: "Discover Elegant Fashion for Every Occasion", trim: true },
    highlightedText: { type: String, default: "", trim: true },
    subtitle: { type: String, default: "Explore premium clothing, everyday styles, and curated collections designed for modern fashion stores.", trim: true },
    badgeText: { type: String, default: "", trim: true },
    badgeColor: { type: String, default: "#111827", trim: true },
    badgeTextColor: { type: String, default: "#ffffff", trim: true },
    textColor: { type: String, default: "#ffffff", trim: true },
    headingSize: { type: String, enum: heroHeadingSizes, default: "large", required: true },
    subtitleSize: { type: String, enum: heroSubtitleSizes, default: "medium", required: true },

    desktopImage: { type: String, default: "", trim: true },
    mobileImage: { type: String, default: "", trim: true },
    tabletImage: { type: String, default: "", trim: true },
    imageAlt: { type: String, default: "Fashion collection hero image", trim: true },
    imagePosition: { type: String, enum: heroImagePositions, default: "center", required: true },
    imageFit: { type: String, enum: heroImageFits, default: "cover", required: true },
    imageRatio: { type: String, enum: heroImageRatios, default: "ecommerce_16_7", required: true },
    heroSize: { type: String, enum: heroSizes, default: "standard", required: true },
    imageCropMode: { type: String, enum: heroImageCropModes, default: "cover", required: true },
    imageFocalPoint: { type: String, enum: heroImagePositions, default: "center", required: true },
    designedBannerDisplay: { type: String, enum: heroDesignedBannerDisplays, default: "full_bleed", required: true },
    desktopImageWidth: { type: Number, default: 0, min: 0 },
    desktopImageHeight: { type: Number, default: 0, min: 0 },
    mobileImageWidth: { type: Number, default: 0, min: 0 },
    mobileImageHeight: { type: Number, default: 0, min: 0 },
    sideImage: { type: String, default: "", trim: true },
    sideImagePosition: { type: String, enum: heroSideImagePositions, default: "right", required: true },
    bannerImage: { type: String, default: "", trim: true },
    mobileBannerImage: { type: String, default: "", trim: true },
    videoUrl: { type: String, default: "", trim: true },
    videoFallbackImage: { type: String, default: "", trim: true },

    showPrimaryButton: { type: Boolean, default: true, required: true },
    primaryButtonText: { type: String, default: "Shop Now", trim: true },
    primaryButtonLink: { type: String, default: "/products", trim: true },
    primaryButtonStyle: { type: String, enum: heroButtonStyles, default: "solid", required: true },
    primaryButtonBackgroundColor: { type: String, default: "#ffffff", trim: true },
    primaryButtonTextColor: { type: String, default: "#111827", trim: true },
    primaryButtonTarget: { type: String, enum: heroLinkTargets, default: "same_tab", required: true },
    showSecondaryButton: { type: Boolean, default: false, required: true },
    secondaryButtonText: { type: String, default: "View Collection", trim: true },
    secondaryButtonLink: { type: String, default: "/collections", trim: true },
    secondaryButtonStyle: { type: String, enum: heroButtonStyles, default: "outline", required: true },
    secondaryButtonBackgroundColor: { type: String, default: "transparent", trim: true },
    secondaryButtonTextColor: { type: String, default: "#ffffff", trim: true },
    secondaryButtonTarget: { type: String, enum: heroLinkTargets, default: "same_tab", required: true },

    useMobileContent: { type: Boolean, default: false, required: true },
    mobileTitle: { type: String, default: "", trim: true },
    mobileSubtitle: { type: String, default: "", trim: true },
    mobilePrimaryButtonText: { type: String, default: "", trim: true },
    mobileSecondaryButtonText: { type: String, default: "", trim: true },

    enableOverlay: { type: Boolean, default: true, required: true },
    overlayColor: { type: String, default: "#000000", trim: true },
    overlayOpacity: { type: Number, default: 40, min: 0, max: 100 },
    backgroundColor: { type: String, default: "#f8fafc", trim: true },
    enableGradient: { type: Boolean, default: false, required: true },
    gradientDirection: { type: String, enum: heroGradientDirections, default: "left_to_right", required: true },
    gradientStartColor: { type: String, default: "#000000", trim: true },
    gradientEndColor: { type: String, default: "transparent", trim: true },
    borderRadius: { type: String, enum: heroBorderRadii, default: "none", required: true },
    sectionSpacing: { type: String, enum: heroSectionSpacings, default: "normal", required: true },

    autoSlide: { type: Boolean, default: true, required: true },
    slideDuration: { type: Number, default: 5000, min: 1000 },
    transitionEffect: { type: String, enum: heroTransitionEffects, default: "fade", required: true },
    showDots: { type: Boolean, default: true, required: true },
    showArrows: { type: Boolean, default: true, required: true },
    slides: { type: [heroSlideSchema], default: [] },

    alwaysShow: { type: Boolean, default: true, required: true },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    deviceVisibility: { type: [String], enum: heroDeviceVisibility, default: ["desktop", "tablet", "mobile"] },

    headingTag: { type: String, enum: heroHeadingTags, default: "h1", required: true },
    buttonAriaLabel: { type: String, default: "", trim: true },

    // The Text Over Image and Split layouts' versioned configurations, one
    // field each, both written only by heroLayoutDraft.service.ts. `draft` is
    // what the editor works on; `published` is the only copy the public site
    // is ever allowed to read. They are separate fields on purpose — saving or
    // previewing a draft cannot reach the storefront by construction.
    // Each holds a document validated by its own *.validation.ts.
    textOverImage: layoutDraftFields(),
    split: layoutDraftFields(),
    banner: layoutDraftFields(),
    slider: layoutDraftFields(),
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", default: null }
  },
  { timestamps: true }
);

heroSectionSchema.index({ storeId: 1, pageKey: 1, sectionKey: 1 }, { unique: true });

heroSectionSchema.plugin(tenantScopePlugin);

export type HeroSection = InferSchemaType<typeof heroSectionSchema> & {
  _id: Types.ObjectId;
};

export const HeroSectionModel = model("HeroSection", heroSectionSchema);
