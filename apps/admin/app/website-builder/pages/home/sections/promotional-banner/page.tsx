"use client";

import Link from "next/link";
import {
  ExternalLink,
  ImageIcon,
  Monitor,
  Palette,
  RefreshCw,
  Rocket,
  Save,
  Smartphone,
  Sparkles,
  Tablet,
  Type,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { AdminLayout } from "../../../../../components/AdminLayout";
import { AuthGuard } from "../../../../../components/AuthGuard";
import { ImageUploadField } from "../../../../../components/ImageUploadField";
import { apiFetch } from "../../../../../lib/api";
import type {
  PageSection,
  PageSectionDetailResponse,
  PageSectionListResponse,
} from "../../../../../page-builder/home/types";

type BannerPresetId = "sale" | "collection" | "seasonal" | "shipping" | "image_only";
type BannerLayout = "overlay" | "split" | "centered" | "minimal";
type SectionWidth = "full" | "wide" | "contained";
type BannerHeight = "compact" | "standard" | "tall";
type TextPosition = "left" | "center" | "right";
type OverlayStrength = "none" | "light" | "medium" | "dark";
type TextColorMode = "light" | "dark";
type ButtonStyle = "solid" | "outline" | "minimal";
type ImageFocalPoint = "center" | "top" | "bottom" | "left" | "right";
type PreviewDevice = "desktop" | "tablet" | "mobile";
type EditorStep = "setup" | "content" | "media" | "design" | "publish";

type PromotionalBannerForm = {
  isActive: boolean;
  internalName: string;
  eyebrow: string;
  headline: string;
  description: string;
  desktopImage: string;
  mobileImage: string;
  imageAlt: string;
  primaryButtonText: string;
  primaryButtonLink: string;
  secondaryButtonText: string;
  secondaryButtonLink: string;
  sortOrder: string;
  preset: BannerPresetId;
  bannerLayout: BannerLayout;
  sectionWidth: SectionWidth;
  bannerHeight: BannerHeight;
  textPosition: TextPosition;
  overlayStrength: OverlayStrength;
  textColorMode: TextColorMode;
  buttonStyle: ButtonStyle;
  imageFocalPoint: ImageFocalPoint;
  openInNewTab: boolean;
};

type BannerPreset = {
  id: BannerPresetId;
  title: string;
  description: string;
  values: Pick<
    PromotionalBannerForm,
    | "preset"
    | "bannerLayout"
    | "overlayStrength"
    | "textPosition"
    | "textColorMode"
    | "buttonStyle"
    | "bannerHeight"
    | "sectionWidth"
    | "primaryButtonText"
  >;
};

const editorSteps: Array<{
  value: EditorStep;
  label: string;
  text: string;
  icon: typeof Sparkles;
}> = [
  { value: "setup", label: "Setup", text: "Type & status", icon: Sparkles },
  { value: "content", label: "Content", text: "Copy & CTA", icon: Type },
  { value: "media", label: "Media", text: "Images & alt", icon: ImageIcon },
  { value: "design", label: "Design", text: "Layout & style", icon: Palette },
  { value: "publish", label: "Publish", text: "Review & save", icon: Rocket },
];

const emptyForm: PromotionalBannerForm = {
  isActive: true,
  internalName: "Homepage Promotional Banner",
  eyebrow: "Limited offer",
  headline: "Refresh your wardrobe with the season edit",
  description: "Discover polished fashion picks made for everyday wear, events, and weekend plans.",
  desktopImage: "",
  mobileImage: "",
  imageAlt: "",
  primaryButtonText: "Shop Now",
  primaryButtonLink: "/products",
  secondaryButtonText: "",
  secondaryButtonLink: "",
  sortOrder: "40",
  preset: "sale",
  bannerLayout: "overlay",
  sectionWidth: "full",
  bannerHeight: "standard",
  textPosition: "left",
  overlayStrength: "medium",
  textColorMode: "light",
  buttonStyle: "solid",
  imageFocalPoint: "center",
  openInNewTab: false,
};

const bannerPresets: BannerPreset[] = [
  {
    id: "sale",
    title: "Sale Campaign",
    description: "Best for offers, discounts, and urgent promotions.",
    values: {
      preset: "sale",
      bannerLayout: "overlay",
      overlayStrength: "medium",
      textPosition: "left",
      textColorMode: "light",
      buttonStyle: "solid",
      bannerHeight: "standard",
      sectionWidth: "full",
      primaryButtonText: "Shop Sale",
    },
  },
  {
    id: "collection",
    title: "New Collection",
    description: "A clean editorial banner for new drops.",
    values: {
      preset: "collection",
      bannerLayout: "split",
      overlayStrength: "none",
      textPosition: "left",
      textColorMode: "dark",
      buttonStyle: "solid",
      bannerHeight: "standard",
      sectionWidth: "wide",
      primaryButtonText: "View Collection",
    },
  },
  {
    id: "seasonal",
    title: "Seasonal Edit",
    description: "A polished campaign for Eid, summer, winter, or festive edits.",
    values: {
      preset: "seasonal",
      bannerLayout: "centered",
      overlayStrength: "dark",
      textPosition: "center",
      textColorMode: "light",
      buttonStyle: "outline",
      bannerHeight: "tall",
      sectionWidth: "full",
      primaryButtonText: "Explore Edit",
    },
  },
  {
    id: "shipping",
    title: "Store Offer",
    description: "A simple banner for free shipping, COD, or service promises.",
    values: {
      preset: "shipping",
      bannerLayout: "minimal",
      overlayStrength: "none",
      textPosition: "center",
      textColorMode: "dark",
      buttonStyle: "minimal",
      bannerHeight: "compact",
      sectionWidth: "contained",
      primaryButtonText: "Learn More",
    },
  },
  {
    id: "image_only",
    title: "Image Only Banner",
    description: "Use a designed Canva or campaign banner with no text overlay.",
    values: {
      preset: "image_only",
      bannerLayout: "minimal",
      overlayStrength: "none",
      textPosition: "center",
      textColorMode: "light",
      buttonStyle: "minimal",
      bannerHeight: "standard",
      sectionWidth: "wide",
      primaryButtonText: "",
    },
  },
];

const oneOf = <T extends string>(value: unknown, allowed: readonly T[], fallback: T) => {
  return typeof value === "string" && allowed.includes(value as T) ? (value as T) : fallback;
};

const firstBoolean = (value: unknown, fallback: boolean) =>
  typeof value === "boolean" ? value : fallback;
const stringValue = (value: unknown, fallback = "") =>
  typeof value === "string" ? value : fallback;
const labelFor = (value: string) => value.replaceAll("_", " ");

const formFromSection = (section: PageSection): PromotionalBannerForm => {
  const settings = section.settings ?? {};

  return {
    isActive: section.isActive,
    internalName: section.title || emptyForm.internalName,
    eyebrow: section.subtitle,
    headline: stringValue(settings.headline, section.title || emptyForm.headline),
    description: section.description,
    desktopImage: section.image,
    mobileImage: stringValue(settings.mobileImage),
    imageAlt: stringValue(settings.imageAlt),
    primaryButtonText: section.buttonText,
    primaryButtonLink: section.buttonLink,
    secondaryButtonText: stringValue(settings.secondaryButtonText),
    secondaryButtonLink: stringValue(settings.secondaryButtonLink),
    sortOrder: String(section.sortOrder),
    preset: oneOf(
      settings.preset,
      ["sale", "collection", "seasonal", "shipping", "image_only"] as const,
      "sale",
    ),
    bannerLayout: oneOf(
      settings.bannerLayout,
      ["overlay", "split", "centered", "minimal"] as const,
      "overlay",
    ),
    sectionWidth: oneOf(settings.sectionWidth, ["full", "wide", "contained"] as const, "full"),
    bannerHeight: oneOf(
      settings.bannerHeight,
      ["compact", "standard", "tall"] as const,
      "standard",
    ),
    textPosition: oneOf(settings.textPosition, ["left", "center", "right"] as const, "left"),
    overlayStrength: oneOf(
      settings.overlayStrength,
      ["none", "light", "medium", "dark"] as const,
      "medium",
    ),
    textColorMode: oneOf(settings.textColorMode, ["light", "dark"] as const, "light"),
    buttonStyle: oneOf(settings.buttonStyle, ["solid", "outline", "minimal"] as const, "solid"),
    imageFocalPoint: oneOf(
      settings.imageFocalPoint,
      ["center", "top", "bottom", "left", "right"] as const,
      "center",
    ),
    openInNewTab: firstBoolean(settings.openInNewTab, false),
  };
};

const payloadFromForm = (form: PromotionalBannerForm) => ({
  pageKey: "home",
  type: "banner",
  title: form.internalName.trim() || "Homepage Promotional Banner",
  subtitle: form.eyebrow.trim(),
  description: form.description.trim(),
  image: form.desktopImage.trim(),
  buttonText: form.primaryButtonText.trim(),
  buttonLink: form.primaryButtonLink.trim(),
  dataSource: "manual",
  linkedCategory: null,
  linkedProducts: [],
  linkedBanner: null,
  layout:
    form.bannerLayout === "split"
      ? "split"
      : form.bannerLayout === "minimal"
        ? "compact"
        : "full_bleed",
  sortOrder: Number(form.sortOrder),
  isActive: form.isActive,
  settings: {
    preset: form.preset,
    headline: form.headline.trim(),
    mobileImage: form.mobileImage.trim(),
    imageAlt: form.imageAlt.trim(),
    secondaryButtonText: form.secondaryButtonText.trim(),
    secondaryButtonLink: form.secondaryButtonLink.trim(),
    bannerLayout: form.bannerLayout,
    sectionWidth: form.sectionWidth,
    bannerHeight: form.bannerHeight,
    textPosition: form.textPosition,
    overlayStrength: form.overlayStrength,
    textColorMode: form.textColorMode,
    buttonStyle: form.buttonStyle,
    imageFocalPoint: form.imageFocalPoint,
    openInNewTab: form.openInNewTab,
  },
});

export default function PromotionalBannerPage() {
  const [section, setSection] = useState<PageSection | null>(null);
  const [form, setForm] = useState<PromotionalBannerForm>(emptyForm);
  const [previewDevice, setPreviewDevice] = useState<PreviewDevice>("desktop");
  const [editorStep, setEditorStep] = useState<EditorStep>("setup");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const editorStepIndex = editorSteps.findIndex((step) => step.value === editorStep);
  const isImageOnly = form.preset === "image_only";
  const hasExternalPrimaryLink = form.primaryButtonLink.trim().startsWith("http");

  const imageStatus = useMemo(() => {
    if (form.desktopImage && form.mobileImage) return "Desktop + Mobile";
    if (form.desktopImage) return "Desktop Ready";
    if (form.preset === "shipping") return "Optional";
    return "Missing";
  }, [form.desktopImage, form.mobileImage, form.preset]);

  const validationMessage = useMemo(() => {
    if (isUploading) return "Please wait for image upload to finish before saving.";
    if (!form.internalName.trim()) return "Internal section name is required.";
    if (!isImageOnly && !form.headline.trim()) return "Headline is required for this banner type.";
    if (!form.desktopImage.trim() && form.preset !== "shipping")
      return "Add a desktop banner image for a professional storefront result.";
    if (form.primaryButtonText.trim() && !form.primaryButtonLink.trim())
      return "Primary button link is required when primary button text is added.";
    if (form.secondaryButtonText.trim() && !form.secondaryButtonLink.trim())
      return "Secondary button link is required when secondary button text is added.";
    if (!Number.isFinite(Number(form.sortOrder))) return "Sort order must be a valid number.";
    return "";
  }, [form, isUploading, isImageOnly]);

  const loadSection = async () => {
    setIsLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({
        page: "1",
        limit: "20",
        pageKey: "home",
        type: "banner",
        sortBy: "sortOrder",
        sortOrder: "asc",
      });
      const response = await apiFetch<PageSectionListResponse>(
        `/api/page-sections?${query.toString()}`,
      );
      const currentSection = response.data?.sections?.[0] ?? null;
      setSection(currentSection);
      setForm(currentSection ? formFromSection(currentSection) : emptyForm);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Unable to load Promotional Banner section.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadSection();
  }, []);

  const updateForm = (field: keyof PromotionalBannerForm, value: string | boolean) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const applyPreset = (preset: BannerPreset) => {
    setForm((current) => ({ ...current, ...preset.values }));
    setMessage(`${preset.title} preset applied.`);
    setError("");
  };

  const copyPrimaryLinkToSecondary = () => {
    setForm((current) => ({
      ...current,
      secondaryButtonLink: current.secondaryButtonLink || current.primaryButtonLink,
      secondaryButtonText: current.secondaryButtonText || "View More",
    }));
  };

  const saveSection = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    setError("");

    if (validationMessage) {
      setError(validationMessage);
      return;
    }

    setIsSaving(true);
    try {
      if (section) {
        await apiFetch<PageSectionDetailResponse>(`/api/page-sections/${section._id}`, {
          method: "PATCH",
          body: JSON.stringify(payloadFromForm(form)),
        });
        setMessage("Promotional Banner saved.");
      } else {
        await apiFetch<PageSectionDetailResponse>("/api/page-sections", {
          method: "POST",
          body: JSON.stringify(payloadFromForm(form)),
        });
        setMessage("Promotional Banner created.");
      }
      await loadSection();
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : "Unable to save Promotional Banner.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <form
          onSubmit={saveSection}
          className="mx-auto w-full max-w-[1800px] space-y-5 px-3 py-5 pb-24 sm:px-4 lg:px-5"
        >
          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl">
            <div className="flex flex-col gap-6 bg-gradient-to-br from-zinc-950 via-zinc-950 to-emerald-950/40 p-5 sm:p-6 lg:p-7 xl:flex-row xl:items-end xl:justify-between">
              <div className="min-w-0">
                <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">
                  Website Builder / Home
                </p>
                <h1 className="font-admin-heading mt-2 text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                  Promotional Banner Builder
                </h1>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">
                  Create high-converting sale, campaign, collection, seasonal, and offer banners
                  with responsive media and live preview.
                </p>
              </div>

              <div className="grid w-full gap-3 sm:grid-cols-2 xl:w-auto">
                <Link
                  href="http://localhost:3000/"
                  target="_blank"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  Preview Storefront <ExternalLink className="h-4 w-4" />
                </Link>
                <Link
                  href="/banners"
                  className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  Manage Banners
                </Link>
                <button
                  type="button"
                  onClick={() => void loadSection()}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  <RefreshCw className="h-4 w-4" /> Reload
                </button>
                <button
                  disabled={isSaving || isLoading || isUploading}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400 sm:col-span-2"
                >
                  <Save className="h-4 w-4" />
                  {isUploading ? "Uploading..." : isSaving ? "Saving..." : "Save Banner"}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-zinc-800 bg-zinc-900/60 px-5 py-3 sm:px-6">
              <StatusBadge tone={form.isActive ? "success" : "muted"}>
                {form.isActive ? "Visible" : "Hidden"}
              </StatusBadge>
              <StatusBadge tone="muted">{labelFor(form.preset)}</StatusBadge>
              <StatusBadge
                tone={form.desktopImage || form.preset === "shipping" ? "success" : "warning"}
              >
                {imageStatus}
              </StatusBadge>
              <StatusBadge tone={validationMessage ? "warning" : "success"}>
                {validationMessage ? "Needs Review" : "Ready"}
              </StatusBadge>
            </div>
          </section>

          {message ? <StatusMessage tone="success">{message}</StatusMessage> : null}
          {error ? <StatusMessage tone="error">{error}</StatusMessage> : null}
          {isLoading ? (
            <div className="rounded-3xl border border-zinc-800 bg-zinc-950 px-4 py-12 text-center text-sm font-semibold text-zinc-400">
              Loading promotional banner builder...
            </div>
          ) : null}

          {!isLoading ? (
            <>
              <nav
                aria-label="Promotional banner builder steps"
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

                    return (
                      <button
                        key={step.value}
                        type="button"
                        aria-current={active ? "step" : undefined}
                        onClick={() => setEditorStep(step.value)}
                        className={`group flex min-w-[165px] items-center gap-3 rounded-2xl border px-3 py-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 lg:min-w-0 ${active ? "border-emerald-500 bg-emerald-500/10" : "border-zinc-800 bg-zinc-900 hover:border-zinc-600"}`}
                      >
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${active ? "border-emerald-500 bg-emerald-500 text-zinc-950" : "border-zinc-700 bg-zinc-950 text-zinc-500"}`}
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
                  {editorStep === "setup" ? (
                    <BuilderStep
                      number="1"
                      title="Banner Setup"
                      description="Choose the campaign type and storefront visibility."
                    >
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {bannerPresets.map((preset) => (
                          <PresetCard
                            key={preset.id}
                            preset={preset}
                            active={form.preset === preset.id}
                            onClick={() => applyPreset(preset)}
                          />
                        ))}
                      </div>

                      <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_180px]">
                        <Input
                          label="Internal section name"
                          value={form.internalName}
                          onChange={(value) => updateForm("internalName", value)}
                          required
                        />
                        <Input
                          label="Sort order"
                          type="number"
                          value={form.sortOrder}
                          onChange={(value) => updateForm("sortOrder", value)}
                        />
                      </div>

                      <div className="mt-4">
                        <ToggleCard
                          title="Show banner on storefront"
                          description="Turn off to hide this campaign without deleting it."
                          checked={form.isActive}
                          onChange={(value) => updateForm("isActive", value)}
                        />
                      </div>
                    </BuilderStep>
                  ) : null}

                  {editorStep === "content" ? (
                    <BuilderStep
                      number="2"
                      title="Banner Content"
                      description="Keep copy short, clear, and focused on one campaign action."
                    >
                      {isImageOnly ? (
                        <div className="space-y-4">
                          <HelperCard
                            title="Content is already in your artwork"
                            text="Image-only banners hide CMS headings and buttons. Upload the finished artwork in Media, then optionally make the whole banner clickable below."
                          />
                          <Input
                            label="Banner click link"
                            value={form.primaryButtonLink}
                            onChange={(value) => updateForm("primaryButtonLink", value)}
                            placeholder="/collections/sale"
                            helper="Optional. Customers will open this destination when they click the banner."
                          />
                          {hasExternalPrimaryLink ? (
                            <ToggleCard
                              title="Open link in new tab"
                              description="Recommended for external destinations so customers keep the storefront open."
                              checked={form.openInNewTab}
                              onChange={(value) => updateForm("openInNewTab", value)}
                            />
                          ) : null}
                        </div>
                      ) : (
                        <>
                          <div className="grid gap-4 lg:grid-cols-2">
                            <Input
                              label="Eyebrow / small label"
                              value={form.eyebrow}
                              onChange={(value) => updateForm("eyebrow", value)}
                              helper={`${form.eyebrow.length}/40 recommended`}
                            />
                            <Input
                              label="Headline"
                              value={form.headline}
                              onChange={(value) => updateForm("headline", value)}
                              helper={`${form.headline.length}/80 recommended`}
                            />
                          </div>

                          <div className="mt-4">
                            <Textarea
                              label="Short description"
                              value={form.description}
                              onChange={(value) => updateForm("description", value)}
                              helper={`${form.description.length}/160 recommended`}
                            />
                          </div>

                          <div className="mt-4 grid gap-4 lg:grid-cols-2">
                            <Input
                              label="Primary button text"
                              value={form.primaryButtonText}
                              onChange={(value) => updateForm("primaryButtonText", value)}
                            />
                            <Input
                              label="Primary button link"
                              value={form.primaryButtonLink}
                              onChange={(value) => updateForm("primaryButtonLink", value)}
                              placeholder="/collections/sale"
                              helper={
                                hasExternalPrimaryLink
                                  ? "External link detected. Open in new tab is recommended."
                                  : "Use internal links like /products or /collections/sale."
                              }
                            />
                            <Input
                              label="Secondary button text"
                              value={form.secondaryButtonText}
                              onChange={(value) => updateForm("secondaryButtonText", value)}
                            />
                            <Input
                              label="Secondary button link"
                              value={form.secondaryButtonLink}
                              onChange={(value) => updateForm("secondaryButtonLink", value)}
                              placeholder="/products"
                            />
                          </div>

                          {form.primaryButtonLink && !form.secondaryButtonLink ? (
                            <button
                              type="button"
                              onClick={copyPrimaryLinkToSecondary}
                              className="mt-3 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 transition hover:border-zinc-500 hover:bg-zinc-800"
                            >
                              Copy primary link to secondary
                            </button>
                          ) : null}

                          {hasExternalPrimaryLink ? (
                            <div className="mt-4">
                              <ToggleCard
                                title="Open links in new tab"
                                description="Recommended for external links so users do not leave the storefront."
                                checked={form.openInNewTab}
                                onChange={(value) => updateForm("openInNewTab", value)}
                              />
                            </div>
                          ) : null}
                        </>
                      )}
                    </BuilderStep>
                  ) : null}

                  {editorStep === "media" ? (
                    <BuilderStep
                      number="3"
                      title="Banner Images"
                      description="Upload sharp desktop and mobile campaign images for a premium storefront result."
                    >
                      <div className="grid gap-3 lg:grid-cols-3">
                        <HelperCard
                          title="Desktop size"
                          text="Recommended 1920 x 700 for sharp wide banners."
                        />
                        <HelperCard
                          title="Mobile size"
                          text="Recommended 900 x 1200 for clean mobile crop."
                        />
                        <HelperCard
                          title="Safe area"
                          text="Keep faces, products, and important details near the center."
                        />
                      </div>

                      <div className="mt-5 grid gap-4 lg:grid-cols-2">
                        <ImageUploadField
                          label="Desktop image"
                          value={form.desktopImage}
                          onChange={(value) => updateForm("desktopImage", value)}
                          onUploadingChange={setIsUploading}
                          helperText="Use a sharp wide banner image around 1920 x 700."
                        />
                        <div className="space-y-3">
                          <ImageUploadField
                            label="Mobile image"
                            value={form.mobileImage}
                            onChange={(value) => updateForm("mobileImage", value)}
                            onUploadingChange={setIsUploading}
                            helperText="Optional. Upload vertical mobile crop around 900 x 1200."
                          />
                          {form.mobileImage ? (
                            <button
                              type="button"
                              onClick={() => updateForm("mobileImage", "")}
                              className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-300 transition hover:border-red-500/50 hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300"
                            >
                              Clear mobile image
                            </button>
                          ) : null}
                        </div>
                      </div>

                      <div className="mt-4 grid gap-4 lg:grid-cols-2">
                        <Input
                          label="Image alt text"
                          value={form.imageAlt}
                          onChange={(value) => updateForm("imageAlt", value)}
                          helper="Describe the banner image for accessibility and SEO."
                        />
                        <SelectInput
                          label="Image focal point"
                          value={form.imageFocalPoint}
                          options={[
                            ["center", "Center"],
                            ["top", "Top"],
                            ["bottom", "Bottom"],
                            ["left", "Left"],
                            ["right", "Right"],
                          ]}
                          onChange={(value) => updateForm("imageFocalPoint", value)}
                        />
                      </div>
                    </BuilderStep>
                  ) : null}

                  {editorStep === "design" ? (
                    <BuilderStep
                      number="4"
                      title="Banner Design"
                      description="Control layout, size, overlay, text color, and button treatment."
                    >
                      <div className="grid gap-3 sm:grid-cols-2">
                        <LayoutCard
                          title="Full Width Overlay"
                          description="Image with text placed over it."
                          active={form.bannerLayout === "overlay"}
                          onClick={() => updateForm("bannerLayout", "overlay")}
                        />
                        <LayoutCard
                          title="Split Image and Text"
                          description="Text and image side by side."
                          active={form.bannerLayout === "split"}
                          onClick={() => updateForm("bannerLayout", "split")}
                        />
                        <LayoutCard
                          title="Centered Sale Banner"
                          description="Centered headline over a campaign image."
                          active={form.bannerLayout === "centered"}
                          onClick={() => updateForm("bannerLayout", "centered")}
                        />
                        <LayoutCard
                          title="Minimal Image Banner"
                          description="Designed banner or quiet offer strip."
                          active={form.bannerLayout === "minimal"}
                          onClick={() => updateForm("bannerLayout", "minimal")}
                        />
                      </div>

                      <details className="mt-5 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">
                        <summary className="cursor-pointer list-none px-5 py-4 text-sm font-semibold text-white">
                          Advanced controls
                          <span className="ml-2 text-xs font-medium text-zinc-500">Optional</span>
                        </summary>
                        <div className="grid gap-4 border-t border-zinc-800 p-5 sm:grid-cols-2">
                          <SelectInput
                            label="Section width"
                            value={form.sectionWidth}
                            options={[
                              ["full", "Full"],
                              ["wide", "Wide"],
                              ["contained", "Contained"],
                            ]}
                            onChange={(value) => updateForm("sectionWidth", value)}
                          />
                          <SelectInput
                            label="Banner height"
                            value={form.bannerHeight}
                            options={[
                              ["compact", "Compact"],
                              ["standard", "Standard"],
                              ["tall", "Tall"],
                            ]}
                            onChange={(value) => updateForm("bannerHeight", value)}
                          />
                          <SelectInput
                            label="Text position"
                            value={form.textPosition}
                            options={[
                              ["left", "Left"],
                              ["center", "Center"],
                              ["right", "Right"],
                            ]}
                            onChange={(value) => updateForm("textPosition", value)}
                          />
                          <SelectInput
                            label="Overlay strength"
                            value={form.overlayStrength}
                            options={[
                              ["none", "None"],
                              ["light", "Light"],
                              ["medium", "Medium"],
                              ["dark", "Dark"],
                            ]}
                            onChange={(value) => updateForm("overlayStrength", value)}
                          />
                          <SelectInput
                            label="Text color"
                            value={form.textColorMode}
                            options={[
                              ["light", "Light"],
                              ["dark", "Dark"],
                            ]}
                            onChange={(value) => updateForm("textColorMode", value)}
                          />
                          <SelectInput
                            label="Button style"
                            value={form.buttonStyle}
                            options={[
                              ["solid", "Solid"],
                              ["outline", "Outline"],
                              ["minimal", "Minimal"],
                            ]}
                            onChange={(value) => updateForm("buttonStyle", value)}
                          />
                        </div>
                      </details>
                    </BuilderStep>
                  ) : null}

                  {editorStep === "publish" ? (
                    <BuilderStep
                      number="5"
                      title="Publish Review"
                      description="Check readiness before saving the promotional banner."
                    >
                      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        <ReadinessItem
                          label="Status"
                          value={form.isActive ? "Visible" : "Hidden"}
                          ready={form.isActive}
                        />
                        <ReadinessItem
                          label="Desktop Image"
                          value={
                            form.desktopImage
                              ? "Added"
                              : form.preset === "shipping"
                                ? "Optional"
                                : "Missing"
                          }
                          ready={Boolean(form.desktopImage || form.preset === "shipping")}
                        />
                        <ReadinessItem
                          label="Mobile Image"
                          value={form.mobileImage ? "Added" : "Optional"}
                          ready
                        />
                        <ReadinessItem
                          label="CTA Link"
                          value={
                            form.primaryButtonLink
                              ? "Ready"
                              : form.primaryButtonText
                                ? "Missing"
                                : "Optional"
                          }
                          ready={Boolean(form.primaryButtonLink || !form.primaryButtonText)}
                        />
                        <ReadinessItem
                          label="Text"
                          value={isImageOnly ? "Image Only" : form.headline ? "Ready" : "Missing"}
                          ready={Boolean(isImageOnly || form.headline)}
                        />
                        <ReadinessItem
                          label="Sort Order"
                          value={form.sortOrder || "Missing"}
                          ready={Number.isFinite(Number(form.sortOrder))}
                        />
                      </div>

                      {validationMessage ? (
                        <StatusMessage tone="error">{validationMessage}</StatusMessage>
                      ) : (
                        <StatusMessage tone="success">Banner is ready to save.</StatusMessage>
                      )}

                      <div className="mt-5 flex flex-col gap-3 rounded-2xl rounded-2xl border border-zinc-800 bg-zinc-900 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-sm font-semibold text-white">
                            {section ? "Save Promotional Banner" : "Create Promotional Banner"}
                          </p>
                          <p className="mt-1 text-xs leading-5 text-zinc-500">
                            This saves content, media, layout, CTA, and visibility settings.
                          </p>
                        </div>
                        <button
                          disabled={isSaving || isLoading || isUploading}
                          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400"
                        >
                          <Save className="h-4 w-4" />
                          {isUploading
                            ? "Uploading..."
                            : isSaving
                              ? "Saving..."
                              : "Save Promotional Banner"}
                        </button>
                      </div>
                    </BuilderStep>
                  ) : null}

                  <section className="sticky bottom-3 z-20 overflow-hidden rounded-3xl border border-zinc-700 bg-zinc-950/95 p-3 shadow-2xl backdrop-blur sm:bottom-4 sm:p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm font-semibold text-white">
                          Step {editorStepIndex + 1} of {editorSteps.length}
                        </p>
                        <p className="mt-1 text-xs text-zinc-500">
                          Preview updates instantly. Save when everything looks correct.
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {editorStepIndex > 0 ? (
                          <button
                            type="button"
                            onClick={() => setEditorStep(editorSteps[editorStepIndex - 1]!.value)}
                            className="min-h-11 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                          >
                            Previous
                          </button>
                        ) : null}

                        {editorStepIndex < editorSteps.length - 1 ? (
                          <button
                            type="button"
                            onClick={() => setEditorStep(editorSteps[editorStepIndex + 1]!.value)}
                            className="min-h-11 rounded-2xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                          >
                            Continue
                          </button>
                        ) : (
                          <button
                            disabled={isSaving || isLoading || isUploading}
                            className="min-h-11 rounded-2xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400"
                          >
                            {isSaving ? "Saving..." : "Save"}
                          </button>
                        )}
                      </div>
                    </div>
                  </section>
                </div>

                <aside className="min-w-0 space-y-5 xl:sticky xl:top-24 xl:h-fit">
                  <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl">
                    <div className="flex flex-col gap-4 border-b border-zinc-800 bg-zinc-900 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
                      <div>
                        <p className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-emerald-400">
                          Responsive Canvas
                        </p>
                        <h2 className="font-admin-heading mt-1 text-xl font-semibold text-white">
                          Live Preview
                        </h2>
                      </div>

                      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-zinc-950 p-1">
                        <DeviceButton
                          icon={Monitor}
                          label="Desktop"
                          active={previewDevice === "desktop"}
                          onClick={() => setPreviewDevice("desktop")}
                        />
                        <DeviceButton
                          icon={Tablet}
                          label="Tablet"
                          active={previewDevice === "tablet"}
                          onClick={() => setPreviewDevice("tablet")}
                        />
                        <DeviceButton
                          icon={Smartphone}
                          label="Mobile"
                          active={previewDevice === "mobile"}
                          onClick={() => setPreviewDevice("mobile")}
                        />
                      </div>
                    </div>

                    <div className="bg-zinc-950 p-4 sm:p-5">
                      <BannerPreview form={form} device={previewDevice} />
                    </div>
                  </section>
                </aside>
              </div>
            </>
          ) : null}
        </form>
      </AdminLayout>
    </AuthGuard>
  );
}

function BuilderStep({
  number,
  title,
  description,
  children,
}: {
  number: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl">
      <div className="flex gap-4 border-b border-zinc-800 bg-zinc-900 px-5 py-4">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-sm font-semibold text-emerald-400">
          {number}
        </span>
        <div className="min-w-0">
          <h2 className="font-admin-heading text-xl font-semibold text-white">{title}</h2>
          <p className="mt-1 text-sm leading-6 text-zinc-500">{description}</p>
        </div>
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

function PresetCard({
  preset,
  active,
  onClick,
}: {
  preset: BannerPreset;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-[160px] rounded-2xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${active ? "border-emerald-500 bg-emerald-500/10 text-white shadow-[inset_0_0_0_1px_rgba(16,185,129,0.2)]" : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600 hover:bg-zinc-800"}`}
    >
      <span className={`block h-14 ${active ? "bg-emerald-400/20" : "bg-zinc-800"}`} />
      <span className="mt-4 block text-sm font-semibold">{preset.title}</span>
      <span
        className={`mt-2 block text-xs leading-5 ${active ? "text-emerald-100/70" : "text-zinc-500"}`}
      >
        {preset.description}
      </span>
    </button>
  );
}

function LayoutCard({
  title,
  description,
  active,
  onClick,
}: {
  title: string;
  description: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-[130px] rounded-2xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${active ? "border-emerald-500 bg-emerald-500/10 text-white" : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600 hover:bg-zinc-800"}`}
    >
      <span className="block text-sm font-semibold">{title}</span>
      <span
        className={`mt-2 block text-xs leading-5 ${active ? "text-emerald-100/70" : "text-zinc-500"}`}
      >
        {description}
      </span>
    </button>
  );
}

function Input({
  label,
  value,
  onChange,
  helper,
  type = "text",
  required = false,
  placeholder = "",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  helper?: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-zinc-300">{label}</span>
      <input
        type={type}
        required={required}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-12 w-full rounded-2xl border border-zinc-700 bg-zinc-900 px-3.5 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      />
      {helper ? <span className="mt-1 block text-xs leading-5 text-zinc-500">{helper}</span> : null}
    </label>
  );
}

function Textarea({
  label,
  value,
  onChange,
  helper,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  helper?: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-zinc-300">{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={3}
        className="w-full rounded-2xl border border-zinc-700 bg-zinc-900 px-3.5 py-3 text-sm leading-6 text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      />
      {helper ? <span className="mt-1 block text-xs leading-5 text-zinc-500">{helper}</span> : null}
    </label>
  );
}

function SelectInput({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<[string, string]>;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-zinc-300">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-12 w-full rounded-2xl border border-zinc-700 bg-zinc-900 px-3.5 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      >
        {options.map(([optionValue, labelText]) => (
          <option key={optionValue} value={optionValue}>
            {labelText}
          </option>
        ))}
      </select>
    </label>
  );
}

function ToggleCard({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`flex w-full items-center justify-between gap-4 rounded-2xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${checked ? "border-emerald-500/40 bg-emerald-500/10" : "border-zinc-800 bg-zinc-900"}`}
    >
      <span>
        <span className="block text-sm font-semibold text-white">{title}</span>
        <span className="mt-1 block text-xs leading-5 text-zinc-500">{description}</span>
      </span>
      <span
        className={`relative h-7 w-12 shrink-0 rounded-full transition ${checked ? "bg-emerald-500" : "bg-zinc-700"}`}
      >
        <span
          className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition ${checked ? "left-6" : "left-1"}`}
        />
      </span>
    </button>
  );
}

function HelperCard({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
      <p className="text-sm font-semibold text-white">{title}</p>
      <p className="mt-1 text-xs leading-5 text-zinc-500">{text}</p>
    </div>
  );
}

function StatusMessage({ tone, children }: { tone: "success" | "error"; children: ReactNode }) {
  const className =
    tone === "success"
      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
      : "border-red-500/30 bg-red-500/10 text-red-400";
  return (
    <div className={`rounded-2xl border p-4 text-sm font-semibold ${className}`}>{children}</div>
  );
}

function StatusBadge({
  tone,
  children,
}: {
  tone: "success" | "warning" | "muted";
  children: ReactNode;
}) {
  const className =
    tone === "success"
      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
      : tone === "warning"
        ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
        : "border-zinc-700 bg-zinc-800 text-zinc-400";
  return (
    <span
      className={`rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-wider ${className}`}
    >
      {children}
    </span>
  );
}

function ReadinessItem({ label, value, ready }: { label: string; value: string; ready: boolean }) {
  return (
    <div
      className={`rounded-2xl border p-3 ${ready ? "border-emerald-500/30 bg-emerald-500/10" : "border-amber-500/30 bg-amber-500/10"}`}
    >
      <span className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
        {label}
      </span>
      <span
        className={`mt-1 block text-sm font-semibold ${ready ? "text-emerald-400" : "text-amber-300"}`}
      >
        {value}
      </span>
    </div>
  );
}

function DeviceButton({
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
      className={`flex min-h-10 items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${active ? "bg-emerald-500 text-zinc-950" : "text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"}`}
    >
      <Icon className="h-3.5 w-3.5" />
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

function BannerPreview({ form, device }: { form: PromotionalBannerForm; device: PreviewDevice }) {
  const isMobile = device === "mobile";
  const image = isMobile && form.mobileImage ? form.mobileImage : form.desktopImage;
  const deviceClass = isMobile
    ? "mx-auto max-w-[330px]"
    : device === "tablet"
      ? "mx-auto max-w-[620px]"
      : "max-w-full";
  const heightClass = isMobile
    ? "min-h-[460px]"
    : form.bannerHeight === "compact"
      ? "min-h-[220px]"
      : form.bannerHeight === "tall"
        ? "min-h-[430px]"
        : "min-h-[330px]";
  const textClass = form.textColorMode === "dark" ? "text-slate-950" : "text-white";
  const textAlign =
    form.textPosition === "center"
      ? "text-center items-center"
      : form.textPosition === "right"
        ? "text-right items-end"
        : "text-left items-start";
  const overlay =
    form.overlayStrength === "dark"
      ? "bg-black/60"
      : form.overlayStrength === "medium"
        ? "bg-black/40"
        : form.overlayStrength === "light"
          ? "bg-black/20"
          : "";
  const position =
    form.imageFocalPoint === "top"
      ? "center top"
      : form.imageFocalPoint === "bottom"
        ? "center bottom"
        : form.imageFocalPoint === "left"
          ? "left center"
          : form.imageFocalPoint === "right"
            ? "right center"
            : "center center";
  const showText = form.preset !== "image_only";

  if (form.bannerLayout === "split" && !isMobile) {
    return (
      <div
        className={`overflow-hidden rounded-2xl border border-zinc-200 bg-white p-3 shadow-xl transition-all duration-300 ${deviceClass}`}
      >
        <div className={`grid overflow-hidden rounded-xl bg-slate-100 ${heightClass} grid-cols-2`}>
          <PreviewText
            form={form}
            showText={showText}
            className="relative flex justify-center bg-white p-8 text-slate-950"
            alignClass={textAlign}
          />
          <PreviewImage image={image} alt={form.imageAlt || form.headline} position={position} />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`overflow-hidden rounded-2xl border border-zinc-200 bg-white p-3 shadow-xl transition-all duration-300 ${deviceClass}`}
    >
      <div className={`relative overflow-hidden rounded-xl bg-slate-200 ${heightClass}`}>
        <PreviewImage
          image={image}
          alt={form.imageAlt || form.headline}
          position={position}
          absolute
        />
        {overlay ? <div className={`absolute inset-0 ${overlay}`} /> : null}
        <PreviewText
          form={form}
          showText={showText}
          className={`absolute inset-0 flex justify-center p-6 ${textClass}`}
          alignClass={textAlign}
        />
      </div>
    </div>
  );
}

function PreviewImage({
  image,
  alt,
  position,
  absolute = false,
}: {
  image: string;
  alt: string;
  position: string;
  absolute?: boolean;
}) {
  const className = absolute
    ? "absolute inset-0 h-full w-full object-cover"
    : "h-full w-full object-cover";
  return image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={image}
      alt={alt || "Promotional banner preview"}
      className={className}
      style={{ objectPosition: position }}
    />
  ) : (
    <div
      className={`${absolute ? "absolute inset-0" : "h-full"} grid place-items-center bg-gradient-to-br from-zinc-200 to-zinc-300 text-center`}
    >
      <div>
        <ImageIcon className="mx-auto h-9 w-9 text-zinc-400" />
        <p className="mt-2 text-xs font-bold uppercase tracking-wide text-zinc-500">
          No image selected
        </p>
      </div>
    </div>
  );
}

function PreviewText({
  form,
  showText,
  className,
  alignClass,
}: {
  form: PromotionalBannerForm;
  showText: boolean;
  className: string;
  alignClass: string;
}) {
  if (!showText) return null;

  return (
    <div className={`${className} ${alignClass}`}>
      <div className="max-w-md">
        {form.eyebrow ? (
          <p className="text-[10px] font-black uppercase tracking-[0.24em] opacity-80">
            {form.eyebrow}
          </p>
        ) : null}
        <h3 className="mt-2 font-serif text-2xl font-semibold leading-tight sm:text-3xl">
          {form.headline || "Promotional headline"}
        </h3>
        {form.description ? (
          <p className="mt-3 text-sm leading-6 opacity-85">{form.description}</p>
        ) : null}
        <div className="mt-5 flex flex-wrap gap-2">
          {form.primaryButtonText ? (
            <PreviewButton styleType={form.buttonStyle}>{form.primaryButtonText}</PreviewButton>
          ) : null}
          {form.secondaryButtonText ? (
            <PreviewButton styleType="outline">{form.secondaryButtonText}</PreviewButton>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function PreviewButton({ styleType, children }: { styleType: ButtonStyle; children: ReactNode }) {
  const className =
    styleType === "minimal"
      ? "border-b border-current px-1 py-1 text-current"
      : styleType === "outline"
        ? "rounded-xl border border-current bg-transparent px-5 py-2 text-current"
        : "rounded-xl bg-white px-5 py-2 text-slate-950";

  return (
    <span className={`inline-flex text-xs font-black uppercase tracking-[0.18em] ${className}`}>
      {children}
    </span>
  );
}
