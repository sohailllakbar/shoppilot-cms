"use client";

import Link from "next/link";
import { ExternalLink, LayoutTemplate, PackageSearch, Palette, Rocket, Type } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { AdminLayout } from "../../../../../components/AdminLayout";
import { AuthGuard } from "../../../../../components/AuthGuard";
import { apiFetch } from "../../../../../lib/api";
import { useMoney } from "../../../../../lib/useMoney";
import type {
  Category,
  CategoryListResponse,
  Product,
  ProductListResponse,
} from "../../../../../products/types";
import type {
  PageSection,
  PageSectionDataSource,
  PageSectionDetailResponse,
  PageSectionListResponse,
} from "../../../../../page-builder/home/types";

type ProductRowSource =
  | "latest_products"
  | "featured_products"
  | "sale_products"
  | "category_products"
  | "manual";
type HeadingAlign = "center" | "left";
type DesktopColumns = "3" | "4" | "5";
type CardDensity = "editorial" | "standard" | "compact";
type RowLayout = "carousel" | "grid";
type AnimationSpeed = "slow" | "normal" | "fast";
type CarouselDirection = "left" | "right";
type MobileColumns = "1" | "2";
type CarouselRows = "1" | "2" | "3";
type ProductsPerRow = "6" | "8" | "10" | "12";
type PreviewDevice = "desktop" | "tablet" | "mobile";
type EditorStep = "setup" | "content" | "products" | "design" | "publish";

const editorSteps: Array<{
  value: EditorStep;
  label: string;
  text: string;
  icon: typeof LayoutTemplate;
}> = [
  { value: "setup", label: "Setup", text: "Choose row type", icon: LayoutTemplate },
  { value: "content", label: "Content", text: "Heading & links", icon: Type },
  { value: "products", label: "Products", text: "Source & selection", icon: PackageSearch },
  { value: "design", label: "Design", text: "Cards & movement", icon: Palette },
  { value: "publish", label: "Publish", text: "Visibility & save", icon: Rocket },
];

type ProductRowForm = {
  title: string;
  subtitle: string;
  description: string;
  showDescription: boolean;
  buttonText: string;
  buttonLink: string;
  dataSource: ProductRowSource;
  linkedCategory: string;
  linkedProducts: string[];
  sortOrder: string;
  isActive: boolean;
  layout: RowLayout;
  headingAlign: HeadingAlign;
  desktopColumns: DesktopColumns;
  mobileColumns: MobileColumns;
  cardDensity: CardDensity;
  showQuickAdd: boolean;
  showWishlist: boolean;
  showStock: boolean;
  animateCards: boolean;
  animationSpeed: AnimationSpeed;
  carouselDirection: CarouselDirection;
  carouselRows: CarouselRows;
  productsPerRow: ProductsPerRow;
};

const emptyForm: ProductRowForm = {
  title: "New Arrivals",
  subtitle: "Fresh picks",
  description: "",
  showDescription: false,
  buttonText: "View all",
  buttonLink: "/products",
  dataSource: "latest_products",
  linkedCategory: "",
  linkedProducts: [],
  sortOrder: "30",
  isActive: true,
  layout: "carousel",
  headingAlign: "center",
  desktopColumns: "4",
  mobileColumns: "2",
  cardDensity: "editorial",
  showQuickAdd: false,
  showWishlist: true,
  showStock: false,
  animateCards: true,
  animationSpeed: "normal",
  carouselDirection: "left",
  carouselRows: "2",
  productsPerRow: "10",
};

const rowPresets = [
  {
    label: "New Arrivals",
    title: "New Arrivals",
    subtitle: "Fresh picks",
    source: "latest_products" as ProductRowSource,
  },
  {
    label: "Trending Products",
    title: "Trending Now",
    subtitle: "Most wanted",
    source: "featured_products" as ProductRowSource,
  },
  {
    label: "Featured Products",
    title: "Featured Products",
    subtitle: "Editor selected",
    source: "featured_products" as ProductRowSource,
  },
  {
    label: "Sale Picks",
    title: "Sale Picks",
    subtitle: "Limited offers",
    source: "sale_products" as ProductRowSource,
  },
  {
    label: "Custom Row",
    title: "Curated Products",
    subtitle: "Hand-picked",
    source: "manual" as ProductRowSource,
  },
];

const sourceLabels: Record<ProductRowSource, string> = {
  latest_products: "Latest active products",
  featured_products: "Featured products",
  sale_products: "Products on sale",
  category_products: "Products from category",
  manual: "Manually selected products",
};

const oneOf = <T extends string>(value: unknown, allowed: readonly T[], fallback: T) => {
  return typeof value === "string" && allowed.includes(value as T) ? (value as T) : fallback;
};

const firstBoolean = (value: unknown, fallback: boolean) =>
  typeof value === "boolean" ? value : fallback;
const productId = (product: Product | string) =>
  typeof product === "string" ? product : product._id;

const formFromSection = (section: PageSection): ProductRowForm => {
  const settings = section.settings ?? {};

  return {
    title: section.title || "Product Row",
    subtitle: section.subtitle,
    description: section.description,
    showDescription: firstBoolean(settings.showDescription, false),
    buttonText: section.buttonText || "View all",
    buttonLink: section.buttonLink || "/products",
    dataSource: oneOf(
      section.dataSource,
      [
        "latest_products",
        "featured_products",
        "sale_products",
        "category_products",
        "manual",
      ] as const,
      "latest_products",
    ),
    linkedCategory: typeof section.linkedCategory === "string" ? section.linkedCategory : "",
    linkedProducts: section.linkedProducts.map(productId),
    sortOrder: String(section.sortOrder),
    isActive: section.isActive,
    layout: oneOf(
      settings.rowLayout,
      ["carousel", "grid"] as const,
      oneOf(section.layout, ["carousel", "grid"] as const, "carousel"),
    ),
    headingAlign: oneOf(settings.headingAlign, ["center", "left"] as const, "center"),
    desktopColumns: oneOf(settings.desktopColumns, ["3", "4", "5"] as const, "4"),
    mobileColumns: oneOf(settings.mobileColumns, ["1", "2"] as const, "2"),
    cardDensity: oneOf(
      settings.cardDensity,
      ["editorial", "standard", "compact"] as const,
      "editorial",
    ),
    showQuickAdd: firstBoolean(settings.showQuickAdd, false),
    showWishlist: firstBoolean(settings.showWishlist, true),
    showStock: firstBoolean(settings.showStock, false),
    animateCards: firstBoolean(settings.animateCards, true),
    animationSpeed: oneOf(settings.animationSpeed, ["slow", "normal", "fast"] as const, "normal"),
    carouselDirection: oneOf(settings.carouselDirection, ["left", "right"] as const, "left"),
    carouselRows: oneOf(settings.carouselRows, ["1", "2", "3"] as const, "2"),
    productsPerRow: oneOf(settings.productsPerRow, ["6", "8", "10", "12"] as const, "10"),
  };
};

const payloadFromForm = (form: ProductRowForm) => ({
  pageKey: "home",
  type: "product_grid",
  title: form.title.trim(),
  subtitle: form.subtitle.trim(),
  description: form.description.trim(),
  image: "",
  buttonText: form.buttonText.trim(),
  buttonLink: form.buttonLink.trim(),
  dataSource: form.dataSource as PageSectionDataSource,
  linkedCategory: form.dataSource === "category_products" ? form.linkedCategory || null : null,
  linkedProducts: form.dataSource === "manual" ? form.linkedProducts : [],
  linkedBanner: null,
  layout: form.layout,
  sortOrder: Number(form.sortOrder),
  isActive: form.isActive,
  settings: {
    showDescription: form.showDescription,
    headingAlign: form.headingAlign,
    desktopColumns: form.desktopColumns,
    cardDensity: form.cardDensity,
    showQuickAdd: form.showQuickAdd,
    showWishlist: form.showWishlist,
    showStock: form.showStock,
    animateCards: form.animateCards,
    rowLayout: form.layout,
    animationSpeed: form.animationSpeed,
    carouselDirection: form.carouselDirection,
    mobileColumns: form.mobileColumns,
    carouselRows: form.carouselRows,
    productsPerRow: form.productsPerRow,
  },
});

const demoHoverImages = [
  "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1520975954732-35dd22299614?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1506629905607-d9e297d39d30?auto=format&fit=crop&w=900&q=80",
];

export default function ProductRowsBuilderPage() {
  const [sections, setSections] = useState<PageSection[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState<ProductRowForm>(emptyForm);
  const [editorStep, setEditorStep] = useState<EditorStep>("setup");
  const [previewDevice, setPreviewDevice] = useState<PreviewDevice>("desktop");
  const [savedFormSnapshot, setSavedFormSnapshot] = useState(JSON.stringify(emptyForm));
  const [editingId, setEditingId] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isPreparingImages, setIsPreparingImages] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const hasUnsavedChanges = JSON.stringify(form) !== savedFormSnapshot;
  const firstEditableSection = sections.find((section) => section.isActive) ?? sections[0] ?? null;
  const editorStepIndex = editorSteps.findIndex((step) => step.value === editorStep);

  const previewProducts = useMemo(() => {
    if (form.dataSource === "manual") {
      const selected = new Set(form.linkedProducts);
      return products.filter((product) => selected.has(product._id)).slice(0, 5);
    }

    if (form.dataSource === "featured_products")
      return products.filter((product) => product.isFeatured).slice(0, 5);
    if (form.dataSource === "sale_products")
      return products
        .filter((product) => product.discountPrice !== null || Boolean(product.saleLabel))
        .slice(0, 5);
    if (form.dataSource === "category_products" && form.linkedCategory)
      return products
        .filter(
          (product) =>
            typeof product.category !== "string" && product.category?._id === form.linkedCategory,
        )
        .slice(0, 5);
    return products.slice(0, 5);
  }, [form.dataSource, form.linkedCategory, form.linkedProducts, products]);

  const loadData = async () => {
    setIsLoading(true);
    setError("");
    try {
      const sectionQuery = new URLSearchParams({
        page: "1",
        limit: "100",
        pageKey: "home",
        type: "product_grid",
        sortBy: "sortOrder",
        sortOrder: "asc",
      });
      const [sectionResponse, productResponse, categoryResponse] = await Promise.all([
        apiFetch<PageSectionListResponse>(`/api/page-sections?${sectionQuery.toString()}`),
        apiFetch<ProductListResponse>("/api/products?page=1&limit=100&isActive=true"),
        apiFetch<CategoryListResponse>("/api/categories?page=1&limit=100"),
      ]);
      setSections(sectionResponse.data?.sections ?? []);
      setProducts(productResponse.data?.items ?? []);
      setCategories(categoryResponse.data?.items ?? []);
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : "Unable to load product row builder",
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const updateForm = (field: keyof ProductRowForm, value: string | boolean | string[]) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const applyPreset = (preset: (typeof rowPresets)[number]) => {
    setForm((current) => ({
      ...current,
      title: preset.title,
      subtitle: preset.subtitle,
      dataSource: preset.source,
      buttonLink: preset.source === "sale_products" ? "/products?sale=true" : "/products",
    }));
  };

  const startEdit = (section: PageSection) => {
    const nextForm = formFromSection(section);
    setEditingId(section._id);
    setForm(nextForm);
    setSavedFormSnapshot(JSON.stringify(nextForm));
    setEditorStep("setup");
    setMessage("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resetForm = () => {
    setEditingId("");
    setForm(emptyForm);
    setSavedFormSnapshot(JSON.stringify(emptyForm));
    setEditorStep("setup");
    setMessage("");
    setError("");
  };

  const toggleProduct = (product: Product) => {
    const selected = new Set(form.linkedProducts);
    if (selected.has(product._id)) {
      selected.delete(product._id);
    } else {
      selected.add(product._id);
    }
    updateForm("linkedProducts", Array.from(selected));
  };

  const saveRow = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    setError("");

    if (!form.title.trim()) {
      setError("Section title is required.");
      return;
    }
    if (form.dataSource === "category_products" && !form.linkedCategory) {
      setError("Choose a category for this product row.");
      return;
    }
    if (form.dataSource === "manual" && !form.linkedProducts.length) {
      setError("Select at least one product for a manual row.");
      return;
    }

    setIsSaving(true);
    try {
      if (editingId) {
        const updateResponse = await apiFetch<PageSectionDetailResponse>(
          `/api/page-sections/${editingId}`,
          { method: "PATCH", body: JSON.stringify(payloadFromForm(form)) },
        );
        const savedForm = updateResponse.data?.section
          ? formFromSection(updateResponse.data.section)
          : form;
        setForm(savedForm);
        setSavedFormSnapshot(JSON.stringify(savedForm));
        setMessage("Product row updated.");
      } else {
        await apiFetch<PageSectionDetailResponse>("/api/page-sections", {
          method: "POST",
          body: JSON.stringify(payloadFromForm(form)),
        });
        resetForm();
        setMessage("Product row created.");
      }
      await loadData();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save product row");
    } finally {
      setIsSaving(false);
    }
  };

  const addDemoHoverImages = async () => {
    const productsNeedingImages = products
      .filter((product) => product.images.length < 2)
      .slice(0, demoHoverImages.length);
    setMessage("");
    setError("");

    if (!productsNeedingImages.length) {
      setMessage("All loaded products already have hover images.");
      return;
    }

    setIsPreparingImages(true);
    try {
      await Promise.all(
        productsNeedingImages.map((product, index) => {
          const firstImage = product.images[0] || demoHoverImages[index % demoHoverImages.length];
          const secondImage = demoHoverImages[index % demoHoverImages.length];
          return apiFetch(`/api/products/${product._id}`, {
            method: "PATCH",
            body: JSON.stringify({ images: [firstImage, secondImage] }),
          });
        }),
      );
      setMessage(`Added demo hover images to ${productsNeedingImages.length} products.`);
      await loadData();
    } catch (imageError) {
      setError(
        imageError instanceof Error ? imageError.message : "Unable to add demo hover images",
      );
    } finally {
      setIsPreparingImages(false);
    }
  };

  const deleteRow = async (section: PageSection) => {
    if (!window.confirm(`Delete product row "${section.title}"?`)) return;
    setMessage("");
    setError("");
    try {
      await apiFetch(`/api/page-sections/${section._id}`, { method: "DELETE" });
      setMessage("Product row deleted.");
      await loadData();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete product row");
    }
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1800px] space-y-5 px-3 py-5 pb-24 sm:px-4 lg:px-5">
          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl">
            <div className="flex flex-col gap-6 bg-gradient-to-br from-zinc-950 via-zinc-950 to-emerald-950/40 p-5 sm:p-6 lg:p-7 xl:flex-row xl:items-end xl:justify-between">
              <div className="min-w-0">
                <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">
                  Website Builder / Home
                </p>
                <h1 className="font-admin-heading mt-2 text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                  New Arrivals & Product Rows
                </h1>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">
                  Build polished New Arrivals, Trending, Featured, Sale, or custom product sections
                  without changing storefront code.
                </p>
              </div>
              <div className="grid w-full gap-3 sm:grid-cols-2 xl:w-auto">
                {!editingId && firstEditableSection ? (
                  <button
                    type="button"
                    onClick={() => startEdit(firstEditableSection)}
                    className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                  >
                    Edit live row
                  </button>
                ) : null}
                <button
                  type="submit"
                  form="product-row-form"
                  disabled={isSaving || isLoading}
                  className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:bg-zinc-700 disabled:text-zinc-400"
                >
                  {isSaving ? "Saving..." : editingId ? "Save changes" : "Create row"}
                </button>
                <Link
                  href="http://localhost:3000/"
                  target="_blank"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 sm:col-span-2"
                >
                  Preview storefront <ExternalLink className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </section>

          {message ? (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm font-semibold text-emerald-400">
              {message}
            </div>
          ) : null}
          {error ? (
            <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-semibold text-red-400">
              {error}
            </div>
          ) : null}
          <div
            className={`rounded-3xl border p-4 sm:p-5 ${hasUnsavedChanges ? "border-amber-500/30 bg-amber-500/10" : "border-zinc-800 bg-zinc-950"}`}
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p
                  className={`text-sm font-semibold ${hasUnsavedChanges ? "text-amber-300" : "text-white"}`}
                >
                  {editingId
                    ? `Editing: ${form.title || "Product Row"}`
                    : "Creating a new product row"}
                </p>
                <p className="mt-1 text-xs leading-5 text-zinc-500">
                  {hasUnsavedChanges
                    ? "You have unsaved changes. Save to apply them on the storefront."
                    : editingId
                      ? "All changes are saved for this row."
                      : "Choose Edit on an existing row if you want to update the live section."}
                </p>
              </div>
              <button
                type="submit"
                form="product-row-form"
                disabled={isSaving || isLoading || !hasUnsavedChanges}
                className="min-h-11 shrink-0 rounded-2xl bg-emerald-500 px-4 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:bg-zinc-800 disabled:text-zinc-600"
              >
                {isSaving ? "Saving..." : editingId ? "Save applied changes" : "Create row"}
              </button>
            </div>
          </div>

          <nav
            aria-label="Product row builder steps"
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
                Choose a row type, connect products, style it, then publish.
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

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(380px,440px)]">
            <form id="product-row-form" onSubmit={saveRow} className="space-y-5">
              {editorStep === "setup" ? (
                <Panel
                  title={editingId ? "Edit Product Row" : "Choose a Product Row"}
                  description="Start with a familiar row type, then customize it in the next steps."
                >
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {rowPresets.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => applyPreset(preset)}
                        className={`rounded-2xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${form.title === preset.title ? "border-emerald-500 bg-emerald-500/10 text-white" : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600 hover:bg-zinc-800"}`}
                      >
                        <span className="block text-sm font-semibold">{preset.label}</span>
                        <span
                          className={`mt-1 block text-xs ${form.title === preset.title ? "text-emerald-100/70" : "text-zinc-500"}`}
                        >
                          {sourceLabels[preset.source]}
                        </span>
                      </button>
                    ))}
                  </div>
                </Panel>
              ) : null}

              {editorStep === "content" ? (
                <Panel
                  title="Section Text"
                  description="Keep it short. Strong product rows sell through product images, not long paragraphs."
                >
                  <div className="grid gap-4 lg:grid-cols-[1fr_160px]">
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
                      helper="Example: Fresh picks"
                    />
                    <Input
                      label="Button text"
                      value={form.buttonText}
                      onChange={(value) => updateForm("buttonText", value)}
                      helper="Example: View all"
                    />
                  </div>
                  <div className="mt-4">
                    <Input
                      label="Button link"
                      value={form.buttonLink}
                      onChange={(value) => updateForm("buttonLink", value)}
                      helper="Example: /products"
                    />
                  </div>
                  <div className="mt-4">
                    <Textarea
                      label="Optional subtitle"
                      value={form.description}
                      onChange={(value) => updateForm("description", value)}
                      helper="Shown only when enabled below."
                    />
                  </div>
                  <div className="mt-4">
                    <ToggleCard
                      title="Show subtitle"
                      description="Most premium product rows look cleaner without a paragraph."
                      checked={form.showDescription}
                      onChange={(value) => updateForm("showDescription", value)}
                    />
                  </div>
                </Panel>
              ) : null}

              {editorStep === "products" ? (
                <Panel
                  title="Product Source"
                  description="Choose how products are selected for this row."
                >
                  <div className="grid gap-4 lg:grid-cols-2">
                    <SelectInput
                      label="Product source"
                      value={form.dataSource}
                      options={Object.entries(sourceLabels)}
                      onChange={(value) => updateForm("dataSource", value)}
                    />
                    {form.dataSource === "category_products" ? (
                      <SelectInput
                        label="Choose category"
                        value={form.linkedCategory}
                        options={[
                          ["", "Select category"],
                          ...categories.map(
                            (category) => [category._id, category.name] as [string, string],
                          ),
                        ]}
                        onChange={(value) => updateForm("linkedCategory", value)}
                      />
                    ) : null}
                  </div>
                  {form.dataSource === "manual" ? (
                    <div className="mt-4 max-h-[360px] overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-900 p-3">
                      <div className="grid gap-2 md:grid-cols-2">
                        {products.map((product) => (
                          <button
                            key={product._id}
                            type="button"
                            onClick={() => toggleProduct(product)}
                            className={`flex items-center gap-3 rounded-2xl border p-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${form.linkedProducts.includes(product._id) ? "border-emerald-500 bg-emerald-500/10" : "border-zinc-800 bg-zinc-950 hover:border-zinc-600"}`}
                          >
                            <span className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-zinc-800">
                              {product.images[0] ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={product.images[0]}
                                  alt={product.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : null}
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-semibold text-white">
                                {product.name}
                              </span>
                              <span className="block text-xs text-zinc-500">
                                {product.stock > 0 ? `${product.stock} in stock` : "Sold out"}
                              </span>
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </Panel>
              ) : null}

              {editorStep === "design" ? (
                <Panel
                  title="Homepage Card Presentation"
                  description="Keep homepage rows image-led and calm. Product details such as colors and stock belong on product detail or catalog pages."
                >
                  <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-white">
                        Apply storefront animation changes
                      </p>
                      <p className="mt-1 text-xs leading-5 text-zinc-500">
                        After changing speed, direction, or layout, save this row to update the live
                        storefront.
                      </p>
                    </div>
                    <button
                      type="submit"
                      disabled={isSaving || isLoading || !hasUnsavedChanges}
                      className="min-h-11 shrink-0 rounded-2xl bg-emerald-500 px-4 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:bg-zinc-800 disabled:text-zinc-600"
                    >
                      {isSaving ? "Saving..." : editingId ? "Save changes" : "Create row"}
                    </button>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <SelectInput
                      label="Row layout"
                      value={form.layout}
                      options={[
                        ["carousel", "Moving carousel"],
                        ["grid", "Static grid"],
                      ]}
                      onChange={(value) => updateForm("layout", value)}
                    />
                    {form.layout === "carousel" ? (
                      <SelectInput
                        label="Carousel speed"
                        value={form.animationSpeed}
                        options={[
                          ["slow", "Slow"],
                          ["normal", "Normal"],
                          ["fast", "Fast"],
                        ]}
                        onChange={(value) => updateForm("animationSpeed", value)}
                      />
                    ) : null}
                    {form.layout === "carousel" ? (
                      <SelectInput
                        label="Slide direction"
                        value={form.carouselDirection}
                        options={[
                          ["left", "Move left"],
                          ["right", "Move right"],
                        ]}
                        onChange={(value) => updateForm("carouselDirection", value)}
                      />
                    ) : null}
                    <SelectInput
                      label="Mobile products"
                      value={form.mobileColumns}
                      options={[
                        ["1", "1 product"],
                        ["2", "2 products"],
                      ]}
                      onChange={(value) => updateForm("mobileColumns", value)}
                    />
                    {form.layout === "carousel" ? (
                      <SelectInput
                        label="Moving rows"
                        value={form.carouselRows}
                        options={[
                          ["1", "1 row"],
                          ["2", "2 rows"],
                          ["3", "3 rows"],
                        ]}
                        onChange={(value) => updateForm("carouselRows", value)}
                      />
                    ) : null}
                    {form.layout === "carousel" ? (
                      <SelectInput
                        label="Products per row"
                        value={form.productsPerRow}
                        options={[
                          ["6", "6 products"],
                          ["8", "8 products"],
                          ["10", "10 products"],
                          ["12", "12 products"],
                        ]}
                        onChange={(value) => updateForm("productsPerRow", value)}
                      />
                    ) : null}
                    <SelectInput
                      label="Desktop columns"
                      value={form.desktopColumns}
                      options={[
                        ["3", "3 columns"],
                        ["4", "4 columns"],
                        ["5", "5 columns"],
                      ]}
                      onChange={(value) => updateForm("desktopColumns", value)}
                    />
                    <SelectInput
                      label="Card style"
                      value={form.cardDensity}
                      options={[
                        ["editorial", "Editorial"],
                        ["standard", "Standard"],
                        ["compact", "Compact"],
                      ]}
                      onChange={(value) => updateForm("cardDensity", value)}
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
                  </div>
                  <div className="mt-4 grid gap-3 lg:grid-cols-2">
                    <ToggleCard
                      title="Animate cards"
                      description="Cards fade upward in a gentle stagger when the row loads."
                      checked={form.animateCards}
                      onChange={(value) => updateForm("animateCards", value)}
                    />
                    <ToggleCard
                      title="Show stock badge"
                      description="Best left off for premium homepage rows."
                      checked={form.showStock}
                      onChange={(value) => updateForm("showStock", value)}
                    />
                    <ToggleCard
                      title="Show quick add"
                      description="Usually off for premium homepage rows. Turn on only for high-conversion sale sections."
                      checked={form.showQuickAdd}
                      onChange={(value) => updateForm("showQuickAdd", value)}
                    />
                    <ToggleCard
                      title="Show wishlist heart"
                      description="Lets customers save products from the image."
                      checked={form.showWishlist}
                      onChange={(value) => updateForm("showWishlist", value)}
                    />
                  </div>
                  <div className="mt-4 rounded-2xl border border-dashed border-zinc-700 bg-zinc-900 p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm font-semibold text-white">Hover image demo data</p>
                        <p className="mt-1 text-xs leading-5 text-zinc-500">
                          Adds a second image to loaded products that only have one image, so the
                          storefront can show an alternate angle on hover.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void addDemoHoverImages()}
                        disabled={isPreparingImages || isLoading}
                        className="h-10 shrink-0 border border-zinc-700 bg-zinc-950 px-4 text-xs font-semibold text-zinc-300 transition hover:border-zinc-500 hover:bg-zinc-800 disabled:text-zinc-600"
                      >
                        {isPreparingImages ? "Adding..." : "Add demo hover images"}
                      </button>
                    </div>
                  </div>
                </Panel>
              ) : null}

              {editorStep === "publish" ? (
                <Panel
                  title="Publish Product Row"
                  description="Review storefront visibility and save when the row is ready."
                >
                  <ToggleCard
                    title="Show on storefront"
                    description="Hide this row without deleting its settings."
                    checked={form.isActive}
                    onChange={(value) => updateForm("isActive", value)}
                  />
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <ReadinessItem
                      label="Products"
                      value={`${previewProducts.length || products.length} available`}
                      ready={Boolean(previewProducts.length || products.length)}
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
                </Panel>
              ) : null}

              <div className="sticky bottom-3 z-20 rounded-3xl border border-zinc-700 bg-zinc-950/95 p-3 sm:p-4 shadow-[0_-16px_40px_rgba(0,0,0,0.28)] backdrop-blur">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-white">
                      Step {editorStepIndex + 1} of {editorSteps.length}
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">
                      Changes are kept while you move through the builder.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3">
                    {editorStep === "setup" ? (
                      <button
                        type="button"
                        onClick={resetForm}
                        className="min-h-11 rounded-2xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 transition hover:bg-zinc-900 sm:flex-none"
                      >
                        New row
                      </button>
                    ) : null}
                    <button
                      type="button"
                      disabled={editorStepIndex === 0}
                      onClick={() =>
                        setEditorStep(editorSteps[Math.max(0, editorStepIndex - 1)]!.value)
                      }
                      className="min-h-11 rounded-2xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 transition hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-35 sm:flex-none"
                    >
                      Previous
                    </button>
                    {editorStepIndex < editorSteps.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => setEditorStep(editorSteps[editorStepIndex + 1]!.value)}
                        className="min-h-11 rounded-2xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 transition hover:bg-emerald-400 sm:flex-none"
                      >
                        Continue
                      </button>
                    ) : (
                      <button
                        type="submit"
                        disabled={isSaving || isLoading}
                        className="min-h-11 rounded-2xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 transition hover:bg-emerald-400 disabled:bg-zinc-700 disabled:text-zinc-400 sm:flex-none"
                      >
                        {isSaving
                          ? "Saving..."
                          : editingId
                            ? "Save Product Row"
                            : "Publish Product Row"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </form>

            <aside className="min-w-0 space-y-5 xl:sticky xl:top-24 xl:h-fit">
              <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl">
                <div className="border-b border-zinc-800 bg-zinc-900 p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-emerald-400">
                        Existing Rows
                      </p>
                      <h2 className="font-admin-heading mt-1 text-xl font-semibold text-white">
                        Home Product Sections
                      </h2>
                      <p className="mt-1 text-xs leading-5 text-zinc-500">
                        Select a row to edit its settings.
                      </p>
                    </div>
                    <span className="rounded-full border border-zinc-700 bg-zinc-950 px-3 py-1 text-xs font-semibold text-zinc-400">
                      {sections.length}
                    </span>
                  </div>
                </div>
                <div className="m-4 max-h-[430px] space-y-2 overflow-y-auto pr-1">
                  {sections.map((section) => (
                    <div
                      key={section._id}
                      className={`rounded-2xl border p-3 ${editingId === section._id ? "border-emerald-500 bg-emerald-500/10" : "border-zinc-800 bg-zinc-900"}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-white">
                            {section.title || "Product Row"}
                          </p>
                          <p className="mt-1 text-xs capitalize text-zinc-500">
                            {section.dataSource.replaceAll("_", " ")} |{" "}
                            {String(section.settings?.rowLayout ?? section.layout).replaceAll(
                              "_",
                              " ",
                            )}{" "}
                            | Sort {section.sortOrder}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-1 text-[10px] font-semibold uppercase ${section.isActive ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400" : "border-zinc-700 bg-zinc-800 text-zinc-500"}`}
                        >
                          {section.isActive ? "Active" : "Hidden"}
                        </span>
                      </div>
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(section)}
                          className="min-h-10 rounded-xl border border-zinc-700 px-3 text-xs font-semibold text-zinc-300 transition hover:border-zinc-500 hover:bg-zinc-800"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteRow(section)}
                          className="min-h-10 rounded-xl border border-red-500/40 px-3 text-xs font-semibold text-red-400 transition hover:bg-red-500/10"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                  {!isLoading && !sections.length ? (
                    <p className="border border-dashed border-zinc-700 p-4 text-sm text-zinc-500">
                      No product rows created yet.
                    </p>
                  ) : null}
                </div>
              </section>

              <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
                <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-4">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-emerald-400">
                        Live Preview
                      </p>
                      <h2 className="font-admin-heading mt-1 text-xl font-semibold text-white">
                        {form.title || "Product Row"}
                      </h2>
                    </div>
                    <div className="grid grid-cols-3 gap-1 rounded-2xl bg-zinc-950 p-1">
                      {(["desktop", "tablet", "mobile"] as PreviewDevice[]).map((device) => (
                        <button
                          key={device}
                          type="button"
                          onClick={() => setPreviewDevice(device)}
                          className={`min-h-10 rounded-xl px-2 py-2 text-[10px] font-semibold capitalize transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${previewDevice === device ? "bg-emerald-500 text-zinc-950" : "text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"}`}
                        >
                          {device}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="bg-zinc-950 p-4 sm:p-5">
                  <Preview form={form} products={previewProducts} device={previewDevice} />
                </div>
              </section>
            </aside>
          </div>
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

function Panel({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl">
      <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-4">
        <h2 className="font-admin-heading text-xl font-semibold text-white">{title}</h2>
        <p className="mt-1 text-sm leading-6 text-zinc-500">{description}</p>
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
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
        rows={3}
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
  products,
  device,
}: {
  form: ProductRowForm;
  products: Product[];
  device: PreviewDevice;
}) {
  const displayProducts = products.length ? products : previewFallbackProducts;
  const gridClass =
    device === "mobile"
      ? form.mobileColumns === "2"
        ? "grid-cols-2"
        : "grid-cols-1"
      : device === "tablet"
        ? "grid-cols-3"
        : form.desktopColumns === "3"
          ? "grid-cols-3"
          : form.desktopColumns === "5"
            ? "grid-cols-5"
            : "grid-cols-4";
  const deviceClass =
    device === "mobile"
      ? "mx-auto max-w-[320px]"
      : device === "tablet"
        ? "mx-auto max-w-[560px]"
        : "w-full";
  const headingClass = form.headingAlign === "center" ? "text-center" : "text-left";
  const isEditorial = form.cardDensity === "editorial";

  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-xl transition-all duration-300 ${deviceClass}`}
    >
      <div className={headingClass}>
        {form.subtitle ? (
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-400">
            {form.subtitle}
          </p>
        ) : null}
        <h3 className="mt-1.5 font-serif text-2xl font-semibold tracking-normal text-slate-950">
          {form.title || "Product Row"}
        </h3>
        <div
          className={`mt-3 h-px w-12 bg-slate-950/20 ${form.headingAlign === "center" ? "mx-auto" : ""}`}
        />
        {form.description && form.showDescription ? (
          <p
            className={`mt-2 text-xs leading-5 text-slate-500 ${form.headingAlign === "center" ? "mx-auto max-w-sm" : ""}`}
          >
            {form.description}
          </p>
        ) : null}
      </div>
      <div className={`mt-5 grid gap-3 ${gridClass}`}>
        {displayProducts.map((product) => (
          <PreviewProductCard
            key={product._id}
            product={product}
            form={form}
            isEditorial={isEditorial}
          />
        ))}
      </div>
      {form.layout === "carousel" ? (
        <p className="mt-3 text-[11px] font-bold uppercase tracking-wide text-slate-400">
          Storefront: {form.carouselRows} moving row(s), {form.productsPerRow} products per row,{" "}
          {form.mobileColumns} mobile column(s), {form.animationSpeed} speed
        </p>
      ) : null}
    </div>
  );
}

const previewFallbackProducts: Product[] = [
  {
    _id: "preview-1",
    name: "Cotton Shirt Set",
    slug: "cotton-shirt-set",
    description: "",
    shortDescription: "",
    category: null,
    price: 5490,
    discountPrice: null,
    images: [],
    sizes: [],
    colors: [],
    stock: 8,
    sku: "",
    tags: [],
    isFeatured: true,
    isActive: true,
    saleLabel: "",
    metaTitle: "",
    metaDescription: "",
    createdAt: "",
    updatedAt: "",
  },
  {
    _id: "preview-2",
    name: "Printed Dress",
    slug: "printed-dress",
    description: "",
    shortDescription: "",
    category: null,
    price: 6290,
    discountPrice: 5490,
    images: [],
    sizes: [],
    colors: [],
    stock: 4,
    sku: "",
    tags: [],
    isFeatured: false,
    isActive: true,
    saleLabel: "Sale",
    metaTitle: "",
    metaDescription: "",
    createdAt: "",
    updatedAt: "",
  },
  {
    _id: "preview-3",
    name: "Everyday Denim",
    slug: "everyday-denim",
    description: "",
    shortDescription: "",
    category: null,
    price: 3990,
    discountPrice: null,
    images: [],
    sizes: [],
    colors: [],
    stock: 12,
    sku: "",
    tags: [],
    isFeatured: false,
    isActive: true,
    saleLabel: "",
    metaTitle: "",
    metaDescription: "",
    createdAt: "",
    updatedAt: "",
  },
];

function PreviewProductCard({
  product,
  form,
  isEditorial,
}: {
  product: Product;
  form: ProductRowForm;
  isEditorial: boolean;
}) {
  const { formatMoney } = useMoney();
  return (
    <div className="overflow-hidden bg-white">
      <div
        className={`relative aspect-[3/4] overflow-hidden bg-gradient-to-br from-slate-100 to-slate-300 ${isEditorial ? "rounded-sm" : "rounded-lg"}`}
      >
        {product.images[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={product.images[0]} alt={product.name} className="h-full w-full object-cover" />
        ) : null}
        {form.showWishlist ? (
          <span className="absolute right-2 top-2 rounded-full bg-white/90 px-2 py-1 text-[10px] font-black text-slate-950">
            Heart
          </span>
        ) : null}
        {form.showQuickAdd && !isEditorial ? (
          <span className="absolute inset-x-2 bottom-2 rounded-none bg-white px-2 py-1.5 text-center text-[9px] font-black uppercase tracking-[0.14em] text-slate-950">
            Quick add
          </span>
        ) : null}
        {product.images.length > 1 ? (
          <span className="absolute left-2 bottom-2 rounded-full bg-black/70 px-2 py-1 text-[9px] font-black uppercase tracking-wide text-white">
            Hover image
          </span>
        ) : null}
      </div>
      <div className="pt-2.5">
        <p
          className={`${isEditorial ? "font-medium" : "font-black"} line-clamp-2 text-xs text-slate-950`}
        >
          {product.name}
        </p>
        <p className="mt-1 text-xs font-medium text-slate-600">
          {formatMoney(product.discountPrice ?? product.price)}
        </p>
      </div>
    </div>
  );
}
