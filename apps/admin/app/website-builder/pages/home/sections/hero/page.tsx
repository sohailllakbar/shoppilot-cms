"use client";

import {
  AlertCircle,
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Check,
  Circle,
  Clock,
  Eye,
  EyeOff,
  ExternalLink,
  ImageIcon,
  LayoutTemplate,
  Monitor,
  PanelLeft,
  Palette,
  RefreshCw,
  Save,
  Smartphone,
  Sparkles,
  Tablet,
  Type,
  Video,
} from "lucide-react";
import { cropReferenceWidth, heroCropPercent } from "@shoppilot/shared";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  Reveal,
  TravellingIndicator,
  springs,
  useTravellingIndicator
} from "../../../../../components/motion";
import { AdminLayout } from "../../../../../components/AdminLayout";
import { AuthGuard } from "../../../../../components/AuthGuard";
import { ImageUploadField } from "../../../../../components/ImageUploadField";
import { ApiClientError, apiFetch, getApiErrorMessage } from "../../../../../lib/api";
import { storefrontUrl } from "../../../../../lib/storefront";
import { BuilderLoading } from "../../../../hero-kit/BuilderChrome";
import { fetchBanner, isUpgraded as isBannerUpgraded } from "./banner/api";
import { BannerBuilder } from "./banner/BannerBuilder";
import { BannerUpgradeBanner } from "./banner/UpgradeBanner";
import { fetchSlider, isUpgraded as isSliderUpgraded } from "./slider/api";
import { SliderBuilder } from "./slider/SliderBuilder";
import { SliderUpgradeBanner } from "./slider/UpgradeBanner";
import { fetchSplit, isUpgraded } from "./split/api";
import { SplitBuilder } from "./split/SplitBuilder";
import { UpgradeBanner } from "./split/UpgradeBanner";
import { LayoutSwitcherBar } from "./text-over-image/LayoutSwitcherBar";
import { TextOverImageBuilder } from "./text-over-image/TextOverImageBuilder";
import type {
  HeroButtonStyle,
  HeroSection,
  HeroSectionResponse,
  HeroSlide,
  HeroStyle,
} from "./types";
import { ask } from "../../../../../components/AskWindow";
import { discardQuestion, leaveQuestion } from "../../../../../lib/useLeaveWarning";

const heroStyleCards: Array<{
  value: HeroStyle;
  title: string;
  text: string;
  icon: typeof ImageIcon;
}> = [
  {
    value: "background_image",
    title: "Text Over Image",
    text: "Classic fashion hero with copy over a photo.",
    icon: ImageIcon,
  },
  {
    value: "split_layout",
    title: "Split Image Layout",
    text: "Text on one side and product image on the other.",
    icon: PanelLeft,
  },
  {
    value: "designed_banner",
    title: "Full Banner Image",
    text: "Use a complete Canva or Figma banner.",
    icon: ImageIcon,
  },
  {
    value: "slider",
    title: "Slider Hero",
    text: "Rotate multiple promotional slides.",
    icon: Sparkles,
  },
  {
    value: "video",
    title: "Video Hero",
    text: "Show a video background with fallback image.",
    icon: Video,
  },
];

// Shown only when the merchant hasn't uploaded a hero image yet. It's one
// image, not five: the old picker gave every style its own stock photo, so
// the cards read as five different stores, and — worse — the card you
// clicked never matched the preview it produced. The only thing that should
// differ between these cards is the layout.
const fallbackStyleImage =
  "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=800&q=80";

/**
 * Each style card renders the merchant's real hero — their photo, headline,
 * and button — arranged the way that layout would arrange it. Picking a card
 * is then a true preview of the result, not an advert for a stock photo they
 * will never see again. Falls back to placeholder copy and one shared image
 * so a brand-new hero with nothing entered still looks finished.
 */
const styleCardSample = (hero: HeroSection, style: HeroStyle) => {
  const activeSlide = hero.slides?.find((slide) => slide.isActive);
  // Mirrors the per-style image each branch of HeroPreview actually reaches
  // for — split_layout leads with sideImage, designed_banner with bannerImage,
  // and so on. Diverging here is what made a card advertise one photo and the
  // preview render another.
  const styleImage =
    style === "designed_banner"
      ? hero.bannerImage
      : style === "split_layout"
        ? hero.sideImage
        : style === "slider"
          ? activeSlide?.desktopImage || ""
          : style === "video"
            ? hero.videoFallbackImage
            : "";

  return {
    image: styleImage || hero.desktopImage || hero.bannerImage || fallbackStyleImage,
    eyebrow: hero.eyebrowText || "New Collection",
    title: hero.title || "Your headline here",
    button: hero.primaryButtonText || "Shop Now",
  };
};

/**
 * A compact, purpose-built mockup for the style picker — not a scaled-down
 * HeroPreview. HeroPreview is tuned for a large, real render at real
 * proportions; forcing it down to card size would either blow past a small
 * box or leave text illegibly tiny. This instead hand-fits each style's
 * distinguishing shape (overlay text, split panel, plain banner, dots,
 * play button) to a fixed miniature frame.
 */
function StyleCardPreview({ style, hero }: { style: HeroStyle; hero: HeroSection }) {
  const sample = styleCardSample(hero, style);

  if (style === "split_layout") {
    return (
      <div className="flex h-36 w-full overflow-hidden">
        <div className="flex w-2/5 shrink-0 flex-col justify-center bg-zinc-950 p-3">
          <p className="line-clamp-1 text-[8px] font-black uppercase tracking-[0.14em] text-emerald-400">
            {sample.eyebrow}
          </p>
          <p className="line-clamp-3 mt-1 text-xs font-black leading-tight text-white">{sample.title}</p>
          <span className="mt-2 inline-flex w-fit max-w-full truncate rounded-full bg-white px-2 py-1 text-[8px] font-black text-zinc-950">
            {sample.button}
          </span>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={sample.image} alt="" className="h-full w-3/5 object-cover" />
      </div>
    );
  }

  if (style === "designed_banner") {
    return (
      <div className="relative h-36 w-full overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={sample.image} alt="" className="h-full w-full object-cover" />
        <span className="absolute right-2 top-2 rounded-full bg-zinc-950/80 px-2 py-1 text-[8px] font-black uppercase tracking-wider text-white backdrop-blur">
          Your Design
        </span>
      </div>
    );
  }

  return (
    <div className="relative h-36 w-full overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={sample.image} alt="" className="h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/85 via-zinc-950/10 to-transparent" />
      {style === "video" ? (
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/25 backdrop-blur-sm">
            <span className="ml-0.5 h-0 w-0 border-y-[6px] border-l-[9px] border-y-transparent border-l-white" />
          </span>
        </span>
      ) : null}
      <div className="absolute inset-x-0 bottom-0 p-3">
        <p className="line-clamp-1 text-[8px] font-black uppercase tracking-[0.14em] text-emerald-300">
          {sample.eyebrow}
        </p>
        <p className="line-clamp-2 mt-1 text-xs font-black leading-tight text-white">{sample.title}</p>
        <span className="mt-2 inline-flex w-fit max-w-full truncate rounded-full bg-white px-2 py-1 text-[8px] font-black text-zinc-950">
          {sample.button}
        </span>
      </div>
      {style === "slider" ? (
        <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1">
          <span className="h-1 w-4 rounded-full bg-white" />
          <span className="h-1 w-1 rounded-full bg-white/50" />
          <span className="h-1 w-1 rounded-full bg-white/50" />
        </div>
      ) : null}
    </div>
  );
}

type EditorStep = "setup" | "content" | "media" | "design" | "publish";

const editorSteps: Array<{
  value: EditorStep;
  label: string;
  text: string;
  icon: typeof ImageIcon;
}> = [
  { value: "setup", label: "Setup", text: "Layout & status", icon: PanelLeft },
  { value: "content", label: "Content", text: "Copy & buttons", icon: Type },
  { value: "media", label: "Media", text: "Images & video", icon: ImageIcon },
  { value: "design", label: "Design", text: "Colors & effects", icon: Palette },
  { value: "publish", label: "Publish", text: "Visibility & SEO", icon: CalendarClock },
];

/**
 * Card metadata for the starter templates.
 *
 * The tags describe what each preset is *for* — "Festive", "Kidswear" — rather
 * than how it is performing. Labels like "Popular", "Updated" or "Elite" imply
 * usage data and recency that nothing here actually tracks, so they would be
 * decoration pretending to be information.
 */
const templateCategories = ["All", "Everyday & Luxury", "Seasonal & Promo", "Collections"] as const;
type TemplateCategory = (typeof templateCategories)[number];

/**
 * Each preset gets its own sample storefront — imagery, palette and wordmark.
 *
 * Rendering all six over the merchant's single hero photo made the gallery six
 * near-identical grey rectangles, which is the one thing a gallery cannot be:
 * you could not tell the presets apart, so there was nothing to choose between.
 * Sample content is the normal convention for a template picker (a theme store
 * shows each theme with its own demo store) and it is what makes the character
 * of a preset — festive, playful, restrained — legible before you apply it.
 *
 * The sample copy is the preset's own; only the imagery and palette are staged.
 */
const starterTemplateMeta: Record<
  string,
  {
    tag: string;
    purpose: string;
    category: Exclude<TemplateCategory, "All">;
    brand: string;
    image: string;
    surface: string;
    ink: string;
    accent: string;
    accentInk: string;
  }
> = {
  "Fashion Collection": {
    tag: "Everyday",
    purpose: "A refined showcase for your signature styles.",
    category: "Everyday & Luxury",
    brand: "Atelier",
    image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=600&q=70",
    surface: "#f3ece3",
    ink: "#1c1917",
    accent: "#1c1917",
    accentInk: "#f7f3ee"
  },
  "Eid Sale": {
    tag: "Festive",
    purpose: "An elegant home for your festive collection.",
    category: "Seasonal & Promo",
    brand: "Zahra",
    image: "https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=600&q=70",
    surface: "#0f2a22",
    ink: "#eefaf3",
    accent: "#d4af6a",
    accentInk: "#1a1207"
  },
  "New Arrivals": {
    tag: "New in",
    purpose: "Put your latest pieces in the spotlight.",
    category: "Collections",
    brand: "Nur",
    image: "https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&w=600&q=70",
    surface: "#f6e3e8",
    ink: "#4a1d2b",
    accent: "#9d2f4d",
    accentInk: "#fff5f7"
  },
  "Kids Collection": {
    tag: "Kidswear",
    purpose: "A playful space for their next adventure.",
    category: "Collections",
    brand: "mini&me",
    image: "https://images.unsplash.com/photo-1503944583220-79d8926ad5e2?auto=format&fit=crop&w=600&q=70",
    surface: "#dbeeff",
    ink: "#123a5c",
    accent: "#1d6fd0",
    accentInk: "#ffffff"
  },
  "Minimal Luxury": {
    tag: "Boutique",
    purpose: "Let beautiful details speak for themselves.",
    category: "Everyday & Luxury",
    brand: "Aura",
    image: "https://images.unsplash.com/photo-1487222477894-8943e31ef7b2?auto=format&fit=crop&w=600&q=70",
    surface: "#ece7e1",
    ink: "#14110f",
    accent: "#14110f",
    accentInk: "#f5f2ee"
  },
  "Seasonal Sale": {
    tag: "Promotion",
    purpose: "Make your next promotion stand out.",
    category: "Seasonal & Promo",
    brand: "Rivaa",
    image: "https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=600&q=70",
    surface: "#7a2410",
    ink: "#fdece4",
    accent: "#fdece4",
    accentInk: "#7a2410"
  }
};

type TemplateMeta = (typeof starterTemplateMeta)[string];

const starterTemplates: Array<{ name: string; values: Partial<HeroSection> }> = [
  {
    name: "Fashion Collection",
    values: {
      eyebrowText: "New Collection",
      title: "Discover Elegant Fashion for Every Occasion",
      subtitle:
        "Explore premium clothing, festive outfits, and everyday styles designed for comfort and confidence.",
      badgeText: "New Arrival",
      primaryButtonText: "Shop Now",
      primaryButtonLink: "/products",
      secondaryButtonText: "View Collections",
      secondaryButtonLink: "/collections",
      heroStyle: "background_image" as HeroStyle,
      textPosition: "center_left",
      textAlign: "left",
    },
  },
  {
    name: "Eid Sale",
    values: {
      eyebrowText: "Limited Time",
      title: "Celebrate The Season In Fresh Styles",
      subtitle:
        "Create a polished sale moment with elegant copy, clear offers, and quick shopping buttons.",
      badgeText: "Eid Sale",
      primaryButtonText: "Shop Sale",
      primaryButtonLink: "/collections/sale",
      secondaryButtonText: "New Arrivals",
      secondaryButtonLink: "/collections/new-arrivals",
      heroStyle: "background_image" as HeroStyle,
      textPosition: "center",
    },
  },
  {
    name: "New Arrivals",
    values: {
      eyebrowText: "Fresh Drops",
      title: "New Styles Just Landed",
      subtitle:
        "Show customers the newest pieces first with a clean, high-converting hero section.",
      badgeText: "New Arrivals",
      primaryButtonText: "Shop New",
      primaryButtonLink: "/collections/new-arrivals",
      secondaryButtonText: "All Products",
      secondaryButtonLink: "/products",
      overlayOpacity: 45,
      heroStyle: "background_image",
      textPosition: "center_left",
      textAlign: "left",
      textColor: "#ffffff",
    },
  },
  {
    name: "Kids Collection",
    values: {
      eyebrowText: "Kids Edit",
      title: "Comfortable Styles For Little Ones",
      subtitle:
        "Create a friendly shopping moment for kidswear, schoolwear, festive outfits, and everyday essentials.",
      badgeText: "Kids",
      primaryButtonText: "Shop Kids",
      primaryButtonLink: "/collections/kids",
      secondaryButtonText: "View Categories",
      secondaryButtonLink: "/categories",
      overlayOpacity: 35,
      heroStyle: "split_layout",
      textPosition: "center_left",
      textAlign: "left",
    },
  },
  {
    name: "Minimal Luxury",
    values: {
      eyebrowText: "Premium Edit",
      title: "Modern Wardrobe Essentials",
      subtitle:
        "A refined hero for boutique brands, neutral collections, and luxury-inspired product stories.",
      badgeText: "",
      primaryButtonText: "Explore The Edit",
      primaryButtonLink: "/collections",
      secondaryButtonText: "About The Brand",
      secondaryButtonLink: "/pages/about",
      heroStyle: "split_layout" as HeroStyle,
      textPosition: "center_left",
    },
  },
  {
    name: "Seasonal Sale",
    values: {
      eyebrowText: "Seasonal Offers",
      title: "Limited Offers On Customer Favorites",
      subtitle:
        "Use this for sale, clearance, wedding season, winter, summer, or campaign hero moments.",
      badgeText: "Sale",
      primaryButtonText: "Shop Offers",
      primaryButtonLink: "/collections/sale",
      secondaryButtonText: "New Arrivals",
      secondaryButtonLink: "/collections/new-arrivals",
      overlayOpacity: 55,
      heroStyle: "background_image",
      textPosition: "center",
      textAlign: "center",
    },
  },
];

// A fresh id per new slide, independent of the array position, so the slide
// list's React key (see the slides.map below) stays stable across reorders
// and deletes even before the slide has been saved and given a real _id —
// keying purely on index made React reuse a deleted slide's row (and any
// in-flight upload state in it) for whichever slide shifted into that index.
const createSlideId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `slide-${Date.now()}-${Math.random().toString(36).slice(2)}`;

const createEmptySlide = (): HeroSlide => ({
  clientId: createSlideId(),
  title: "",
  subtitle: "",
  eyebrowText: "",
  badgeText: "",
  desktopImage: "",
  mobileImage: "",
  imageAlt: "",
  primaryButtonText: "Shop Now",
  primaryButtonLink: "/products",
  showPrimaryButton: true,
  secondaryButtonText: "",
  secondaryButtonLink: "",
  showSecondaryButton: false,
  sortOrder: 0,
  isActive: true,
});

const fallbackHero: HeroSection = {
  _id: "",
  pageKey: "home",
  sectionKey: "hero",
  sectionName: "Homepage Hero",
  isEnabled: true,
  heroStyle: "background_image",
  heroHeight: "large",
  contentWidth: "full_width",
  textPosition: "center_left",
  textAlign: "left",
  eyebrowText: "New Collection",
  title: "Discover Elegant Fashion for Every Occasion",
  highlightedText: "",
  subtitle:
    "Everyday styles, occasion wear and new collections, all in one place.",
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
  buttonAriaLabel: "",
};

const labelFor = (value: string) => value.replaceAll("_", " ");

/**
 * What each choice means in practice, shown beside its field.
 *
 * The ratios are the real ones from the storefront's `designedBannerAspectRatios`
 * — "E-commerce Hero" is 16:7, not the 16:9 people assume — so the hint is worth
 * reading rather than being decorative.
 */
const heroSizeHints: Record<string, string> = {
  compact: "fixed height",
  standard: "fixed height",
  tall: "fixed height",
  screen: "viewport height",
  adapt: "auto-expand"
};

const imageRatioHints: Record<string, string> = {
  ecommerce_16_7: "16:7 wide",
  wide_21_9: "21:9 ultrawide",
  portrait_4_5: "4:5 tall",
  square_1_1: "1:1 square",
  natural: "matches your file"
};

// Used by the Hero Size dropdown and by the crop warning that names the
// chosen size, so the two can never call the same band different things.
const heroSizeLabels: Record<string, string> = {
  compact: "Compact",
  standard: "Standard",
  tall: "Tall",
  screen: "Full Screen",
  // Kept short so it doesn't truncate inside a narrow select — the
  // "never crops" part is carried by the field's help text instead.
  adapt: "Adapt to Image"
};

// The merchant-facing name of a layout ("Slider Hero"), not the stored enum
// prettified ("slider"). Same wording as the style cards, so what they picked
// and what the page calls it afterwards always match.
const heroStyleLabel = (value: HeroStyle) =>
  heroStyleCards.find((card) => card.value === value)?.title ?? labelFor(value);

// The status strip's third pill used to just say "Updated after save" —
// always, unconditionally, regardless of whether the hero had ever been
// saved at all. It told the merchant nothing. This reads the real
// last-save time (see form.updatedAt) and reports it in relative terms,
// e.g. "Saved 3m ago" — recomputed on a short interval by the component
// below so it keeps counting up while the page stays open, not just once
// on load.
const formatSavedRelativeTime = (updatedAt: string | undefined): string => {
  if (!updatedAt) return "Not saved yet";

  const savedAt = new Date(updatedAt).getTime();
  if (Number.isNaN(savedAt)) return "Not saved yet";

  const elapsedMs = Date.now() - savedAt;
  if (elapsedMs < 45_000) return "Saved just now";

  const minutes = Math.round(elapsedMs / 60_000);
  if (minutes < 60) return `Saved ${minutes}m ago`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return `Saved ${hours}h ago`;

  const days = Math.round(hours / 24);
  return `Saved ${days}d ago`;
};

function SavedStatusPill({
  updatedAt,
  isSaving,
  isDirty,
}: {
  updatedAt: string | undefined;
  isSaving: boolean;
  /** True when the form no longer matches what's actually saved — the one
   * thing merchants most need a save-status indicator to actually tell
   * them, and the thing a plain "last saved at" timestamp can't. */
  isDirty: boolean;
}) {
  // Forces a re-render every 30s purely so the relative-time text below
  // keeps counting up ("Saved 3m ago" -> "Saved 4m ago") while the page
  // stays open, without needing any real state change to react to.
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => tick((count) => count + 1), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  if (isSaving) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-800 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
        <Circle className="h-2 w-2 animate-pulse fill-current text-emerald-400" />
        Saving…
      </span>
    );
  }

  if (isDirty) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-amber-400">
        <Circle className="h-2 w-2 fill-current" />
        Unsaved changes
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-800 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
      <Clock className="h-3 w-3" />
      {formatSavedRelativeTime(updatedAt)}
    </span>
  );
}
const fieldClass =
  "min-h-12 w-full rounded-2xl border border-zinc-700 bg-zinc-900 px-3.5 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20";
const textareaClass =
  "w-full rounded-2xl border border-zinc-700 bg-zinc-900 px-3.5 py-3 text-sm leading-6 text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20";

const normalizeDateInput = (value: string | null) => (value ? value.slice(0, 10) : "");
const imageGuidance =
  "For sharp full-HD hero images, upload desktop at 1920 x 900 or at least 1600px wide. Mobile: 800 x 1000. Use JPG, PNG, or WebP. Keep product/model details in the safe center area.";

// WCAG 2.x relative-luminance contrast ratio (the same formula behind every
// browser accessibility inspector), computed live as a merchant picks
// colors — the same treatment already used for the announcement bar and
// banners. A hero's text usually sits over a photo, not a flat color, so
// there's no way to check the *actual* pixels short of image analysis; this
// checks against the strongest signal available for what's behind the text —
// the overlay tint for overlay-based styles, or the fixed dark copy panel
// for split layout — which is exactly what the merchant controls to fix it.
const hexColorRegex = /^#(?:[0-9a-fA-F]{3}){1,2}$/;
const heroHexToRgb = (hex: string) => {
  const normalized = hex.replace("#", "");
  const full = normalized.length === 3 ? normalized.split("").map((c) => c + c).join("") : normalized;
  const num = Number.parseInt(full, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
};
const heroRelativeLuminance = ({ r, g, b }: { r: number; g: number; b: number }) => {
  const channel = (value: number) => {
    const s = value / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
};
const heroContrastRatio = (hexA: string, hexB: string): number | null => {
  if (!hexColorRegex.test(hexA) || !hexColorRegex.test(hexB)) return null;
  const luminanceA = heroRelativeLuminance(heroHexToRgb(hexA));
  const luminanceB = heroRelativeLuminance(heroHexToRgb(hexB));
  const lighter = Math.max(luminanceA, luminanceB);
  const darker = Math.min(luminanceA, luminanceB);
  return (lighter + 0.05) / (darker + 0.05);
};
const wcagAaMinimumContrast = 4.5;
const splitLayoutPanelColor = "#020617"; // matches the storefront's fixed bg-slate-950 copy panel
// A neutral stand-in for "an unknown photo" — there's no way to check
// contrast against the actual hero image pixels without image analysis, so
// a low-opacity overlay gets blended toward this mid-gray instead of being
// treated as its full, opaque color. Without this, a nearly-transparent
// overlay (e.g. 5% black) reported "Good contrast" purely from black vs.
// white text, while the real rendered background is ~95% whatever photo is
// underneath — which could be anything.
const unknownPhotoGray = "#808080";
const blendOverlayColor = (hex: string, opacityPercent: number): string => {
  const alpha = Math.min(100, Math.max(0, opacityPercent)) / 100;
  const overlay = heroHexToRgb(hex);
  const backdrop = heroHexToRgb(unknownPhotoGray);
  const blend = (fg: number, bg: number) => Math.round(fg * alpha + bg * (1 - alpha));
  const toHex = (channel: number) => channel.toString(16).padStart(2, "0");
  return `#${toHex(blend(overlay.r, backdrop.r))}${toHex(blend(overlay.g, backdrop.g))}${toHex(blend(overlay.b, backdrop.b))}`;
};

const buttonCount = (hero: HeroSection) =>
  Number(hero.showPrimaryButton) + Number(hero.showSecondaryButton);
const imageStatus = (hero: HeroSection) => {
  if (hero.heroStyle === "designed_banner") return hero.bannerImage ? "Added" : "Missing";
  if (hero.heroStyle === "split_layout") return hero.sideImage ? "Added" : "Missing";
  if (hero.heroStyle === "video")
    return hero.videoFallbackImage || hero.desktopImage ? "Added" : "Missing";
  if (hero.heroStyle === "slider")
    return hero.slides.some((slide) => slide.desktopImage && slide.isActive) ? "Added" : "Missing";
  return hero.desktopImage ? "Added" : "Missing";
};
const scheduleStatus = (hero: HeroSection) => {
  if (hero.alwaysShow) return "Always Show";
  if (!hero.startDate || !hero.endDate) return "Scheduled";
  const now = new Date();
  if (new Date(hero.startDate) > now) return "Upcoming";
  if (new Date(hero.endDate) < now) return "Expired";
  return "Scheduled";
};

const imageQualityStatus = (hero: HeroSection) => {
  const desktopWidth = hero.desktopImageWidth;
  const mobileWidth = hero.mobileImageWidth;
  if (
    desktopWidth >= 1920 &&
    ((!hero.mobileImage && !hero.mobileBannerImage) || mobileWidth >= 900)
  )
    return "Excellent";
  if (desktopWidth >= 1600 || mobileWidth >= 760) return "Good";
  if (desktopWidth > 0 || mobileWidth > 0) return "Warning";
  return "Not Checked";
};

const withHeroDefaults = (hero?: Partial<HeroSection>): HeroSection => {
  const merged = { ...fallbackHero, ...hero };
  return {
    ...merged,
    imageCropMode: merged.imageCropMode ?? merged.imageFit ?? "cover",
    imageFocalPoint: merged.imageFocalPoint ?? merged.imagePosition ?? "center",
    heroSize: merged.heroSize ?? "standard",
    imageRatio: merged.imageRatio ?? "ecommerce_16_7",
    designedBannerDisplay: merged.designedBannerDisplay ?? "full_bleed",
    primaryButtonTarget: merged.primaryButtonTarget ?? "same_tab",
    secondaryButtonTarget: merged.secondaryButtonTarget ?? "same_tab",
    useMobileContent: merged.useMobileContent ?? false,
    mobileTitle: merged.mobileTitle ?? "",
    mobileSubtitle: merged.mobileSubtitle ?? "",
    mobilePrimaryButtonText: merged.mobilePrimaryButtonText ?? "",
    mobileSecondaryButtonText: merged.mobileSecondaryButtonText ?? "",
    // The API returns startDate/endDate as full resolved timestamps (already
    // anchored to the store's local midnight). Cutting them down to a plain
    // "YYYY-MM-DD" the moment they enter form state — not just at the
    // <input> display layer — is what stops an unrelated save (e.g. editing
    // just the title) from resending that resolved timestamp and having the
    // server re-anchor it a second time, which silently shifts the schedule
    // by a day on every save for any store timezone ahead of UTC.
    startDate: merged.startDate ? merged.startDate.slice(0, 10) : null,
    endDate: merged.endDate ? merged.endDate.slice(0, 10) : null,
    // Server-loaded slides don't carry a clientId (that's a client-only
    // concept); assign one so every slide — saved or not — has a React key
    // that's stable across reorders instead of falling back to its array
    // index. Also backfill the two per-slide button-visibility flags for
    // slides saved before those fields existed.
    slides: merged.slides.map((slide) => ({
      ...slide,
      showPrimaryButton: slide.showPrimaryButton ?? true,
      showSecondaryButton: slide.showSecondaryButton ?? false,
      clientId: slide.clientId ?? slide._id ?? createSlideId(),
    })),
    updatedAt: merged.updatedAt,
  };
};
const previewPositionClasses = {
  top_left: "items-start justify-start",
  top_center: "items-start justify-center",
  top_right: "items-start justify-end",
  center_left: "items-center justify-start",
  center: "items-center justify-center",
  center_right: "items-center justify-end",
  bottom_left: "items-end justify-start",
  bottom_center: "items-end justify-center",
  bottom_right: "items-end justify-end",
} as const;
const previewObjectPosition = (position: HeroSection["imagePosition"]) => {
  if (position === "top") return "center top";
  if (position === "bottom") return "center bottom";
  if (position === "left") return "left center";
  if (position === "right") return "right center";
  return "center center";
};

/**
 * Aspect ratios, not fixed pixel heights. A fixed height (the previous
 * `h-[500px]` cap for every desktop width) makes the preview read as squashed:
 * the canvas stretches to whatever the admin column is — often 1000px+ — while
 * the height stays put, so a hero that renders 860px tall on a real 1440px
 * screen was being previewed at barely half that proportion. Tying height to
 * width instead keeps the preview true to the storefront at any column width,
 * on any monitor, with the sidebar open or closed.
 *
 * Each ratio is width/height taken from the real storefront's own size table
 * (`heroSizeClasses` in the storefront's HeroSection.tsx) at that device's
 * representative breakpoint, rounded to a clean fraction.
 */
const previewAspectClass = (
  size: HeroSection["heroSize"],
  device: "desktop" | "tablet" | "mobile",
) => {
  // "adapt" has no bucket — the frame takes the image's own ratio, applied as
  // an inline style by previewFrameStyle so the preview crops exactly as
  // little as the storefront does (i.e. not at all).
  if (size === "adapt") return "";

  if (device === "mobile") {
    return {
      compact: "aspect-[4/3]",
      standard: "aspect-[1/1]",
      tall: "aspect-[5/6]",
      screen: "aspect-[9/10]",
    }[size];
  }

  if (device === "tablet") {
    return {
      compact: "aspect-[16/9]",
      standard: "aspect-[4/3]",
      tall: "aspect-[6/5]",
      screen: "aspect-[1/1]",
    }[size];
  }

  return {
    compact: "aspect-[5/2]",
    standard: "aspect-[15/8]",
    tall: "aspect-[5/3]",
    screen: "aspect-[3/2]",
  }[size];
};
const previewGradient = (hero: HeroSection) => {
  const direction = {
    left_to_right: "to right",
    right_to_left: "to left",
    top_to_bottom: "to bottom",
    bottom_to_top: "to top",
  }[hero.gradientDirection];

  return `linear-gradient(${direction}, ${hero.gradientStartColor}, ${hero.gradientEndColor})`;
};

export default function HeroSectionBuilderPage() {
  const [form, setForm] = useState<HeroSection>(fallbackHero);
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [editorStep, setEditorStep] = useState<EditorStep>("setup");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [hasSelectedStyle, setHasSelectedStyle] = useState(false);
  // Whether the Text Over Image builder holds edits it hasn't saved yet — so
  // switching to another layout can ask first instead of silently dropping them.
  const [builderDirty, setBuilderDirty] = useState(false);
  // Whether the store has started using the new Split editor (it has a saved
  // draft or a published copy). `null` while that is still being checked.
  const [splitUpgraded, setSplitUpgraded] = useState<boolean | null>(null);
  // The merchant pressed "Upgrade" and is in the new editor, started from their
  // current Split. Nothing is saved or published until they choose to.
  const [upgrading, setUpgrading] = useState(false);
  // The same two pieces of state for the new Full Banner editor.
  const [bannerUpgraded, setBannerUpgraded] = useState<boolean | null>(null);
  const [upgradingBanner, setUpgradingBanner] = useState(false);
  const [sliderUpgraded, setSliderUpgraded] = useState<boolean | null>(null);
  const [upgradingSlider, setUpgradingSlider] = useState(false);
  // A snapshot of form as of the last successful load/save, so the header
  // can tell a merchant "you have unsaved changes" instead of only ever
  // reporting *when* it last saved — which says nothing about whether
  // what's on screen right now still matches that save.
  const [lastSavedSnapshot, setLastSavedSnapshot] = useState("");
  const isDirty = useMemo(
    () => hasSelectedStyle && JSON.stringify(form) !== lastSavedSnapshot,
    [form, lastSavedSnapshot, hasSelectedStyle],
  );
  const [templateCategory, setTemplateCategory] = useState<TemplateCategory>("All");
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const selectedTemplateEntry = useMemo(
    () => starterTemplates.find((template) => template.name === selectedTemplate) ?? null,
    [selectedTemplate]
  );
  const visibleTemplates = useMemo(
    () =>
      templateCategory === "All"
        ? starterTemplates
        : starterTemplates.filter(
            (template) => starterTemplateMeta[template.name]?.category === templateCategory
          ),
    [templateCategory]
  );
  const cropPercent = useMemo(
    () =>
      heroCropPercent({
        heroSize: form.heroSize,
        imageWidth: form.desktopImageWidth,
        imageHeight: form.desktopImageHeight
      }),
    [form.heroSize, form.desktopImageWidth, form.desktopImageHeight]
  );
  const showContentFields = !["slider", "designed_banner"].includes(form.heroStyle);
  const showOverlayFields =
    form.heroStyle !== "designed_banner" && form.heroStyle !== "split_layout";
  const isDesignedBanner = form.heroStyle === "designed_banner";
  const isSplitLayout = form.heroStyle === "split_layout";
  const isSlider = form.heroStyle === "slider";
  const editorStepIndex = editorSteps.findIndex((step) => step.value === editorStep);
  const needsTextPosition = ["background_image", "video", "slider"].includes(form.heroStyle);
  const needsTextAlignment = ["background_image", "split_layout", "video", "slider"].includes(
    form.heroStyle,
  );
  // The strongest signal available for "what's behind the text" without
  // doing actual image analysis: the overlay tint blended by its opacity
  // over a neutral gray standing in for the unknown photo (for overlay-based
  // styles), or the storefront's fixed dark split-layout copy panel.
  const heroContrastBackground = isSplitLayout
    ? splitLayoutPanelColor
    : showOverlayFields && form.enableOverlay
      ? blendOverlayColor(form.overlayColor, form.overlayOpacity)
      : null;

  const updateField = <TField extends keyof HeroSection>(
    field: TField,
    value: HeroSection[TField],
  ) => {
    setForm((current) => {
      const next = { ...current, [field]: value };
      if (field === "imageCropMode") {
        next.imageFit = value as HeroSection["imageFit"];
      }
      if (field === "imageFit") {
        next.imageCropMode = value as HeroSection["imageCropMode"];
      }
      if (field === "imageFocalPoint") {
        next.imagePosition = value as HeroSection["imagePosition"];
      }
      if (field === "imagePosition") {
        next.imageFocalPoint = value as HeroSection["imageFocalPoint"];
      }
      if (field === "heroSize") {
        const mappedHeight = {
          compact: "medium",
          standard: "large",
          tall: "large",
          screen: "full_screen",
          adapt: "large",
        }[value as HeroSection["heroSize"]] as HeroSection["heroHeight"];
        next.heroHeight = mappedHeight;
      }
      return next;
    });
  };

  const loadHero = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await apiFetch<HeroSectionResponse>("/api/cms/pages/home/sections/hero");
      const loaded = withHeroDefaults(response.data?.hero);
      setForm(loaded);
      setLastSavedSnapshot(JSON.stringify(loaded));
      setHasSelectedStyle(Boolean(response.data?.hero?.heroStyle ?? fallbackHero.heroStyle));
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, "Unable to load hero section."));
    } finally {
      setIsLoading(false);
    }
  };

  // After the Text Over Image builder publishes, re-read the classic fields it
  // mirrors into — without the loading state, which would unmount the builder
  // (and its undo history) mid-session.
  const refreshHeroQuietly = async () => {
    try {
      const response = await apiFetch<HeroSectionResponse>("/api/cms/pages/home/sections/hero");
      const refreshed = withHeroDefaults(response.data?.hero);
      setForm(refreshed);
      setLastSavedSnapshot(JSON.stringify(refreshed));
    } catch {
      // The builder already reported success; a failed refresh only leaves the
      // classic form's baseline one step behind until the next reload.
    }
  };

  useEffect(() => {
    void loadHero();
  }, []);

  const validationMessage = useMemo(() => {
    if (!form.title && !(form.heroStyle === "designed_banner" && form.bannerImage))
      return "Main heading is required.";
    if (form.heroStyle === "designed_banner" && !form.bannerImage)
      return "Please upload a designed banner image.";
    if (form.heroStyle === "split_layout" && !form.sideImage)
      return "Please upload a side image for split layout.";
    if (form.heroStyle === "video" && !form.videoUrl) return "Please add a video URL.";
    // Full Banner Image's "Banner Click Link" is genuinely optional — the
    // whole banner doesn't have to link anywhere — and that style hides the
    // only toggle that could otherwise turn showPrimaryButton off, so
    // enforcing this here left no way to actually clear it.
    if (form.heroStyle !== "designed_banner" && form.showPrimaryButton && !form.primaryButtonText)
      return "Please enter primary button text.";
    if (form.heroStyle !== "designed_banner" && form.showPrimaryButton && !form.primaryButtonLink)
      return "Please enter a primary button link.";
    if (form.showSecondaryButton && !form.secondaryButtonText)
      return "Please enter secondary button text.";
    if (form.showSecondaryButton && !form.secondaryButtonLink)
      return "Please enter a secondary button link.";
    if (form.useMobileContent && !form.mobileTitle && !form.mobileSubtitle)
      return "Add a mobile heading or mobile subtitle, or turn off mobile-specific content.";
    if (!form.alwaysShow && (!form.startDate || !form.endDate))
      return "Please choose start and end dates.";
    if (!form.alwaysShow && form.startDate && form.endDate && form.endDate < form.startDate)
      return "End date cannot be before start date.";
    if (form.heroStyle === "slider" && !form.slides.some((slide) => slide.isActive))
      return "Please add at least one active slide.";
    if (form.heroStyle === "slider" && form.slides.some((slide) => slide.isActive && !slide.desktopImage))
      return "Every active slide needs a desktop image.";
    return "";
  }, [form]);

  const saveHero = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    setError("");

    if (isUploading) {
      setError("Please wait for the image upload to finish before saving.");
      return;
    }

    if (validationMessage) {
      setError(validationMessage);
      return;
    }

    setIsSaving(true);
    try {
      const response = await apiFetch<HeroSectionResponse>("/api/cms/pages/home/sections/hero", {
        method: "PATCH",
        body: JSON.stringify({
          ...form,
          startDate: form.alwaysShow ? null : form.startDate,
          endDate: form.alwaysShow ? null : form.endDate,
          // eslint-disable-next-line @typescript-eslint/no-unused-vars -- destructured only to drop client-side keys from the payload
          slides: form.slides.map(({ _id, clientId, ...slide }) => slide),
          // Round-trips the updatedAt this form was loaded/last-saved with,
          // so the API can reject the save (409) instead of silently
          // overwriting a more recent edit from another tab or teammate.
          expectedUpdatedAt: form.updatedAt,
        }),
      });
      const saved = withHeroDefaults(response.data?.hero);
      setForm(saved);
      setLastSavedSnapshot(JSON.stringify(saved));
      setMessage("Hero section updated successfully.");
    } catch (saveError) {
      if (saveError instanceof ApiClientError && saveError.status === 409) {
        setError("Someone else saved changes to this hero section after you loaded it. Reload the page to see the latest version, then reapply your changes.");
      } else {
        setError(getApiErrorMessage(saveError, "Unable to save hero section."));
      }
    } finally {
      setIsSaving(false);
    }
  };

  /**
   * Applying a preset overwrites the headline, subtitle and buttons, and did so
   * silently — one stray click could discard copy a merchant had written by
   * hand, with only an unsaved-changes bar hinting anything had happened.
   *
   * It asks first, but only when there is something of theirs to lose: if the
   * current headline is one a preset wrote, they are swapping between presets
   * and a prompt would just be noise.
   */
  const applyTemplate = async (values: Partial<HeroSection>, templateName: string) => {
    const currentTitle = form.title.trim();
    const isPresetCopy = starterTemplates.some((template) => template.values.title === currentTitle);
    if (
      currentTitle &&
      !isPresetCopy &&
      !(await ask({ title: `Use "${templateName}"?`, text: "It replaces your headline, subtitle and button text. Your images stay. Nothing changes in your store until you publish.", yes: "Use it" }))
    ) {
      return;
    }

    setForm((current) => ({ ...current, ...values, showSecondaryButton: true }));
    setHasSelectedStyle(true);
    setMessage(`“${templateName}” applied. Review the copy and images, then publish.`);
    setError("");
  };

  const addSlide = () => {
    setForm((current) => ({
      ...current,
      slides: [...current.slides, { ...createEmptySlide(), sortOrder: current.slides.length }],
    }));
  };

  const updateSlide = (index: number, field: keyof HeroSlide, value: string | number | boolean) => {
    setForm((current) => ({
      ...current,
      slides: current.slides.map((slide, slideIndex) =>
        slideIndex === index ? { ...slide, [field]: value } : slide,
      ),
    }));
  };

  const removeSlide = (index: number) => {
    setForm((current) => ({
      ...current,
      slides: current.slides.filter((_, slideIndex) => slideIndex !== index),
    }));
  };

  useEffect(() => {
    if (isLoading || !hasSelectedStyle || form.heroStyle !== "split_layout") return;
    let cancelled = false;
    setSplitUpgraded(null);
    fetchSplit()
      .then((state) => !cancelled && setSplitUpgraded(isUpgraded(state)))
      // If the new editor's state can't be read, the classic editor still works.
      .catch(() => !cancelled && setSplitUpgraded(false));
    return () => {
      cancelled = true;
    };
  }, [isLoading, hasSelectedStyle, form.heroStyle]);

  useEffect(() => {
    if (isLoading || !hasSelectedStyle || form.heroStyle !== "designed_banner") return;
    let cancelled = false;
    setBannerUpgraded(null);
    fetchBanner()
      .then((state) => !cancelled && setBannerUpgraded(isBannerUpgraded(state)))
      // If the new editor's state can't be read, the classic editor still works.
      .catch(() => !cancelled && setBannerUpgraded(false));
    return () => {
      cancelled = true;
    };
  }, [isLoading, hasSelectedStyle, form.heroStyle]);

  useEffect(() => {
    if (isLoading || !hasSelectedStyle || form.heroStyle !== "slider") return;
    let cancelled = false;
    setSliderUpgraded(null);
    fetchSlider()
      .then((state) => !cancelled && setSliderUpgraded(isSliderUpgraded(state)))
      .catch(() => !cancelled && setSliderUpgraded(false));
    return () => {
      cancelled = true;
    };
  }, [isLoading, hasSelectedStyle, form.heroStyle]);

  const switchLayout = async (style: HeroStyle) => {
    if (style === form.heroStyle) return;
    if (builderDirty && !(await ask({ ...leaveQuestion, title: "Switch without saving?", yes: "Switch" }))) return;
    setBuilderDirty(false);
    updateField("heroStyle", style);
    setHasSelectedStyle(true);
  };

  // Text Over Image and the new Split each have their own editor, with their own
  // draft/publish flow. They render outside the classic <form> on purpose:
  // pressing Enter in one of their fields must never submit the classic form,
  // which publishes straight away.
  const builderPage = (builder: ReactNode) => (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1800px] space-y-4 px-3 py-5 pb-24 sm:px-4 lg:px-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <a
                href="/website-builder"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Website Builder
              </a>
              <p className="font-admin-mono mt-2 text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">Home</p>
              <h1 className="font-admin-heading mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl">Hero Section Builder</h1>
            </div>
          </div>
          <LayoutSwitcherBar options={heroStyleCards} value={form.heroStyle} onChange={switchLayout} />
          {builder}
        </div>
      </AdminLayout>
    </AuthGuard>
  );

  if (!isLoading && hasSelectedStyle && form.heroStyle === "background_image") {
    return builderPage(<TextOverImageBuilder legacyHero={form} onDirtyChange={setBuilderDirty} onPublished={() => void refreshHeroQuietly()} />);
  }

  // A Split nobody has upgraded keeps its classic editor (with an invitation to
  // upgrade); once a store has a draft or a published new Split, or has chosen
  // to upgrade, it gets the new editor.
  if (!isLoading && hasSelectedStyle && form.heroStyle === "split_layout" && (upgrading || splitUpgraded !== false)) {
    return builderPage(
      splitUpgraded === null && !upgrading ? (
        <BuilderLoading />
      ) : (
        <SplitBuilder
          legacyHero={form}
          onDirtyChange={setBuilderDirty}
          onPublished={() => void refreshHeroQuietly()}
          onExit={() => {
            setUpgrading(false);
            setSplitUpgraded(false);
          }}
        />
      )
    );
  }

  if (!isLoading && hasSelectedStyle && form.heroStyle === "slider" && (upgradingSlider || sliderUpgraded !== false)) {
    return builderPage(
      sliderUpgraded === null && !upgradingSlider ? (
        <BuilderLoading />
      ) : (
        <SliderBuilder
          legacyHero={form}
          onDirtyChange={setBuilderDirty}
          onPublished={() => void refreshHeroQuietly()}
          onExit={() => {
            setUpgradingSlider(false);
            setSliderUpgraded(false);
          }}
        />
      )
    );
  }

  // Same rule for the Full Banner: a store keeps its classic banner editor until
  // it has a draft or published new banner, or chooses to upgrade.
  if (!isLoading && hasSelectedStyle && form.heroStyle === "designed_banner" && (upgradingBanner || bannerUpgraded !== false)) {
    return builderPage(
      bannerUpgraded === null && !upgradingBanner ? (
        <BuilderLoading />
      ) : (
        <BannerBuilder
          legacyHero={form}
          onDirtyChange={setBuilderDirty}
          onPublished={() => void refreshHeroQuietly()}
          onExit={() => {
            setUpgradingBanner(false);
            setBannerUpgraded(false);
          }}
        />
      )
    );
  }

  return (
    <AuthGuard>
      <AdminLayout>
        <form
          onSubmit={saveHero}
          className="mx-auto w-full max-w-[1800px] space-y-5 px-3 py-5 pb-40 sm:px-4 lg:px-5"
        >
          {hasSelectedStyle && form.heroStyle === "split_layout" && splitUpgraded === false ? <UpgradeBanner onUpgrade={() => setUpgrading(true)} /> : null}
          {hasSelectedStyle && form.heroStyle === "video" ? (
            <section aria-label="Video backgrounds in the new editor" className="rounded-3xl border border-emerald-500/30 bg-emerald-500/5 p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 max-w-3xl">
                  <p className="text-sm font-semibold text-white">Put a video behind your words in the new editor</p>
                  <p className="mt-1.5 text-xs leading-5 text-zinc-300">
                    The new Text Over Image editor now supports a silent looping video background, with your photo shown first, a pause button, a phone data-saver option, and every font, style, badge and countdown it offers. Open it, then find “Background video” under Background.
                  </p>
                  <p className="mt-1.5 text-xs leading-5 text-zinc-500">Switching here only changes the editor you are looking at; your website keeps its current hero until you publish.</p>
                </div>
                <button
                  type="button"
                  onClick={() => switchLayout("background_image")}
                  className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 text-sm font-bold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  Open Text Over Image
                </button>
              </div>
            </section>
          ) : null}
          {hasSelectedStyle && form.heroStyle === "slider" && sliderUpgraded === false ? <SliderUpgradeBanner onUpgrade={() => setUpgradingSlider(true)} /> : null}
          {hasSelectedStyle && form.heroStyle === "designed_banner" && bannerUpgraded === false ? <BannerUpgradeBanner onUpgrade={() => setUpgradingBanner(true)} /> : null}
          <section className="relative overflow-hidden rounded-3xl border border-zinc-800 bg-gradient-to-br from-zinc-950 via-zinc-900 to-emerald-950/50 shadow-2xl">
            {/* A signature top hairline instead of the generic blurred
                corner glow every dark SaaS panel reaches for — quieter,
                and it reads as considered rather than borrowed. */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/70 to-transparent" />
            <div className="relative flex flex-col gap-6 p-5 sm:p-6 lg:p-7 xl:flex-row xl:items-end xl:justify-between">
              <div className="min-w-0">
                <a
                  href="/website-builder"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Website Builder
                </a>
                <p className="font-admin-mono mt-3 text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">
                  Home
                </p>
                <h1 className="font-admin-heading mt-2 text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                  Hero Section Builder
                </h1>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">
                  Shape the first impression of your storefront with focused content, campaign
                  media, and responsive controls.
                </p>
              </div>
              {/*
                Four actions, three different jobs — they shouldn't all look
                the same weight. Reload quietly discards unsaved edits, so
                it's demoted to an icon-only ghost button (with a confirm
                below when there's actually something to lose) instead of
                sitting in the same visual tier as harmless navigation.
                Publish is the one thing this page exists to let you do, so
                it's the only button that looks like a decision.
              */}
              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={storefrontUrl()}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  View Storefront <ExternalLink className="h-4 w-4" />
                </a>
                <button
                  type="button"
                  title="Reload from the last save"
                  aria-label="Reload from the last save"
                  onClick={async () => {
                    if (isDirty && !(await ask(discardQuestion))) {
                      return;
                    }
                    void loadHero();
                  }}
                  className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-zinc-800 text-zinc-500 transition hover:border-zinc-600 hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
                <button
                  disabled={isSaving || isUploading || isLoading}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-6 text-sm font-bold text-zinc-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 hover:shadow-emerald-400/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400 disabled:shadow-none"
                >
                  <Save className="h-4 w-4" />
                  {isUploading ? "Uploading…" : isSaving ? "Saving…" : "Publish Hero"}
                </button>
              </div>
            </div>
            {hasSelectedStyle ? (
              <div className="flex flex-wrap gap-2 border-t border-zinc-800 bg-zinc-900/60 px-5 py-3 sm:px-6">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-wider ${form.isEnabled ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400" : "border-zinc-700 bg-zinc-800 text-zinc-400"}`}
                >
                  {form.isEnabled ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                  {form.isEnabled ? "Visible" : "Hidden"}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-800 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-300">
                  {(() => {
                    const StyleIcon =
                      heroStyleCards.find((card) => card.value === form.heroStyle)?.icon ?? ImageIcon;
                    return <StyleIcon className="h-3 w-3" />;
                  })()}
                  {heroStyleLabel(form.heroStyle)}
                </span>
                <SavedStatusPill updatedAt={form.updatedAt} isSaving={isSaving} isDirty={isDirty} />
              </div>
            ) : null}
          </section>

          {message ? (
            <div className="border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-400">
              {message}
            </div>
          ) : null}
          {error ? (
            <div className="border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-400">
              {error}
            </div>
          ) : null}
          {isLoading ? (
            <div className="border border-zinc-800 bg-zinc-950 px-4 py-12 text-center text-sm font-semibold text-zinc-400">
              Loading hero builder...
            </div>
          ) : null}

          {!isLoading ? (
            <>
              {/*
                One canvas, read top to bottom: choose a layout, watch it
                render, then check it per device. The five layouts stay on
                screen as thumbnails rather than hiding behind a "Change
                Style" button that swapped the preview away — switching
                layouts is the most common thing a merchant does here, and it
                should show its result instantly, in place, not cost them the
                view they were judging.
              */}
              <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
                <div className="border-b border-zinc-800 bg-zinc-900 p-6 text-center sm:p-8">
                  <p className="font-admin-mono text-2xs font-semibold uppercase tracking-[0.16em] text-emerald-400">
                    Responsive Canvas
                  </p>
                  <h2 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                    Live Preview
                  </h2>
                  <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-zinc-400 sm:text-base">
                    Choose a layout below and watch your hero build itself in real time.
                  </p>
                </div>

                <div className="border-b border-zinc-800 bg-zinc-900/40 p-5 sm:p-6">
                  {/*
                    Labelled as an explicit step with a visible instruction:
                    a merchant landing here cold should be able to tell what
                    these five tiles are for without clicking one to find out.
                  */}
                  <div className="mb-5 text-center">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-admin-mono text-2xs font-semibold uppercase tracking-[0.14em] text-emerald-300">
                      <Sparkles className="h-3 w-3" /> Step 1 — Layout Style
                    </span>
                    <h3 className="font-admin-heading mt-3 text-xl font-semibold text-white sm:text-2xl">
                      Choose your hero layout
                    </h3>
                    <p className="mx-auto mt-1.5 max-w-lg text-sm leading-6 text-zinc-400">
                      Click any layout to switch — the preview updates instantly. Currently using{" "}
                      <span className="font-semibold text-emerald-300">{heroStyleLabel(form.heroStyle)}</span>.
                    </p>
                  </div>
                  <div
                    role="radiogroup"
                    aria-label="Hero layout style"
                    className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5"
                  >
                    {heroStyleCards.map((card) => {
                      const selected = form.heroStyle === card.value;
                      return (
                        <button
                          type="button"
                          key={card.value}
                          role="radio"
                          aria-checked={selected}
                          onClick={() => {
                            updateField("heroStyle", card.value);
                            setHasSelectedStyle(true);
                          }}
                          className={`group relative overflow-hidden rounded-2xl border-2 text-left transition hover:-translate-y-1 hover:shadow-xl hover:shadow-emerald-950/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${selected ? "border-emerald-500 bg-emerald-500/5 shadow-lg shadow-emerald-950/30" : "border-zinc-800 bg-zinc-900 hover:border-emerald-500/60"}`}
                        >
                          <StyleCardPreview style={card.value} hero={form} />
                          {selected ? (
                            <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-950 shadow">
                              <Check className="h-3 w-3" /> Selected
                            </span>
                          ) : (
                            <span className="absolute inset-0 flex items-center justify-center bg-zinc-950/70 opacity-0 transition group-hover:opacity-100">
                              <span className="rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-zinc-950">
                                Use this layout
                              </span>
                            </span>
                          )}
                          <div className="p-3">
                            <p
                              className={`text-sm font-semibold ${selected ? "text-emerald-300" : "text-white"}`}
                            >
                              {card.title}
                            </p>
                            <p className="mt-0.5 text-xs leading-5 text-zinc-500">{card.text}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-zinc-950 p-5 sm:p-6">
                  <HeroPreview hero={form} device={previewDevice} />
                </div>

                <div className="flex justify-center border-t border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
                  <div
                    role="group"
                    aria-label="Preview device"
                    className="inline-flex gap-1 rounded-xl border border-zinc-800 bg-zinc-950 p-1"
                  >
                    <DeviceTab
                      icon={Monitor}
                      label="Desktop"
                      active={previewDevice === "desktop"}
                      onClick={() => setPreviewDevice("desktop")}
                    />
                    <DeviceTab
                      icon={Tablet}
                      label="Tablet"
                      active={previewDevice === "tablet"}
                      onClick={() => setPreviewDevice("tablet")}
                    />
                    <DeviceTab
                      icon={Smartphone}
                      label="Mobile"
                      active={previewDevice === "mobile"}
                      onClick={() => setPreviewDevice("mobile")}
                    />
                  </div>
                </div>
              </section>

              <nav
                aria-label="Hero builder steps"
                className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl"
              >
                <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-4">
                  <p className="font-admin-mono text-2xs font-semibold uppercase tracking-[0.16em] text-emerald-400">
                    Build Workflow
                  </p>
                  <h2 className="font-admin-heading mt-1 text-lg font-semibold text-white">
                    Edit one part at a time
                  </h2>
                  <p className="mt-1 text-sm text-zinc-500">
                    Your changes remain in place as you move between steps.
                  </p>
                </div>
                <div className="flex gap-2 overflow-x-auto p-3 lg:grid lg:grid-cols-5 lg:gap-3 lg:p-4">
                  {editorSteps.map((step, index) => {
                    const Icon = step.icon;
                    const active = editorStep === step.value;
                    const disabled = !hasSelectedStyle && step.value !== "setup";
                    return (
                      <button
                        key={step.value}
                        type="button"
                        aria-current={active ? "step" : undefined}
                        disabled={disabled}
                        onClick={() => setEditorStep(step.value)}
                        className={`group flex min-w-[165px] items-center gap-3 rounded-2xl border px-3 py-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 lg:min-w-0 ${active ? "border-emerald-500 bg-emerald-500/10 shadow-lg shadow-emerald-950/20" : "border-zinc-800 bg-zinc-900 hover:border-zinc-600"} disabled:cursor-not-allowed disabled:opacity-35`}
                      >
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border text-xs font-semibold ${active ? "border-emerald-500 bg-emerald-500 text-zinc-950" : "border-zinc-700 bg-zinc-950 text-zinc-500"}`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="min-w-0">
                          <span
                            className={`block text-sm font-semibold ${active ? "text-white" : "text-zinc-300"}`}
                          >
                            {index + 1}. {step.label}
                          </span>
                          <span className="mt-0.5 block truncate text-[11px] text-zinc-500">
                            {step.text}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </nav>

              {/*
                Live Preview now lives full-width above (see the section
                before this nav), not squeezed beside the form in a
                520-640px side column — so the form no longer shares the row
                with anything and can just be one column, capped for
                readability rather than fighting a neighbor for space.
              */}
              <div className="grid min-w-0 gap-6">
                {/*
                  @container: every multi-column grid inside this form panel
                  (below) is keyed to `@sm:`/`@lg:`/`@3xl:` — this column's
                  own rendered width — instead of the viewport's. With the
                  preview no longer squeezing this column, viewport
                  breakpoints would mostly work again here, but container
                  queries stay correct even if a side panel ever returns.
                */}
                <div className="@container mx-auto w-full max-w-5xl space-y-6">
                  {editorStep === "setup" && hasSelectedStyle ? (
                    <Panel
                      title="Hero Status"
                      text="Control whether the hero is visible on the storefront."
                    >
                      <div className="grid gap-4 @sm:grid-cols-[240px_minmax(0,1fr)]">
                        <Toggle
                          label="Show Hero Section"
                          help="Turn this on to show the hero section on your website."
                          checked={form.isEnabled}
                          onChange={(value) => updateField("isEnabled", value)}
                        />
                        <Input
                          label="Section Name"
                          help="This name is only for admin use."
                          value={form.sectionName}
                          onChange={(value) => updateField("sectionName", value)}
                        />
                      </div>
                    </Panel>
                  ) : null}

                  {editorStep === "setup" && hasSelectedStyle ? (
                    <Panel
                      title="Layout Options"
                      icon={LayoutTemplate}
                      badge="Active Block"
                      text={`Fine-tune the ${heroStyleLabel(form.heroStyle)} layout. Want a different layout entirely? Pick one from Layout Style on the preview above.`}
                    >
                      {/*
                        Two groups, not one undifferentiated row of five
                        dropdowns: how big the hero is, then where the words go.
                        Four columns truncated the labels and wrapped the help
                        into ragged blocks, so it drops to two — the panel reads
                        as a designed surface instead of a settings dump.
                      */}
                      <GroupHeading label="Size &amp; Framing" code="SYS_FRM_01" />
                      <div className="mt-4 grid items-start gap-x-5 gap-y-5 @xl:grid-cols-2">
                          {/* Full Banner Image renders at its own aspect
                              ratio (from "Hero Image Ratio" below) so the
                              banner is never cropped by an arbitrary
                              viewport-height bucket — Hero Size has no effect
                              for that style, so it's hidden here rather than
                              left visible and silently doing nothing. */}
                          {isDesignedBanner ? (
                            <div className="rounded-2xl border border-dashed border-zinc-700 bg-zinc-900/60 p-3.5 text-xs leading-5 text-zinc-500">
                              <span className="block text-sm font-medium text-zinc-300">Hero Size</span>
                              Full Banner Image sizes itself from "Hero Image Ratio" instead, so it never crops your banner — Hero Size doesn't apply to this layout.
                            </div>
                          ) : (
                            <Select
                              label="Hero Size"
                              hint={heroSizeHints[form.heroSize]}
                              help="How tall the hero band is. Adapt to Image is the only one that never crops."
                              value={form.heroSize}
                              options={["compact", "standard", "tall", "screen", "adapt"]}
                              labels={heroSizeLabels}
                              onChange={(value) =>
                                updateField("heroSize", value as HeroSection["heroSize"])
                              }
                            />
                          )}
                          {/*
                            A merchant on a 1440px laptop cannot see what their
                            hero does to a 1920px monitor, so the trim is
                            reported as a number with a one-click way out
                            instead of leaving them to discover it from a
                            customer. Only speaks up when the loss is worth
                            acting on.
                          */}
                          <AnimatePresence>
                          {cropPercent !== null && cropPercent >= 20 ? (
                            <Reveal className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3.5 @xl:col-span-2">
                              <p className="flex items-start gap-2 text-sm font-semibold text-amber-200">
                                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                                About {cropPercent}% of your image is cut off on a large screen
                              </p>
                              <p className="mt-1.5 text-xs leading-5 text-amber-100/70">
                                {heroSizeLabels[form.heroSize] ?? labelFor(form.heroSize)} uses a set
                                height, so on a{" "}
                                {cropReferenceWidth}px monitor the top and bottom of your photo are trimmed
                                to fill the width. Switch to Adapt to Image to show all of it, or set the
                                focal point below so the part that matters stays in frame.
                              </p>
                              <button
                                type="button"
                                onClick={() => updateField("heroSize", "adapt")}
                                className="mt-2.5 inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-amber-500 px-3 text-xs font-bold text-zinc-950 transition hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                              >
                                Use Adapt to Image
                              </button>
                            </Reveal>
                          ) : null}
                          </AnimatePresence>
                          <Select
                            label="Hero Image Ratio"
                            hint={imageRatioHints[form.imageRatio]}
                            help="The shape your banner is cropped to. Natural Image keeps your file's own proportions."
                            value={form.imageRatio}
                            options={[
                              "ecommerce_16_7",
                              "wide_21_9",
                              "portrait_4_5",
                              "square_1_1",
                              "natural",
                            ]}
                            labels={{
                              ecommerce_16_7: "E-commerce Hero (16:7)",
                              wide_21_9: "Wide Campaign (21:9)",
                              portrait_4_5: "Portrait (4:5)",
                              square_1_1: "Square (1:1)",
                              natural: "Natural Image",
                            }}
                            onChange={(value) =>
                              updateField("imageRatio", value as HeroSection["imageRatio"])
                            }
                          />
                          <Field
                            label="Content Width"
                            help="Full Width runs edge to edge. Contained keeps the hero inside the page margins."
                          >
                            <ContentWidthPicker
                              value={form.contentWidth}
                              onChange={(value) => updateField("contentWidth", value)}
                            />
                          </Field>
                      </div>

                      {needsTextPosition || needsTextAlignment ? (
                        <div className="mt-6 border-t border-zinc-800 pt-6">
                          <GroupHeading label="Text Placement" code="SYS_POS_02" />
                          <div className="mt-4 flex flex-wrap items-start gap-x-10 gap-y-5">
                            {needsTextPosition ? (
                              <Field
                                label="Text Position"
                                help="Where your headline sits on the image. Keep it clear of the main subject."
                              >
                                <PositionGrid
                                  value={form.textPosition}
                                  onChange={(value) => updateField("textPosition", value)}
                                />
                              </Field>
                            ) : null}
                            {needsTextAlignment ? (
                              <Field
                                label="Text Alignment"
                                help="How the lines of text line up within that position."
                              >
                                <AlignmentPicker
                                  value={form.textAlign}
                                  onChange={(value) => updateField("textAlign", value)}
                                />
                              </Field>
                            ) : null}
                          </div>
                        </div>
                      ) : null}
                    </Panel>
                  ) : null}

                  {editorStep === "setup" && hasSelectedStyle && !isDesignedBanner ? (
                    <Panel
                      title="Start with a Template"
                      text="Choose a professional fashion-store starting point, then replace images and copy."
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <GroupHeading label="Presets" code={`${visibleTemplates.length} OF ${starterTemplates.length}`} />
                      </div>
                      {/* Six presets don't need search, but they do sort into
                          three jobs — everyday, seasonal, and collection-led. */}
                      <div role="tablist" aria-label="Preset category" className="-mt-1 flex flex-wrap gap-2">
                        {templateCategories.map((category) => {
                          const active = templateCategory === category;
                          const count =
                            category === "All"
                              ? starterTemplates.length
                              : starterTemplates.filter(
                                  (t) => starterTemplateMeta[t.name]?.category === category
                                ).length;
                          return (
                            <button
                              key={category}
                              type="button"
                              role="tab"
                              aria-selected={active}
                              onClick={() => setTemplateCategory(category)}
                              className={`inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${active ? "border-emerald-500 bg-emerald-500/10 text-emerald-300" : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"}`}
                            >
                              {category}
                              <span className={active ? "text-emerald-400/70" : "text-zinc-600"}>{count}</span>
                            </button>
                          );
                        })}
                      </div>
                      {/*
                        The preview carries the card; everything else is a
                        caption under it.

                        The previous version gave each card a thumbnail, a name,
                        a tag, an icon chip, a purpose line and a dense mono
                        block of settings — six things competing at the same
                        weight, in a card too small to hold them. The layout is
                        what actually differs between presets, so the render is
                        now large enough to read at a glance and the supporting
                        text is one quiet line.
                      */}
                      <div className="grid gap-4 @lg:grid-cols-2 @4xl:grid-cols-3">
                        {visibleTemplates.map((template) => {
                          const meta = starterTemplateMeta[template.name];
                          const isActivePreset = form.title.trim() === template.values.title;
                          const isSelected = selectedTemplate === template.name;
                          return (
                            <button
                              type="button"
                              key={template.name}
                              aria-pressed={isSelected}
                              onClick={() => setSelectedTemplate(isSelected ? null : template.name)}
                              className={`group flex flex-col overflow-hidden rounded-2xl border text-left transition hover:-translate-y-1 hover:shadow-xl hover:shadow-emerald-950/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${isSelected ? "border-emerald-500 shadow-lg shadow-emerald-950/40" : "border-zinc-800 bg-zinc-900 hover:border-emerald-500/60"}`}
                            >
                              <span className="relative block">
                                {meta ? <TemplatePreview values={template.values} meta={meta} /> : null}
                                {isSelected ? (
                                  <span className="absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-zinc-950 shadow">
                                    <Check className="h-3.5 w-3.5" />
                                  </span>
                                ) : null}
                              </span>
                              <span className="flex items-baseline justify-between gap-2 px-3.5 pt-3">
                                <span
                                  className={`text-sm font-semibold ${isSelected ? "text-emerald-300" : "text-white"}`}
                                >
                                  {template.name}
                                </span>
                                {isActivePreset ? (
                                  <span className="text-2xs font-semibold uppercase tracking-wide text-emerald-400">
                                    In use
                                  </span>
                                ) : meta ? (
                                  <span className="text-2xs text-zinc-500">{meta.tag}</span>
                                ) : null}
                              </span>
                              {meta ? (
                                <span className="px-3.5 pb-3.5 pt-1 text-xs leading-5 text-zinc-500">
                                  {meta.purpose}
                                </span>
                              ) : null}
                            </button>
                          );
                        })}
                      </div>
                      {/*
                        Choosing and applying are two steps on purpose. A single
                        click used to overwrite the headline, subtitle and
                        buttons immediately, so browsing the gallery meant
                        risking your copy on every card you were curious about.
                        Selecting is now free; only this bar commits.
                      */}
                      <AnimatePresence>
                        {selectedTemplateEntry ? (
                          <Reveal className="flex flex-col gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/5 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                            <span className="flex items-start gap-2.5">
                              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-zinc-950">
                                <Check className="h-3.5 w-3.5" />
                              </span>
                              <span>
                                <span className="block text-sm font-semibold text-emerald-200">
                                  {selectedTemplateEntry.name} selected
                                </span>
                                <span className="mt-0.5 block text-xs leading-5 text-zinc-400">
                                  Applies its copy, buttons and layout. Your images stay as they are.
                                </span>
                              </span>
                            </span>
                            <span className="flex shrink-0 gap-2">
                              <button
                                type="button"
                                onClick={() => setSelectedTemplate(null)}
                                className="min-h-10 rounded-xl border border-zinc-700 px-4 text-xs font-semibold text-zinc-300 transition hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  applyTemplate(
                                    selectedTemplateEntry.values,
                                    selectedTemplateEntry.name
                                  );
                                  setSelectedTemplate(null);
                                }}
                                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-emerald-500 px-4 text-xs font-bold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                              >
                                Use template <ArrowRight className="h-3.5 w-3.5" />
                              </button>
                            </span>
                          </Reveal>
                        ) : null}
                      </AnimatePresence>
                    </Panel>
                  ) : null}

                  {editorStep === "content" && hasSelectedStyle && showContentFields ? (
                    <Panel
                      title="Hero Content"
                      text="Keep the message short, visual, and easy to understand."
                    >
                      <div className="grid gap-3 @sm:grid-cols-2">
                        <Input
                          label="Small Label / Eyebrow Text"
                          value={form.eyebrowText}
                          onChange={(value) => updateField("eyebrowText", value)}
                          placeholder="New Collection"
                        />
                        <Input
                          label="Content Badge"
                          value={form.badgeText}
                          onChange={(value) => updateField("badgeText", value)}
                          placeholder="New Arrival, Sale, Kids Collection"
                        />
                      </div>
                      <Textarea
                        label="Main Heading"
                        value={form.title}
                        onChange={(value) => updateField("title", value)}
                        maxLength={90}
                        help={`${form.title.length} / 90 characters. Ideal: 30 to 70.`}
                      />
                      <div className="grid gap-3 @sm:grid-cols-2">
                        <Input
                          label="Highlighted Heading Text"
                          value={form.highlightedText}
                          onChange={(value) => updateField("highlightedText", value)}
                        />
                        <Select
                          label="Heading Size"
                          value={form.headingSize}
                          options={["small", "medium", "large", "extra_large"]}
                          onChange={(value) =>
                            updateField("headingSize", value as HeroSection["headingSize"])
                          }
                        />
                      </div>
                      <Textarea
                        label="Subtitle / Description"
                        value={form.subtitle}
                        onChange={(value) => updateField("subtitle", value)}
                        maxLength={180}
                        help={`${form.subtitle.length} / 180 characters. Ideal: 80 to 160.`}
                      />
                      <div className="grid gap-3 @3xl:grid-cols-4">
                        <ColorInput
                          label="Text Color"
                          value={form.textColor}
                          onChange={(value) => updateField("textColor", value)}
                        />
                        <Select
                          label="Subtitle Size"
                          value={form.subtitleSize}
                          options={["small", "medium", "large"]}
                          onChange={(value) =>
                            updateField("subtitleSize", value as HeroSection["subtitleSize"])
                          }
                        />
                        <ColorInput
                          label="Badge Color"
                          value={form.badgeColor}
                          onChange={(value) => updateField("badgeColor", value)}
                        />
                        <ColorInput
                          label="Badge Text Color"
                          value={form.badgeTextColor}
                          onChange={(value) => updateField("badgeTextColor", value)}
                        />
                      </div>
                    </Panel>
                  ) : null}

                  {editorStep === "content" && hasSelectedStyle && showContentFields ? (
                    <Panel
                      title="Mobile Content"
                      text="Optional. Use shorter copy for small screens when the desktop heading feels too long."
                    >
                      <Toggle
                        label="Use different content on mobile"
                        checked={form.useMobileContent}
                        onChange={(value) => updateField("useMobileContent", value)}
                        help="When enabled, the storefront uses these shorter labels on phones."
                      />
                      {form.useMobileContent ? (
                        <div className="grid gap-3 @sm:grid-cols-2">
                          <Textarea
                            label="Mobile Heading"
                            value={form.mobileTitle}
                            onChange={(value) => updateField("mobileTitle", value)}
                            maxLength={70}
                            help={`${form.mobileTitle.length} / 70 characters.`}
                          />
                          <Textarea
                            label="Mobile Subtitle"
                            value={form.mobileSubtitle}
                            onChange={(value) => updateField("mobileSubtitle", value)}
                            maxLength={120}
                            help={`${form.mobileSubtitle.length} / 120 characters.`}
                          />
                          <Input
                            label="Mobile Primary Button Text"
                            value={form.mobilePrimaryButtonText}
                            onChange={(value) => updateField("mobilePrimaryButtonText", value)}
                            placeholder={form.primaryButtonText}
                          />
                          <Input
                            label="Mobile Secondary Button Text"
                            value={form.mobileSecondaryButtonText}
                            onChange={(value) => updateField("mobileSecondaryButtonText", value)}
                            placeholder={form.secondaryButtonText}
                          />
                        </div>
                      ) : null}
                    </Panel>
                  ) : null}

                  {editorStep === "media" && hasSelectedStyle ? (
                    <Panel
                      title="Hero Media"
                      text="Upload desktop and mobile images so the hero looks polished on every screen."
                    >
                      <div className="border border-sky-500/30 bg-sky-500/10 px-4 py-3 text-sm leading-6 text-sky-300">
                        <p className="font-semibold text-sky-200">Professional image rule</p>
                        <p className="mt-1">
                          Use a crisp desktop image around 1920 x 900 and a separate mobile image
                          around 800 x 1000. Small or low-quality images can look blurry when
                          stretched across a full hero.
                        </p>
                      </div>
                      <div className="grid gap-4 @lg:grid-cols-2">
                        {!isDesignedBanner && !isSplitLayout ? (
                          <ImageUploadField
                            label="Desktop Background Image"
                            value={form.desktopImage}
                            onChange={(value) => updateField("desktopImage", value)}
                            onUploadingChange={setIsUploading}
                            helperText={imageGuidance}
                          />
                        ) : null}
                        {!isDesignedBanner && !isSplitLayout ? (
                          <ImageUploadField
                            label="Mobile Background Image"
                            value={form.mobileImage}
                            onChange={(value) => updateField("mobileImage", value)}
                            onUploadingChange={setIsUploading}
                            helperText={imageGuidance}
                          />
                        ) : null}
                        {isSplitLayout ? (
                          <ImageUploadField
                            label="Side Image"
                            value={form.sideImage}
                            onChange={(value) => updateField("sideImage", value)}
                            onUploadingChange={setIsUploading}
                            helperText={imageGuidance}
                          />
                        ) : null}
                        {isDesignedBanner ? (
                          <ImageUploadField
                            label="Desktop Designed Banner Image"
                            value={form.bannerImage}
                            onChange={(value) => updateField("bannerImage", value)}
                            onUploadingChange={setIsUploading}
                            helperText="Upload the complete desktop banner. Recommended: 1920 x 620 or 1920 x 700. The banner can already include text and buttons."
                          />
                        ) : null}
                        {isDesignedBanner ? (
                          <ImageUploadField
                            label="Mobile Designed Banner Image"
                            value={form.mobileBannerImage}
                            onChange={(value) => updateField("mobileBannerImage", value)}
                            onUploadingChange={setIsUploading}
                            helperText="Upload the complete mobile banner. Recommended: 800 x 1000. Keep important text and model centered."
                          />
                        ) : null}
                        {form.heroStyle === "video" ? (
                          <ImageUploadField
                            label="Video Fallback Image"
                            value={form.videoFallbackImage}
                            onChange={(value) => updateField("videoFallbackImage", value)}
                            onUploadingChange={setIsUploading}
                            helperText="Shown if the video cannot load."
                          />
                        ) : null}
                      </div>
                      <div className="grid gap-3 @lg:grid-cols-2">
                        {!isDesignedBanner && !isSplitLayout ? (
                          <ImageQualityCheck
                            label="Desktop background"
                            src={form.desktopImage}
                            minWidth={1600}
                            minHeight={720}
                            recommended="Best: 1920 x 900 or larger."
                            onDimensions={(width, height) =>
                              setForm((current) =>
                                current.desktopImageWidth === width &&
                                current.desktopImageHeight === height
                                  ? current
                                  : {
                                      ...current,
                                      desktopImageWidth: width,
                                      desktopImageHeight: height,
                                    },
                              )
                            }
                          />
                        ) : null}
                        {!isDesignedBanner && !isSplitLayout ? (
                          <ImageQualityCheck
                            label="Mobile background"
                            src={form.mobileImage}
                            minWidth={760}
                            minHeight={950}
                            recommended="Best: 800 x 1000 portrait."
                            onDimensions={(width, height) =>
                              setForm((current) =>
                                current.mobileImageWidth === width &&
                                current.mobileImageHeight === height
                                  ? current
                                  : {
                                      ...current,
                                      mobileImageWidth: width,
                                      mobileImageHeight: height,
                                    },
                              )
                            }
                          />
                        ) : null}
                        {isSplitLayout ? (
                          <ImageQualityCheck
                            label="Split side image"
                            src={form.sideImage}
                            minWidth={900}
                            minHeight={1100}
                            recommended="Best: portrait image around 1200 x 1500."
                          />
                        ) : null}
                        {isDesignedBanner ? (
                          <ImageQualityCheck
                            label="Desktop banner"
                            src={form.bannerImage}
                            minWidth={1600}
                            minHeight={560}
                            recommended="Best: 1920 x 620 or 1920 x 700."
                            onDimensions={(width, height) =>
                              setForm((current) =>
                                current.desktopImageWidth === width &&
                                current.desktopImageHeight === height
                                  ? current
                                  : {
                                      ...current,
                                      desktopImageWidth: width,
                                      desktopImageHeight: height,
                                    },
                              )
                            }
                          />
                        ) : null}
                        {isDesignedBanner ? (
                          <ImageQualityCheck
                            label="Mobile banner"
                            src={form.mobileBannerImage}
                            minWidth={760}
                            minHeight={950}
                            recommended="Best: 800 x 1000 portrait banner."
                            onDimensions={(width, height) =>
                              setForm((current) =>
                                current.mobileImageWidth === width &&
                                current.mobileImageHeight === height
                                  ? current
                                  : {
                                      ...current,
                                      mobileImageWidth: width,
                                      mobileImageHeight: height,
                                    },
                              )
                            }
                          />
                        ) : null}
                        {form.heroStyle === "video" ? (
                          <ImageQualityCheck
                            label="Video fallback"
                            src={form.videoFallbackImage}
                            minWidth={1600}
                            minHeight={720}
                            recommended="Best: 1920 x 900 or larger."
                          />
                        ) : null}
                      </div>
                      <div className="mt-4 grid gap-3 @3xl:grid-cols-4">
                        <Input
                          label="Image Alt Text"
                          value={form.imageAlt}
                          onChange={(value) => updateField("imageAlt", value)}
                          placeholder="Model wearing new festive collection"
                        />
                        <Select
                          label="Image Focal Point"
                          value={form.imageFocalPoint}
                          options={["top", "center", "bottom", "left", "right"]}
                          onChange={(value) =>
                            updateField("imageFocalPoint", value as HeroSection["imageFocalPoint"])
                          }
                        />
                        <Select
                          label="Image Crop Mode"
                          value={form.imageCropMode}
                          options={["cover", "contain"]}
                          labels={{
                            cover: "Fill Area / Cover",
                            contain: "Show Full Image / Contain",
                          }}
                          onChange={(value) =>
                            updateField("imageCropMode", value as HeroSection["imageCropMode"])
                          }
                        />
                        {isDesignedBanner ? (
                          <Select
                            label="Banner Display"
                            value={form.designedBannerDisplay}
                            options={["full_bleed", "contained", "fit_width"]}
                            labels={{
                              full_bleed: "Full Bleed",
                              contained: "Contained",
                              fit_width: "Fit Width",
                            }}
                            onChange={(value) =>
                              updateField(
                                "designedBannerDisplay",
                                value as HeroSection["designedBannerDisplay"],
                              )
                            }
                          />
                        ) : null}
                        {isSplitLayout ? (
                          <Select
                            label="Side Image Position"
                            value={form.sideImagePosition}
                            options={["left", "right"]}
                            onChange={(value) =>
                              updateField(
                                "sideImagePosition",
                                value as HeroSection["sideImagePosition"],
                              )
                            }
                          />
                        ) : null}
                      </div>
                      {isDesignedBanner ? (
                        <div className="grid gap-3 @sm:grid-cols-2">
                          <Input
                            label="Banner Click Link"
                            value={form.primaryButtonLink}
                            onChange={(value) => updateField("primaryButtonLink", value)}
                            placeholder="/collections or https://example.com"
                            help="Optional. The whole banner can link to a collection, product, CMS page, or custom URL."
                          />
                          <Select
                            label="Open Link In"
                            value={form.primaryButtonTarget}
                            options={["same_tab", "new_tab"]}
                            labels={{ same_tab: "Same Tab", new_tab: "New Tab" }}
                            onChange={(value) =>
                              updateField(
                                "primaryButtonTarget",
                                value as HeroSection["primaryButtonTarget"],
                              )
                            }
                          />
                        </div>
                      ) : null}
                      {form.heroStyle === "video" ? (
                        <Input
                          label="Background Video URL or Upload"
                          value={form.videoUrl}
                          onChange={(value) => updateField("videoUrl", value)}
                          placeholder="https://example.com/video.mp4"
                        />
                      ) : null}
                    </Panel>
                  ) : null}

                  {editorStep === "content" &&
                  hasSelectedStyle &&
                  form.heroStyle !== "designed_banner" &&
                  form.heroStyle !== "slider" ? (
                    <Panel
                      title="Buttons / Call To Action"
                      text="Guide shoppers to the most important collection or product list."
                    >
                      <div className="grid gap-5 @lg:grid-cols-2">
                        <ButtonEditor
                          title="Primary Button"
                          enabled={form.showPrimaryButton}
                          onEnabled={(value) => updateField("showPrimaryButton", value)}
                          text={form.primaryButtonText}
                          onText={(value) => updateField("primaryButtonText", value)}
                          link={form.primaryButtonLink}
                          onLink={(value) => updateField("primaryButtonLink", value)}
                          target={form.primaryButtonTarget}
                          onTarget={(value) => updateField("primaryButtonTarget", value)}
                          style={form.primaryButtonStyle}
                          onStyle={(value) => updateField("primaryButtonStyle", value)}
                          background={form.primaryButtonBackgroundColor}
                          onBackground={(value) =>
                            updateField("primaryButtonBackgroundColor", value)
                          }
                          color={form.primaryButtonTextColor}
                          onColor={(value) => updateField("primaryButtonTextColor", value)}
                        />
                        <ButtonEditor
                          title="Secondary Button"
                          enabled={form.showSecondaryButton}
                          onEnabled={(value) => updateField("showSecondaryButton", value)}
                          text={form.secondaryButtonText}
                          onText={(value) => updateField("secondaryButtonText", value)}
                          link={form.secondaryButtonLink}
                          onLink={(value) => updateField("secondaryButtonLink", value)}
                          target={form.secondaryButtonTarget}
                          onTarget={(value) => updateField("secondaryButtonTarget", value)}
                          style={form.secondaryButtonStyle}
                          onStyle={(value) => updateField("secondaryButtonStyle", value)}
                          background={form.secondaryButtonBackgroundColor}
                          onBackground={(value) =>
                            updateField("secondaryButtonBackgroundColor", value)
                          }
                          color={form.secondaryButtonTextColor}
                          onColor={(value) => updateField("secondaryButtonTextColor", value)}
                        />
                      </div>
                    </Panel>
                  ) : null}

                  {editorStep === "content" && hasSelectedStyle && isDesignedBanner ? (
                    <Panel
                      title="Content is already in your banner"
                      text="Designed banners include their text and calls to action inside the uploaded artwork."
                    >
                      <div className="flex flex-col gap-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-sm leading-6 text-zinc-400">
                          Upload the finished desktop and mobile artwork, then add its click link in
                          the Media step.
                        </p>
                        <button
                          type="button"
                          onClick={() => setEditorStep("media")}
                          className="min-h-11 shrink-0 rounded-2xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                        >
                          Go to Media
                        </button>
                      </div>
                    </Panel>
                  ) : null}

                  {editorStep === "design" && hasSelectedStyle && showOverlayFields ? (
                    <Panel
                      title="Design & Overlay"
                      text="Make text readable and match the brand mood."
                    >
                      <div className="grid gap-4 @sm:grid-cols-2">
                        <Toggle
                          label="Enable Image Overlay"
                          checked={form.enableOverlay}
                          onChange={(value) => updateField("enableOverlay", value)}
                          help="Add a color layer over the image to make text easier to read."
                        />
                        <Toggle
                          label="Enable Gradient Overlay"
                          checked={form.enableGradient}
                          onChange={(value) => updateField("enableGradient", value)}
                        />
                      </div>
                      <div className="grid gap-3 @3xl:grid-cols-4">
                        <ColorInput
                          label="Overlay Color"
                          value={form.overlayColor}
                          onChange={(value) => updateField("overlayColor", value)}
                        />
                        <Range
                          label="Overlay Opacity"
                          value={form.overlayOpacity}
                          onChange={(value) => updateField("overlayOpacity", value)}
                        />
                        <ColorInput
                          label="Background Color"
                          value={form.backgroundColor}
                          onChange={(value) => updateField("backgroundColor", value)}
                        />
                        <Select
                          label="Border Radius"
                          value={form.borderRadius}
                          options={["none", "small", "medium", "large", "rounded"]}
                          onChange={(value) =>
                            updateField("borderRadius", value as HeroSection["borderRadius"])
                          }
                        />
                        <Select
                          label="Gradient Direction"
                          value={form.gradientDirection}
                          options={[
                            "left_to_right",
                            "right_to_left",
                            "top_to_bottom",
                            "bottom_to_top",
                          ]}
                          onChange={(value) =>
                            updateField(
                              "gradientDirection",
                              value as HeroSection["gradientDirection"],
                            )
                          }
                        />
                        <ColorInput
                          label="Gradient Start Color"
                          value={form.gradientStartColor}
                          onChange={(value) => updateField("gradientStartColor", value)}
                        />
                        <Input
                          label="Gradient End Color"
                          value={form.gradientEndColor}
                          onChange={(value) => updateField("gradientEndColor", value)}
                        />
                        <Select
                          label="Section Spacing"
                          value={form.sectionSpacing}
                          options={["compact", "normal", "spacious"]}
                          onChange={(value) =>
                            updateField("sectionSpacing", value as HeroSection["sectionSpacing"])
                          }
                        />
                      </div>
                      {form.enableOverlay ? (
                        <HeroContrastNote background={heroContrastBackground} textColor={form.textColor} against="your overlay" overlayOpacity={form.overlayOpacity} />
                      ) : (
                        <p className="text-xs leading-5 text-zinc-500">Enable the image overlay to check text contrast against it.</p>
                      )}
                    </Panel>
                  ) : editorStep === "design" && hasSelectedStyle && !isSlider ? (
                    <Panel title="Design" text="Simple visual controls for this layout.">
                      <div className="grid gap-3 @lg:grid-cols-3">
                        {!isDesignedBanner ? (
                          <ColorInput
                            label="Background Color"
                            value={form.backgroundColor}
                            onChange={(value) => updateField("backgroundColor", value)}
                          />
                        ) : null}
                        {isSplitLayout ? (
                          <div className="md:col-span-3">
                            <HeroContrastNote background={heroContrastBackground} textColor={form.textColor} against="the copy panel background" />
                          </div>
                        ) : null}
                        <Select
                          label="Border Radius"
                          value={form.borderRadius}
                          options={["none", "small", "medium", "large", "rounded"]}
                          onChange={(value) =>
                            updateField("borderRadius", value as HeroSection["borderRadius"])
                          }
                        />
                        <Select
                          label="Section Spacing"
                          value={form.sectionSpacing}
                          options={["compact", "normal", "spacious"]}
                          onChange={(value) =>
                            updateField("sectionSpacing", value as HeroSection["sectionSpacing"])
                          }
                        />
                      </div>
                    </Panel>
                  ) : null}

                  {editorStep === "content" && hasSelectedStyle && form.heroStyle === "slider" ? (
                    <Panel
                      title="Slider Settings"
                      text="Create multiple active slides and arrange them by sort order."
                    >
                      <div className="border border-sky-500/30 bg-sky-500/10 px-4 py-3 text-sm leading-6 text-sky-300">
                        <p className="font-semibold text-sky-200">Slider slide types</p>
                        <p className="mt-1">
                          For a full banner slide, upload desktop/mobile images and leave
                          title/subtitle/buttons empty. For text-over-image, add the slide title,
                          subtitle, and buttons.
                        </p>
                      </div>
                      <div className="grid gap-3 @3xl:grid-cols-4">
                        <Toggle
                          label="Auto Slide"
                          checked={form.autoSlide}
                          onChange={(value) => updateField("autoSlide", value)}
                        />
                        <Input
                          label="Slide Duration"
                          type="number"
                          value={String(form.slideDuration)}
                          onChange={(value) => updateField("slideDuration", Number(value))}
                        />
                        <Select
                          label="Transition Effect"
                          value={form.transitionEffect}
                          options={["fade", "slide", "zoom"]}
                          onChange={(value) =>
                            updateField(
                              "transitionEffect",
                              value as HeroSection["transitionEffect"],
                            )
                          }
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <Toggle
                            label="Dots"
                            checked={form.showDots}
                            onChange={(value) => updateField("showDots", value)}
                          />
                          <Toggle
                            label="Arrows"
                            checked={form.showArrows}
                            onChange={(value) => updateField("showArrows", value)}
                          />
                        </div>
                      </div>
                      <div className="mt-4 space-y-3">
                        {form.slides.map((slide, index) => (
                          <div
                            key={slide.clientId}
                            className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4"
                          >
                            <div className="mb-3 flex items-center justify-between gap-3">
                              <p className="text-sm font-semibold text-white">Slide {index + 1}</p>
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setForm((current) => ({
                                      ...current,
                                      slides: [
                                        ...current.slides,
                                        {
                                          ...slide,
                                          _id: undefined,
                                          // A fresh id, not the original's —
                                          // reusing it would give the
                                          // duplicate and its source the same
                                          // React key.
                                          clientId: createSlideId(),
                                          sortOrder: current.slides.length,
                                        },
                                      ],
                                    }))
                                  }
                                  className="border border-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-300 transition hover:border-zinc-500 hover:bg-zinc-800"
                                >
                                  Duplicate
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeSlide(index)}
                                  className="border border-red-500/40 px-3 py-2 text-xs font-semibold text-red-400 transition hover:bg-red-500/10"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                            <div className="grid gap-3 @lg:grid-cols-3">
                              <Input
                                label="Slide Title"
                                value={slide.title}
                                onChange={(value) => updateSlide(index, "title", value)}
                              />
                              <Input
                                label="Slide Subtitle"
                                value={slide.subtitle}
                                onChange={(value) => updateSlide(index, "subtitle", value)}
                              />
                              <Input
                                label="Eyebrow Text"
                                value={slide.eyebrowText}
                                onChange={(value) => updateSlide(index, "eyebrowText", value)}
                              />
                              <Input
                                label="Badge Text"
                                value={slide.badgeText}
                                onChange={(value) => updateSlide(index, "badgeText", value)}
                              />
                              <Toggle
                                label="Show Primary Button"
                                checked={slide.showPrimaryButton}
                                onChange={(value) => updateSlide(index, "showPrimaryButton", value)}
                              />
                              <Input
                                label="Primary Button Text"
                                value={slide.primaryButtonText}
                                onChange={(value) => updateSlide(index, "primaryButtonText", value)}
                                disabled={!slide.showPrimaryButton}
                              />
                              <Input
                                label="Primary Button Link"
                                value={slide.primaryButtonLink}
                                onChange={(value) => updateSlide(index, "primaryButtonLink", value)}
                                disabled={!slide.showPrimaryButton}
                              />
                              <Toggle
                                label="Show Secondary Button"
                                checked={slide.showSecondaryButton}
                                onChange={(value) => updateSlide(index, "showSecondaryButton", value)}
                              />
                              <Input
                                label="Secondary Button Text"
                                value={slide.secondaryButtonText}
                                onChange={(value) =>
                                  updateSlide(index, "secondaryButtonText", value)
                                }
                                disabled={!slide.showSecondaryButton}
                              />
                              <Input
                                label="Secondary Button Link"
                                value={slide.secondaryButtonLink}
                                onChange={(value) =>
                                  updateSlide(index, "secondaryButtonLink", value)
                                }
                                disabled={!slide.showSecondaryButton}
                              />
                              <Input
                                label="Sort Order"
                                type="number"
                                value={String(slide.sortOrder)}
                                onChange={(value) => updateSlide(index, "sortOrder", Number(value))}
                              />
                            </div>
                            <div className="mt-3 grid gap-3 @sm:grid-cols-2">
                              <ImageUploadField
                                label="Desktop Image"
                                value={slide.desktopImage}
                                onChange={(value) => updateSlide(index, "desktopImage", value)}
                                onUploadingChange={setIsUploading}
                              />
                              <ImageUploadField
                                label="Mobile Image"
                                value={slide.mobileImage}
                                onChange={(value) => updateSlide(index, "mobileImage", value)}
                                onUploadingChange={setIsUploading}
                              />
                            </div>
                            <div className="mt-3 grid gap-3 @sm:grid-cols-[1fr_180px]">
                              <Input
                                label="Image Alt Text"
                                value={slide.imageAlt}
                                onChange={(value) => updateSlide(index, "imageAlt", value)}
                              />
                              <Toggle
                                label="Active Slide"
                                checked={slide.isActive}
                                onChange={(value) => updateSlide(index, "isActive", value)}
                              />
                            </div>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={addSlide}
                          className="min-h-11 w-full rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-emerald-500 hover:text-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 sm:w-auto"
                        >
                          Add Slide
                        </button>
                      </div>
                    </Panel>
                  ) : null}

                  {editorStep === "publish" && hasSelectedStyle ? (
                    <Panel
                      title="Schedule & Visibility"
                      text="Choose when and where this hero appears."
                    >
                      <div className="grid gap-3 @lg:grid-cols-3">
                        <Toggle
                          label="Always Show"
                          checked={form.alwaysShow}
                          onChange={(value) => updateField("alwaysShow", value)}
                        />
                        {!form.alwaysShow ? (
                          <Input
                            label="Start Date"
                            type="date"
                            value={normalizeDateInput(form.startDate)}
                            onChange={(value) => updateField("startDate", value)}
                          />
                        ) : null}
                        {!form.alwaysShow ? (
                          <Input
                            label="End Date"
                            type="date"
                            value={normalizeDateInput(form.endDate)}
                            onChange={(value) => updateField("endDate", value)}
                          />
                        ) : null}
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {(["desktop", "tablet", "mobile"] as const).map((device) => (
                          <label
                            key={device}
                            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900 px-3 text-sm font-semibold capitalize text-zinc-300 transition hover:border-zinc-600 focus-within:ring-2 focus-within:ring-emerald-500/30"
                          >
                            <input
                              type="checkbox"
                              checked={form.deviceVisibility.includes(device)}
                              onChange={(event) => {
                                const next = event.target.checked
                                  ? [...form.deviceVisibility, device]
                                  : form.deviceVisibility.filter((item) => item !== device);
                                updateField("deviceVisibility", next.length ? next : [device]);
                              }}
                            />
                            {device}
                          </label>
                        ))}
                      </div>
                    </Panel>
                  ) : null}

                  {editorStep === "publish" && hasSelectedStyle && !isDesignedBanner ? (
                    <Panel
                      title="SEO / Accessibility"
                      text="Use a strong heading and helpful alt text for search and screen readers."
                    >
                      <div className="grid gap-3 @lg:grid-cols-3">
                        <Select
                          label="SEO Heading Tag"
                          value={form.headingTag}
                          options={["h1", "h2"]}
                          onChange={(value) =>
                            updateField("headingTag", value as HeroSection["headingTag"])
                          }
                        />
                        <Input
                          label="Button Aria Label"
                          value={form.buttonAriaLabel}
                          onChange={(value) => updateField("buttonAriaLabel", value)}
                        />
                        <Input
                          label="Image Alt Text"
                          value={form.imageAlt}
                          onChange={(value) => updateField("imageAlt", value)}
                        />
                      </div>
                    </Panel>
                  ) : null}

                  {/*
                    The bar reports save state, not just step position. It used
                    to say "Changes are kept while you move through the builder"
                    on every step — reassuring, and the opposite of the truth:
                    nothing reaches the storefront until publish, and Publish
                    only appeared on the last step, so edits made on step 2 had
                    no save button anywhere in reach. Now it turns amber the
                    moment anything is dirty and carries Publish on every step.
                  */}
                  {hasSelectedStyle ? (
                    <div
                      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 lg:pl-[304px]"
                    >
                      <div className="mx-auto w-full max-w-[1800px] px-3 pb-3 sm:px-4 lg:px-5">
                        <div
                          // Opaque, and no backdrop-blur. A filtered element is
                          // promoted to its own composited layer, and text on
                          // such a layer loses subpixel antialiasing — at 95%
                          // opacity the blur behind was invisible anyway, so
                          // this was paying for softer text with nothing to show
                          // for it.
                          className={`pointer-events-auto flex flex-col gap-3 rounded-3xl border p-3 shadow-2xl sm:flex-row sm:items-center sm:justify-between sm:p-4 ${isDirty ? "border-amber-500/60 bg-[#2a1a05]" : "border-zinc-700 bg-[#0b0b0e]"}`}
                        >
                      <div className="flex items-start gap-3">
                        <span
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${isDirty ? "bg-amber-500/15 text-amber-300" : "bg-emerald-500/15 text-emerald-300"}`}
                        >
                          {isDirty ? <AlertCircle className="h-4 w-4" /> : <Check className="h-4 w-4" />}
                        </span>
                        <div>
                          <p
                            className={`text-sm font-semibold ${isDirty ? "text-amber-200" : "text-white"}`}
                          >
                            {isDirty ? "You have unsaved changes" : "All changes saved"}
                          </p>
                          <p className="mt-0.5 text-xs text-zinc-400">
                            Step {editorStepIndex + 1} of {editorSteps.length}
                            {isDirty
                              ? " — nothing reaches your storefront until you publish."
                              : " — your storefront is up to date."}
                          </p>
                          {isDirty ? (
                            <button
                              type="button"
                              onClick={async () => {
                                if (!(await ask(discardQuestion))) {
                                  return;
                                }
                                void loadHero();
                              }}
                              className="mt-1 text-xs font-semibold text-zinc-400 underline underline-offset-2 transition hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                            >
                              Discard changes
                            </button>
                          ) : null}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 sm:gap-3">
                        <button
                          type="button"
                          disabled={editorStepIndex === 0}
                          onClick={() =>
                            setEditorStep(editorSteps[Math.max(0, editorStepIndex - 1)]!.value)
                          }
                          className="min-h-11 flex-1 rounded-2xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:cursor-not-allowed disabled:opacity-35 sm:flex-none"
                        >
                          Previous
                        </button>
                        {editorStepIndex < editorSteps.length - 1 ? (
                          <button
                            type="button"
                            onClick={() => setEditorStep(editorSteps[editorStepIndex + 1]!.value)}
                            className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 sm:flex-none ${isDirty ? "border border-zinc-700 text-zinc-200 hover:bg-zinc-900" : "bg-emerald-500 text-zinc-950 hover:bg-emerald-400"}`}
                          >
                            Continue <ArrowRight className="h-4 w-4" />
                          </button>
                        ) : null}
                        {/* Always reachable while dirty, not just on the last step. */}
                        {isDirty || editorStepIndex === editorSteps.length - 1 ? (
                          <button
                            disabled={isSaving || isUploading}
                            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:opacity-50 sm:flex-none"
                          >
                            <Save className="h-4 w-4" />
                            {isUploading ? "Uploading…" : isSaving ? "Saving…" : "Publish Hero"}
                          </button>
                        ) : null}
                      </div>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>

                {hasSelectedStyle ? (
                  <Panel title="Storefront Readiness" text="A quick check before you publish.">
                    <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-zinc-400 sm:grid-cols-4">
                      <ResultItem label="Status" value={form.isEnabled ? "Visible" : "Hidden"} />
                      <ResultItem label="Layout" value={heroStyleLabel(form.heroStyle)} />
                      <ResultItem label="Image" value={imageStatus(form)} />
                      <ResultItem
                        label="Mobile Image"
                        value={
                          form.mobileImage ||
                          form.mobileBannerImage ||
                          form.slides.some((slide) => slide.mobileImage)
                            ? "Added"
                            : "Missing"
                        }
                      />
                      <ResultItem
                        label="Buttons"
                        value={buttonCount(form) ? `${buttonCount(form)}` : "None"}
                      />
                      <ResultItem label="Schedule" value={scheduleStatus(form)} />
                      <ResultItem label="SEO" value={form.imageAlt ? "Alt Text Added" : "Missing"} />
                      <ResultItem label="Image Quality" value={imageQualityStatus(form)} />
                    </div>
                  </Panel>
                ) : null}
              </div>
            </>
          ) : null}
        </form>
      </AdminLayout>
    </AuthGuard>
  );
}

function Panel({
  title,
  text,
  icon: Icon,
  badge,
  children
}: {
  title: string;
  text: string;
  icon?: typeof ImageIcon;
  badge?: string;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl">
      <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-admin-heading flex items-center gap-2 text-lg font-semibold text-white">
            {Icon ? <Icon className="h-4 w-4 shrink-0 text-emerald-400" /> : null}
            {title}
          </h2>
          {badge ? (
            <span className="shrink-0 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 font-admin-mono text-2xs font-semibold uppercase tracking-[0.14em] text-emerald-300">
              {badge}
            </span>
          ) : null}
        </div>
        <p className="mt-1 text-sm leading-6 text-zinc-500">{text}</p>
      </div>
      <div className="space-y-4 p-4 sm:p-5">{children}</div>
    </section>
  );
}

function HeroContrastNote({
  background,
  textColor,
  against,
  overlayOpacity,
}: {
  background: string | null;
  textColor: string;
  against: string;
  /** When set, this note is checking an overlay tint rather than a solid panel — a low value means the estimate is less certain, since it's blended against a generic gray stand-in for whatever photo is actually underneath. */
  overlayOpacity?: number;
}) {
  if (!background) return null;
  const ratio = heroContrastRatio(background, textColor);
  if (ratio === null) return null;

  const passes = ratio >= wcagAaMinimumContrast;
  const isLowOpacityEstimate = overlayOpacity !== undefined && overlayOpacity < 30;
  return (
    <p className={`col-span-full flex items-start gap-2 text-xs font-semibold ${passes ? "text-emerald-400" : "text-amber-400"}`}>
      <span className={`mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full ${passes ? "bg-emerald-400" : "bg-amber-400"}`} />
      <span>
        {passes
          ? `Good contrast (${ratio.toFixed(1)}:1) against ${against} — meets WCAG AA for readable text.`
          : `Low contrast (${ratio.toFixed(1)}:1) against ${against} — below the 4.5:1 WCAG AA minimum. Customers may struggle to read this.`}
        {isLowOpacityEstimate ? (
          <span className="block font-normal text-zinc-500">
            Your overlay is only {overlayOpacity}% opaque, so this is an estimate — the real background is mostly your photo, which we can't check directly. Increase overlay opacity for a more reliable read, or preview against your actual image.
          </span>
        ) : null}
      </span>
    </p>
  );
}

function ResultItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950 px-3 py-2.5">
      <span className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-600">
        {label}
      </span>
      <span className="mt-1 block capitalize text-zinc-200">{value}</span>
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
  type = "text",
  placeholder = "",
  help = "",
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  help?: string;
  disabled?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-zinc-300">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        className={`${fieldClass} disabled:cursor-not-allowed disabled:opacity-50`}
      />
      {help ? <span className="mt-1 block text-xs leading-5 text-zinc-500">{help}</span> : null}
    </label>
  );
}

function Textarea({
  label,
  value,
  onChange,
  maxLength,
  help,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  maxLength?: number;
  help?: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-zinc-300">{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={maxLength}
        rows={3}
        className={textareaClass}
      />
      {help ? <span className="mt-1 block text-xs leading-5 text-zinc-500">{help}</span> : null}
    </label>
  );
}

function Select({
  label,
  hint,
  help,
  value,
  options,
  labels = {},
  onChange,
}: {
  label: string;
  hint?: string;
  help?: string;
  value: string;
  options: string[];
  labels?: Record<string, string>;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-2 flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium text-zinc-300">{label}</span>
        {hint ? (
          <span className="font-admin-mono text-2xs lowercase tracking-[0.08em] text-emerald-400/80">
            {hint}
          </span>
        ) : null}
      </span>
      {/*
        `capitalize` exists for the options that fall through to labelFor(),
        which yields raw enum text ("full width", "center left"). It title-cases
        every word, so on a caller-written label it produced "E-Commerce Hero"
        and "Adapt To Image". Written labels are already cased on purpose, so
        they opt out of it.
      */}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`${fieldClass} ${Object.keys(labels).length > 0 ? "" : "capitalize"}`}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {labels[option] ?? labelFor(option)}
          </option>
        ))}
      </select>
      {help ? <span className="mt-1.5 block text-xs leading-5 text-zinc-500">{help}</span> : null}
    </label>
  );
}

/**
 * A miniature of what a preset will actually produce.
 *
 * Built from the preset's own values — its layout, text position, alignment,
 * overlay strength and badge — over the merchant's real hero image, so the
 * thumbnail is the result rather than an artist's impression of it. A preset
 * that centres its text shows centred text; one with a 55% overlay shows a
 * correspondingly darker image. Nothing in it is decorative.
 */
function TemplatePreview({ values, meta }: { values: Partial<HeroSection>; meta: TemplateMeta }) {
  const isSplit = values.heroStyle === "split_layout";
  const align = values.textAlign ?? "left";
  const textAlign = align === "center" ? "text-center" : align === "right" ? "text-right" : "text-left";
  const selfAlign = align === "center" ? "mx-auto" : align === "right" ? "ml-auto" : "";
  const isCentred = (values.textPosition ?? "center_left") === "center";

  // The strip of chrome is what makes a thumbnail read as a shop rather than a
  // cropped photograph — it gives the copy somewhere to sit and a sense of scale.
  const chrome = (
    <span
      className="flex items-center justify-between px-3 py-1.5 text-[7px] font-semibold uppercase tracking-[0.14em]"
      style={{ color: meta.ink, opacity: 0.75 }}
    >
      <span className="font-black tracking-[0.2em]">{meta.brand}</span>
      <span className="flex gap-2">
        <span>Women</span>
        <span>Men</span>
        <span>Collections</span>
      </span>
    </span>
  );

  const copy = (
    <span className={`flex w-full flex-col gap-1.5 ${textAlign}`}>
      {values.eyebrowText ? (
        <span
          className="text-[7px] font-bold uppercase tracking-[0.16em]"
          style={{ color: meta.ink, opacity: 0.7 }}
        >
          {values.eyebrowText}
        </span>
      ) : null}
      <span
        className="line-clamp-2 text-[15px] font-black leading-[1.1] tracking-tight"
        style={{ color: meta.ink }}
      >
        {values.title}
      </span>
      <span
        className={`inline-flex w-fit rounded-full px-2.5 py-1 text-[7px] font-black uppercase tracking-wide ${selfAlign}`}
        style={{ backgroundColor: meta.accent, color: meta.accentInk }}
      >
        {values.primaryButtonText}
      </span>
    </span>
  );

  return (
    <div className="h-44 w-full overflow-hidden" style={{ backgroundColor: meta.surface }}>
      {chrome}
      {isSplit ? (
        <div className="flex h-[calc(100%-1.75rem)]">
          <span className="flex w-1/2 shrink-0 items-center px-3">{copy}</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={meta.image} alt="" className="h-full w-1/2 object-cover" loading="lazy" />
        </div>
      ) : (
        <div className="relative flex h-[calc(100%-1.75rem)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={meta.image}
            alt=""
            className={`absolute inset-y-0 object-cover ${isCentred ? "left-0 w-full" : "right-0 w-1/2"}`}
            loading="lazy"
          />
          {isCentred ? (
            <span aria-hidden className="absolute inset-0" style={{ backgroundColor: meta.surface, opacity: 0.72 }} />
          ) : (
            <span
              aria-hidden
              className="absolute inset-y-0 left-0 w-2/3"
              style={{ background: `linear-gradient(90deg, ${meta.surface} 55%, transparent)` }}
            />
          )}
          <span
            className={`relative flex w-full items-center px-3 ${isCentred ? "justify-center" : "justify-start"}`}
          >
            <span className={isCentred ? "w-3/4" : "w-1/2"}>{copy}</span>
          </span>
        </div>
      )}
    </div>
  );
}

/**
 * Group heading for a cluster of related fields.
 *
 * The rule on the right is a stable identifier for the group, not decoration:
 * it gives a merchant on a support call something exact to point at ("the
 * SYS_POS block"), which is otherwise impossible in a long editor where half
 * the headings are variations on "Layout".
 */
function GroupHeading({ label, code }: { label: string; code: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="flex items-center gap-2">
        <span aria-hidden className="h-3.5 w-1 rounded-full bg-emerald-400" />
        <span className="font-admin-mono text-2xs font-semibold uppercase tracking-[0.16em] text-zinc-300">
          {label}
        </span>
      </span>
      <span aria-hidden className="font-admin-mono text-2xs uppercase tracking-[0.12em] text-zinc-600">
        {code}
      </span>
    </div>
  );
}

/**
 * Shared shell so a visual picker sits on the same baseline as a Select.
 *
 * `hint` reads out what the current choice actually means in concrete terms
 * ("auto-expand", "16:7 wide"). The control tells you what you picked; the hint
 * tells you what it does, without making you open the dropdown to find out.
 */
function Field({
  label,
  hint,
  help,
  children
}: {
  label: string;
  hint?: string;
  help?: string;
  children: ReactNode;
}) {
  return (
    <div className="block">
      <span className="mb-2 flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium text-zinc-300">{label}</span>
        {hint ? (
          <span className="font-admin-mono text-2xs lowercase tracking-[0.08em] text-emerald-400/80">
            {hint}
          </span>
        ) : null}
      </span>
      {children}
      {help ? <span className="mt-1.5 block text-xs leading-5 text-zinc-500">{help}</span> : null}
    </div>
  );
}

const textPositionCells: Array<HeroSection["textPosition"]> = [
  "top_left",
  "top_center",
  "top_right",
  "center_left",
  "center",
  "center_right",
  "bottom_left",
  "bottom_center",
  "bottom_right"
];

/**
 * Nine positions as a 3x3 map rather than a dropdown.
 *
 * "Center Left" in a list is a phrase you have to decode and picture; the same
 * choice as a grid is the shape of the hero itself, and each cell previews the
 * text sitting where that option puts it. Same nine values, no imagination
 * required.
 */
function PositionGrid({
  value,
  onChange
}: {
  value: HeroSection["textPosition"];
  onChange: (value: HeroSection["textPosition"]) => void;
}) {
  const { containerRef, rect } = useTravellingIndicator(value);
  return (
    <div
      ref={containerRef}
      role="radiogroup"
      aria-label="Text position"
      className="relative grid w-fit grid-cols-3 gap-1.5 rounded-2xl border border-zinc-800 bg-zinc-950 p-1.5"
    >
      <TravellingIndicator
        rect={rect}
        className="z-0 rounded-lg border border-emerald-500 bg-emerald-500/15 shadow-lg shadow-emerald-950/40"
      />
      {textPositionCells.map((position) => {
        const active = value === position;
        const vertical = position.startsWith("top")
          ? "justify-start"
          : position.startsWith("bottom")
            ? "justify-end"
            : "justify-center";
        const horizontal = position.endsWith("left")
          ? "items-start"
          : position.endsWith("right")
            ? "items-end"
            : "items-center";
        return (
          <button
            key={position}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={labelFor(position)}
            title={labelFor(position)}
            onClick={() => onChange(position)}
            className="group relative z-10 flex h-12 w-16 rounded-lg p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
          >
            {active ? null : (
              <span className="absolute inset-0 rounded-lg bg-zinc-900 transition group-hover:bg-zinc-800" />
            )}
            <motion.span
              whileTap={{ scale: 0.9 }}
              transition={springs.press}
              className={`relative flex w-full flex-col gap-1 ${vertical} ${horizontal}`}
            >
              <span
                className={`h-[3px] w-6 rounded-full transition ${active ? "bg-emerald-400" : "bg-zinc-500 group-hover:bg-zinc-300"}`}
              />
              <span
                className={`h-[3px] w-4 rounded-full transition ${active ? "bg-emerald-400/70" : "bg-zinc-600 group-hover:bg-zinc-400"}`}
              />
            </motion.span>
          </button>
        );
      })}
    </div>
  );
}

const textAlignOptions: Array<{ value: HeroSection["textAlign"]; icon: typeof AlignLeft; label: string }> = [
  { value: "left", icon: AlignLeft, label: "Left" },
  { value: "center", icon: AlignCenter, label: "Center" },
  { value: "right", icon: AlignRight, label: "Right" }
];

/** The control every text editor already taught people to read. */
function AlignmentPicker({
  value,
  onChange
}: {
  value: HeroSection["textAlign"];
  onChange: (value: HeroSection["textAlign"]) => void;
}) {
  const { containerRef, rect } = useTravellingIndicator(value);
  return (
    <div
      ref={containerRef}
      role="radiogroup"
      aria-label="Text alignment"
      className="relative inline-flex gap-1 rounded-xl border border-zinc-800 bg-zinc-950 p-1"
    >
      {/* Same travelling highlight as PositionGrid — the pill slides between
          segments instead of being redrawn under the new one. */}
      <TravellingIndicator rect={rect} className="z-0 rounded-lg bg-emerald-500" />
      {textAlignOptions.map(({ value: option, icon: Icon, label }) => {
        const active = value === option;
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={label}
            title={label}
            onClick={() => onChange(option)}
            className={`relative z-10 inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-4 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${active ? "text-zinc-950" : "text-zinc-400 hover:text-zinc-100"}`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        );
      })}
    </div>
  );
}

/** Two diagrams instead of two words — the difference is a shape, so show it. */
function ContentWidthPicker({
  value,
  onChange
}: {
  value: HeroSection["contentWidth"];
  onChange: (value: HeroSection["contentWidth"]) => void;
}) {
  const options: Array<{ value: HeroSection["contentWidth"]; label: string; inset: string }> = [
    { value: "full_width", label: "Full Width", inset: "inset-x-0" },
    { value: "contained", label: "Contained", inset: "inset-x-3" }
  ];
  return (
    <div role="radiogroup" aria-label="Content width" className="grid grid-cols-2 gap-2">
      {options.map((option) => {
        const active = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={`relative rounded-xl border p-2.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${active ? "border-emerald-500 bg-emerald-500/10" : "border-zinc-800 bg-zinc-950 hover:border-zinc-600"}`}
          >
            <span className="relative block h-8 overflow-hidden rounded-md bg-zinc-900">
              <motion.span
                layout
                transition={springs.glide}
                className={`absolute inset-y-1 rounded-sm ${option.inset} ${active ? "bg-emerald-500/70" : "bg-zinc-700"}`}
              />
            </span>
            <span className="mt-2 flex items-center justify-between gap-2">
              <span className={`text-xs font-semibold ${active ? "text-emerald-300" : "text-zinc-400"}`}>
                {option.label}
              </span>
              {/* A filled check on the chosen card, a hollow ring on the other:
                  the selected state is then readable without relying on colour
                  alone, which matters for the ~8% of men with colour blindness. */}
              {active ? (
                <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              ) : (
                <span aria-hidden className="h-3.5 w-3.5 shrink-0 rounded-full border border-zinc-700" />
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function Toggle({
  label,
  checked,
  onChange,
  help = "",
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  help?: string;
}) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border border-zinc-700 bg-zinc-900 px-3 py-2 transition hover:border-zinc-600 focus-within:ring-2 focus-within:ring-emerald-500/30">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 accent-emerald-500"
      />
      <span>
        <span className="block text-sm font-medium text-zinc-300">{label}</span>
        {help ? <span className="mt-0.5 block text-xs leading-5 text-zinc-500">{help}</span> : null}
      </span>
    </label>
  );
}

function ColorInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-zinc-300">{label}</span>
      <div className="flex min-h-12 overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-900 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20">
        <input
          type="color"
          value={value === "transparent" ? "#ffffff" : value}
          onChange={(event) => onChange(event.target.value)}
          className="h-full w-12 border-0 bg-transparent p-1"
        />
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="min-w-0 flex-1 border-l border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none"
        />
      </div>
    </label>
  );
}

function Range({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-zinc-300">
        {label}: <span className="text-emerald-400">{value}%</span>
      </span>
      <input
        type="range"
        min={0}
        max={100}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-11 w-full accent-emerald-500"
      />
    </label>
  );
}

function ImageQualityCheck({
  label,
  src,
  minWidth,
  minHeight,
  recommended,
  onDimensions,
}: {
  label: string;
  src: string;
  minWidth: number;
  minHeight: number;
  recommended: string;
  onDimensions?: (width: number, height: number) => void;
}) {
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setDimensions(null);
    setFailed(false);
    if (!src) return;

    const image = new window.Image();
    image.onload = () => {
      setDimensions({ width: image.naturalWidth, height: image.naturalHeight });
      onDimensions?.(image.naturalWidth, image.naturalHeight);
    };
    image.onerror = () => setFailed(true);
    image.src = src;
  }, [src]);

  if (!src) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-700 bg-zinc-900 px-4 py-3 text-xs leading-5 text-zinc-500">
        <p className="font-semibold text-zinc-300">{label}</p>
        <p className="mt-1">{recommended}</p>
      </div>
    );
  }

  if (failed) {
    return (
      <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs leading-5 text-red-400">
        <p className="font-semibold">{label}</p>
        <p className="mt-1">
          This image URL could not be checked. Make sure the file opens publicly before publishing.
        </p>
      </div>
    );
  }

  if (!dimensions) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-xs font-semibold text-zinc-500">
        Checking {label.toLowerCase()} quality...
      </div>
    );
  }

  const isTooSmall = dimensions.width < minWidth || dimensions.height < minHeight;
  return (
    <div
      className={`rounded-2xl border px-4 py-3 text-xs leading-5 ${isTooSmall ? "border-amber-500/30 bg-amber-500/10 text-amber-300" : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"}`}
    >
      <p className="font-semibold">
        {label}: {dimensions.width} x {dimensions.height}
      </p>
      <p className="mt-1">
        {isTooSmall
          ? `This may look soft on large screens. Minimum recommended here is ${minWidth} x ${minHeight}.`
          : "Good resolution for this hero layout."}
      </p>
      <p className="mt-1 opacity-80">{recommended}</p>
    </div>
  );
}

function ButtonEditor({
  title,
  enabled,
  onEnabled,
  text,
  onText,
  link,
  onLink,
  target,
  onTarget,
  style,
  onStyle,
  background,
  onBackground,
  color,
  onColor,
}: {
  title: string;
  enabled: boolean;
  onEnabled: (value: boolean) => void;
  text: string;
  onText: (value: string) => void;
  link: string;
  onLink: (value: string) => void;
  target: HeroSection["primaryButtonTarget"];
  onTarget: (value: HeroSection["primaryButtonTarget"]) => void;
  style: HeroSection["primaryButtonStyle"];
  onStyle: (value: HeroSection["primaryButtonStyle"]) => void;
  background: string;
  onBackground: (value: string) => void;
  color: string;
  onColor: (value: string) => void;
}) {
  const [linkType, setLinkType] = useState("custom");
  const linkHelp =
    linkType === "page"
      ? "Use /pages/about-us or another CMS page path."
      : linkType === "product"
        ? "Use /products/product-slug. Product picker can be connected later."
        : linkType === "category"
          ? "Use /categories/category-slug."
          : linkType === "collection"
            ? "Use /collections/collection-slug."
            : linkType === "none"
              ? "Button link is disabled for now."
              : "Use /sale, /products, /collections/name, or https://example.com.";

  return (
    <div className="border border-zinc-800 bg-zinc-900 p-4">
      <Toggle label={`Show ${title}`} checked={enabled} onChange={onEnabled} />
      {enabled ? (
        <div className="mt-4 space-y-3">
          <Input label="Button Text" value={text} onChange={onText} />
          <Select
            label="Link Type"
            value={linkType}
            options={["none", "page", "product", "category", "collection", "custom"]}
            onChange={(value) => {
              setLinkType(value);
              if (value === "none") onLink("");
            }}
          />
          {linkType !== "none" ? (
            <Input
              label="Button Link"
              value={link}
              onChange={onLink}
              placeholder="/products or https://example.com"
              help={linkHelp}
            />
          ) : null}
          {linkType !== "none" ? (
            <Select
              label="Open Link In"
              value={target}
              options={["same_tab", "new_tab"]}
              labels={{ same_tab: "Same Tab", new_tab: "New Tab" }}
              onChange={(value) => onTarget(value as HeroSection["primaryButtonTarget"])}
            />
          ) : null}
          <Select
            label="Button Style"
            value={style}
            options={["solid", "outline", "ghost"]}
            onChange={(value) => onStyle(value as HeroButtonStyle)}
          />
          <div className="grid gap-3 md:grid-cols-2">
            <ColorInput label="Background" value={background} onChange={onBackground} />
            <ColorInput label="Text Color" value={color} onChange={onColor} />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function DeviceTab({
  icon: Icon,
  label,
  active,
  onClick,
}: {
  icon: typeof Monitor;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex min-h-10 items-center justify-center gap-2 rounded-lg px-5 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${active ? "bg-emerald-500 text-zinc-950 shadow-sm" : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"}`}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
}

function HeroPreview({
  hero,
  device,
}: {
  hero: HeroSection;
  device: "desktop" | "tablet" | "mobile";
}) {
  const activeSlides = useMemo(
    () => hero.slides.filter((item) => item.isActive).sort((a, b) => a.sortOrder - b.sortOrder),
    [hero.slides],
  );
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  useEffect(() => {
    if (hero.heroStyle !== "slider" || !hero.autoSlide || activeSlides.length <= 1) return;
    const timer = window.setInterval(
      () => setActiveSlideIndex((current) => (current + 1) % activeSlides.length),
      Math.max(1000, hero.slideDuration),
    );
    return () => window.clearInterval(timer);
  }, [hero.heroStyle, hero.autoSlide, hero.slideDuration, activeSlides.length]);

  const slide =
    hero.heroStyle === "slider" && activeSlides.length
      ? activeSlides[Math.min(activeSlideIndex, activeSlides.length - 1)]
      : null;
  const imageOnlySlide = Boolean(
    slide &&
    !slide.title &&
    !slide.subtitle &&
    !slide.eyebrowText &&
    !slide.badgeText &&
    !slide.primaryButtonText &&
    !slide.secondaryButtonText,
  );
  const isMobilePreview = device === "mobile";
  // hero.useMobileContent is a hero-level override with no per-slide
  // equivalent — restrict it to "no slide active" (matching the storefront's
  // HeroCopy) so it doesn't get stuck applying one static mobile
  // title/subtitle to every slide once a hero built for another style is
  // switched to slider.
  const title = imageOnlySlide
    ? ""
    : isMobilePreview && !slide && hero.useMobileContent && hero.mobileTitle
      ? hero.mobileTitle
      : slide?.title || hero.title;
  const subtitle = imageOnlySlide
    ? ""
    : isMobilePreview && !slide && hero.useMobileContent && hero.mobileSubtitle
      ? hero.mobileSubtitle
      : slide?.subtitle || hero.subtitle;
  const eyebrowText = imageOnlySlide ? "" : slide?.eyebrowText || hero.eyebrowText;
  const badgeText = imageOnlySlide ? "" : slide?.badgeText || hero.badgeText;
  // bannerImage/mobileBannerImage only belong to the designed_banner style —
  // preferring them unconditionally (as this used to, including a leftover
  // unconditional `|| hero.bannerImage` tail on both branches) meant
  // switching a hero to background_image/slider/video still showed a
  // leftover banner image from earlier designed_banner editing instead of
  // the desktopImage/mobileImage the merchant actually set for the style
  // they're now on. Scope the banner-specific fields to when that style is
  // actually active, matching the storefront's per-style branching in
  // HeroSection.tsx exactly (including its videoFallbackImage fallback for
  // the video style, which this preview was also missing).
  const isDesignedBanner = hero.heroStyle === "designed_banner";
  const image =
    device === "mobile"
      ? slide?.mobileImage ||
        (isDesignedBanner ? hero.mobileBannerImage || hero.bannerImage : hero.mobileImage || hero.desktopImage || hero.videoFallbackImage)
      : slide?.desktopImage || (isDesignedBanner ? hero.bannerImage : hero.desktopImage || hero.videoFallbackImage);
  const hasDesignedBanner = hero.heroStyle === "designed_banner" && image;
  const widthClass =
    device === "mobile"
      ? "mx-auto max-w-[300px]"
      : device === "tablet"
        ? "mx-auto max-w-[390px]"
        : "w-full";
  const aspectClass = previewAspectClass(hero.heroSize, device);
  // Mirrors the storefront's heroFrameStyle/heroFitClass: adapt drives the
  // frame from the image's real dimensions and contains rather than crops.
  const isAdaptSize = hero.heroSize === "adapt";
  const adaptFrameStyle = isAdaptSize
    ? {
        aspectRatio:
          hero.desktopImageWidth && hero.desktopImageHeight
            ? `${hero.desktopImageWidth} / ${hero.desktopImageHeight}`
            : "16 / 9",
        width: "100%",
      }
    : {};
  const textAlignClass =
    hero.textAlign === "center"
      ? "text-center items-center"
      : hero.textAlign === "right"
        ? "text-right items-end"
        : "text-left items-start";
  const imageFitClass = hero.imageCropMode === "contain" ? "object-contain" : "object-cover";
  const objectPosition = previewObjectPosition(hero.imageFocalPoint);

  if (!title && !image) {
    return (
      <div
        className={`${widthClass} rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm font-bold text-slate-500`}
        style={{ backgroundColor: "#ffffff" }}
      >
        Add a title and image to preview your hero section.
      </div>
    );
  }

  if (hasDesignedBanner) {
    const designedFitClass = hero.contentWidth === "full_width" ? "object-cover" : imageFitClass;
    return (
      <div
        className={`${widthClass} overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm`}
        style={{ backgroundColor: "#ffffff" }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image}
          alt={hero.imageAlt || title}
          className={`block w-full ${aspectClass} ${designedFitClass}`}
          style={{ objectPosition }}
        />
      </div>
    );
  }

  if (hero.heroStyle === "split_layout") {
    const sideImage = hero.sideImage || hero.desktopImage || image;
    const imageFirst = hero.sideImagePosition === "left";
    const splitGridClass = device === "mobile" ? "grid-cols-1" : "grid-cols-2";
    const imageOrderClass = imageFirst ? "order-1" : device === "mobile" ? "order-1" : "order-2";
    const copyOrderClass = imageFirst ? "order-2" : device === "mobile" ? "order-2" : "order-1";
    // Side by side, the aspect ratio belongs to the whole canvas — putting it
    // on the copy column alone would measure against half the width and come
    // out half as tall. Stacked (mobile), the two panels each need their own
    // height or they'd fight over one ratio's worth of space.
    const splitIsStacked = device === "mobile";

    return (
      <div
        className={`${widthClass} ${splitIsStacked ? "" : aspectClass} overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm`}
        style={{ backgroundColor: "#ffffff" }}
      >
        <div className={`grid ${splitGridClass} ${splitIsStacked ? "" : "h-full"}`}>
          <div className={`${imageOrderClass} overflow-hidden bg-slate-100`}>
            {sideImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={sideImage}
                alt={hero.imageAlt || title}
                className={`h-full min-h-[210px] w-full ${imageFitClass}`}
                style={{ objectPosition }}
              />
            ) : (
              <div className="flex h-full min-h-[210px] items-center justify-center text-xs font-bold text-slate-400">
                Add side image
              </div>
            )}
          </div>
          <div
            className={`${copyOrderClass} flex ${splitIsStacked ? "min-h-[320px]" : "h-full"} items-center bg-slate-950 p-6`}
          >
            <div
              className={`flex max-w-[520px] flex-col ${textAlignClass}`}
              style={{ color: hero.textColor }}
            >
              {badgeText ? (
                <span
                  className="mb-3 rounded-full px-3 py-1 text-xs font-black"
                  style={{ backgroundColor: hero.badgeColor, color: hero.badgeTextColor }}
                >
                  {badgeText}
                </span>
              ) : null}
              {eyebrowText ? (
                <p className="text-xs font-black uppercase tracking-wide opacity-80">
                  {eyebrowText}
                </p>
              ) : null}
              <h3 className="mt-2 text-2xl font-black leading-tight">{title}</h3>
              {subtitle ? <p className="mt-3 text-sm leading-6 opacity-85">{subtitle}</p> : null}
              <div
                className={`mt-5 flex flex-wrap gap-2 ${hero.textAlign === "center" ? "justify-center" : hero.textAlign === "right" ? "justify-end" : "justify-start"}`}
              >
                {hero.showPrimaryButton ? (
                  <PreviewButton
                    text={hero.primaryButtonText}
                    background={hero.primaryButtonBackgroundColor}
                    color={hero.primaryButtonTextColor}
                  />
                ) : null}
                {hero.showSecondaryButton ? (
                  <PreviewButton
                    text={hero.secondaryButtonText}
                    background={hero.secondaryButtonBackgroundColor}
                    color={hero.secondaryButtonTextColor}
                    outline
                  />
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`${widthClass} overflow-hidden rounded-2xl border border-slate-200 shadow-sm`}>
      <div
        className={`relative flex ${aspectClass} overflow-hidden p-6`}
        style={{ backgroundColor: hero.backgroundColor, ...adaptFrameStyle }}
      >
        {image ? (
          <div className="absolute inset-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={image}
              alt={hero.imageAlt || title}
              className={`h-full w-full ${imageFitClass}`}
              style={{ objectPosition }}
            />
          </div>
        ) : null}
        {hero.heroStyle === "video" && hero.videoUrl ? (
          <video
            className="absolute inset-0 h-full w-full object-cover"
            muted
            loop
            playsInline
            autoPlay
            src={hero.videoUrl}
          />
        ) : null}
        {hero.enableOverlay ? (
          <div
            className="absolute inset-0"
            style={{ backgroundColor: hero.overlayColor, opacity: hero.overlayOpacity / 100 }}
          />
        ) : null}
        {hero.enableGradient ? (
          <div className="absolute inset-0" style={{ background: previewGradient(hero) }} />
        ) : null}
        <div className={`relative flex h-full w-full ${previewPositionClasses[hero.textPosition]}`}>
          <div
            className={`flex max-w-[520px] flex-col ${textAlignClass}`}
            style={{ color: hero.textColor }}
          >
            {badgeText ? (
              <span
                className="mb-3 rounded-full px-3 py-1 text-xs font-black"
                style={{ backgroundColor: hero.badgeColor, color: hero.badgeTextColor }}
              >
                {badgeText}
              </span>
            ) : null}
            {eyebrowText ? (
              <p className="text-xs font-black uppercase tracking-wide opacity-80">{eyebrowText}</p>
            ) : null}
            <h3 className="mt-2 text-3xl font-black leading-tight">
              {title}{" "}
              {hero.highlightedText ? (
                <span className="opacity-80">{hero.highlightedText}</span>
              ) : null}
            </h3>
            {subtitle ? <p className="mt-3 text-sm leading-6 opacity-85">{subtitle}</p> : null}
            <div
              className={`mt-5 flex flex-wrap gap-2 ${hero.textAlign === "center" ? "justify-center" : hero.textAlign === "right" ? "justify-end" : "justify-start"}`}
            >
              {/* A slide's own show-button flag (default true/false — see
                  createEmptySlide) is the merchant's explicit say on whether
                  *this* slide has a button; the hero-level toggle governs
                  every non-slide style. Matches the storefront's HeroCopy. */}
              {(slide ? slide.showPrimaryButton !== false : hero.showPrimaryButton) ? (
                <PreviewButton
                  text={
                    isMobilePreview && !slide && hero.useMobileContent && hero.mobilePrimaryButtonText
                      ? hero.mobilePrimaryButtonText
                      : slide?.primaryButtonText || hero.primaryButtonText
                  }
                  background={hero.primaryButtonBackgroundColor}
                  color={hero.primaryButtonTextColor}
                />
              ) : null}
              {(slide ? slide.showSecondaryButton === true : hero.showSecondaryButton) ? (
                <PreviewButton
                  text={
                    isMobilePreview && !slide && hero.useMobileContent && hero.mobileSecondaryButtonText
                      ? hero.mobileSecondaryButtonText
                      : slide?.secondaryButtonText || hero.secondaryButtonText
                  }
                  background={hero.secondaryButtonBackgroundColor}
                  color={hero.secondaryButtonTextColor}
                  outline
                />
              ) : null}
            </div>
            {hero.heroStyle === "slider" && activeSlides.length > 1 && hero.showDots ? (
              <div className="mt-4 flex gap-2" aria-hidden="true">
                {activeSlides.map((activeSlide, index) => (
                  <button
                    key={activeSlide.clientId}
                    type="button"
                    onClick={() => setActiveSlideIndex(index)}
                    className={`h-2 rounded-full transition-all ${index === activeSlideIndex ? "w-6 bg-current" : "w-2 bg-current opacity-40"}`}
                  />
                ))}
              </div>
            ) : hero.heroStyle === "slider" && activeSlides.length ? (
              <p className="mt-4 text-xs font-bold opacity-70">{activeSlides.length} active slide(s)</p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function PreviewButton({
  text,
  background,
  color,
  outline = false,
}: {
  text: string;
  background: string;
  color: string;
  outline?: boolean;
}) {
  if (!text) return null;
  return (
    <span
      className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-black"
      style={{
        backgroundColor: outline ? "transparent" : background,
        color,
        borderColor: outline ? color : background,
      }}
    >
      {text}
      <ArrowRight className="h-3.5 w-3.5" />
    </span>
  );
}
