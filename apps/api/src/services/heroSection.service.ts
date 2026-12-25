import { HeroSectionModel, type HeroSection } from "../models/heroSection.model.js";
import { getStoreTimeZone } from "./settings.service.js";
import { ApiError } from "../utils/api-error.js";
import { liveSliderForToday } from "./heroSliderLive.service.js";
import { resolveScheduleBoundary, toLocalDateInput } from "../utils/timezone.js";
import type { UpdateHeroSectionInput } from "../validations/heroSection.validation.js";

const sectionKey = "hero";

const defaultHero = (pageKey: string) => ({
  pageKey,
  sectionKey,
  sectionName: pageKey === "home" ? "Homepage Hero" : `${pageKey} Hero`,
  isEnabled: true,
  heroStyle: "background_image",
  heroHeight: "large",
  contentWidth: "contained",
  textPosition: "center_left",
  textAlign: "left",
  eyebrowText: "New Collection",
  title: "Discover Elegant Fashion for Every Occasion",
  highlightedText: "",
  subtitle: "Explore premium clothing, everyday styles, and curated collections designed for modern fashion stores.",
  badgeText: "",
  badgeColor: "#111827",
  badgeTextColor: "#ffffff",
  textColor: "#ffffff",
  headingSize: "large",
  subtitleSize: "medium",
  desktopImage: "",
  mobileImage: "",
  tabletImage: "",
  imageAlt: "Fashion collection hero image",
  imagePosition: "center",
  imageFit: "cover",
  imageRatio: "ecommerce_16_7",
  heroSize: "standard",
  imageCropMode: "cover",
  imageFocalPoint: "center",
  designedBannerDisplay: "full_bleed",
  desktopImageWidth: 0,
  desktopImageHeight: 0,
  mobileImageWidth: 0,
  mobileImageHeight: 0,
  sideImage: "",
  sideImagePosition: "right",
  bannerImage: "",
  mobileBannerImage: "",
  videoUrl: "",
  videoFallbackImage: "",
  showPrimaryButton: true,
  primaryButtonText: "Shop Now",
  primaryButtonLink: "/products",
  primaryButtonStyle: "solid",
  primaryButtonBackgroundColor: "#ffffff",
  primaryButtonTextColor: "#111827",
  primaryButtonTarget: "same_tab",
  showSecondaryButton: false,
  secondaryButtonText: "View Collection",
  secondaryButtonLink: "/collections",
  secondaryButtonStyle: "outline",
  secondaryButtonBackgroundColor: "transparent",
  secondaryButtonTextColor: "#ffffff",
  secondaryButtonTarget: "same_tab",
  useMobileContent: false,
  mobileTitle: "",
  mobileSubtitle: "",
  mobilePrimaryButtonText: "",
  mobileSecondaryButtonText: "",
  enableOverlay: true,
  overlayColor: "#000000",
  overlayOpacity: 40,
  backgroundColor: "#f8fafc",
  enableGradient: false,
  gradientDirection: "left_to_right",
  gradientStartColor: "#000000",
  gradientEndColor: "transparent",
  borderRadius: "none",
  sectionSpacing: "normal",
  autoSlide: true,
  slideDuration: 5000,
  transitionEffect: "fade",
  showDots: true,
  showArrows: true,
  slides: [] as [],
  alwaysShow: true,
  startDate: null,
  endDate: null,
  deviceVisibility: ["desktop", "tablet", "mobile"] as Array<"desktop" | "tablet" | "mobile">,
  headingTag: "h1",
  buttonAriaLabel: ""
} as const);

const isScheduleValid = (hero: HeroSection) => {
  if (hero.alwaysShow !== false) return true;
  if (!hero.startDate || !hero.endDate) return false;
  const now = new Date();
  return hero.startDate <= now && hero.endDate >= now;
};

/**
 * The admin builder submits startDate/endDate as date-only values
 * ("2026-12-25"), which the Zod schema's z.coerce.date() parses as UTC
 * midnight for that calendar date — not yet anchored to the store's own
 * timezone. Left as-is, "runs Dec 25" would start/stop at midnight *UTC*,
 * hours off from the store's actual midnight (same bug class already fixed
 * for the announcement bar — see utils/timezone.ts's resolveScheduleBoundary,
 * shared from there rather than reimplemented here).
 */
const normalizeDates = async (input: UpdateHeroSectionInput): Promise<UpdateHeroSectionInput> => {
  if (input.alwaysShow) {
    return {
      ...input,
      startDate: null,
      endDate: null
    };
  }

  if (!input.startDate && !input.endDate) {
    return input;
  }

  const timeZone = await getStoreTimeZone();

  return {
    ...input,
    startDate: input.startDate ? resolveScheduleBoundary(input.startDate, "start", timeZone) : input.startDate,
    endDate: input.endDate ? resolveScheduleBoundary(input.endDate, "end", timeZone) : input.endDate
  };
};

const publicSlide = (slide: HeroSection["slides"][number]) => ({
  id: slide._id?.toString(),
  title: slide.title,
  subtitle: slide.subtitle,
  eyebrowText: slide.eyebrowText,
  badgeText: slide.badgeText,
  desktopImage: slide.desktopImage,
  mobileImage: slide.mobileImage,
  imageAlt: slide.imageAlt,
  primaryButtonText: slide.primaryButtonText,
  primaryButtonLink: slide.primaryButtonLink,
  showPrimaryButton: slide.showPrimaryButton,
  secondaryButtonText: slide.secondaryButtonText,
  secondaryButtonLink: slide.secondaryButtonLink,
  showSecondaryButton: slide.showSecondaryButton,
  sortOrder: slide.sortOrder
});

const publicHero = (hero: HeroSection) => ({
  pageKey: hero.pageKey,
  sectionKey: hero.sectionKey,
  isEnabled: hero.isEnabled,
  heroStyle: hero.heroStyle,
  heroHeight: hero.heroHeight,
  contentWidth: hero.contentWidth,
  textPosition: hero.textPosition,
  textAlign: hero.textAlign,
  content: {
    eyebrowText: hero.eyebrowText,
    title: hero.title,
    highlightedText: hero.highlightedText,
    subtitle: hero.subtitle,
    badgeText: hero.badgeText,
    badgeColor: hero.badgeColor,
    badgeTextColor: hero.badgeTextColor,
    textColor: hero.textColor,
    headingSize: hero.headingSize,
    subtitleSize: hero.subtitleSize,
    headingTag: hero.headingTag
  },
  media: {
    desktopImage: hero.desktopImage,
    mobileImage: hero.mobileImage,
    tabletImage: hero.tabletImage,
    imageAlt: hero.imageAlt,
    imagePosition: hero.imagePosition,
    imageFit: hero.imageFit,
    imageRatio: hero.imageRatio ?? "ecommerce_16_7",
    heroSize: hero.heroSize ?? "standard",
    imageCropMode: hero.imageCropMode ?? hero.imageFit ?? "cover",
    imageFocalPoint: hero.imageFocalPoint ?? hero.imagePosition ?? "center",
    designedBannerDisplay: hero.designedBannerDisplay ?? "full_bleed",
    desktopImageWidth: hero.desktopImageWidth ?? 0,
    desktopImageHeight: hero.desktopImageHeight ?? 0,
    mobileImageWidth: hero.mobileImageWidth ?? 0,
    mobileImageHeight: hero.mobileImageHeight ?? 0,
    sideImage: hero.sideImage,
    sideImagePosition: hero.sideImagePosition,
    bannerImage: hero.bannerImage,
    mobileBannerImage: hero.mobileBannerImage,
    videoUrl: hero.videoUrl,
    videoFallbackImage: hero.videoFallbackImage
  },
  buttons: {
    primary: {
      enabled: hero.showPrimaryButton,
      text: hero.primaryButtonText,
      link: hero.primaryButtonLink,
      style: hero.primaryButtonStyle,
      backgroundColor: hero.primaryButtonBackgroundColor,
      textColor: hero.primaryButtonTextColor,
      target: hero.primaryButtonTarget ?? "same_tab"
    },
    secondary: {
      enabled: hero.showSecondaryButton,
      text: hero.secondaryButtonText,
      link: hero.secondaryButtonLink,
      style: hero.secondaryButtonStyle,
      backgroundColor: hero.secondaryButtonBackgroundColor,
      textColor: hero.secondaryButtonTextColor,
      target: hero.secondaryButtonTarget ?? "same_tab"
    },
    ariaLabel: hero.buttonAriaLabel
  },
  mobileContent: {
    enabled: hero.useMobileContent ?? false,
    title: hero.mobileTitle ?? "",
    subtitle: hero.mobileSubtitle ?? "",
    primaryButtonText: hero.mobilePrimaryButtonText ?? "",
    secondaryButtonText: hero.mobileSecondaryButtonText ?? ""
  },
  design: {
    enableOverlay: hero.enableOverlay,
    overlayColor: hero.overlayColor,
    overlayOpacity: hero.overlayOpacity,
    backgroundColor: hero.backgroundColor,
    enableGradient: hero.enableGradient,
    gradientDirection: hero.gradientDirection,
    gradientStartColor: hero.gradientStartColor,
    gradientEndColor: hero.gradientEndColor,
    borderRadius: hero.borderRadius,
    sectionSpacing: hero.sectionSpacing
  },
  slider: {
    autoSlide: hero.autoSlide,
    slideDuration: hero.slideDuration,
    transitionEffect: hero.transitionEffect,
    showDots: hero.showDots,
    showArrows: hero.showArrows,
    slides: hero.slides.filter((slide) => slide.isActive).sort((a, b) => a.sortOrder - b.sortOrder).map(publicSlide)
  },
  deviceVisibility: hero.deviceVisibility,
  // The Text Over Image layout's *published* configuration, and nothing else:
  // the draft copy has no path to this response. Null whenever the live
  // layout is a different one, or Text Over Image was never published, in
  // which case the storefront renders the classic flat fields above.
  textOverImage: hero.heroStyle === "background_image" ? ((hero.textOverImage as { published?: unknown } | undefined)?.published ?? null) : null,
  // The same rule for the Split layout: its published configuration only,
  // and only while Split is the live layout.
  split: hero.heroStyle === "split_layout" ? ((hero.split as { published?: unknown } | undefined)?.published ?? null) : null,
  // And for Full Banner: its published configuration, only while it is live.
  banner: hero.heroStyle === "designed_banner" ? ((hero.banner as { published?: unknown } | undefined)?.published ?? null) : null,
  // And for the Banner Slider.
  bannerSlider: hero.heroStyle === "slider" ? ((hero.slider as { published?: unknown } | undefined)?.published ?? null) : null
});

const omitLayoutBuilders = <T extends { textOverImage?: unknown; split?: unknown; banner?: unknown; slider?: unknown; bannerSlider?: unknown }>(value: T): Omit<T, "textOverImage" | "split" | "banner" | "slider"> => {
  const { textOverImage: _textOverImage, split: _split, banner: _banner, slider: _slider, ...rest } = value;
  void _textOverImage;
  void _split;
  void _banner;
  void _slider;
  return rest;
};

const isMongoDuplicateKeyError = (error: unknown): boolean =>
  typeof error === "object" && error !== null && "code" in error && (error as { code?: number }).code === 11000;

export const getHeroSection = async (pageKey: string) => {
  const normalizedPageKey = pageKey.toLowerCase();
  const existing = await HeroSectionModel.findOne({ pageKey: normalizedPageKey, sectionKey });

  if (existing) {
    return existing;
  }

  try {
    return await HeroSectionModel.create(defaultHero(normalizedPageKey));
  } catch (error) {
    // Two concurrent first-ever requests for a page with no hero doc yet
    // (e.g. a brand-new store) can both see the findOne above return null
    // and both reach this create — the loser hits the unique
    // {storeId,pageKey,sectionKey} index as a duplicate-key error. Rather
    // than surface that race as a 500, fetch the doc the winner just
    // created and return that.
    //
    // (An upsert-based findOneAndUpdate would make this atomic in one round
    // trip, but Mongoose's `timestamps: true` bumps `updatedAt` on every
    // findOneAndUpdate call regardless of whether anything actually
    // changed — which would silently invalidate updateHeroSection's
    // optimistic-concurrency check on every single read. A plain create,
    // recovered on the rare duplicate-key race, avoids that.)
    if (isMongoDuplicateKeyError(error)) {
      const created = await HeroSectionModel.findOne({ pageKey: normalizedPageKey, sectionKey });
      if (created) return created;
    }
    throw error;
  }
};

/**
 * Rewrites a hero document's startDate/endDate from their stored boundary
 * instants back to the plain "YYYY-MM-DD" the merchant chose, in the
 * store's own timezone — exactly what an <input type="date"> needs, and
 * what the admin builder should receive both when it first loads a hero
 * AND in the response to every save (see getHeroSectionController and
 * updateHeroSectionController). getHeroSection/getPublicHeroSection
 * themselves must keep returning the real instants intact —
 * getPublicHeroSection compares them against `new Date()` for
 * isScheduleValid — so this conversion only ever happens at the admin
 * response boundary, never to the stored document itself.
 *
 * Naively slicing either raw ISO string's first 10 characters instead reads
 * the *UTC* calendar date, which lands a day behind the local one the
 * merchant actually picked for any store timezone ahead of UTC on the
 * "start" boundary specifically (start = local 00:00, which is still the
 * *previous* day in UTC east of the meridian) — and re-saving that misread
 * date-only string re-triggers resolveScheduleBoundary, silently shifting
 * the schedule a day earlier on every save that doesn't even touch the date
 * fields, including the very save that just set them.
 */
const toEditingShape = (hero: Awaited<ReturnType<typeof getHeroSection>>, timeZone: string) => ({
  // The Text Over Image and Split draft/published documents have their own
  // endpoints (heroTextOverImage.service.ts, heroSplit.service.ts); keeping them
  // out of this payload stops the classic form from carrying a large,
  // unrelated blob round trip.
  ...omitLayoutBuilders(hero.toObject()),
  startDate: toLocalDateInput(hero.startDate ?? null, timeZone),
  endDate: toLocalDateInput(hero.endDate ?? null, timeZone)
});

export const getHeroSectionForEditing = async (pageKey: string) => {
  const [hero, timeZone] = await Promise.all([getHeroSection(pageKey), getStoreTimeZone()]);
  return toEditingShape(hero, timeZone);
};

export const updateHeroSection = async (pageKey: string, input: UpdateHeroSectionInput, userId: string) => {
  const normalizedPageKey = pageKey.toLowerCase();
  const { expectedUpdatedAt, ...updateInput } = input;

  // getHeroSection recovers from the rare duplicate-key race on a brand-new
  // page's first save on its own, so it's safe to run alongside the
  // (unrelated) store-timezone lookup inside normalizeDates instead of
  // after it — these two Mongo round trips don't depend on each other.
  const [, normalizedInput] = await Promise.all([getHeroSection(normalizedPageKey), normalizeDates(updateInput)]);

  // Optimistic concurrency: when the admin sends back the updatedAt it
  // loaded the hero with, fold it into the filter so the write only lands
  // if nothing else has saved in between (an atomic compare-and-swap,
  // rather than a separate read-then-write check that would itself race).
  // Without this, two admins editing at once silently last-write-win —
  // e.g. one adding slides while the other saves a stale, slide-less copy
  // over it moments later.
  const updated = await HeroSectionModel.findOneAndUpdate(
    {
      pageKey: normalizedPageKey,
      sectionKey,
      ...(expectedUpdatedAt ? { updatedAt: expectedUpdatedAt } : {})
    },
    {
      ...normalizedInput,
      pageKey: normalizedPageKey,
      sectionKey,
      updatedBy: userId
    },
    { new: true, runValidators: true }
  );

  if (!updated) {
    if (expectedUpdatedAt) {
      throw new ApiError(409, "This hero section was changed by someone else since you loaded it. Refresh to see the latest version before saving again.");
    }
    throw new ApiError(404, "Hero section not found");
  }

  // Shape the response the same way getHeroSectionForEditing does, so the
  // admin form's post-save state has correct local dates immediately
  // instead of only after its next full reload.
  const timeZone = await getStoreTimeZone();
  return toEditingShape(updated, timeZone);
};

export const getPublicHeroSection = async (pageKey: string) => {
  const hero = await getHeroSection(pageKey);

  if (!hero.isEnabled || !isScheduleValid(hero)) {
    return { hero: null };
  }

  const result = publicHero(hero);
  // A slide can have its own dates; the slider shown today leaves out the ones outside them.
  return { hero: { ...result, bannerSlider: await liveSliderForToday(result.bannerSlider) } };
};
