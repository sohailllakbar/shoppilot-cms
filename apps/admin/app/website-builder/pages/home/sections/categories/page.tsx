"use client";

import Link from "next/link";
import {
  ExternalLink,
  FolderHeart,
  Monitor,
  Palette,
  Rocket,
  Smartphone,
  Tablet,
  Type,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { AdminLayout } from "../../../../../components/AdminLayout";
import { useAdminToast } from "../../../../../components/AdminToast";
import { AuthGuard } from "../../../../../components/AuthGuard";
import { apiFetch, getApiErrorMessage } from "../../../../../lib/api";
import { keepPlace, rememberSection, sectionToOpen } from "../../../../homeSection";
import { storefrontUrl } from "../../../../../lib/storefront";
import type { Category, CategoryListResponse } from "../../../../../categories/types";
import type {
  PageSection,
  PageSectionDetailResponse,
  PageSectionListResponse,
} from "../../../../../website-builder/types";
import { SaveBar, useSectionForm } from "../../../../SaveBar";
import { PhotoLinksPreview } from "../../../../SectionPreviews";
import { StandardSectionNote } from "../../../../StandardSectionNote";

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
type EditorStep = "categories" | "content" | "style" | "publish";

const editorSteps: Array<{
  value: EditorStep;
  label: string;
  text: string;
  icon: typeof FolderHeart;
}> = [
  { value: "categories", label: "Categories", text: "Cards & images", icon: FolderHeart },
  { value: "content", label: "Content", text: "Heading & labels", icon: Type },
  { value: "style", label: "Style", text: "Layout & display", icon: Palette },
  { value: "publish", label: "Publish", text: "Visibility & save", icon: Rocket },
];

type CategorySectionForm = {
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
    CategorySectionForm,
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

const emptyForm: CategorySectionForm = {
  isActive: true,
  title: "Shop by Category",
  subtitle: "",
  description: "",
  showDescription: false,
  buttonText: "Shop Now",
  sortOrder: "20",
  titleDisplayMode: "always",
  desktopColumns: "3",
  mobileColumns: "2",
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
    title: "Name and button",
    description: "The category name and a clear button on the photo.",
    note: "Best for most shops",
    values: {
      cardStyle: "editorial",
      titleDisplayMode: "always",
      overlayStrength: "medium",
      borderRadius: "medium",
      aspectRatio: "4/5",
      sectionWidth: "full",
      gridGap: "normal",
      desktopColumns: "3",
      mobileColumns: "2",
    },
  },
  {
    id: "boutique",
    title: "Name below the photo",
    description: "Nothing covers the photo. Soft corners and more space.",
    note: "Best for photos with a lot to see",
    values: {
      cardStyle: "boutique",
      titleDisplayMode: "always",
      overlayStrength: "medium",
      borderRadius: "large",
      aspectRatio: "3/4",
      sectionWidth: "wide",
      gridGap: "spacious",
      desktopColumns: "3",
      mobileColumns: "2",
    },
  },
  {
    id: "minimal",
    title: "Quiet",
    description: "The name and a thin line of text on the photo, no button.",
    note: "Best for a calm, elegant shop",
    values: {
      cardStyle: "minimal",
      titleDisplayMode: "always",
      overlayStrength: "light",
      borderRadius: "small",
      aspectRatio: "4/5",
      sectionWidth: "contained",
      gridGap: "compact",
      desktopColumns: "3",
      mobileColumns: "2",
    },
  },
];

const previewFallbackCategories: Category[] = [
  {
    _id: "preview-women",
    name: "Women",
    slug: "women",
    description: "Fashion category",
    image: "",
    isActive: true,
    sortOrder: 1,
    createdAt: "",
    updatedAt: "",
  },
  {
    _id: "preview-men",
    name: "Men",
    slug: "men",
    description: "Fashion category",
    image: "",
    isActive: true,
    sortOrder: 2,
    createdAt: "",
    updatedAt: "",
  },
  {
    _id: "preview-kids",
    name: "Kids",
    slug: "kids",
    description: "Fashion category",
    image: "",
    isActive: true,
    sortOrder: 3,
    createdAt: "",
    updatedAt: "",
  },
];

const firstBoolean = (value: unknown, fallback: boolean) =>
  typeof value === "boolean" ? value : fallback;

const oneOf = <T extends string>(value: unknown, allowed: readonly T[], fallback: T) => {
  return typeof value === "string" && allowed.includes(value as T) ? (value as T) : fallback;
};

const formFromSection = (section: PageSection): CategorySectionForm => {
  const settings = section.settings ?? {};

  return {
    isActive: section.isActive,
    title: section.title || emptyForm.title,
    subtitle: section.subtitle ?? "",
    description: section.description,
    showDescription: firstBoolean(settings.showDescription, false),
    buttonText: section.buttonText || emptyForm.buttonText,
    sortOrder: String(section.sortOrder),
    titleDisplayMode: oneOf(
      settings.titleDisplayMode,
      ["hidden", "always", "hover"] as const,
      "always",
    ),
    desktopColumns: oneOf(settings.desktopColumns, ["2", "3", "4"] as const, "3"),
    mobileColumns: oneOf(settings.mobileColumns, ["1", "2"] as const, "2"),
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

const payloadFromForm = (form: CategorySectionForm) => ({
  pageKey: "home",
  type: "category_grid",
  title: form.title.trim(),
  subtitle: form.subtitle.trim(),
  description: form.description.trim(),
  image: "",
  buttonText: form.buttonText.trim() || "Shop Now",
  buttonLink: "",
  dataSource: "categories",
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

export default function HomeCategoriesSectionPage() {
  const toast = useAdminToast();
  const [section, setSection] = useState<PageSection | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const { form, setForm, isDirty, isLoaded, open, markSaved, discard } = useSectionForm<CategorySectionForm>(emptyForm);
  const [previewDevice, setPreviewDevice] = useState<PreviewDevice>("desktop");
  const [editorStep, setEditorStep] = useState<EditorStep>("categories");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const activeCategories = useMemo(
    () =>
      categories
        .filter((category) => category.isActive)
        .sort((first, second) => first.sortOrder - second.sortOrder),
    [categories],
  );
  // The store shows the first eight, and leaves out a category with nothing to look at.
  const firstCategories = activeCategories.slice(0, 8);
  const leftOut = firstCategories.filter((category) => !category.coverImage);
  const previewCategories =
    firstCategories.length > leftOut.length
      ? firstCategories.filter((category) => category.coverImage)
      : previewFallbackCategories;
  const editorStepIndex = editorSteps.findIndex((step) => step.value === editorStep);

  const loadSection = async () => {
    setIsLoading(true);
    setError("");
    try {
      const sectionQuery = new URLSearchParams({
        page: "1",
        limit: "20",
        pageKey: "home",
        type: "category_grid",
        sortBy: "sortOrder",
        sortOrder: "asc",
      });
      const [sectionResponse, categoryResponse] = await Promise.all([
        apiFetch<PageSectionListResponse>(`/api/page-sections?${sectionQuery.toString()}`),
        apiFetch<CategoryListResponse>("/api/categories?page=1&limit=100"),
      ]);
      const currentSection = sectionToOpen(sectionResponse.data?.sections);
      setSection(currentSection);
      setCategories(categoryResponse.data?.items ?? []);
      open(currentSection ? formFromSection(currentSection) : emptyForm);
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : "Unable to load Shop by Category section",
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadSection();
  }, []);

  const updateForm = (field: keyof CategorySectionForm, value: string | boolean) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const applyPreset = (preset: Preset) => {
    setForm((current) => ({ ...current, ...preset.values }));
  };

  const saveSection = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!form.title.trim()) {
      setError("Please write the section title.");
      setEditorStep("content");
      return;
    }

    setIsSaving(true);
    try {
      const response = await apiFetch<PageSectionDetailResponse>(section ? `/api/page-sections/${section._id}` : "/api/page-sections", {
        method: section ? "PATCH" : "POST",
        body: JSON.stringify(keepPlace(payloadFromForm(form), !section)),
      });
      setSection(response.data?.section ?? section);
      rememberSection(response.data?.section._id);
      markSaved(form);
      toast.success("The categories section is saved.");
    } catch (saveError) {
      setError(getApiErrorMessage(saveError, "This could not be saved. Please try again."));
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
                  Shop by Category
                </h1>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">
                  Curate homepage category cards with premium images, clear labels, responsive
                  layout controls, and a live storefront preview.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Link
                  href="/categories"
                  className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-center text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  Manage Categories
                </Link>
                <Link
                  href={storefrontUrl()}
                  target="_blank"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  Open Storefront <ExternalLink className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </section>

          {isLoaded && !section ? <StandardSectionNote section="categories" /> : null}

          <nav
            aria-label="Shop by category builder steps"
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
              {editorStep === "categories" ? (
                <BuilderStep
                  number="1"
                  title="Category Cards"
                  description="These are the cards customers will click. Names, images, and slugs are managed in Commerce -> Categories."
                >
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {isLoading ? <LoadingCard /> : null}

                    {!isLoading &&
                      activeCategories
                        .slice(0, 6)
                        .map((category) => (
                          <CategorySourceCard key={category._id} category={category} />
                        ))}

                    {!isLoading && !activeCategories.length ? (
                      <div className="border border-dashed border-zinc-700 bg-zinc-900 p-5 text-sm leading-6 text-zinc-400 sm:col-span-2 xl:col-span-3">
                        No active categories yet. Create categories and add strong images first,
                        then this section will become beautiful automatically.
                      </div>
                    ) : null}
                  </div>

                  <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm font-medium text-zinc-400">
                      <span className="font-semibold text-emerald-400">
                        {activeCategories.length}
                      </span>{" "}
                      active category cards ready for the storefront.
                    </p>
                    <Link
                      href="/categories"
                      className="inline-flex min-h-11 items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-950 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                    >
                      Edit Category Images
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
                  </div>

                  <div className="mt-4 grid gap-4 lg:grid-cols-2">
                    <Input
                      label="Small label"
                      value={form.subtitle}
                      onChange={(value) => updateForm("subtitle", value)}
                      helper="A few words above the title. Can stay empty."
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

                  <div className="mt-4 grid gap-3 lg:grid-cols-2">
                    <ToggleCard
                      title="Show subtitle"
                      description="Hide this for a cleaner premium fashion homepage."
                      checked={form.showDescription}
                      onChange={(value) => updateForm("showDescription", value)}
                    />
                    <ToggleCard
                      title="Show section on storefront"
                      description="Turn off to hide without deleting your settings."
                      checked={form.isActive}
                      onChange={(value) => updateForm("isActive", value)}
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

                  <details className="mt-5 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">
                    <summary className="cursor-pointer list-none px-5 py-4 text-sm font-semibold text-white">
                      Advanced layout controls
                      <span className="ml-2 text-xs font-medium text-zinc-500">Optional</span>
                    </summary>

                    <div className="border-t border-zinc-800 p-5">
                      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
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
                            ["cover", "Cover"],
                            ["contain", "Contain"],
                          ]}
                          onChange={(value) => updateForm("imageFit", value)}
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
                        <SelectInput
                          label="Title display"
                          value={form.titleDisplayMode}
                          options={[
                            ["hidden", "Hidden"],
                            ["always", "Always visible"],
                            ["hover", "Show on hover"],
                          ]}
                          onChange={(value) => updateForm("titleDisplayMode", value)}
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
                          label="Grid gap"
                          value={form.gridGap}
                          options={[
                            ["compact", "Compact"],
                            ["normal", "Normal"],
                            ["spacious", "Spacious"],
                          ]}
                          onChange={(value) => updateForm("gridGap", value)}
                        />
                        <SelectInput
                          label="Border radius"
                          value={form.borderRadius}
                          options={[
                            ["small", "Small"],
                            ["medium", "Medium"],
                            ["large", "Large"],
                          ]}
                          onChange={(value) => updateForm("borderRadius", value)}
                        />
                        <SelectInput
                          label="Heading align"
                          value={form.headingAlign}
                          options={[
                            ["center", "Center"],
                            ["left", "Left"],
                          ]}
                          onChange={(value) => updateForm("headingAlign", value)}
                        />
                      </div>

                      <div className="mt-4">
                        <ToggleCard
                          title="Show card button"
                          description="Display the CTA text over each category card."
                          checked={form.showButton}
                          onChange={(value) => updateForm("showButton", value)}
                        />
                      </div>
                    </div>
                  </details>
                </BuilderStep>
              ) : null}

              {editorStep === "publish" ? (
                <BuilderStep
                  number="4"
                  title="Publish Settings"
                  description="Review readiness, visibility, and save the final category section."
                >
                  <div className="grid gap-3 sm:grid-cols-2">
                    <ReadinessItem
                      label="Status"
                      value={form.isActive ? "Visible" : "Hidden"}
                      ready={form.isActive}
                    />
                    <ReadinessItem
                      label="Categories"
                      value={`${activeCategories.length} active`}
                      ready={activeCategories.length > 0}
                    />
                    <ReadinessItem
                      label="Title"
                      value={form.title.trim() ? "Ready" : "Missing"}
                      ready={Boolean(form.title.trim())}
                    />
                    <ReadinessItem label="Layout" value={`${form.desktopColumns} columns`} ready />
                  </div>

                  <div className="mt-5 grid gap-3 lg:grid-cols-2">
                    <ToggleCard
                      title="Show section on storefront"
                      description="Disable this if you want to keep settings but hide the section."
                      checked={form.isActive}
                      onChange={(value) => updateForm("isActive", value)}
                    />
                    <ToggleCard
                      title="Show description"
                      description="Only enable if the subtitle improves the homepage."
                      checked={form.showDescription}
                      onChange={(value) => updateForm("showDescription", value)}
                    />
                  </div>
                </BuilderStep>
              ) : null}

              <SaveBar
                words={form}
                step={editorStepIndex}
                steps={editorSteps.length}
                onStep={(index) => setEditorStep(editorSteps[index]!.value)}
                isLoaded={isLoaded}
                isDirty={isDirty}
                isNew={!section}
                isSaving={isSaving}
                error={error}
                onDiscard={() => {
                  discard();
                  setError("");
                }}
                onRetry={() => void loadSection()}
              />
            </form>

            <aside className="min-w-0 space-y-5 xl:sticky xl:top-24 xl:max-h-[calc(100dvh-7.5rem)] xl:overflow-y-auto [scrollbar-color:#3f3f46_transparent] [scrollbar-width:thin] xl:h-fit">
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

                  <div className="grid grid-cols-3 gap-1 bg-zinc-950 p-1">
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
                  <PhotoLinksPreview
                    device={previewDevice}
                    heading={{ eyebrow: form.subtitle.trim(), title: form.title.trim() || "Shop by Category", description: form.showDescription ? form.description.trim() : undefined, align: form.headingAlign }}
                    items={previewCategories.map((category) => ({ id: category._id, name: category.name, href: "#", image: category.coverImage || category.image }))}
                    look={form}
                    buttonText={form.buttonText}
                  />
                  {leftOut.length ? (
                    <p className="mt-3 text-sm leading-6 text-zinc-400">
                      Not shown yet: {leftOut.map((category) => category.name).join(", ")}. A category appears here as soon as it has a photo or a product.
                    </p>
                  ) : null}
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

function CategorySourceCard({ category }: { category: Category }) {
  return (
    <article className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 shadow-sm">
      <div className="aspect-[4/3] bg-zinc-800">
        {category.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={category.image} alt={category.name} className="h-full w-full object-cover" />
        ) : (
          <div className="grid h-full place-items-center text-xs font-semibold uppercase tracking-wide text-zinc-600">
            No image
          </div>
        )}
      </div>
      <div className="p-3">
        <p className="truncate text-sm font-semibold text-white">{category.name}</p>
        <p className="mt-1 truncate text-xs text-zinc-500">/categories/{category.slug}</p>
      </div>
    </article>
  );
}

function LoadingCard() {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 text-sm font-semibold text-zinc-500">
      Loading category cards.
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

