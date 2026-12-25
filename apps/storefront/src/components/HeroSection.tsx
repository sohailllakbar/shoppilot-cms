import { Link } from "react-router-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, FocusEvent, PointerEvent } from "react";
import { normalizeBannerConfig, normalizeConfig, normalizeSliderConfig, normalizeSplitConfig } from "@shoppilot/shared";
import { BannerHero, SliderHero, SplitHero, TextOverImageHero } from "@shoppilot/shared/react";
import { usePrefersReducedMotion } from "../lib/usePrefersReducedMotion";
import { renderRouterLink } from "./renderRouterLink";
import { WidePhoto } from "./StorePhoto";

export type PublicHero = {
  pageKey: string;
  sectionKey: string;
  isEnabled: boolean;
  heroStyle: "background_image" | "split_layout" | "designed_banner" | "slider" | "video";
  heroHeight: "small" | "medium" | "large" | "full_screen";
  contentWidth: "contained" | "full_width";
  textPosition: "top_left" | "top_center" | "top_right" | "center_left" | "center" | "center_right" | "bottom_left" | "bottom_center" | "bottom_right";
  textAlign: "left" | "center" | "right";
  content: {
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
    headingTag: "h1" | "h2";
  };
  media: {
    desktopImage: string;
    mobileImage: string;
    tabletImage: string;
    imageAlt: string;
    imagePosition: "top" | "center" | "bottom" | "left" | "right";
    imageFit: "cover" | "contain";
    imageRatio?: "ecommerce_16_7" | "wide_21_9" | "portrait_4_5" | "square_1_1" | "natural";
    heroSize?: "compact" | "standard" | "tall" | "screen" | "adapt";
    imageCropMode?: "cover" | "contain";
    imageFocalPoint?: "top" | "center" | "bottom" | "left" | "right";
    designedBannerDisplay?: "full_bleed" | "contained" | "fit_width";
    desktopImageWidth?: number;
    desktopImageHeight?: number;
    mobileImageWidth?: number;
    mobileImageHeight?: number;
    sideImage: string;
    sideImagePosition: "left" | "right";
    bannerImage: string;
    mobileBannerImage: string;
    videoUrl: string;
    videoFallbackImage: string;
  };
  buttons: {
    primary: {
      enabled: boolean;
      text: string;
      link: string;
      style: "solid" | "outline" | "ghost";
      backgroundColor: string;
      textColor: string;
      target?: "same_tab" | "new_tab";
    };
    secondary: {
      enabled: boolean;
      text: string;
      link: string;
      style: "solid" | "outline" | "ghost";
      backgroundColor: string;
      textColor: string;
      target?: "same_tab" | "new_tab";
    };
    ariaLabel: string;
  };
  mobileContent?: {
    enabled: boolean;
    title: string;
    subtitle: string;
    primaryButtonText: string;
    secondaryButtonText: string;
  };
  design: {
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
  };
  slider: {
    autoSlide: boolean;
    slideDuration: number;
    transitionEffect: "fade" | "slide" | "zoom";
    showDots: boolean;
    showArrows: boolean;
    slides: Array<{
      id?: string;
      title: string;
      subtitle: string;
      eyebrowText: string;
      badgeText: string;
      desktopImage: string;
      mobileImage: string;
      imageAlt: string;
      primaryButtonText: string;
      primaryButtonLink: string;
      showPrimaryButton?: boolean;
      secondaryButtonText: string;
      secondaryButtonLink: string;
      showSecondaryButton?: boolean;
      sortOrder: number;
    }>;
  };
  deviceVisibility: string[];
  /**
   * The published Text Over Image configuration, present only when that layout
   * is live and has been published from the builder. When it is null the
   * classic flat fields above are rendered exactly as before.
   */
  textOverImage?: unknown | null;
  /**
   * The published Split configuration, present only when the Split layout is
   * live and has been published from the Split builder. When it is null the
   * classic flat fields are rendered exactly as before.
   */
  split?: unknown | null;
  banner?: unknown | null;
  bannerSlider?: unknown | null;
};

// Every band-height style below carries all five Tailwind breakpoints
// (sm/md/lg/xl/2xl) so the hero band grows smoothly from tablet through
// extra-large monitors instead of jumping once at 640px and then staying
// flat forever past 1024px (which read as "not responsive" on a normal PC
// or ultrawide screen).
const heightClasses = {
  small: "h-[270px] sm:h-[380px] md:h-[420px] lg:h-[460px] xl:h-[500px] 2xl:h-[540px]",
  medium: "h-[320px] sm:h-[440px] md:h-[500px] lg:h-[560px] xl:h-[600px] 2xl:h-[640px]",
  large: "h-[380px] sm:h-[500px] md:h-[560px] lg:h-[620px] xl:h-[680px] 2xl:h-[720px]",
  full_screen:
    "h-[360px] sm:h-[min(700px,calc(100svh-88px))] md:h-[min(760px,calc(100svh-88px))] lg:h-[min(800px,calc(100svh-88px))] xl:h-[min(840px,calc(100svh-88px))] sm:min-h-[560px]"
};

/**
 * The `lg:min-h-hero-*` on each band is a crop ceiling, and it is the whole
 * point of these values.
 *
 * A height fixed in pixels can't stay honest as the viewport widens: the frame
 * keeps stretching sideways while its height stands still, so width/height
 * climbs past the photo's own ratio and `object-cover` answers by slicing the
 * top and bottom. Measured on a 1672x941 (16:9) hero at the `standard` band:
 * 14% gone at 1280px, 43% gone at 1920px — and still climbing on an ultrawide.
 *
 * Those utilities resolve to `min-height: calc(100vw / N)`, generated in
 * tailwind.config.ts from `heroBandMaxAspect` in @shoppilot/shared, which pins
 * the widest the frame is ever allowed to get. Past that point the band grows
 * taller instead of eating the picture, capping the loss at a fixed percentage
 * rather than one that scales with the monitor (`standard` at 1920px:
 * 43% -> 8%). Each divisor preserves that band's character — compact stays a
 * slim strip, tall stays generous.
 *
 * It starts at `lg` because the crossover only happens on wide viewports; on
 * phones and tablets the fixed heights are already taller than these floors.
 * `screen` is deliberately excluded — it means "as tall as the screen", and a
 * floor derived from width would make it overflow the viewport and stop being
 * what it says on the tin. For that band the honest answers are the focal
 * point and the crop warning in the admin, or Adapt to Image.
 */
const heroSizeClasses = {
  compact:
    "h-[300px] sm:h-[380px] md:h-[420px] lg:h-[460px] xl:h-[500px] 2xl:h-[540px] lg:min-h-hero-compact",
  standard:
    "h-[380px] sm:h-[500px] md:h-[560px] lg:h-[620px] xl:h-[680px] 2xl:h-[720px] lg:min-h-hero-standard",
  tall: "h-[460px] sm:h-[580px] md:h-[650px] lg:h-[720px] xl:h-[780px] 2xl:h-[820px] lg:min-h-hero-tall",
  screen:
    "h-[420px] sm:h-[min(720px,calc(100svh-88px))] md:h-[min(780px,calc(100svh-88px))] lg:h-[min(820px,calc(100svh-88px))] xl:h-[min(860px,calc(100svh-88px))] sm:min-h-[560px]"
};

// designed_banner is a single self-contained graphic, not a text-over-image
// band, so it must never be cropped by an arbitrary viewport-bucket height —
// it's locked to its real aspect ratio instead, so it scales exactly with
// width at every size instead of getting squeezed into a thin strip on wide
// monitors (100vw wide, capped band height) or over-cropped on tablets.
const designedBannerAspectRatios: Record<NonNullable<PublicHero["media"]["imageRatio"]>, string> = {
  ecommerce_16_7: "16 / 7",
  wide_21_9: "21 / 9",
  portrait_4_5: "4 / 5",
  square_1_1: "1 / 1",
  natural: "16 / 7"
};

const designedBannerAspectRatio = (hero: PublicHero): string => {
  const ratio = hero.media.imageRatio ?? "ecommerce_16_7";
  if (ratio === "natural" && hero.media.desktopImageWidth && hero.media.desktopImageHeight) {
    return `${hero.media.desktopImageWidth} / ${hero.media.desktopImageHeight}`;
  }
  return designedBannerAspectRatios[ratio] ?? designedBannerAspectRatios.ecommerce_16_7;
};

const headingClasses = {
  small: "text-3xl sm:text-4xl md:text-4xl lg:text-5xl",
  medium: "text-4xl sm:text-5xl md:text-5xl lg:text-6xl",
  large: "text-4xl sm:text-6xl md:text-6xl lg:text-7xl xl:text-8xl",
  extra_large: "text-5xl sm:text-7xl md:text-7xl lg:text-8xl xl:text-9xl"
};

const subtitleClasses = {
  small: "text-sm sm:text-base md:text-base lg:text-lg",
  medium: "text-base sm:text-lg md:text-lg lg:text-xl",
  large: "text-lg sm:text-xl md:text-xl lg:text-2xl"
};

const radiusClasses = {
  none: "",
  small: "sm:rounded-xl",
  medium: "sm:rounded-2xl",
  large: "sm:rounded-[2rem]",
  rounded: "sm:rounded-[3rem]"
};

const positionClasses = {
  top_left: "items-start justify-start",
  top_center: "items-start justify-center",
  top_right: "items-start justify-end",
  center_left: "items-center justify-start",
  center: "items-center justify-center",
  center_right: "items-center justify-end",
  bottom_left: "items-end justify-start",
  bottom_center: "items-end justify-center",
  bottom_right: "items-end justify-end"
};

const alignClasses = {
  left: "text-left items-start",
  center: "text-center items-center",
  right: "text-right items-end"
};

const gradientToCss = (hero: PublicHero) => {
  const direction = {
    left_to_right: "to right",
    right_to_left: "to left",
    top_to_bottom: "to bottom",
    bottom_to_top: "to top"
  }[hero.design.gradientDirection];

  return `linear-gradient(${direction}, ${hero.design.gradientStartColor}, ${hero.design.gradientEndColor})`;
};

const objectPosition = (position: PublicHero["media"]["imagePosition"]) => {
  if (position === "top") return "center top";
  if (position === "bottom") return "center bottom";
  if (position === "left") return "left center";
  if (position === "right") return "right center";
  return "center center";
};

const heroHeightClass = (hero: PublicHero) => {
  const size = hero.media.heroSize;
  // "adapt" has no fixed height — its frame is driven by the image's own
  // aspect ratio via heroFrameStyle below.
  if (size === "adapt") return "";
  return size ? heroSizeClasses[size] : heightClasses[hero.heroHeight];
};

/**
 * Every fixed-height size has to crop: the frame's width grows with the
 * viewport while its height stays put, so once width/height passes the photo's
 * own ratio, `object-cover` starts slicing the top and bottom — at 1920px on a
 * laptop that reached 43% of the picture. "adapt" removes the mismatch at the
 * source by giving the frame the image's ratio, so there is nothing to crop.
 *
 * `width: 100%` is load-bearing, not decoration. With only `aspect-ratio` and
 * `max-height` set, a bound max-height makes the browser derive width from the
 * height instead — on a 1920x700 screen the frame collapsed to 1119px and sat
 * flush left, leaving a slab of background down the right-hand side. Pinning
 * the width keeps the section edge to edge.
 *
 * The fit stays `cover`, deliberately. `contain` also avoids cropping, but it
 * does so by shrinking the photo inside a wider frame and filling the sides
 * with flat background — the hero stops touching the edges of the page and
 * reads as broken. Because the frame is already the image's own ratio, `cover`
 * has nothing to crop, so this is full-bleed and uncropped at the same time.
 *
 * The 120vh cap is a sanity guard for portrait uploads, where width/ratio would
 * otherwise demand an absurd hero (a 4:5 photo at 1920px wants 2400px of
 * height). Landscape photography never reaches it; if it ever does bind, the
 * frame stops matching the image and `cover` trims a little rather than
 * reintroducing side bars.
 */
const heroFrameStyle = (hero: PublicHero): CSSProperties => {
  if (hero.media.heroSize !== "adapt") return {};
  const width = hero.media.desktopImageWidth;
  const height = hero.media.desktopImageHeight;
  return {
    aspectRatio: width && height ? `${width} / ${height}` : "16 / 9",
    width: "100%",
    maxHeight: "120vh"
  };
};

const heroObjectPosition = (hero: PublicHero) => objectPosition(hero.media.imageFocalPoint ?? hero.media.imagePosition);

const heroObjectFit = (hero: PublicHero) => (hero.media.imageCropMode ?? hero.media.imageFit) === "contain" ? "object-contain" : "object-cover";

// deviceVisibility was captured by the admin's Publish step and stored, but
// nothing ever read it on the storefront — unchecking a device there had no
// visible effect at all. Mirrors the same width bands used throughout this
// file: mobile < 640px, tablet 640-1023px, desktop >= 1024px.
const deviceVisibilityClass = (deviceVisibility: string[]): string => {
  const classes: string[] = [];
  if (!deviceVisibility.includes("mobile")) classes.push("max-sm:hidden");
  if (!deviceVisibility.includes("tablet")) classes.push("sm:max-lg:hidden");
  if (!deviceVisibility.includes("desktop")) classes.push("lg:hidden");
  return classes.join(" ");
};

// Internal destinations go through the router (no full reload); mailto:, tel:,
// #anchors and other sites stay plain anchors.
// Same look as the slide arrows, for the pause/play controls.
const heroControlClass =
  "flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-white/90 text-slate-950 shadow-lg backdrop-blur transition hover:-translate-y-0.5 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white";

const PauseIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
    <rect x="6" y="5" width="4" height="14" rx="1" />
    <rect x="14" y="5" width="4" height="14" rx="1" />
  </svg>
);

const PlayIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
    <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
  </svg>
);

type HeroSlide = PublicHero["slider"]["slides"][number];

/**
 * One slide's photo. Every slide is mounted and stacked so the transition the
 * merchant chose (fade, slide or zoom) can actually run between them; only the
 * active one is visible to assistive technology.
 */
function SlideBackground({ hero, slide, index, activeIndex }: { hero: PublicHero; slide: HeroSlide; index: number; activeIndex: number }) {
  const active = index === activeIndex;
  const desktopImage = slide.desktopImage || hero.media.desktopImage || hero.media.videoFallbackImage || slide.mobileImage;
  const mobileImage = slide.mobileImage || hero.media.mobileImage || desktopImage;
  const effect = hero.slider.transitionEffect;
  const shift = index < activeIndex ? "-translate-x-full" : index > activeIndex ? "translate-x-full" : "translate-x-0";
  const state =
    effect === "slide" ? shift : effect === "zoom" ? (active ? "scale-100 opacity-100" : "scale-110 opacity-0") : active ? "opacity-100" : "opacity-0";

  return (
    <div aria-hidden={!active} className={`absolute inset-0 transition-[opacity,transform] duration-700 ease-out motion-reduce:transition-none ${desktopImage ? "" : "bg-brand"} ${state}`}>
      {desktopImage ? (
        <WidePhoto
          src={desktopImage}
          phoneSrc={mobileImage}
          alt={active ? slide.imageAlt || hero.media.imageAlt || slide.title || hero.content.title : ""}
          className={`h-full w-full bg-slate-100 ${heroObjectFit(hero)}`}
          style={{ objectPosition: heroObjectPosition(hero) }}
          loading={index === 0 ? "eager" : "lazy"}
          decoding="async"
          fetchPriority={index === 0 ? "high" : "auto"}
        />
      ) : null}
    </div>
  );
}

/** Whether the hero says what the store is. A banner or slider is only pictures, so then the home page needs a heading of its own. */
export const hasMainHeading = (hero: PublicHero | null) => {
  if (!hero?.isEnabled) return false;
  if (hero.heroStyle === "background_image" && hero.textOverImage) {
    const { advanced, content } = normalizeConfig(hero.textOverImage);
    return advanced.headingTag === "h1" && Boolean(content.heading.trim());
  }
  if (hero.heroStyle === "split_layout" && hero.split) {
    const { advanced, panels } = normalizeSplitConfig(hero.split);
    return advanced.headingTag === "h1" && panels.some((panel) => panel.kind === "words" && panel.content.heading.trim());
  }
  if (hero.heroStyle === "designed_banner" || (hero.heroStyle === "slider" && hero.bannerSlider)) return false;
  return hero.content.headingTag === "h1" && Boolean(hero.content.title.trim());
};

export function HeroSection({ hero }: { hero: PublicHero | null }) {
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  // Autoplay stops for as long as the visitor has asked it to: the pause
  // button, a mouse resting on the hero, keyboard focus inside it, or a system
  // preference for reduced motion (WCAG 2.2.2).
  const [autoplayPaused, setAutoplayPaused] = useState(false);
  const [pointerInside, setPointerInside] = useState(false);
  const [focusInside, setFocusInside] = useState(false);
  // Until the video reports play or pause, "paused" just means it never started
  // because the visitor prefers reduced motion.
  const [videoPausedByEvent, setVideoPausedByEvent] = useState<boolean | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const slides = useMemo(() => hero?.slider.slides ?? [], [hero?.slider.slides]);
  const textOverImageConfig = useMemo(
    () => (hero?.heroStyle === "background_image" && hero.textOverImage ? normalizeConfig(hero.textOverImage) : null),
    [hero?.heroStyle, hero?.textOverImage]
  );
  const splitConfig = useMemo(
    () => (hero?.heroStyle === "split_layout" && hero.split ? normalizeSplitConfig(hero.split) : null),
    [hero?.heroStyle, hero?.split]
  );
  const sliderConfig = useMemo(
    () => (hero?.heroStyle === "slider" && hero.bannerSlider ? normalizeSliderConfig(hero.bannerSlider) : null),
    [hero?.heroStyle, hero?.bannerSlider]
  );
  const bannerConfig = useMemo(
    () => (hero?.heroStyle === "designed_banner" && hero.banner ? normalizeBannerConfig(hero.banner) : null),
    [hero?.heroStyle, hero?.banner]
  );

  useEffect(() => {
    if (!hero || hero.heroStyle !== "slider" || !hero.slider.autoSlide || slides.length <= 1) return;
    if (reducedMotion || autoplayPaused || pointerInside || focusInside) return;
    const timer = window.setInterval(() => {
      setActiveSlideIndex((current) => (current + 1) % slides.length);
    }, hero.slider.slideDuration);
    return () => window.clearInterval(timer);
  }, [hero, slides.length, reducedMotion, autoplayPaused, pointerInside, focusInside]);

  if (!hero || !hero.isEnabled) return null;

  // Same component, same stylesheet generator and same config as the admin
  // builder's live preview — see packages/shared/src/heroTextOverImage.
  if (textOverImageConfig) {
    return <TextOverImageHero config={textOverImageConfig} renderLink={renderRouterLink} />;
  }

  // The same goes for the Split layout once it has been published from its own
  // builder: one renderer shared with the admin preview.
  if (splitConfig) {
    return <SplitHero config={splitConfig} renderLink={renderRouterLink} />;
  }

  // Full Banner published from its own builder: one renderer shared with the admin preview.
  if (sliderConfig) {
    return <SliderHero config={sliderConfig} renderLink={renderRouterLink} />;
  }

  if (bannerConfig) {
    return <BannerHero config={bannerConfig} renderLink={renderRouterLink} />;
  }

  if (hero.heroStyle === "designed_banner") {
    // This layout is only the owner's own picture, so without one there is nothing to show.
    const desktopImage = hero.media.bannerImage || hero.media.mobileBannerImage;
    if (!desktopImage) return null;
    const mobileImage = hero.media.mobileBannerImage || desktopImage;
    const isFullWidth = hero.contentWidth === "full_width" || hero.media.designedBannerDisplay === "full_bleed";
    const sectionPadding = isFullWidth ? "" : hero.design.sectionSpacing === "compact" ? "py-3" : hero.design.sectionSpacing === "spacious" ? "py-8" : "py-5";
    const wrapperClass = isFullWidth ? "w-full" : "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8";
    const imageFitClass = hero.media.designedBannerDisplay === "fit_width" ? "object-contain" : isFullWidth ? "object-cover" : heroObjectFit(hero);
    // A separate phone banner is a designed image (often 4:5 or 1:1), so on
    // phones it keeps its own proportions instead of being squeezed into the
    // desktop ratio. Without one, the desktop crop rules apply as before.
    const hasPhoneBanner = Boolean(hero.media.mobileBannerImage);
    const bannerFrameClass = `block w-full overflow-hidden ${hasPhoneBanner ? "hb-phone-natural " : ""}${isFullWidth ? "" : radiusClasses[hero.design.borderRadius]}`;
    const bannerFrameStyle = { aspectRatio: designedBannerAspectRatio(hero), maxHeight: "85vh" };
    const bannerImageEl = (
      <WidePhoto src={desktopImage} phoneSrc={mobileImage} pictureClassName="block h-full w-full" alt={hero.media.imageAlt || hero.content.title || "Store hero"} className={`block h-full w-full bg-slate-100 ${imageFitClass}`} style={{ objectPosition: heroObjectPosition(hero) }} decoding="async" fetchPriority="high" />
    );
    return (
      <section className={`bg-white ${isFullWidth ? "w-full overflow-hidden" : ""} ${sectionPadding} ${deviceVisibilityClass(hero.deviceVisibility)}`}>
        {hasPhoneBanner ? (
          <style>{"@media (max-width:640px){.hb-phone-natural{aspect-ratio:auto!important;max-height:none!important}.hb-phone-natural img{height:auto!important;object-fit:contain!important}}"}</style>
        ) : null}
        <div className={wrapperClass}>
          {/* "Banner Click Link" is explicitly optional in the admin — the
              whole banner doesn't have to go anywhere. Forcing a Link
              wrapper (defaulting to /products) when the merchant left it
              blank made every banner clickable whether they wanted that or
              not. */}
          {hero.buttons.primary.link ? (
            <Link
              to={hero.buttons.primary.link}
              target={hero.buttons.primary.target === "new_tab" ? "_blank" : undefined}
              rel={hero.buttons.primary.target === "new_tab" ? "noopener noreferrer" : undefined}
              aria-label={hero.buttons.ariaLabel || hero.content.title || "Shop hero promotion"}
              className={bannerFrameClass}
              style={bannerFrameStyle}
            >
              {bannerImageEl}
            </Link>
          ) : (
            <div className={bannerFrameClass} style={bannerFrameStyle}>
              {bannerImageEl}
            </div>
          )}
        </div>
      </section>
    );
  }

  if (hero.heroStyle === "split_layout") {
    const sideImage = hero.media.sideImage || hero.media.desktopImage;
    if (!sideImage) return <PlainHero hero={hero} />;
    const imageFirst = hero.media.sideImagePosition === "left";
    return (
      <section className={`bg-white ${deviceVisibilityClass(hero.deviceVisibility)}`}>
        <div className="mx-auto grid max-w-7xl gap-0 px-4 py-6 sm:px-6 md:grid-cols-2 lg:px-8 xl:max-w-[90rem]">
          <div className={`${imageFirst ? "md:order-1" : "md:order-2"} overflow-hidden rounded-3xl bg-slate-100`}>
            <WidePhoto src={sideImage} sizes="(min-width: 768px) 50vw, 100vw" fetchPriority="high" alt={hero.media.imageAlt || hero.content.title} className={`h-[420px] w-full md:h-[480px] lg:h-[560px] xl:h-[620px] 2xl:h-[680px] ${heroObjectFit(hero)}`} style={{ objectPosition: heroObjectPosition(hero) }} />
          </div>
          <div className={`${imageFirst ? "md:order-2" : "md:order-1"} flex items-center bg-slate-950 px-5 py-10 text-white sm:px-8 md:rounded-3xl md:px-8 lg:px-10 xl:px-14`}>
            <HeroCopy hero={hero} />
          </div>
        </div>
      </section>
    );
  }

  const activeSlide = hero.heroStyle === "slider" && slides.length ? slides[Math.min(activeSlideIndex, slides.length - 1)] : null;
  const imageOnlySlide = Boolean(
    activeSlide &&
      !activeSlide.title &&
      !activeSlide.subtitle &&
      !activeSlide.eyebrowText &&
      !activeSlide.badgeText &&
      !activeSlide.primaryButtonText &&
      !activeSlide.secondaryButtonText
  );
  const mobileOnlyImage = activeSlide?.mobileImage || hero.media.mobileImage;
  const desktopImage = activeSlide?.desktopImage || hero.media.desktopImage || hero.media.videoFallbackImage || mobileOnlyImage;
  const mobileImage = mobileOnlyImage || desktopImage;
  const title = activeSlide?.title || hero.content.title;

  const isSlider = hero.heroStyle === "slider" && slides.length > 1;
  const hasVideo = hero.heroStyle === "video" && Boolean(hero.media.videoUrl);
  if (!desktopImage && !hasVideo && !isSlider) return <PlainHero hero={hero} slide={activeSlide} />;
  const activeIndex = Math.min(activeSlideIndex, Math.max(slides.length - 1, 0));
  const autoplayActive = isSlider && hero.slider.autoSlide && !reducedMotion && !autoplayPaused && !pointerInside && !focusInside;
  const videoPaused = videoPausedByEvent ?? reducedMotion;
  const toggleVideo = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) void video.play().catch(() => undefined);
    else video.pause();
  };
  // A carousel is announced as one: slides are named "2 of 5", and the content
  // is only read out as it changes while nothing is rotating it automatically.
  const sliderProps = isSlider
    ? {
        "aria-roledescription": "carousel",
        "aria-label": "Featured offers",
        onPointerEnter: (event: PointerEvent<HTMLElement>) => {
          if (event.pointerType === "mouse") setPointerInside(true);
        },
        onPointerLeave: () => setPointerInside(false),
        onFocus: () => setFocusInside(true),
        onBlur: (event: FocusEvent<HTMLElement>) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setFocusInside(false);
        }
      }
    : {};

  return (
    <section className={`bg-slate-950 ${deviceVisibilityClass(hero.deviceVisibility)}`} {...sliderProps}>
      <div className={`${hero.contentWidth === "contained" ? "mx-auto max-w-7xl sm:px-6 lg:px-8 xl:max-w-[90rem]" : ""}`}>
        <div className={`relative flex overflow-hidden ${heroHeightClass(hero)} ${positionClasses[hero.textPosition]} ${radiusClasses[hero.design.borderRadius]}`} style={{ backgroundColor: hero.design.backgroundColor, ...heroFrameStyle(hero) }}>
          {isSlider ? (
            slides.map((slide, index) => <SlideBackground key={slide.id ?? index} hero={hero} slide={slide} index={index} activeIndex={activeIndex} />)
          ) : (
            <div className="absolute inset-0">
              {desktopImage ? (
                <WidePhoto src={desktopImage} phoneSrc={mobileImage} alt={activeSlide?.imageAlt || hero.media.imageAlt || title} className={`h-full w-full bg-slate-100 ${heroObjectFit(hero)}`} style={{ objectPosition: heroObjectPosition(hero) }} decoding="async" fetchPriority="high" />
              ) : null}
            </div>
          )}
          {hasVideo ? (
            <>
              <video
                ref={videoRef}
                className="absolute inset-0 h-full w-full object-cover"
                src={hero.media.videoUrl}
                autoPlay={!reducedMotion}
                muted
                loop
                playsInline
                poster={hero.media.videoFallbackImage || desktopImage || undefined}
                aria-hidden="true"
                onPlay={() => setVideoPausedByEvent(false)}
                onPause={() => setVideoPausedByEvent(true)}
              />
              <button type="button" aria-label={videoPaused ? "Play background video" : "Pause background video"} onClick={toggleVideo} className={`absolute bottom-5 left-5 ${heroControlClass}`}>
                {videoPaused ? <PlayIcon /> : <PauseIcon />}
              </button>
            </>
          ) : null}
          {hero.design.enableOverlay ? <div className="absolute inset-0" style={{ backgroundColor: hero.design.overlayColor, opacity: hero.design.overlayOpacity / 100 }} /> : null}
          {hero.design.enableGradient ? <div className="absolute inset-0" style={{ background: gradientToCss(hero) }} /> : null}
          <div className="relative w-full px-4 py-10 sm:px-8 sm:py-12 md:px-10 lg:px-12 xl:px-16 2xl:px-20" aria-live={isSlider ? (autoplayActive ? "off" : "polite") : undefined}>
            <div
              className={`flex h-full ${positionClasses[hero.textPosition]}`}
              {...(isSlider ? { role: "group", "aria-roledescription": "slide", "aria-label": `${activeIndex + 1} of ${slides.length}` } : {})}
            >
              {imageOnlySlide ? null : <HeroCopy hero={hero} slide={activeSlide} />}
            </div>
          </div>
          {isSlider ? (
            <>
              {hero.slider.autoSlide && !reducedMotion ? (
                <button type="button" aria-label={autoplayPaused ? "Play hero slideshow" : "Pause hero slideshow"} onClick={() => setAutoplayPaused((paused) => !paused)} className={`absolute bottom-5 left-5 ${heroControlClass}`}>
                  {autoplayPaused ? <PlayIcon /> : <PauseIcon />}
                </button>
              ) : null}
              {hero.slider.showArrows ? (
                <div className="absolute bottom-5 right-5 flex gap-2">
                  <button type="button" aria-label="Previous hero slide" onClick={() => setActiveSlideIndex((current) => (current - 1 + slides.length) % slides.length)} className="flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-white/90 text-slate-950 shadow-lg backdrop-blur transition hover:-translate-y-0.5 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m15 18-6-6 6-6" />
                    </svg>
                  </button>
                  <button type="button" aria-label="Next hero slide" onClick={() => setActiveSlideIndex((current) => (current + 1) % slides.length)} className="flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-white/90 text-slate-950 shadow-lg backdrop-blur transition hover:-translate-y-0.5 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m9 6 6 6-6 6" />
                    </svg>
                  </button>
                </div>
              ) : null}
              {hero.slider.showDots ? (
                <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 gap-2">
                  {slides.map((slide, index) => (
                    <button key={slide.id ?? index} type="button" aria-label={`Show hero slide ${index + 1}`} onClick={() => setActiveSlideIndex(index)} className={`h-2.5 rounded-full shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${activeSlideIndex === index ? "w-8 bg-white" : "w-2.5 bg-white/50"}`} />
                  ))}
                </div>
              ) : null}
            </>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/**
 * A hero with no photo yet: the owner's words on the store's own colour. The colours saved for the
 * photo version are left out, because they were picked to be read on top of a picture.
 */
function PlainHero({ hero, slide = null }: { hero: PublicHero; slide?: HeroSlide | null }) {
  const brand = "rgb(var(--brand))";
  const onBrand = "rgb(var(--on-brand))";
  const button = { backgroundColor: onBrand, textColor: brand };
  const plain: PublicHero = {
    ...hero,
    textAlign: "center",
    content: { ...hero.content, textColor: onBrand, badgeColor: onBrand, badgeTextColor: brand },
    buttons: {
      ...hero.buttons,
      primary: { ...hero.buttons.primary, ...button, style: "solid" },
      secondary: { ...hero.buttons.secondary, backgroundColor: "transparent", textColor: onBrand, style: "outline" }
    }
  };

  return (
    <section className={`bg-brand ${deviceVisibilityClass(hero.deviceVisibility)}`}>
      <div className="mx-auto flex min-h-[340px] max-w-7xl items-center justify-center px-4 py-14 sm:min-h-[420px] sm:px-6 lg:min-h-[520px] lg:px-8">
        <HeroCopy hero={plain} slide={slide} />
      </div>
    </section>
  );
}

function HeroCopy({ hero, slide = null }: { hero: PublicHero; slide?: PublicHero["slider"]["slides"][number] | null }) {
  const title = slide?.title || hero.content.title;
  const subtitle = slide?.subtitle || hero.content.subtitle;
  // hero.mobileContent is a hero-level override, not a per-slide one — the
  // admin already hides its editor entirely for slider heroes, but a hero
  // switched to slider *after* it was turned on for a background_image/etc
  // style kept applying that single static mobile title/subtitle/button
  // text to every slide. Scoping it to "no slide active" keeps it working
  // for the styles it's actually meant for without leaking into slides.
  const mobileTitle = !slide && hero.mobileContent?.enabled && hero.mobileContent.title ? hero.mobileContent.title : "";
  const mobileSubtitle = !slide && hero.mobileContent?.enabled && hero.mobileContent.subtitle ? hero.mobileContent.subtitle : "";
  const eyebrow = slide?.eyebrowText || hero.content.eyebrowText;
  const badge = slide?.badgeText || hero.content.badgeText;
  // A slide's own showPrimaryButton/showSecondaryButton flag (default true
  // for slides saved before this field existed) is the merchant's explicit
  // say on whether *this* slide has a button at all — falling back to the
  // hero-level button whenever the slide's text happened to be empty meant
  // there was no way to actually hide a slide's CTA once the slide had any
  // other content.
  const showPrimary = slide ? slide.showPrimaryButton !== false : true;
  const showSecondary = slide ? slide.showSecondaryButton === true : true;
  const primaryText = slide ? slide.primaryButtonText : hero.buttons.primary.text;
  const primaryLink = slide ? slide.primaryButtonLink : hero.buttons.primary.link;
  const secondaryText = slide ? slide.secondaryButtonText : hero.buttons.secondary.text;
  const secondaryLink = slide ? slide.secondaryButtonLink : hero.buttons.secondary.link;
  const mobilePrimaryText = !slide && hero.mobileContent?.enabled && hero.mobileContent.primaryButtonText ? hero.mobileContent.primaryButtonText : "";
  const mobileSecondaryText = !slide && hero.mobileContent?.enabled && hero.mobileContent.secondaryButtonText ? hero.mobileContent.secondaryButtonText : "";
  const Heading = hero.content.headingTag;

  return (
    <div className={`flex max-w-3xl flex-col xl:max-w-4xl 2xl:max-w-5xl ${alignClasses[hero.textAlign]}`} style={{ color: hero.content.textColor }}>
      {badge ? <span className="mb-4 rounded-full px-3.5 py-1.5 text-xs font-black uppercase tracking-[0.16em] shadow-sm" style={{ backgroundColor: hero.content.badgeColor, color: hero.content.badgeTextColor }}>{badge}</span> : null}
      {eyebrow ? <p className="text-xs font-black uppercase tracking-[0.24em] opacity-85 sm:text-sm">{eyebrow}</p> : null}
      <Heading className={`mt-3 font-black leading-[0.98] tracking-tight ${headingClasses[hero.content.headingSize]}`}>
        {mobileTitle ? <span className="sm:hidden">{mobileTitle}</span> : null}
        <span className={mobileTitle ? "hidden sm:inline" : ""}>{title}</span>
        {hero.content.highlightedText ? <span className="block opacity-85">{hero.content.highlightedText}</span> : null}
      </Heading>
      {subtitle || mobileSubtitle ? (
        <p className={`mt-5 max-w-2xl leading-8 opacity-90 ${subtitleClasses[hero.content.subtitleSize]}`}>
          {mobileSubtitle ? <span className="sm:hidden">{mobileSubtitle}</span> : null}
          {subtitle ? <span className={mobileSubtitle ? "hidden sm:inline" : ""}>{subtitle}</span> : null}
        </p>
      ) : null}
      <div className={`mt-8 grid w-full gap-3 sm:flex sm:flex-wrap ${hero.textAlign === "center" ? "sm:justify-center" : hero.textAlign === "right" ? "sm:justify-end" : "sm:justify-start"}`}>
        {showPrimary && hero.buttons.primary.enabled && primaryText && primaryLink ? <HeroButton button={hero.buttons.primary} text={primaryText} mobileText={mobilePrimaryText} link={primaryLink} ariaLabel={hero.buttons.ariaLabel} /> : null}
        {showSecondary && hero.buttons.secondary.enabled && secondaryText && secondaryLink ? <HeroButton button={hero.buttons.secondary} text={secondaryText} mobileText={mobileSecondaryText} link={secondaryLink} /> : null}
      </div>
    </div>
  );
}

function HeroButton({ button, text, mobileText, link, ariaLabel }: { button: PublicHero["buttons"]["primary"]; text: string; mobileText?: string; link: string; ariaLabel?: string }) {
  const isExternal = /^https?:\/\//i.test(link);
  const solidStyle = button.style === "solid";
  const style = {
    backgroundColor: solidStyle ? button.backgroundColor : "transparent",
    color: button.textColor,
    borderColor: button.style === "ghost" ? "transparent" : button.textColor
  };

  return (
    <Link to={link} target={isExternal || button.target === "new_tab" ? "_blank" : undefined} rel={isExternal || button.target === "new_tab" ? "noopener noreferrer" : undefined} aria-label={ariaLabel || mobileText || text} className="inline-flex min-h-12 items-center justify-center rounded-full border px-6 text-sm font-black shadow-lg transition hover:-translate-y-0.5 hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/30 active:translate-y-0" style={style}>
      {mobileText ? <span className="sm:hidden">{mobileText}</span> : null}
      <span className={mobileText ? "hidden sm:inline" : ""}>{text}</span>
    </Link>
  );
}
