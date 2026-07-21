"use client";

import {
  ArrowRight,
  CalendarClock,
  ExternalLink,
  ImageIcon,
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
import { useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { AdminLayout } from "../../../../../components/AdminLayout";
import { AuthGuard } from "../../../../../components/AuthGuard";
import { ImageUploadField } from "../../../../../components/ImageUploadField";
import { apiFetch } from "../../../../../lib/api";
import type {
  HeroButtonStyle,
  HeroSection,
  HeroSectionResponse,
  HeroSlide,
  HeroStyle,
} from "./types";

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

const emptySlide: HeroSlide = {
  title: "",
  subtitle: "",
  eyebrowText: "",
  badgeText: "",
  desktopImage: "",
  mobileImage: "",
  imageAlt: "",
  primaryButtonText: "Shop Now",
  primaryButtonLink: "/products",
  secondaryButtonText: "",
  secondaryButtonLink: "",
  sortOrder: 0,
  isActive: true,
};

const fallbackHero: HeroSection = {
  _id: "",
  pageKey: "home",
  sectionKey: "hero",
  sectionName: "Homepage Hero",
  isEnabled: true,
  heroStyle: "background_image",
  heroHeight: "large",
  contentWidth: "contained",
  textPosition: "center_left",
  textAlign: "left",
  eyebrowText: "New Collection",
  title: "Discover Elegant Fashion for Every Occasion",
  highlightedText: "",
  subtitle:
    "Explore premium clothing, everyday styles, and curated collections designed for modern fashion stores.",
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
const fieldClass =
  "min-h-12 w-full rounded-2xl border border-zinc-700 bg-zinc-900 px-3.5 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20";
const textareaClass =
  "w-full rounded-2xl border border-zinc-700 bg-zinc-900 px-3.5 py-3 text-sm leading-6 text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20";

const normalizeDateInput = (value: string | null) => (value ? value.slice(0, 10) : "");
const imageGuidance =
  "For sharp full-HD hero images, upload desktop at 1920 x 900 or at least 1600px wide. Mobile: 800 x 1000. Use JPG, PNG, or WebP. Keep product/model details in the safe center area.";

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
  const desktopWidth =
    hero.heroStyle === "designed_banner" ? hero.desktopImageWidth : hero.desktopImageWidth;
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

const previewHeightClass = (
  size: HeroSection["heroSize"],
  device: "desktop" | "tablet" | "mobile",
) => {
  if (device === "mobile") {
    return {
      compact: "h-[330px]",
      standard: "h-[430px]",
      tall: "h-[500px]",
      screen: "h-[560px]",
    }[size];
  }

  if (device === "tablet") {
    return {
      compact: "h-[280px]",
      standard: "h-[360px]",
      tall: "h-[430px]",
      screen: "h-[500px]",
    }[size];
  }

  return {
    compact: "h-[260px]",
    standard: "h-[330px]",
    tall: "h-[420px]",
    screen: "h-[500px]",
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
  const contrastWarning =
    form.enableOverlay && form.overlayOpacity < 20 && form.textColor.toLowerCase() === "#ffffff";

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
      setForm(withHeroDefaults(response.data?.hero));
      setHasSelectedStyle(Boolean(response.data?.hero?.heroStyle ?? fallbackHero.heroStyle));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load hero section.");
    } finally {
      setIsLoading(false);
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
    if (form.showPrimaryButton && !form.primaryButtonText)
      return "Please enter primary button text.";
    if (form.showPrimaryButton && !form.primaryButtonLink)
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
          slides: form.slides.map(({ _id, ...slide }) => slide),
        }),
      });
      setForm(withHeroDefaults(response.data?.hero));
      setMessage("Hero section updated successfully.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save hero section.");
    } finally {
      setIsSaving(false);
    }
  };

  const applyTemplate = (values: Partial<HeroSection>) => {
    setForm((current) => ({ ...current, ...values, showSecondaryButton: true }));
    setHasSelectedStyle(true);
    setMessage("Starter template applied. Review the copy and images, then save.");
    setError("");
  };

  const addSlide = () => {
    setForm((current) => ({
      ...current,
      slides: [...current.slides, { ...emptySlide, sortOrder: current.slides.length }],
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

  return (
    <AuthGuard>
      <AdminLayout>
        <form
          onSubmit={saveHero}
          className="mx-auto w-full max-w-[1800px] space-y-5 px-3 py-5 pb-24 sm:px-4 lg:px-5"
        >
          <section className="relative overflow-hidden rounded-3xl border border-zinc-800 bg-gradient-to-br from-zinc-950 via-zinc-950 to-emerald-950/40 shadow-2xl">
            <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />
            <div className="relative flex flex-col gap-6 p-5 sm:p-6 lg:p-7 xl:flex-row xl:items-end xl:justify-between">
              <div className="min-w-0">
                <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">
                  Website Builder / Home
                </p>
                <h1 className="font-admin-heading mt-2 text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                  Hero Section Builder
                </h1>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">
                  Shape the first impression of your storefront with focused content, campaign
                  media, and responsive controls.
                </p>
              </div>
              <div className="grid w-full gap-3 sm:grid-cols-2 xl:w-auto">
                <a
                  href="/site-builder/home"
                  className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-center text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  Back to Website Builder
                </a>
                <a
                  href="http://localhost:3000/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  View Storefront <ExternalLink className="h-4 w-4" />
                </a>
                <button
                  type="button"
                  onClick={() => void loadHero()}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  <RefreshCw className="h-4 w-4" /> Reload
                </button>
                <button
                  disabled={isSaving || isUploading || isLoading}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400"
                >
                  <Save className="h-4 w-4" />
                  {isUploading ? "Uploading..." : isSaving ? "Saving..." : "Publish / Save Hero"}
                </button>
              </div>
            </div>
            {hasSelectedStyle ? (
              <div className="flex flex-wrap gap-2 border-t border-zinc-800 bg-zinc-900/60 px-5 py-3 sm:px-6">
                <span
                  className={`rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-wider ${form.isEnabled ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400" : "border-zinc-700 bg-zinc-800 text-zinc-400"}`}
                >
                  {form.isEnabled ? "Visible" : "Hidden"}
                </span>
                <span className="rounded-full border border-zinc-700 bg-zinc-800 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-300">
                  {labelFor(form.heroStyle)}
                </span>
                <span className="rounded-full border border-zinc-700 bg-zinc-800 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  Updated after save
                </span>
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
              <nav
                aria-label="Hero builder steps"
                className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl"
              >
                <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-4">
                  <p className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-emerald-400">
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

              <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(380px,440px)]">
                <div className="space-y-6">
                  {editorStep === "setup" && hasSelectedStyle ? (
                    <Panel
                      title="Hero Status"
                      text="Control whether the hero is visible on the storefront."
                    >
                      <div className="grid gap-4 md:grid-cols-[240px_minmax(0,1fr)]">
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

                  {editorStep === "setup" ? (
                    <Panel
                      title="Hero Layout Style"
                      text="Choose the hero layout that best fits this client or campaign."
                    >
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {heroStyleCards.map((card) => {
                          const Icon = card.icon;
                          const isActive = form.heroStyle === card.value;
                          return (
                            <button
                              type="button"
                              key={card.value}
                              onClick={() => {
                                updateField("heroStyle", card.value);
                                setHasSelectedStyle(true);
                              }}
                              className={`group min-h-[142px] rounded-2xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${isActive ? "border-emerald-500 bg-emerald-500/10 text-white shadow-[inset_0_0_0_1px_rgba(16,185,129,0.2)]" : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600 hover:bg-zinc-800"}`}
                            >
                              <span
                                className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${isActive ? "border-emerald-500/50 bg-emerald-500 text-zinc-950" : "border-zinc-700 bg-zinc-950 text-zinc-400 group-hover:text-white"}`}
                              >
                                <Icon className="h-4 w-4" />
                              </span>
                              <p className="mt-4 text-sm font-semibold leading-5">{card.title}</p>
                              <p
                                className={`mt-1 text-xs leading-5 ${isActive ? "text-emerald-100/70" : "text-zinc-500"}`}
                              >
                                {card.text}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                      {hasSelectedStyle ? (
                        <div className="mt-4 grid gap-3 md:grid-cols-4">
                          <Select
                            label="Hero Size"
                            value={form.heroSize}
                            options={["compact", "standard", "tall", "screen"]}
                            labels={{
                              compact: "Compact",
                              standard: "Standard",
                              tall: "Tall",
                              screen: "Full Screen",
                            }}
                            onChange={(value) =>
                              updateField("heroSize", value as HeroSection["heroSize"])
                            }
                          />
                          <Select
                            label="Hero Image Ratio"
                            value={form.imageRatio}
                            options={[
                              "ecommerce_16_7",
                              "wide_21_9",
                              "portrait_4_5",
                              "square_1_1",
                              "natural",
                            ]}
                            labels={{
                              ecommerce_16_7: "E-commerce Hero",
                              wide_21_9: "Wide Campaign",
                              portrait_4_5: "Portrait",
                              square_1_1: "Square",
                              natural: "Natural Image",
                            }}
                            onChange={(value) =>
                              updateField("imageRatio", value as HeroSection["imageRatio"])
                            }
                          />
                          <Select
                            label="Content Width"
                            value={form.contentWidth}
                            options={["contained", "full_width"]}
                            onChange={(value) =>
                              updateField("contentWidth", value as HeroSection["contentWidth"])
                            }
                          />
                          {needsTextPosition ? (
                            <Select
                              label="Text Position"
                              value={form.textPosition}
                              options={[
                                "top_left",
                                "top_center",
                                "top_right",
                                "center_left",
                                "center",
                                "center_right",
                                "bottom_left",
                                "bottom_center",
                                "bottom_right",
                              ]}
                              onChange={(value) =>
                                updateField("textPosition", value as HeroSection["textPosition"])
                              }
                            />
                          ) : null}
                          {needsTextAlignment ? (
                            <Select
                              label="Text Alignment"
                              value={form.textAlign}
                              options={["left", "center", "right"]}
                              onChange={(value) =>
                                updateField("textAlign", value as HeroSection["textAlign"])
                              }
                            />
                          ) : null}
                        </div>
                      ) : (
                        <div className="mt-4 border border-dashed border-zinc-700 bg-zinc-900 px-4 py-5 text-sm font-semibold text-zinc-400">
                          Choose one layout style to continue. The builder will then show only the
                          fields needed for that style.
                        </div>
                      )}
                    </Panel>
                  ) : null}

                  {editorStep === "setup" && hasSelectedStyle && !isDesignedBanner ? (
                    <Panel
                      title="Start with a Template"
                      text="Choose a professional fashion-store starting point, then replace images and copy."
                    >
                      <div className="grid gap-3 md:grid-cols-3">
                        {starterTemplates.map((template) => (
                          <button
                            type="button"
                            key={template.name}
                            onClick={() => applyTemplate(template.values)}
                            className="group rounded-2xl border border-zinc-800 bg-zinc-900 p-4 text-left transition hover:border-emerald-500/60 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                          >
                            <p className="text-sm font-semibold text-white group-hover:text-emerald-400">
                              {template.name}
                            </p>
                            <p className="mt-1 text-xs leading-5 text-zinc-500">
                              Fill sample copy, buttons, and layout settings.
                            </p>
                          </button>
                        ))}
                      </div>
                    </Panel>
                  ) : null}

                  {editorStep === "content" && hasSelectedStyle && showContentFields ? (
                    <Panel
                      title="Hero Content"
                      text="Keep the message short, visual, and easy to understand."
                    >
                      <div className="grid gap-3 md:grid-cols-2">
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
                      <div className="grid gap-3 md:grid-cols-2">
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
                      <div className="grid gap-3 md:grid-cols-4">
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
                        <div className="grid gap-3 md:grid-cols-2">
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
                      <div className="grid gap-4 lg:grid-cols-2">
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
                      <div className="grid gap-3 lg:grid-cols-2">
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
                      <div className="mt-4 grid gap-3 md:grid-cols-4">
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
                        <div className="grid gap-3 md:grid-cols-2">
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
                      <div className="grid gap-5 lg:grid-cols-2">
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
                      <div className="grid gap-4 md:grid-cols-2">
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
                      <div className="grid gap-3 md:grid-cols-4">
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
                      {contrastWarning ? (
                        <div className="border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm font-semibold text-amber-300">
                          Text may be hard to read. Increase overlay opacity or choose a darker
                          image.
                        </div>
                      ) : null}
                    </Panel>
                  ) : editorStep === "design" && hasSelectedStyle && !isSlider ? (
                    <Panel title="Design" text="Simple visual controls for this layout.">
                      <div className="grid gap-3 md:grid-cols-3">
                        {!isDesignedBanner ? (
                          <ColorInput
                            label="Background Color"
                            value={form.backgroundColor}
                            onChange={(value) => updateField("backgroundColor", value)}
                          />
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
                      <div className="grid gap-3 md:grid-cols-4">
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
                            key={`${slide._id ?? "new"}-${index}`}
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
                            <div className="grid gap-3 md:grid-cols-3">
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
                              <Input
                                label="Primary Button Text"
                                value={slide.primaryButtonText}
                                onChange={(value) => updateSlide(index, "primaryButtonText", value)}
                              />
                              <Input
                                label="Primary Button Link"
                                value={slide.primaryButtonLink}
                                onChange={(value) => updateSlide(index, "primaryButtonLink", value)}
                              />
                              <Input
                                label="Secondary Button Text"
                                value={slide.secondaryButtonText}
                                onChange={(value) =>
                                  updateSlide(index, "secondaryButtonText", value)
                                }
                              />
                              <Input
                                label="Secondary Button Link"
                                value={slide.secondaryButtonLink}
                                onChange={(value) =>
                                  updateSlide(index, "secondaryButtonLink", value)
                                }
                              />
                              <Input
                                label="Sort Order"
                                type="number"
                                value={String(slide.sortOrder)}
                                onChange={(value) => updateSlide(index, "sortOrder", Number(value))}
                              />
                            </div>
                            <div className="mt-3 grid gap-3 md:grid-cols-2">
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
                            <div className="mt-3 grid gap-3 md:grid-cols-[1fr_180px]">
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
                      <div className="grid gap-3 md:grid-cols-3">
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
                      <div className="grid gap-3 md:grid-cols-3">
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

                  {hasSelectedStyle ? (
                    <div className="sticky bottom-3 z-20 flex flex-col gap-3 rounded-3xl border border-zinc-700 bg-zinc-950/95 p-3 shadow-2xl backdrop-blur sm:p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm font-semibold text-white">
                          Step {editorStepIndex + 1} of {editorSteps.length}
                        </p>
                        <p className="mt-1 text-xs text-zinc-500">
                          Changes are kept while you move through the builder.
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-3">
                        <button
                          type="button"
                          disabled={editorStepIndex === 0}
                          onClick={() =>
                            setEditorStep(editorSteps[Math.max(0, editorStepIndex - 1)]!.value)
                          }
                          className="min-h-11 rounded-2xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          Previous
                        </button>
                        {editorStepIndex < editorSteps.length - 1 ? (
                          <button
                            type="button"
                            onClick={() => setEditorStep(editorSteps[editorStepIndex + 1]!.value)}
                            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                          >
                            Continue <ArrowRight className="h-4 w-4" />
                          </button>
                        ) : (
                          <button
                            disabled={isSaving || isUploading}
                            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:opacity-50"
                          >
                            <Save className="h-4 w-4" /> Save Hero
                          </button>
                        )}
                      </div>
                    </div>
                  ) : null}
                </div>

                {hasSelectedStyle ? (
                  <aside className="min-w-0 xl:sticky xl:top-24 xl:h-fit">
                    <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
                      <div className="border-b border-zinc-800 bg-zinc-900 p-5">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-emerald-400">
                              Responsive Canvas
                            </p>
                            <h2 className="font-admin-heading mt-1 text-xl font-semibold text-white">
                              Live Preview
                            </h2>
                            <p className="mt-1 text-xs leading-5 text-zinc-500">
                              See the storefront result before publishing.
                            </p>
                          </div>
                        </div>
                        <div className="mt-4 grid grid-cols-3 gap-2">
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
                      <div className="bg-zinc-950 p-4 sm:p-5">
                        <HeroPreview hero={form} device={previewDevice} />
                      </div>
                      <div className="border-t border-zinc-800 bg-zinc-900/60 p-5">
                        <h3 className="text-sm font-semibold text-white">Storefront Readiness</h3>
                        <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-semibold text-zinc-400">
                          <ResultItem
                            label="Status"
                            value={form.isEnabled ? "Visible" : "Hidden"}
                          />
                          <ResultItem label="Layout" value={labelFor(form.heroStyle)} />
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
                          <ResultItem
                            label="SEO"
                            value={form.imageAlt ? "Alt Text Added" : "Missing"}
                          />
                          <ResultItem label="Image Quality" value={imageQualityStatus(form)} />
                        </div>
                      </div>
                    </section>
                  </aside>
                ) : null}
              </div>
            </>
          ) : null}
        </form>
      </AdminLayout>
    </AuthGuard>
  );
}

function Panel({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl">
      <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-4">
        <h2 className="font-admin-heading text-lg font-semibold text-white">{title}</h2>
        <p className="mt-1 text-sm leading-6 text-zinc-500">{text}</p>
      </div>
      <div className="space-y-4 p-4 sm:p-5">{children}</div>
    </section>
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
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  help?: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-zinc-300">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={fieldClass}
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
  value,
  options,
  labels = {},
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  labels?: Record<string, string>;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-zinc-300">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`${fieldClass} capitalize`}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {labels[option] ?? labelFor(option)}
          </option>
        ))}
      </select>
    </label>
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
      className={`flex min-h-11 items-center justify-center gap-2 rounded-2xl border text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${active ? "border-emerald-500 bg-emerald-500 text-zinc-950" : "border-zinc-700 bg-zinc-950 text-zinc-500 hover:border-zinc-500 hover:text-zinc-200"}`}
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
  const slide =
    hero.heroStyle === "slider"
      ? hero.slides.filter((item) => item.isActive).sort((a, b) => a.sortOrder - b.sortOrder)[0]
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
  const title = imageOnlySlide
    ? ""
    : isMobilePreview && hero.useMobileContent && hero.mobileTitle
      ? hero.mobileTitle
      : slide?.title || hero.title;
  const subtitle = imageOnlySlide
    ? ""
    : isMobilePreview && hero.useMobileContent && hero.mobileSubtitle
      ? hero.mobileSubtitle
      : slide?.subtitle || hero.subtitle;
  const eyebrowText = imageOnlySlide ? "" : slide?.eyebrowText || hero.eyebrowText;
  const badgeText = imageOnlySlide ? "" : slide?.badgeText || hero.badgeText;
  const image =
    device === "mobile"
      ? slide?.mobileImage ||
        hero.mobileImage ||
        hero.mobileBannerImage ||
        hero.bannerImage ||
        hero.desktopImage
      : slide?.desktopImage || hero.bannerImage || hero.desktopImage;
  const hasDesignedBanner = hero.heroStyle === "designed_banner" && image;
  const widthClass =
    device === "mobile"
      ? "mx-auto max-w-[300px]"
      : device === "tablet"
        ? "mx-auto max-w-[390px]"
        : "w-full";
  const heightClass = previewHeightClass(hero.heroSize, device);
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
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image}
          alt={hero.imageAlt || title}
          className={`block w-full ${heightClass} ${designedFitClass}`}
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

    return (
      <div
        className={`${widthClass} overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm`}
      >
        <div className={`grid ${splitGridClass}`}>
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
          <div className={`${copyOrderClass} flex ${heightClass} items-center bg-slate-950 p-6`}>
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
        className={`relative flex ${heightClass} overflow-hidden p-6`}
        style={{ backgroundColor: hero.backgroundColor }}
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
              {hero.showPrimaryButton ? (
                <PreviewButton
                  text={
                    isMobilePreview && hero.useMobileContent && hero.mobilePrimaryButtonText
                      ? hero.mobilePrimaryButtonText
                      : slide?.primaryButtonText || hero.primaryButtonText
                  }
                  background={hero.primaryButtonBackgroundColor}
                  color={hero.primaryButtonTextColor}
                />
              ) : null}
              {hero.showSecondaryButton ? (
                <PreviewButton
                  text={
                    isMobilePreview && hero.useMobileContent && hero.mobileSecondaryButtonText
                      ? hero.mobileSecondaryButtonText
                      : slide?.secondaryButtonText || hero.secondaryButtonText
                  }
                  background={hero.secondaryButtonBackgroundColor}
                  color={hero.secondaryButtonTextColor}
                  outline
                />
              ) : null}
            </div>
            {hero.heroStyle === "slider" && hero.slides.length ? (
              <p className="mt-4 text-xs font-bold opacity-70">
                {hero.slides.filter((item) => item.isActive).length} active slide(s)
              </p>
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
