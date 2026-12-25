export type HeroStyle = "background_image" | "split_layout" | "designed_banner" | "slider" | "video";
export type HeroHeight = "small" | "medium" | "large" | "full_screen";
export type HeroTextPosition = "top_left" | "top_center" | "top_right" | "center_left" | "center" | "center_right" | "bottom_left" | "bottom_center" | "bottom_right";
export type HeroTextAlign = "left" | "center" | "right";
export type HeroButtonStyle = "solid" | "outline" | "ghost";

export type HeroSlide = {
  _id?: string;
  // Stable client-side id for slides that haven't been saved yet (no _id
  // from the server). Lets the slide list use a real, order-independent
  // React key instead of falling back to the array index, which collapses
  // to the same key for every unsaved slide and misattributes in-flight
  // state (e.g. an upload in progress) across rows when the list reorders.
  clientId: string;
  title: string;
  subtitle: string;
  eyebrowText: string;
  badgeText: string;
  desktopImage: string;
  mobileImage: string;
  imageAlt: string;
  primaryButtonText: string;
  primaryButtonLink: string;
  showPrimaryButton: boolean;
  secondaryButtonText: string;
  secondaryButtonLink: string;
  showSecondaryButton: boolean;
  sortOrder: number;
  isActive: boolean;
};

export type HeroSection = {
  _id: string;
  pageKey: string;
  sectionKey: string;
  sectionName: string;
  isEnabled: boolean;
  heroStyle: HeroStyle;
  heroHeight: HeroHeight;
  contentWidth: "contained" | "full_width";
  textPosition: HeroTextPosition;
  textAlign: HeroTextAlign;
  eyebrowText: string;
  title: string;
  highlightedText: string;
  subtitle: string;
  badgeText: string;
  badgeColor: string;
  badgeTextColor: string;
  textColor: string;
  headingSize: "small" | "medium" | "large" | "extra_large";
  subtitleSize: "small" | "medium" | "large";
  desktopImage: string;
  mobileImage: string;
  tabletImage: string;
  imageAlt: string;
  imagePosition: "top" | "center" | "bottom" | "left" | "right";
  imageFit: "cover" | "contain";
  imageRatio: "ecommerce_16_7" | "wide_21_9" | "portrait_4_5" | "square_1_1" | "natural";
  heroSize: "compact" | "standard" | "tall" | "screen" | "adapt";
  imageCropMode: "cover" | "contain";
  imageFocalPoint: "top" | "center" | "bottom" | "left" | "right";
  designedBannerDisplay: "full_bleed" | "contained" | "fit_width";
  desktopImageWidth: number;
  desktopImageHeight: number;
  mobileImageWidth: number;
  mobileImageHeight: number;
  sideImage: string;
  sideImagePosition: "left" | "right";
  bannerImage: string;
  mobileBannerImage: string;
  videoUrl: string;
  videoFallbackImage: string;
  showPrimaryButton: boolean;
  primaryButtonText: string;
  primaryButtonLink: string;
  primaryButtonStyle: HeroButtonStyle;
  primaryButtonBackgroundColor: string;
  primaryButtonTextColor: string;
  primaryButtonTarget: "same_tab" | "new_tab";
  showSecondaryButton: boolean;
  secondaryButtonText: string;
  secondaryButtonLink: string;
  secondaryButtonStyle: HeroButtonStyle;
  secondaryButtonBackgroundColor: string;
  secondaryButtonTextColor: string;
  secondaryButtonTarget: "same_tab" | "new_tab";
  useMobileContent: boolean;
  mobileTitle: string;
  mobileSubtitle: string;
  mobilePrimaryButtonText: string;
  mobileSecondaryButtonText: string;
  enableOverlay: boolean;
  overlayColor: string;
  overlayOpacity: number;
  backgroundColor: string;
  enableGradient: boolean;
  gradientDirection: "left_to_right" | "right_to_left" | "top_to_bottom" | "bottom_to_top";
  gradientStartColor: string;
  gradientEndColor: string;
  borderRadius: "none" | "small" | "medium" | "large" | "rounded";
  sectionSpacing: "compact" | "normal" | "spacious";
  autoSlide: boolean;
  slideDuration: number;
  transitionEffect: "fade" | "slide" | "zoom";
  showDots: boolean;
  showArrows: boolean;
  slides: HeroSlide[];
  alwaysShow: boolean;
  startDate: string | null;
  endDate: string | null;
  deviceVisibility: Array<"desktop" | "tablet" | "mobile">;
  headingTag: "h1" | "h2";
  buttonAriaLabel: string;
  // Present once loaded from the server; round-tripped back on save as
  // expectedUpdatedAt so the API can detect and reject a save that would
  // clobber someone else's more recent edit (see heroSection.service.ts).
  updatedAt?: string;
};

export type HeroSectionResponse = {
  hero: HeroSection;
};
