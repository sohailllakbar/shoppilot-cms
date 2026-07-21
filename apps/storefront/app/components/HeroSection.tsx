"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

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
    heroSize?: "compact" | "standard" | "tall" | "screen";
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
      secondaryButtonText: string;
      secondaryButtonLink: string;
      sortOrder: number;
    }>;
  };
  deviceVisibility: string[];
};

const fallbackImage = "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1800&q=80";

const heightClasses = {
  small: "h-[270px] sm:h-[420px] lg:h-[460px]",
  medium: "h-[320px] sm:h-[500px] lg:h-[560px]",
  large: "h-[380px] sm:h-[560px] lg:h-[620px]",
  full_screen: "h-[360px] sm:h-[min(760px,calc(100svh-88px))] sm:min-h-[560px]"
};

const heroSizeClasses = {
  compact: "h-[300px] sm:h-[420px] lg:h-[460px]",
  standard: "h-[380px] sm:h-[560px] lg:h-[620px]",
  tall: "h-[460px] sm:h-[650px] lg:h-[720px]",
  screen: "h-[420px] sm:h-[min(780px,calc(100svh-88px))] sm:min-h-[560px]"
};

const headingClasses = {
  small: "text-3xl sm:text-4xl",
  medium: "text-4xl sm:text-5xl",
  large: "text-4xl sm:text-6xl lg:text-7xl",
  extra_large: "text-5xl sm:text-7xl lg:text-8xl"
};

const subtitleClasses = {
  small: "text-sm sm:text-base",
  medium: "text-base sm:text-lg",
  large: "text-lg sm:text-xl"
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
  return size ? heroSizeClasses[size] : heightClasses[hero.heroHeight];
};

const heroObjectPosition = (hero: PublicHero) => objectPosition(hero.media.imageFocalPoint ?? hero.media.imagePosition);

const heroObjectFit = (hero: PublicHero) => (hero.media.imageCropMode ?? hero.media.imageFit) === "contain" ? "object-contain" : "object-cover";

export function HeroSection({ hero }: { hero: PublicHero | null }) {
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const slides = useMemo(() => hero?.slider.slides ?? [], [hero?.slider.slides]);

  useEffect(() => {
    if (!hero || hero.heroStyle !== "slider" || !hero.slider.autoSlide || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveSlideIndex((current) => (current + 1) % slides.length);
    }, hero.slider.slideDuration);
    return () => window.clearInterval(timer);
  }, [hero, slides.length]);

  if (!hero || !hero.isEnabled) return null;

  if (hero.heroStyle === "designed_banner") {
    const desktopImage = hero.media.bannerImage || fallbackImage;
    const mobileImage = hero.media.mobileBannerImage || desktopImage;
    const isFullWidth = hero.contentWidth === "full_width" || hero.media.designedBannerDisplay === "full_bleed";
    const sectionPadding = isFullWidth ? "" : hero.design.sectionSpacing === "compact" ? "py-3" : hero.design.sectionSpacing === "spacious" ? "py-8" : "py-5";
    const wrapperClass = isFullWidth ? "w-full" : "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8";
    const imageFitClass = hero.media.designedBannerDisplay === "fit_width" ? "object-contain" : isFullWidth ? "object-cover" : heroObjectFit(hero);
    return (
      <section className={`bg-white ${isFullWidth ? "w-full overflow-hidden" : ""} ${sectionPadding}`}>
        <div className={wrapperClass}>
          <Link href={hero.buttons.primary.link || "/products"} target={hero.buttons.primary.target === "new_tab" ? "_blank" : undefined} rel={hero.buttons.primary.target === "new_tab" ? "noopener noreferrer" : undefined} aria-label={hero.buttons.ariaLabel || hero.content.title || "Shop hero promotion"} className={`block w-full overflow-hidden ${heroHeightClass(hero)} ${isFullWidth ? "" : radiusClasses[hero.design.borderRadius]}`}>
            <picture className="block h-full w-full">
              <source media="(max-width: 640px)" srcSet={mobileImage} />
              <img src={desktopImage} alt={hero.media.imageAlt || hero.content.title || "Store hero"} className={`block h-full w-full bg-slate-100 ${imageFitClass}`} style={{ objectPosition: heroObjectPosition(hero) }} decoding="async" fetchPriority="high" sizes="100vw" />
            </picture>
          </Link>
        </div>
      </section>
    );
  }

  if (hero.heroStyle === "split_layout") {
    const sideImage = hero.media.sideImage || hero.media.desktopImage || fallbackImage;
    const imageFirst = hero.media.sideImagePosition === "left";
    return (
      <section className="bg-white">
        <div className="mx-auto grid max-w-7xl gap-0 px-4 py-6 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className={`${imageFirst ? "lg:order-1" : "lg:order-2"} overflow-hidden rounded-3xl bg-slate-100`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={sideImage} alt={hero.media.imageAlt || hero.content.title} className={`h-[420px] w-full lg:h-[560px] ${heroObjectFit(hero)}`} style={{ objectPosition: heroObjectPosition(hero) }} />
          </div>
          <div className={`${imageFirst ? "lg:order-2" : "lg:order-1"} flex items-center bg-slate-950 px-5 py-10 text-white sm:px-8 lg:rounded-3xl lg:px-10`}>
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
  const desktopImage = activeSlide?.desktopImage || hero.media.desktopImage || hero.media.videoFallbackImage || fallbackImage;
  const mobileImage = activeSlide?.mobileImage || hero.media.mobileImage || desktopImage;
  const title = activeSlide?.title || hero.content.title;

  return (
    <section className="bg-slate-950">
      <div className={`${hero.contentWidth === "contained" ? "mx-auto max-w-7xl sm:px-6 lg:px-8" : ""}`}>
        <div className={`relative flex overflow-hidden ${heroHeightClass(hero)} ${positionClasses[hero.textPosition]} ${radiusClasses[hero.design.borderRadius]}`} style={{ backgroundColor: hero.design.backgroundColor }}>
          <div className="absolute inset-0">
            <picture>
              <source media="(max-width: 640px)" srcSet={mobileImage} />
              <img src={desktopImage} alt={activeSlide?.imageAlt || hero.media.imageAlt || title} className={`h-full w-full bg-slate-100 ${heroObjectFit(hero)}`} style={{ objectPosition: heroObjectPosition(hero) }} decoding="async" fetchPriority="high" sizes="100vw" />
            </picture>
          </div>
          {hero.heroStyle === "video" && hero.media.videoUrl ? <video className="absolute inset-0 h-full w-full object-cover" src={hero.media.videoUrl} autoPlay muted loop playsInline poster={hero.media.videoFallbackImage || desktopImage} /> : null}
          {hero.design.enableOverlay ? <div className="absolute inset-0" style={{ backgroundColor: hero.design.overlayColor, opacity: hero.design.overlayOpacity / 100 }} /> : null}
          {hero.design.enableGradient ? <div className="absolute inset-0" style={{ background: gradientToCss(hero) }} /> : null}
          <div className="relative w-full px-4 py-10 sm:px-8 sm:py-12 lg:px-12">
            <div className={`flex h-full ${positionClasses[hero.textPosition]}`}>
              {imageOnlySlide ? null : <HeroCopy hero={hero} slide={activeSlide} />}
            </div>
          </div>
          {hero.heroStyle === "slider" && slides.length > 1 ? (
            <>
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

function HeroCopy({ hero, slide = null }: { hero: PublicHero; slide?: PublicHero["slider"]["slides"][number] | null }) {
  const title = slide?.title || hero.content.title;
  const subtitle = slide?.subtitle || hero.content.subtitle;
  const mobileTitle = hero.mobileContent?.enabled && hero.mobileContent.title ? hero.mobileContent.title : "";
  const mobileSubtitle = hero.mobileContent?.enabled && hero.mobileContent.subtitle ? hero.mobileContent.subtitle : "";
  const eyebrow = slide?.eyebrowText || hero.content.eyebrowText;
  const badge = slide?.badgeText || hero.content.badgeText;
  const primaryText = slide?.primaryButtonText || hero.buttons.primary.text;
  const primaryLink = slide?.primaryButtonLink || hero.buttons.primary.link;
  const secondaryText = slide?.secondaryButtonText || hero.buttons.secondary.text;
  const secondaryLink = slide?.secondaryButtonLink || hero.buttons.secondary.link;
  const mobilePrimaryText = hero.mobileContent?.enabled && hero.mobileContent.primaryButtonText ? hero.mobileContent.primaryButtonText : "";
  const mobileSecondaryText = hero.mobileContent?.enabled && hero.mobileContent.secondaryButtonText ? hero.mobileContent.secondaryButtonText : "";
  const Heading = hero.content.headingTag;

  return (
    <div className={`flex max-w-3xl flex-col ${alignClasses[hero.textAlign]}`} style={{ color: hero.content.textColor }}>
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
        {hero.buttons.primary.enabled && primaryText && primaryLink ? <HeroButton button={hero.buttons.primary} text={primaryText} mobileText={mobilePrimaryText} link={primaryLink} ariaLabel={hero.buttons.ariaLabel} /> : null}
        {hero.buttons.secondary.enabled && secondaryText && secondaryLink ? <HeroButton button={hero.buttons.secondary} text={secondaryText} mobileText={mobileSecondaryText} link={secondaryLink} /> : null}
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
    <Link href={link} target={isExternal || button.target === "new_tab" ? "_blank" : undefined} rel={isExternal || button.target === "new_tab" ? "noopener noreferrer" : undefined} aria-label={ariaLabel || mobileText || text} className="inline-flex min-h-12 items-center justify-center rounded-full border px-6 text-sm font-black shadow-lg transition hover:-translate-y-0.5 hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/30 active:translate-y-0" style={style}>
      {mobileText ? <span className="sm:hidden">{mobileText}</span> : null}
      <span className={mobileText ? "hidden sm:inline" : ""}>{text}</span>
    </Link>
  );
}
