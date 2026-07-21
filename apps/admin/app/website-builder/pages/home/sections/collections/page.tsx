"use client";

import Link from "next/link";
import { ExternalLink, FolderHeart, Palette, Rocket, Type } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { AdminLayout } from "../../../../../components/AdminLayout";
import { AuthGuard } from "../../../../../components/AuthGuard";
import { apiFetch } from "../../../../../lib/api";
import type { Collection, CollectionListResponse } from "../../../../../collections/types";
import type {
  PageSection,
  PageSectionDetailResponse,
  PageSectionListResponse,
} from "../../../../../page-builder/home/types";

type TitleDisplayMode = "hidden" | "always" | "hover";
type DesktopColumns = "2" | "3" | "4";
type MobileColumns = "1" | "2";
type AspectRatio = "4/5" | "3/4" | "1/1" | "4/3";
type OverlayStrength = "light" | "medium" | "dark";
type ImageFit = "cover" | "contain";
type ImageFocalPoint = "center" | "top" | "bottom" | "left" | "right";
type HeadingAlign = "center" | "left";
type GridGap = "compact" | "normal" | "spacious";
type BorderRadius = "small" | "medium" | "large";
type SectionWidth = "full" | "wide" | "contained";
type CardStyle = "editorial" | "boutique" | "minimal";
type PreviewDevice = "desktop" | "tablet" | "mobile";
type EditorStep = "collections" | "content" | "style" | "publish";

const editorSteps: Array<{
  value: EditorStep;
  label: string;
  text: string;
  icon: typeof FolderHeart;
}> = [
  { value: "collections", label: "Collections", text: "Cards & images", icon: FolderHeart },
  { value: "content", label: "Content", text: "Heading & labels", icon: Type },
  { value: "style", label: "Style", text: "Layout & display", icon: Palette },
  { value: "publish", label: "Publish", text: "Visibility & save", icon: Rocket },
];

type CollectionSectionForm = {
  isActive: boolean;
  title: string;
  subtitle: string;
  description: string;
  showDescription: boolean;
  buttonText: string;
  sortOrder: string;
  titleDisplayMode: TitleDisplayMode;
  desktopColumns: DesktopColumns;
  mobileColumns: MobileColumns;
  aspectRatio: AspectRatio;
  overlayStrength: OverlayStrength;
  showButton: boolean;
  imageFit: ImageFit;
  imageFocalPoint: ImageFocalPoint;
  headingAlign: HeadingAlign;
  gridGap: GridGap;
  borderRadius: BorderRadius;
  sectionWidth: SectionWidth;
  cardStyle: CardStyle;
};

type Preset = {
  id: CardStyle;
  title: string;
  description: string;
  note: string;
  values: Pick<
    CollectionSectionForm,
    | "cardStyle"
    | "titleDisplayMode"
    | "overlayStrength"
    | "borderRadius"
    | "aspectRatio"
    | "sectionWidth"
    | "gridGap"
    | "desktopColumns"
    | "mobileColumns"
  >;
};

const emptyForm: CollectionSectionForm = {
  isActive: true,
  title: "Shop by Collection",
  subtitle: "Curated collections",
  description: "",
  showDescription: false,
  buttonText: "Shop Now",
  sortOrder: "20",
  titleDisplayMode: "hidden",
  desktopColumns: "3",
  mobileColumns: "1",
  aspectRatio: "4/5",
  overlayStrength: "medium",
  showButton: true,
  imageFit: "cover",
  imageFocalPoint: "center",
  headingAlign: "center",
  gridGap: "normal",
  borderRadius: "medium",
  sectionWidth: "full",
  cardStyle: "editorial",
};

const stylePresets: Preset[] = [
  {
    id: "editorial",
    title: "Premium Fashion",
    description: "Large image-first cards with a clean shop button.",
    note: "Best for homepage impact",
    values: {
      cardStyle: "editorial",
      titleDisplayMode: "hidden",
      overlayStrength: "medium",
      borderRadius: "medium",
      aspectRatio: "4/5",
      sectionWidth: "full",
      gridGap: "normal",
      desktopColumns: "3",
      mobileColumns: "1",
    },
  },
  {
    id: "boutique",
    title: "Clean Boutique",
    description: "Visible collection names with a softer boutique look.",
    note: "Best for clear navigation",
    values: {
      cardStyle: "boutique",
      titleDisplayMode: "always",
      overlayStrength: "medium",
      borderRadius: "large",
      aspectRatio: "3/4",
      sectionWidth: "wide",
      gridGap: "spacious",
      desktopColumns: "3",
      mobileColumns: "1",
    },
  },
  {
    id: "minimal",
    title: "Minimal Editorial",
    description: "Quiet, high-end tiles with light text treatment.",
    note: "Best for luxury styling",
    values: {
      cardStyle: "minimal",
      titleDisplayMode: "hover",
      overlayStrength: "light",
      borderRadius: "small",
      aspectRatio: "4/5",
      sectionWidth: "contained",
      gridGap: "compact",
      desktopColumns: "3",
      mobileColumns: "1",
    },
  },
];

const previewFallbackCollections: Collection[] = [
  {
    _id: "preview-eid",
    name: "Eid Edit",
    slug: "eid-edit",
    description: "Fashion collection",
    image: "",
    mobileImage: "",
    sourceType: "manual",
    linkedCategory: null,
    linkedProducts: [],
    productTags: [],
    filterCategories: [],
    filterSizes: [],
    filterColors: [],
    minPrice: null,
    maxPrice: null,
    inStockOnly: false,
    isActive: true,
    sortOrder: 1,
    metaTitle: "",
    metaDescription: "",
    metaKeywords: [],
    ogImage: "",
    layout: "editorial",
    productsPerRow: 4,
    showFilters: true,
    showSorting: true,
    bannerPosition: "top",
    createdAt: "",
    updatedAt: "",
  },
  {
    _id: "preview-western",
    name: "Western Wear",
    slug: "western-wear",
    description: "Fashion collection",
    image: "",
    mobileImage: "",
    sourceType: "category",
    linkedCategory: null,
    linkedProducts: [],
    productTags: [],
    filterCategories: [],
    filterSizes: [],
    filterColors: [],
    minPrice: null,
    maxPrice: null,
    inStockOnly: false,
    isActive: true,
    sortOrder: 2,
    metaTitle: "",
    metaDescription: "",
    metaKeywords: [],
    ogImage: "",
    layout: "editorial",
    productsPerRow: 4,
    showFilters: true,
    showSorting: true,
    bannerPosition: "top",
    createdAt: "",
    updatedAt: "",
  },
  {
    _id: "preview-sale",
    name: "Sale Collection",
    slug: "sale-collection",
    description: "Fashion collection",
    image: "",
    mobileImage: "",
    sourceType: "sale",
    linkedCategory: null,
    linkedProducts: [],
    productTags: [],
    filterCategories: [],
    filterSizes: [],
    filterColors: [],
    minPrice: null,
    maxPrice: null,
    inStockOnly: false,
    isActive: true,
    sortOrder: 3,
    metaTitle: "",
    metaDescription: "",
    metaKeywords: [],
    ogImage: "",
    layout: "editorial",
    productsPerRow: 4,
    showFilters: true,
    showSorting: true,
    bannerPosition: "top",
    createdAt: "",
    updatedAt: "",
  },
];

const firstString = (value: unknown, fallback: string) =>
  typeof value === "string" && value ? value : fallback;
const firstBoolean = (value: unknown, fallback: boolean) =>
  typeof value === "boolean" ? value : fallback;

const oneOf = <T extends string>(value: unknown, allowed: readonly T[], fallback: T) => {
  return typeof value === "string" && allowed.includes(value as T) ? (value as T) : fallback;
};

const formFromSection = (section: PageSection): CollectionSectionForm => {
  const settings = section.settings ?? {};

  return {
    isActive: section.isActive,
    title: section.title || emptyForm.title,
    subtitle: section.subtitle || emptyForm.subtitle,
    description: section.description,
    showDescription: firstBoolean(settings.showDescription, false),
    buttonText: section.buttonText || emptyForm.buttonText,
    sortOrder: String(section.sortOrder),
    titleDisplayMode: oneOf(
      settings.titleDisplayMode,
      ["hidden", "always", "hover"] as const,
      "hidden",
    ),
    desktopColumns: oneOf(settings.desktopColumns, ["2", "3", "4"] as const, "3"),
    mobileColumns: oneOf(settings.mobileColumns, ["1", "2"] as const, "1"),
    aspectRatio: oneOf(settings.aspectRatio, ["4/5", "3/4", "1/1", "4/3"] as const, "4/5"),
    overlayStrength: oneOf(
      settings.overlayStrength,
      ["light", "medium", "dark"] as const,
      "medium",
    ),
    showButton: firstBoolean(settings.showButton, true),
    imageFit: oneOf(settings.imageFit, ["cover", "contain"] as const, "cover"),
    imageFocalPoint: oneOf(
      settings.imageFocalPoint,
      ["center", "top", "bottom", "left", "right"] as const,
      "center",
    ),
    headingAlign: oneOf(settings.headingAlign, ["center", "left"] as const, "center"),
    gridGap: oneOf(settings.gridGap, ["compact", "normal", "spacious"] as const, "normal"),
    borderRadius: oneOf(settings.borderRadius, ["small", "medium", "large"] as const, "medium"),
    sectionWidth: oneOf(settings.sectionWidth, ["full", "wide", "contained"] as const, "full"),
    cardStyle: oneOf(
      settings.cardStyle,
      ["editorial", "boutique", "minimal"] as const,
      "editorial",
    ),
  };
};

const payloadFromForm = (form: CollectionSectionForm) => ({
  pageKey: "home",
  type: "collection_grid",
  title: form.title.trim(),
  subtitle: form.subtitle.trim(),
  description: form.description.trim(),
  image: "",
  buttonText: form.buttonText.trim() || "Shop Now",
  buttonLink: "",
  dataSource: "collections",
  linkedCategory: null,
  linkedProducts: [],
  linkedBanner: null,
  layout: "grid",
  sortOrder: Number(form.sortOrder),
  isActive: form.isActive,
  settings: {
    titleDisplayMode: form.titleDisplayMode,
    showDescription: form.showDescription,
    desktopColumns: form.desktopColumns,
    mobileColumns: form.mobileColumns,
    aspectRatio: form.aspectRatio,
    overlayStrength: form.overlayStrength,
    showButton: form.showButton,
    imageFit: form.imageFit,
    imageFocalPoint: form.imageFocalPoint,
    headingAlign: form.headingAlign,
    gridGap: form.gridGap,
    borderRadius: form.borderRadius,
    sectionWidth: form.sectionWidth,
    cardStyle: form.cardStyle,
  },
});

export default function HomeCollectionsSectionPage() {
  const [section, setSection] = useState<PageSection | null>(null);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [form, setForm] = useState<CollectionSectionForm>(emptyForm);
  const [previewDevice, setPreviewDevice] = useState<PreviewDevice>("desktop");
  const [editorStep, setEditorStep] = useState<EditorStep>("collections");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const activeCollections = useMemo(
    () =>
      collections
        .filter((collection) => collection.isActive)
        .sort((first, second) => first.sortOrder - second.sortOrder),
    [collections],
  );
  const previewCollections = activeCollections.length
    ? activeCollections.slice(0, 6)
    : previewFallbackCollections;
  const editorStepIndex = editorSteps.findIndex((step) => step.value === editorStep);

  const loadSection = async () => {
    setIsLoading(true);
    setError("");
    try {
      const sectionQuery = new URLSearchParams({
        page: "1",
        limit: "20",
        pageKey: "home",
        type: "collection_grid",
        sortBy: "sortOrder",
        sortOrder: "asc",
      });
      const [sectionResponse, collectionResponse] = await Promise.all([
        apiFetch<PageSectionListResponse>(`/api/page-sections?${sectionQuery.toString()}`),
        apiFetch<CollectionListResponse>("/api/collections?page=1&limit=100&isActive=true"),
      ]);
      const currentSection = sectionResponse.data?.sections?.[0] ?? null;
      setSection(currentSection);
      setCollections(collectionResponse.data?.collections ?? []);
      setForm(currentSection ? formFromSection(currentSection) : emptyForm);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Unable to load Shop by Collection section",
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadSection();
  }, []);

  const updateForm = (field: keyof CollectionSectionForm, value: string | boolean) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const applyPreset = (preset: Preset) => {
    setForm((current) => ({ ...current, ...preset.values }));
  };

  const saveSection = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    setError("");

    if (!form.title.trim()) {
      setError("Section title is required.");
      return;
    }

    setIsSaving(true);
    try {
      if (section) {
        await apiFetch<PageSectionDetailResponse>(`/api/page-sections/${section._id}`, {
          method: "PATCH",
          body: JSON.stringify(payloadFromForm(form)),
        });
        setMessage("Shop by Collection section saved.");
      } else {
        await apiFetch<PageSectionDetailResponse>("/api/page-sections", {
          method: "POST",
          body: JSON.stringify(payloadFromForm(form)),
        });
        setMessage("Shop by Collection section created.");
      }
      await loadSection();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save Shop by Collection section",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1800px] space-y-5 px-3 py-5 pb-24 sm:px-4 lg:px-5">
          <section className="relative overflow-hidden rounded-3xl border border-zinc-800 bg-gradient-to-br from-zinc-950 via-zinc-950 to-emerald-950/40 shadow-2xl">
            <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />
            <div className="relative grid gap-6 p-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:p-7">
              <div className="min-w-0">
                <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">
                  Website Builder / Home
                </p>
                <h1 className="font-admin-heading mt-2 text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                  Featured Collections
                </h1>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">
                  Curate the collection cards customers see on your homepage, then shape their
                  content and visual style.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Link
                  href="/collections"
                  className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-center text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  Manage Collections
                </Link>
                <Link
                  href="http://localhost:3000/"
                  target="_blank"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  Open Storefront <ExternalLink className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </section>

          {message ? <StatusMessage tone="success">{message}</StatusMessage> : null}
          {error ? <StatusMessage tone="error">{error}</StatusMessage> : null}

          <nav
            aria-label="Featured collections builder steps"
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
                Your changes stay in place as you move between steps.
              </p>
            </div>
            <div className="flex gap-2 overflow-x-auto p-3 md:grid md:grid-cols-4 md:gap-3 md:p-4">
              {editorSteps.map((step, index) => {
                const Icon = step.icon;
                const active = editorStep === step.value;
                return (
                  <button
                    key={step.value}
                    type="button"
                    aria-current={active ? "step" : undefined}
                    onClick={() => setEditorStep(step.value)}
                    className={`group flex min-w-[175px] items-center gap-3 rounded-2xl border px-3 py-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 md:min-w-0 ${active ? "border-emerald-500 bg-emerald-500/10 shadow-lg shadow-emerald-950/20" : "border-zinc-800 bg-zinc-900 hover:border-zinc-600"}`}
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

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(380px,440px)]">
            <form onSubmit={saveSection} className="space-y-5">
              {editorStep === "collections" ? (
                <BuilderStep
                  number="1"
                  title="Collection Cards"
                  description="These are the cards customers will click. Names, images, and slugs are managed in Commerce -> Collections."
                >
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {isLoading ? <LoadingCard /> : null}
                    {!isLoading &&
                      activeCollections
                        .slice(0, 6)
                        .map((collection) => (
                          <CollectionSourceCard key={collection._id} collection={collection} />
                        ))}
                    {!isLoading && !activeCollections.length ? (
                      <div className="border border-dashed border-zinc-700 bg-zinc-900 p-5 text-sm leading-6 text-zinc-400 sm:col-span-2 xl:col-span-3">
                        No active collections yet. Create collections and add strong images first,
                        then this section will become beautiful automatically.
                      </div>
                    ) : null}
                  </div>
                  <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm font-medium text-zinc-400">
                      <span className="font-semibold text-emerald-400">
                        {activeCollections.length}
                      </span>{" "}
                      active collection cards ready for the storefront.
                    </p>
                    <Link
                      href="/collections"
                      className="inline-flex min-h-11 items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-950 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                    >
                      Edit Collection Images
                    </Link>
                  </div>
                </BuilderStep>
              ) : null}

              {editorStep === "content" ? (
                <BuilderStep
                  number="2"
                  title="Section Text"
                  description="Keep this short. The images should do most of the selling."
                >
                  <div className="grid gap-4 lg:grid-cols-[1fr_150px]">
                    <Input
                      label="Section title"
                      value={form.title}
                      onChange={(value) => updateForm("title", value)}
                      required
                    />
                    <Input
                      label="Sort order"
                      type="number"
                      value={form.sortOrder}
                      onChange={(value) => updateForm("sortOrder", value)}
                      helper="Lower shows earlier."
                    />
                  </div>
                  <div className="mt-4 grid gap-4 lg:grid-cols-2">
                    <Input
                      label="Small label"
                      value={form.subtitle}
                      onChange={(value) => updateForm("subtitle", value)}
                      helper="Example: Shop the edit"
                    />
                    <Input
                      label="Button text"
                      value={form.buttonText}
                      onChange={(value) => updateForm("buttonText", value)}
                      helper="Example: Shop Now"
                    />
                  </div>
                  <div className="mt-4">
                    <Textarea
                      label="Optional subtitle"
                      value={form.description}
                      onChange={(value) => updateForm("description", value)}
                      helper="Use only if it improves the section. Empty is usually cleaner."
                    />
                  </div>
                  <div className="mt-4">
                    <ToggleCard
                      title="Show subtitle"
                      description="Hide this for a cleaner premium fashion homepage."
                      checked={form.showDescription}
                      onChange={(value) => updateForm("showDescription", value)}
                    />
                  </div>
                </BuilderStep>
              ) : null}

              {editorStep === "style" ? (
                <BuilderStep
                  number="3"
                  title="Choose Style"
                  description="Pick one professional preset. Advanced layout controls are available below if needed."
                >
                  <div className="grid gap-3 lg:grid-cols-3">
                    {stylePresets.map((preset) => (
                      <PresetCard
                        key={preset.id}
                        preset={preset}
                        active={form.cardStyle === preset.id}
                        onClick={() => applyPreset(preset)}
                      />
                    ))}
                  </div>
                </BuilderStep>
              ) : null}

              {editorStep === "style" ? (
                <details className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-xl">
                  <summary className="cursor-pointer list-none bg-zinc-900 px-5 py-4 text-sm font-semibold text-white">
                    Advanced layout controls
                    <span className="ml-2 text-xs font-medium text-zinc-500">Optional</span>
                  </summary>
                  <div className="border-t border-zinc-800 p-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <SelectInput
                        label="Section width"
                        value={form.sectionWidth}
                        options={[
                          ["full", "Full screen premium"],
                          ["wide", "Wide container"],
                          ["contained", "Contained"],
                        ]}
                        onChange={(value) => updateForm("sectionWidth", value)}
                      />
                      <SelectInput
                        label="Desktop columns"
                        value={form.desktopColumns}
                        options={[
                          ["2", "2 columns"],
                          ["3", "3 columns"],
                          ["4", "4 columns"],
                        ]}
                        onChange={(value) => updateForm("desktopColumns", value)}
                      />
                      <SelectInput
                        label="Mobile columns"
                        value={form.mobileColumns}
                        options={[
                          ["1", "1 column"],
                          ["2", "2 columns"],
                        ]}
                        onChange={(value) => updateForm("mobileColumns", value)}
                      />
                      <SelectInput
                        label="Image shape"
                        value={form.aspectRatio}
                        options={[
                          ["4/5", "Portrait 4:5"],
                          ["3/4", "Portrait 3:4"],
                          ["1/1", "Square"],
                          ["4/3", "Landscape"],
                        ]}
                        onChange={(value) => updateForm("aspectRatio", value)}
                      />
                      <SelectInput
                        label="Image fit"
                        value={form.imageFit}
                        options={[
                          ["cover", "Fill card"],
                          ["contain", "Show full image"],
                        ]}
                        onChange={(value) => updateForm("imageFit", value)}
                      />
                      <SelectInput
                        label="Image focus"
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
                      <SelectInput
                        label="Heading alignment"
                        value={form.headingAlign}
                        options={[
                          ["center", "Centered"],
                          ["left", "Left aligned"],
                        ]}
                        onChange={(value) => updateForm("headingAlign", value)}
                      />
                      <SelectInput
                        label="Spacing"
                        value={form.gridGap}
                        options={[
                          ["compact", "Compact"],
                          ["normal", "Normal"],
                          ["spacious", "Spacious"],
                        ]}
                        onChange={(value) => updateForm("gridGap", value)}
                      />
                      <SelectInput
                        label="Corner style"
                        value={form.borderRadius}
                        options={[
                          ["small", "Small"],
                          ["medium", "Medium"],
                          ["large", "Large"],
                        ]}
                        onChange={(value) => updateForm("borderRadius", value)}
                      />
                      <SelectInput
                        label="Overlay strength"
                        value={form.overlayStrength}
                        options={[
                          ["light", "Light"],
                          ["medium", "Medium"],
                          ["dark", "Dark"],
                        ]}
                        onChange={(value) => updateForm("overlayStrength", value)}
                      />
                      <SelectInput
                        label="Title display"
                        value={form.titleDisplayMode}
                        options={[
                          ["hidden", "Hidden"],
                          ["always", "Always visible"],
                          ["hover", "Visible on hover"],
                        ]}
                        onChange={(value) => updateForm("titleDisplayMode", value)}
                      />
                    </div>
                    <div className="mt-4">
                      <ToggleCard
                        title="Show Shop Now button"
                        description="When off, the whole image card still opens the collection."
                        checked={form.showButton}
                        onChange={(value) => updateForm("showButton", value)}
                      />
                    </div>
                    <div className="mt-4 rounded-2xl border border-sky-500/30 bg-sky-500/10 px-4 py-3 text-sm leading-6 text-sky-300">
                      Best result: use the same ratio for every collection image. For 4:5 cards,
                      upload sharp images around 1200 x 1500 pixels.
                    </div>
                  </div>
                </details>
              ) : null}

              {editorStep === "publish" ? (
                <BuilderStep
                  number="4"
                  title="Publish"
                  description="Review visibility and save the section when everything looks right."
                >
                  <ToggleCard
                    title="Show section on storefront"
                    description="Turn off to hide this section without deleting its settings."
                    checked={form.isActive}
                    onChange={(value) => updateForm("isActive", value)}
                  />
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <ReadinessItem
                      label="Collections"
                      value={`${activeCollections.length} active`}
                      ready={activeCollections.length > 0}
                    />
                    <ReadinessItem
                      label="Section title"
                      value={form.title.trim() ? "Ready" : "Missing"}
                      ready={Boolean(form.title.trim())}
                    />
                    <ReadinessItem
                      label="Status"
                      value={form.isActive ? "Visible" : "Hidden"}
                      ready={form.isActive}
                    />
                  </div>
                </BuilderStep>
              ) : null}

              <section className="sticky bottom-3 z-20 rounded-3xl border border-zinc-700 bg-zinc-950/95 p-3 shadow-[0_-16px_40px_rgba(0,0,0,0.28)] backdrop-blur sm:p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-white">
                      Step {editorStepIndex + 1} of {editorSteps.length}
                    </p>
                    <p className="text-xs leading-5 text-zinc-500">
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
                        className="min-h-11 rounded-2xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                      >
                        Continue
                      </button>
                    ) : (
                      <button
                        type="submit"
                        disabled={isSaving || isLoading}
                        className="min-h-11 rounded-2xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:bg-zinc-700 disabled:text-zinc-400"
                      >
                        {isSaving ? "Saving..." : section ? "Save Changes" : "Publish Section"}
                      </button>
                    )}
                  </div>
                </div>
              </section>
            </form>

            <aside className="min-w-0 space-y-5 xl:sticky xl:top-24 xl:h-fit">
              <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
                <div className="flex flex-col gap-4 border-b border-zinc-800 bg-zinc-900 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-emerald-400">
                      Responsive Canvas
                    </p>
                    <h2 className="font-admin-heading mt-1 text-xl font-semibold text-white">
                      Live Preview
                    </h2>
                  </div>
                  <div className="grid grid-cols-3 gap-1 rounded-2xl bg-zinc-950 p-1">
                    {(["desktop", "tablet", "mobile"] as PreviewDevice[]).map((device) => (
                      <button
                        key={device}
                        type="button"
                        onClick={() => setPreviewDevice(device)}
                        className={`min-h-10 rounded-xl px-3 py-2 text-xs font-semibold capitalize transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${previewDevice === device ? "bg-emerald-500 text-zinc-950" : "text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"}`}
                      >
                        {device}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="bg-zinc-950 p-4 sm:p-5">
                  <Preview form={form} collections={previewCollections} device={previewDevice} />
                </div>
              </section>
            </aside>
          </div>
        </div>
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

function CollectionSourceCard({ collection }: { collection: Collection }) {
  return (
    <article className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 shadow-sm">
      <div className="aspect-[4/3] bg-zinc-800">
        {collection.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={collection.image}
            alt={collection.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="grid h-full place-items-center text-xs font-semibold uppercase tracking-wide text-zinc-600">
            No image
          </div>
        )}
      </div>
      <div className="p-3">
        <p className="truncate text-sm font-semibold text-white">{collection.name}</p>
        <p className="mt-1 truncate text-xs text-zinc-500">/collections/{collection.slug}</p>
      </div>
    </article>
  );
}

function LoadingCard() {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 text-sm font-semibold text-zinc-500">
      Loading collection cards...
    </div>
  );
}

function PresetCard({
  preset,
  active,
  onClick,
}: {
  preset: Preset;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`overflow-hidden rounded-2xl border text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${active ? "border-emerald-500 bg-emerald-500/10 text-white shadow-[inset_0_0_0_1px_rgba(16,185,129,0.2)]" : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600 hover:bg-zinc-800"}`}
    >
      <div className="grid grid-cols-3 gap-1 p-3">
        {[1, 2, 3].map((item) => (
          <span
            key={item}
            className={`aspect-[4/5] ${active ? "bg-emerald-400/20" : "bg-zinc-800"}`}
          />
        ))}
      </div>
      <div className="border-t border-current/10 p-4">
        <span className="block text-sm font-semibold">{preset.title}</span>
        <span
          className={`mt-2 block text-xs leading-5 ${active ? "text-emerald-100/70" : "text-zinc-500"}`}
        >
          {preset.description}
        </span>
        <span
          className={`mt-3 inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${active ? "border-emerald-500/40 bg-emerald-500 text-zinc-950" : "border-zinc-700 bg-zinc-950 text-zinc-500"}`}
        >
          {preset.note}
        </span>
      </div>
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
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  helper?: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-zinc-300">{label}</span>
      <input
        type={type}
        required={required}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-12 w-full rounded-2xl border border-zinc-700 bg-zinc-900 px-3.5 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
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
        rows={4}
        className="w-full rounded-2xl border border-zinc-700 bg-zinc-900 px-3.5 py-3 text-sm leading-6 text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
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
      className={`flex w-full items-center justify-between gap-4 rounded-2xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${checked ? "border-emerald-500/40 bg-emerald-500/10" : "border-zinc-800 bg-zinc-900 hover:border-zinc-700"}`}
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

function StatusMessage({ tone, children }: { tone: "success" | "error"; children: ReactNode }) {
  const className =
    tone === "success"
      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
      : "border-red-500/30 bg-red-500/10 text-red-400";
  return (
    <div className={`rounded-2xl border p-4 text-sm font-semibold ${className}`}>{children}</div>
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

function Preview({
  form,
  collections,
  device,
}: {
  form: CollectionSectionForm;
  collections: Collection[];
  device: PreviewDevice;
}) {
  const headingClass = form.headingAlign === "center" ? "text-center" : "text-left";
  const deviceClass =
    device === "mobile"
      ? "mx-auto max-w-[330px]"
      : device === "tablet"
        ? "mx-auto max-w-[560px]"
        : "max-w-full";
  const gridClass =
    device === "mobile"
      ? form.mobileColumns === "2"
        ? "grid-cols-2"
        : "grid-cols-1"
      : device === "tablet"
        ? "grid-cols-2"
        : form.desktopColumns === "2"
          ? "grid-cols-2"
          : form.desktopColumns === "4"
            ? "grid-cols-4"
            : "grid-cols-3";
  const gapClass =
    form.gridGap === "compact" ? "gap-2" : form.gridGap === "spacious" ? "gap-4" : "gap-3";

  return (
    <div
      className={`overflow-hidden rounded-2xl border border-zinc-200 bg-white p-4 shadow-xl transition-all duration-300 ${deviceClass}`}
    >
      <div className={headingClass}>
        {form.subtitle ? (
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-400">
            {form.subtitle}
          </p>
        ) : null}
        <h3 className="mt-1.5 font-serif text-2xl font-semibold tracking-normal text-slate-950">
          {form.title || "Shop by Collection"}
        </h3>
        {form.description && form.showDescription ? (
          <p
            className={`mt-2 text-xs leading-5 text-slate-500 ${form.headingAlign === "center" ? "mx-auto max-w-sm" : ""}`}
          >
            {form.description}
          </p>
        ) : null}
      </div>
      <div className={`mt-5 grid ${gridClass} ${gapClass}`}>
        {collections.map((collection) => (
          <PreviewCard key={collection._id} collection={collection} form={form} device={device} />
        ))}
      </div>
    </div>
  );
}

function PreviewCard({
  collection,
  form,
  device,
}: {
  collection: Collection;
  form: CollectionSectionForm;
  device: PreviewDevice;
}) {
  const aspectClass =
    form.aspectRatio === "3/4"
      ? "aspect-[3/4]"
      : form.aspectRatio === "1/1"
        ? "aspect-square"
        : form.aspectRatio === "4/3"
          ? "aspect-[4/3]"
          : "aspect-[4/5]";
  const radiusClass =
    form.borderRadius === "small"
      ? "rounded-md"
      : form.borderRadius === "large"
        ? "rounded-2xl"
        : "rounded-xl";
  const overlayClass =
    form.overlayStrength === "dark"
      ? "from-black/85 via-black/25"
      : form.overlayStrength === "light"
        ? "from-black/45 via-black/5"
        : "from-black/68 via-black/12";
  const showTitle = form.cardStyle === "boutique" || form.titleDisplayMode !== "hidden";
  const isMinimal = form.cardStyle === "minimal";
  const isEditorial = form.cardStyle === "editorial";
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
  const compactText = device === "mobile" ? "text-[9px]" : "text-xs";

  return (
    <div
      className={`group relative overflow-hidden ${radiusClass} bg-slate-200 shadow-[0_1px_0_rgba(15,23,42,0.05)] ring-1 ring-slate-200/80`}
    >
      <div className={`relative overflow-hidden bg-slate-200 ${aspectClass}`}>
        <div
          className={`h-full w-full bg-gradient-to-br from-slate-200 to-slate-400 bg-cover bg-center transition duration-700 group-hover:scale-[1.055] ${form.imageFit === "contain" ? "bg-contain bg-no-repeat" : ""}`}
          style={{
            backgroundImage: collection.image ? `url(${collection.image})` : undefined,
            backgroundPosition: position,
          }}
        />
        <div
          className={`absolute inset-0 bg-gradient-to-b from-black/0 via-black/0 ${isMinimal ? "to-black/10" : "to-black/24"}`}
        />
        <div
          className={`absolute inset-x-0 bottom-0 h-[76%] bg-gradient-to-t ${isMinimal ? "from-black/35 via-black/5" : overlayClass} to-transparent`}
        />
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 px-2 pb-3 text-center text-white">
          {showTitle ? (
            <p
              className={`max-w-full truncate font-black uppercase tracking-[0.14em] drop-shadow ${compactText}`}
            >
              {collection.name}
            </p>
          ) : null}
          {form.showButton ? (
            <span
              className={`max-w-full truncate border px-3 py-1.5 text-[9px] font-black uppercase tracking-[0.16em] shadow-[0_10px_25px_rgba(15,23,42,0.18)] ${isMinimal ? "border-white/80 bg-transparent text-white" : "border-white bg-white text-slate-950"}`}
            >
              {firstString(form.buttonText, "Shop Now")}
            </span>
          ) : null}
        </div>
        {isEditorial ? <span className="absolute inset-x-5 bottom-2 h-px bg-white/50" /> : null}
      </div>
    </div>
  );
}
