import { HeroSectionModel, type HeroSection } from "../models/heroSection.model.js";
import { ApiError } from "../utils/api-error.js";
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
  slides: [],
  alwaysShow: true,
  startDate: null,
  endDate: null,
  deviceVisibility: ["desktop", "tablet", "mobile"],
  headingTag: "h1",
  buttonAriaLabel: ""
});

const isScheduleValid = (hero: HeroSection) => {
  if (hero.alwaysShow !== false) return true;
  if (!hero.startDate || !hero.endDate) return false;
  const now = new Date();
  return hero.startDate <= now && hero.endDate >= now;
};

const normalizeDates = (input: UpdateHeroSectionInput) => {
  if (input.alwaysShow) {
    return {
      ...input,
      startDate: null,
      endDate: null
    };
  }

  return input;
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
  secondaryButtonText: slide.secondaryButtonText,
  secondaryButtonLink: slide.secondaryButtonLink,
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
  deviceVisibility: hero.deviceVisibility
});

export const getHeroSection = async (pageKey: string) => {
  const normalizedPageKey = pageKey.toLowerCase();
  const existing = await HeroSectionModel.findOne({ pageKey: normalizedPageKey, sectionKey });

  if (existing) {
    return existing;
  }

  return HeroSectionModel.create(defaultHero(normalizedPageKey));
};

export const updateHeroSection = async (pageKey: string, input: UpdateHeroSectionInput, userId: string) => {
  const existing = await getHeroSection(pageKey);
  const updated = await HeroSectionModel.findByIdAndUpdate(
    existing._id,
    {
      ...normalizeDates(input),
      pageKey: pageKey.toLowerCase(),
      sectionKey,
      updatedBy: userId
    },
    { new: true, runValidators: true }
  );

  if (!updated) {
    throw new ApiError(404, "Hero section not found");
  }

  return updated;
};

export const getPublicHeroSection = async (pageKey: string) => {
  const hero = await getHeroSection(pageKey);

  if (!hero.isEnabled || !isScheduleValid(hero)) {
    return { hero: null };
  }

  return { hero: publicHero(hero) };
};
