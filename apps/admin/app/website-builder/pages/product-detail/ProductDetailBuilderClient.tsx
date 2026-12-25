"use client";

import {
  Box,
  ChevronDown,
  GalleryVertical,
  Info,
  Layers3,
  LayoutDashboard,
  PackageCheck,
  PanelRight,
  RotateCcw,
  Settings2,
  ShoppingBag,
  SlidersHorizontal,
  Smartphone,
  Truck,
  WandSparkles
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { AdminLayout } from "../../../components/AdminLayout";
import { useAdminToast } from "../../../components/AdminToast";
import { AuthGuard } from "../../../components/AuthGuard";
import { apiFetch, getApiErrorMessage } from "../../../lib/api";
import { storefrontUrl } from "../../../lib/storefront";
import { discardQuestion, useLeaveWarning } from "../../../lib/useLeaveWarning";
import type { Product } from "../../../products/types";
import type { SettingsResponse, StoreSettings } from "../../../settings/types";
import { SaveBar } from "../../SaveBar";
import {
  automaticTexts,
  defaultForm,
  infoSectionDefinitions,
  normalizeInfoSections,
  normalizeProductInfoBlocks,
  normalizeTrustBlocks,
  productInfoBlockDefinitionMap,
  serialize,
  toForm,
  type BadgePosition,
  type BreadcrumbStyle,
  type CartFeedbackStyle,
  type ImageAspectRatio,
  type ImageFit,
  type InfoSectionDisplayMode,
  type MobileGalleryMode,
  type ProductInfoBlock,
  type ProductInfoBlockId,
  type ProductPageForm,
  type ProductPageInfoSection,
  type ProductPageInfoSectionId,
  type ProductPageTrustBlock,
  type ProductPageTrustBlockIcon,
  type ProductPageTrustBlockId,
  type ProductPageTrustBlockLayout,
  type ProductType,
  type PurchaseButtonLayout,
  type PurchaseButtonSize,
  type RelatedLayout,
  type RelatedSource,
  type Template,
  type ZoomMode
} from "./productPageForm";
import { ProductPagePreview, type PreviewDevice, type PreviewLink } from "./ProductPagePreview";
import { usePreviewProduct } from "./usePreviewProduct";
import { ask } from "../../../components/AskWindow";

const sectionLinks = [
  { id: "style", label: "Page Style", icon: LayoutDashboard },
  { id: "gallery", label: "Product Gallery", icon: GalleryVertical },
  { id: "information", label: "Product Information", icon: Info },
  { id: "purchase", label: "Purchase Experience", icon: ShoppingBag },
  { id: "options", label: "Product Options", icon: SlidersHorizontal },
  { id: "attributes", label: "Attributes & Variants", icon: Layers3 },
  { id: "trust", label: "Trust and Delivery", icon: Truck },
  { id: "sections", label: "Information Sections", icon: Layers3 },
  { id: "related", label: "Related Products", icon: PackageCheck },
  { id: "mobile", label: "Mobile Experience", icon: Smartphone },
  { id: "advanced", label: "Advanced Settings", icon: Settings2 }
];

/** Changing one of these moves the preview to the phone, the only place where it can be seen. */
const phoneOnlyFields = new Set<keyof ProductPageForm>(["productPageMobileGalleryMode", "productPageRelatedMobileColumns", "productPageStickyBuyEnabled"]);

/** The page is the same for every product, so it is shown with one of the store's own. */
const previewLinkFor = (product: Product | null, isEmptyStore: boolean): PreviewLink => {
  if (product) return { href: storefrontUrl(`/products/${product.slug}`), label: "Preview in store", title: `Opens ${product.name} in your store. Save first to see your changes.` };
  if (isEmptyStore) return { href: "/products/new", label: "Add your first product", title: "Add a product to see its page in your store." };
  return { href: storefrontUrl("/products"), label: "Open store products", title: "Opens your store. Pick any product to see its page." };
};

const styleOptions: Array<{ id: Template; title: string; description: string }> = [
  { id: "balanced", title: "Classic", description: "Balanced product media and buying column for most stores." },
  { id: "editorial", title: "Editorial", description: "Larger gallery presence for visual catalogs and premium brands." },
  { id: "compact", title: "Minimal", description: "Tighter content layout for practical retail and smaller catalogs." }
];

const productTypes: Array<{ id: ProductType; title: string; description: string; fields: Partial<ProductPageForm> }> = [
  {
    id: "general",
    title: "Mixed fashion",
    description: "Safe defaults for boutiques with clothing, shoes, bags, and accessories.",
    fields: { productPageDefaultProductType: "general", productPageShowSizeGuide: false, productPageShowCareInfo: false, productPageShowShippingInfo: true }
  },
  {
    id: "clothing",
    title: "Fashion",
    description: "Size, color, fit help, care, returns, and support.",
    fields: {
      productPageDefaultProductType: "clothing",
      productPageShowSizeGuide: true,
      productPageSizeGuideLabel: "Size guide",
      productPageShowCareInfo: true,
      productPageCareInfoTitle: "Care instructions",
      productPageCareInfoText: "Follow the product label and handle delicate materials with care.",
      productPageShowShippingInfo: true
    }
  },
  {
    id: "shoes",
    title: "Shoes",
    description: "Shoe sizing, color options, fit support, and delivery.",
    fields: {
      productPageDefaultProductType: "shoes",
      productPageShowSizeGuide: true,
      productPageSizeGuideLabel: "Shoe size guide",
      productPageShowCareInfo: true,
      productPageCareInfoTitle: "Fit and care",
      productPageCareInfoText: "Check the size guide before ordering and clean according to the material."
    }
  },
  {
    id: "handbag",
    title: "Bags and accessories",
    description: "Color, product notes, material care, and support.",
    fields: {
      productPageDefaultProductType: "handbag",
      productPageShowSizeGuide: false,
      productPageShowCareInfo: true,
      productPageCareInfoTitle: "Material and care",
      productPageCareInfoText: "Store carefully and avoid overloading delicate straps, trims, and hardware."
    }
  },
  {
    id: "accessories",
    title: "Jewellery / cosmetics",
    description: "Simple options, care text, delivery, and support.",
    fields: {
      productPageDefaultProductType: "accessories",
      productPageShowSizeGuide: false,
      productPageShowCareInfo: true,
      productPageCareInfoTitle: "Product care",
      productPageCareInfoText: "Keep the item dry, clean, and stored safely when not in use."
    }
  }
];

export function ProductDetailBuilderClient() {
  const toast = useAdminToast();
  const [form, setForm] = useState<ProductPageForm>(defaultForm);
  // Null until the settings have loaded. Saving before that would replace them all with the defaults.
  const [savedForm, setSavedForm] = useState<ProductPageForm | null>(null);
  const [activeSection, setActiveSection] = useState("style");
  const [previewDevice, setPreviewDevice] = useState<PreviewDevice>("desktop");
  const [mobileMode, setMobileMode] = useState<"edit" | "preview">("edit");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const previewSource = usePreviewProduct();
  const previewLink = previewLinkFor(previewSource.product, previewSource.products?.length === 0);

  const dirty = savedForm !== null && serialize(form) !== serialize(savedForm);
  useLeaveWarning(dirty);

  const load = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await apiFetch<SettingsResponse>("/api/settings");
      const nextForm = toForm(response.data?.settings ?? null);
      setSettings(response.data?.settings ?? null);
      setForm(nextForm);
      setSavedForm(nextForm);
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, "The settings could not be loaded. Please try again."));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const updateForm = <TKey extends keyof ProductPageForm>(field: TKey, value: ProductPageForm[TKey]) => {
    setError("");
    if (phoneOnlyFields.has(field)) setPreviewDevice("mobile");
    setForm((current) => ({ ...current, [field]: value }));
  };

  const mergeForm = (fields: Partial<ProductPageForm>) => {
    setError("");
    setForm((current) => ({ ...current, ...fields }));
  };

  const updateInfoSection = (id: ProductPageInfoSectionId, patch: Partial<ProductPageInfoSection>) => {
    setError("");
    setForm((current) => ({
      ...current,
      productPageInfoSections: normalizeInfoSections(current.productPageInfoSections).map((section) =>
        section.id === id ? { ...section, ...patch } : section
      )
    }));
  };

  const moveInfoSection = (id: ProductPageInfoSectionId, direction: -1 | 1) => {
    setError("");
    setForm((current) => {
      const sections = normalizeInfoSections(current.productPageInfoSections);
      const index = sections.findIndex((section) => section.id === id);
      const nextIndex = index + direction;
      if (index < 0 || nextIndex < 0 || nextIndex >= sections.length) return current;
      const next = [...sections];
      const currentSection = next[index];
      const targetSection = next[nextIndex];
      if (!currentSection || !targetSection) return current;
      next[index] = targetSection;
      next[nextIndex] = currentSection;
      return { ...current, productPageInfoSections: next.map((section, order) => ({ ...section, order })) };
    });
  };

  const updateTrustBlock = (id: ProductPageTrustBlockId, patch: Partial<ProductPageTrustBlock>) => {
    setError("");
    setForm((current) => ({
      ...current,
      productPageTrustBlocks: normalizeTrustBlocks(current.productPageTrustBlocks, current).map((block) =>
        block.id === id ? { ...block, ...patch } : block
      )
    }));
  };

  const moveTrustBlock = (id: ProductPageTrustBlockId, direction: -1 | 1) => {
    setError("");
    setForm((current) => {
      const blocks = normalizeTrustBlocks(current.productPageTrustBlocks, current);
      const index = blocks.findIndex((block) => block.id === id);
      const nextIndex = index + direction;
      if (index < 0 || nextIndex < 0 || nextIndex >= blocks.length) return current;
      const next = [...blocks];
      const currentBlock = next[index];
      const targetBlock = next[nextIndex];
      if (!currentBlock || !targetBlock) return current;
      next[index] = targetBlock;
      next[nextIndex] = currentBlock;
      return { ...current, productPageTrustBlocks: next.map((block, order) => ({ ...block, order })) };
    });
  };

  const updateInfoBlocks = (updater: (blocks: ProductInfoBlock[]) => ProductInfoBlock[]) => {
    setError("");
    setForm((current) => ({
      ...current,
      productPageInfoBlocks: normalizeProductInfoBlocks(updater(normalizeProductInfoBlocks(current.productPageInfoBlocks, current)), current)
    }));
  };

  const toggleInfoBlock = (id: ProductInfoBlockId) => {
    const definition = productInfoBlockDefinitionMap.get(id);
    if (definition?.required) return;
    updateInfoBlocks((blocks) => blocks.map((block) => block.id === id ? { ...block, enabled: !block.enabled } : block));
  };

  const moveInfoBlock = (id: ProductInfoBlockId, direction: "up" | "down") => {
    updateInfoBlocks((blocks) => {
      const nextBlocks = [...blocks];
      const currentIndex = nextBlocks.findIndex((block) => block.id === id);
      const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
      if (currentIndex < 0 || targetIndex < 0 || targetIndex >= nextBlocks.length) return nextBlocks;
      const currentBlock = nextBlocks[currentIndex];
      const targetBlock = nextBlocks[targetIndex];
      if (!currentBlock || !targetBlock) return nextBlocks;
      nextBlocks[currentIndex] = targetBlock;
      nextBlocks[targetIndex] = currentBlock;
      return nextBlocks.map((block, index) => ({ ...block, order: index }));
    });
  };

  const updateInfoBlockLabel = (id: ProductInfoBlockId, customLabel: string) => {
    updateInfoBlocks((blocks) => blocks.map((block) => block.id === id ? { ...block, customLabel } : block));
  };

  const save = async () => {
    if (isSaving || !dirty) return;
    setIsSaving(true);
    setError("");
    try {
      await apiFetch<SettingsResponse>("/api/settings", {
        method: "PATCH",
        body: JSON.stringify({ ...form, productPageInfoBlocks: normalizeProductInfoBlocks(form.productPageInfoBlocks, form) })
      });
      setSavedForm(form);
      toast.success("The product page is saved.");
    } catch (saveError) {
      setError(getApiErrorMessage(saveError, "This could not be saved. Please try again."));
    } finally {
      setIsSaving(false);
    }
  };

  const reset = () => {
    mergeForm(defaultForm);
  };

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    if (id === "mobile") setPreviewDevice("mobile");
  };

  const activeStepIndex = Math.max(0, sectionLinks.findIndex((item) => item.id === activeSection));
  const activeStep = sectionLinks[activeStepIndex] ?? sectionLinks[0]!;

  return (
    <AuthGuard>
      <AdminLayout>
        <main className="min-w-0 overflow-x-clip rounded-3xl bg-zinc-950">
          <BuilderHeader
            isBusy={isLoading || isSaving}
            previewLink={previewLink}
            onReset={reset}
          />

          <div className="border-b border-zinc-800 bg-zinc-950 px-3 py-3 lg:hidden">
            <div className="grid grid-cols-2 rounded-2xl border border-zinc-800 bg-zinc-900 p-1">
              {(["edit", "preview"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setMobileMode(mode)}
                  className={`min-h-11 rounded-xl px-3 text-sm font-semibold capitalize transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 ${mobileMode === mode ? "bg-emerald-500 text-zinc-950 shadow-lg shadow-emerald-950/20" : "text-zinc-400 hover:bg-zinc-800 hover:text-white"}`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="mx-auto grid w-full max-w-[1800px] min-w-0 gap-5 px-3 py-5 sm:gap-6 sm:px-4 lg:grid-cols-[220px_minmax(0,1fr)] lg:px-5 min-[1400px]:grid-cols-[220px_minmax(0,1fr)_400px] 2xl:grid-cols-[230px_minmax(0,1fr)_440px]">
            <BuilderNavigation activeSection={activeSection} onSelect={scrollToSection} hiddenOnMobile={mobileMode !== "edit"} />

            <section className={`min-w-0 space-y-4 lg:space-y-5 ${mobileMode === "preview" ? "hidden lg:block" : ""}`}>
              {isLoading ? <LoadingSkeleton /> : (
                <>
                  <div className="rounded-3xl border border-zinc-800 bg-gradient-to-br from-zinc-900 to-zinc-950 p-4 shadow-xl shadow-black/20 sm:p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-emerald-400">Step {activeStepIndex + 1} of {sectionLinks.length}</p>
                        <h2 className="font-admin-heading mt-1 text-xl font-semibold text-white">{activeStep.label}</h2>
                        <p className="mt-1 text-sm leading-6 text-zinc-400">Make one clear change at a time. The live preview stays beside you on desktop and moves into Preview mode on mobile.</p>
                      </div>
                    </div>
                  </div>

                  <BuilderSection id="style" active={activeSection === "style"} title="Page Style" description="Set the global product-page presentation. These controls affect every storefront product page.">
                    <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
                      {styleOptions.map((option) => (
                        <VisualOptionCard
                          key={option.id}
                          selected={form.productPageTemplate === option.id}
                          title={option.title}
                          description={option.description}
                          icon={<LayoutDashboard className="h-5 w-5" />}
                          onClick={() => updateForm("productPageTemplate", option.id)}
                        />
                      ))}
                    </div>
                    <div className="mt-5 grid gap-4 md:grid-cols-2">
                      <SelectField label="Breadcrumb style" value={form.productPageBreadcrumbStyle} onChange={(value) => updateForm("productPageBreadcrumbStyle", value as BreadcrumbStyle)} options={[["minimal", "Minimal clean"], ["boutique", "Boutique panel"], ["editorial", "Editorial panel"]]} />
                      <TextField label="Product label" value={form.productPageProductLabel} onChange={(value) => updateForm("productPageProductLabel", value)} />
                    </div>
                  </BuilderSection>

                  <BuilderSection id="gallery" active={activeSection === "gallery"} title="Product Gallery" description="Choose how product media appears. Current storefront supports clean image, left thumbnails, or bottom thumbnails.">
                    <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
                      <VisualOptionCard selected={form.productPageMediaLayout === "thumbs_left"} title="Vertical thumbnails" description="Best desktop shopping layout with thumbnails beside the image." icon={<GalleryVertical className="h-5 w-5" />} onClick={() => mergeForm({ productPageMediaLayout: "thumbs_left", productPageShowThumbnails: true })} />
                      <VisualOptionCard selected={form.productPageMediaLayout === "thumbs_bottom"} title="Bottom thumbnails" description="Flexible strip below the image for responsive catalogs." icon={<PanelRight className="h-5 w-5" />} onClick={() => mergeForm({ productPageMediaLayout: "thumbs_bottom", productPageShowThumbnails: true })} />
                      <VisualOptionCard selected={form.productPageMediaLayout === "clean"} title="Clean image" description="Minimal image-first gallery without visible thumbnails." icon={<Box className="h-5 w-5" />} onClick={() => mergeForm({ productPageMediaLayout: "clean", productPageShowThumbnails: false })} />
                    </div>
                    <div className="mt-5 grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                      <SelectField label="Image aspect ratio" value={form.productPageImageAspectRatio} onChange={(value) => updateForm("productPageImageAspectRatio", value as ImageAspectRatio)} options={[["portrait", "Portrait 4:5"], ["square", "Square 1:1"], ["landscape", "Landscape 4:3"], ["natural", "Natural / original"]]} />
                      <SelectField label="Image fit" value={form.productPageImageFit} onChange={(value) => updateForm("productPageImageFit", value as ImageFit)} options={[["cover", "Cover frame"], ["contain", "Contain full image"]]} />
                      <SelectField label="Zoom behavior" value={form.productPageZoomMode} onChange={(value) => updateForm("productPageZoomMode", value as ZoomMode)} options={[["hover", "Hover zoom + lightbox"], ["click", "Click lightbox only"], ["disabled", "Disabled"]]} />
                      <SelectField label="Badge position" value={form.productPageBadgePosition} onChange={(value) => updateForm("productPageBadgePosition", value as BadgePosition)} options={[["top_left", "Top left"], ["top_right", "Top right"], ["bottom_left", "Bottom left"], ["bottom_right", "Bottom right"]]} />
                      <SelectField label="Mobile gallery" value={form.productPageMobileGalleryMode} onChange={(value) => updateForm("productPageMobileGalleryMode", value as MobileGalleryMode)} options={[["thumbnails", "Show thumbnail strip"], ["swipe_only", "Image only / swipe focused"]]} />
                      <ToggleTile title="Show thumbnails" checked={form.productPageShowThumbnails} onChange={(value) => updateForm("productPageShowThumbnails", value)} />
                    </div>
                    <SupportNote>Use cover for premium cropped product photography. Use contain when clients upload catalog, electronics, furniture, or packaging images that must not be cropped.</SupportNote>
                  </BuilderSection>

                  <BuilderSection id="information" active={activeSection === "information"} title="Product Information" description="Choose exactly which product facts appear beside the gallery, then arrange them in the order customers should read them.">
                    <SupportNote>The name, the price and the short description stand above the sizes. The other facts stand under the Add to bag button, so a shopper on a phone reaches the sizes sooner.</SupportNote>
                    <ProductInfoBlockEditor
                      blocks={form.productPageInfoBlocks}
                      onToggle={toggleInfoBlock}
                      onMove={moveInfoBlock}
                      onLabelChange={updateInfoBlockLabel}
                    />
                    <SupportNote>Blocks only render on the storefront when the product has matching data. Required blocks keep the buying page understandable and cannot be hidden.</SupportNote>
                  </BuilderSection>

                  <BuilderSection id="purchase" active={activeSection === "purchase"} title="Purchase Experience" description="Tune the buying controls and conversion area.">
                    <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                      <TextField label="Primary add-to-cart label" value={form.productPagePrimaryCtaLabel} onChange={(value) => updateForm("productPagePrimaryCtaLabel", value)} />
                      <TextField label="Buy now label" value={form.productPageBuyNowLabel} onChange={(value) => updateForm("productPageBuyNowLabel", value)} />
                      <TextField label="Sold-out label" value={form.productPageSoldOutLabel} onChange={(value) => updateForm("productPageSoldOutLabel", value)} />
                      <TextField label="Wishlist label" value={form.productPageWishlistLabel} onChange={(value) => updateForm("productPageWishlistLabel", value)} />
                      <TextField label="Low-stock threshold" type="number" value={String(form.productPageLowStockThreshold)} onChange={(value) => updateForm("productPageLowStockThreshold", Math.max(0, Number(value) || 0))} />
                      <SelectField label="Cart feedback" value={form.productPageCartFeedbackStyle} onChange={(value) => updateForm("productPageCartFeedbackStyle", value as CartFeedbackStyle)} options={[["inline", "Inline message"], ["toast", "Toast-style message"], ["redirect", "Redirect to cart after add"]]} />
                      <SelectField label="Button layout" value={form.productPagePurchaseButtonLayout} onChange={(value) => updateForm("productPagePurchaseButtonLayout", value as PurchaseButtonLayout)} options={[["stacked", "Stacked buttons"], ["inline", "Inline buttons"]]} />
                      <SelectField label="Button size" value={form.productPagePurchaseButtonSize} onChange={(value) => updateForm("productPagePurchaseButtonSize", value as PurchaseButtonSize)} options={[["compact", "Compact"], ["standard", "Standard"], ["large", "Large"]]} />
                    </div>
                    <div className="mt-4 grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
                      <ToggleTile title="Show quantity selector" checked={form.productPageShowQuantitySelector} onChange={(value) => updateForm("productPageShowQuantitySelector", value)} />
                      <ToggleTile title="Show Buy Now button" checked={form.productPageShowBuyNow} onChange={(value) => updateForm("productPageShowBuyNow", value)} />
                      <ToggleTile title="Show wishlist action" checked={form.productPageShowWishlistButton} onChange={(value) => updateForm("productPageShowWishlistButton", value)} />
                      <ToggleTile title="Show low-stock message" checked={form.productPageShowLowStockMessage} onChange={(value) => updateForm("productPageShowLowStockMessage", value)} />
                      <ToggleTile title="Trust notes" checked={form.productPageShowTrustNotes} onChange={(value) => updateForm("productPageShowTrustNotes", value)} />
                      <ToggleTile title="Product support link" checked={form.productPageShowAskQuestion} onChange={(value) => updateForm("productPageShowAskQuestion", value)} />
                      <ToggleTile title="Mobile sticky buy bar" checked={form.productPageStickyBuyEnabled} onChange={(value) => updateForm("productPageStickyBuyEnabled", value)} />
                    </div>
                    <SupportNote>Buy Now adds the selected product to the cart first, then sends the customer to checkout. If the customer is not signed in, the normal account message is shown.</SupportNote>
                  </BuilderSection>

                  <BuilderSection id="options" active={activeSection === "options"} title="Product Options" description="Select a product behavior preset. The storefront renders size, color, and option controls only when the product actually has that data.">
                    <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
                      {productTypes.map((option) => (
                        <VisualOptionCard
                          key={option.id}
                          selected={form.productPageDefaultProductType === option.id}
                          title={option.title}
                          description={option.description}
                          icon={<WandSparkles className="h-5 w-5" />}
                          onClick={() => mergeForm(option.fields)}
                        />
                      ))}
                    </div>
                    <div className="mt-5 grid gap-4 md:grid-cols-2">
                      <TextField label="Size guide label" value={form.productPageSizeGuideLabel} onChange={(value) => updateForm("productPageSizeGuideLabel", value)} />
                      <TextField label="Size guide URL" value={form.productPageSizeGuideUrl} onChange={(value) => updateForm("productPageSizeGuideUrl", value)} placeholder="/pages/size-guide or https://..." />
                    </div>
                    <div className="mt-4">
                      <ToggleTile title="Show size guide when sizes exist" checked={form.productPageShowSizeGuide} onChange={(value) => updateForm("productPageShowSizeGuide", value)} />
                    </div>
                  </BuilderSection>

                  <BuilderSection id="attributes" active={activeSection === "attributes"} title="Attributes & Variants" description="Control how selected options and product specifications appear on the storefront product page.">
                    <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
                      <ToggleTile title="Show specifications" checked={form.productPageShowAttributes} onChange={(value) => updateForm("productPageShowAttributes", value)} />
                      <ToggleTile title="Show group headings" checked={form.productPageShowAttributeGroups} onChange={(value) => updateForm("productPageShowAttributeGroups", value)} />
                      <ToggleTile title="Show selected options summary" checked={form.productPageShowVariantSummary} onChange={(value) => updateForm("productPageShowVariantSummary", value)} />
                    </div>
                    <div className="mt-5 grid gap-4 md:grid-cols-2">
                      <TextField label="Specifications title" value={form.productPageAttributesTitle} onChange={(value) => updateForm("productPageAttributesTitle", value)} />
                      <TextField label="Selected options label" value={form.productPageVariantSummaryLabel} onChange={(value) => updateForm("productPageVariantSummaryLabel", value)} />
                    </div>
                    <SupportNote>Specifications only show when the product has visible attributes. The selected options summary updates from the customer's chosen size, color, material, or any other variant option.</SupportNote>
                  </BuilderSection>

                  <BuilderSection id="trust" active={activeSection === "trust"} title="Trust and Delivery" description="Write neutral support copy that works for physical or digital product types.">
                    <div className="grid gap-3 md:grid-cols-2">
                      <ToggleTile title="Show trust blocks" checked={form.productPageShowTrustNotes} onChange={(value) => updateForm("productPageShowTrustNotes", value)} />
                      <SelectField
                        label="Trust block layout"
                        value={form.productPageTrustBlockLayout}
                        onChange={(value) => updateForm("productPageTrustBlockLayout", value as ProductPageTrustBlockLayout)}
                        options={[["compact", "Compact row"], ["cards", "Soft cards"], ["inline", "Inline notes"]]}
                      />
                    </div>
                    <TrustBlocksEditor form={form} onUpdate={updateTrustBlock} onMove={moveTrustBlock} />
                    <details className="mt-5 rounded-2xl border border-zinc-800 bg-zinc-900">
                      <summary className="flex cursor-pointer items-center justify-between px-4 py-3 text-sm font-black text-zinc-200">
                        Legacy shipping and support copy
                        <ChevronDown className="h-4 w-4" />
                      </summary>
                      <div className="grid gap-4 border-t border-zinc-800 px-4 py-4 md:grid-cols-2">
                        <TextField label="Shipping heading" value={form.productPageShippingInfoTitle} onChange={(value) => updateForm("productPageShippingInfoTitle", value)} />
                        <TextField label="Care/support heading" value={form.productPageCareInfoTitle} onChange={(value) => updateForm("productPageCareInfoTitle", value)} />
                        <TextareaField label="Shipping text" value={form.productPageShippingInfoText} onChange={(value) => updateForm("productPageShippingInfoText", value)} />
                        <TextareaField label="Care/support text" value={form.productPageCareInfoText} onChange={(value) => updateForm("productPageCareInfoText", value)} />
                      </div>
                    </details>
                    <SupportNote>Use the block list for the storefront product trust row. Legacy fields remain for older information-section content and saved data compatibility.</SupportNote>
                  </BuilderSection>

                  <BuilderSection id="sections" active={activeSection === "sections"} title="Information Sections" description="Control long-form product content below the buying area. Enable, rename, reorder, and choose how each section appears.">
                    <InfoSectionsEditor form={form} onUpdate={updateInfoSection} onMove={moveInfoSection} />
                  </BuilderSection>

                  <BuilderSection id="related" active={activeSection === "related"} title="Related Products" description="Control whether related products appear below the product detail page.">
                    <div className="grid gap-3 md:grid-cols-2">
                      <ToggleTile title="Show recommendations" checked={form.productPageShowRelatedProducts} onChange={(value) => updateForm("productPageShowRelatedProducts", value)} />
                      <SelectField label="Product source" value={form.productPageRelatedSource} onChange={(value) => updateForm("productPageRelatedSource", value as RelatedSource)} options={[["same_category", "Same category"], ["featured", "Featured products"], ["latest", "Latest products"]]} />
                    </div>
                    <div className="mt-5 grid gap-4 md:grid-cols-2">
                      <TextField label="Eyebrow text" value={form.productPageRelatedEyebrow} onChange={(value) => updateForm("productPageRelatedEyebrow", value)} />
                      <TextField label="Section heading" value={form.productPageRelatedTitle} onChange={(value) => updateForm("productPageRelatedTitle", value)} />
                      <TextareaField label="Short description" value={form.productPageRelatedDescription} onChange={(value) => updateForm("productPageRelatedDescription", value)} />
                      <div className="grid gap-4 sm:grid-cols-2">
                        <TextField label="Products to show" type="number" value={String(form.productPageRelatedLimit)} onChange={(value) => updateForm("productPageRelatedLimit", Math.min(12, Math.max(1, Number(value) || 1)))} />
                        <SelectField label="Display style" value={form.productPageRelatedLayout} onChange={(value) => updateForm("productPageRelatedLayout", value as RelatedLayout)} options={[["grid", "Clean grid"], ["carousel", "Horizontal carousel"]]} />
                      </div>
                    </div>
                    <div className="mt-5 grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                      <SelectField label="Desktop columns" value={String(form.productPageRelatedDesktopColumns)} onChange={(value) => updateForm("productPageRelatedDesktopColumns", Number(value))} options={[["2", "2 columns"], ["3", "3 columns"], ["4", "4 columns"], ["5", "5 columns"]]} />
                      <SelectField label="Mobile columns" value={String(form.productPageRelatedMobileColumns)} onChange={(value) => updateForm("productPageRelatedMobileColumns", Number(value))} options={[["1", "1 column"], ["2", "2 columns"]]} />
                      <ToggleTile title="Show view-all link" checked={form.productPageRelatedShowViewAll} onChange={(value) => updateForm("productPageRelatedShowViewAll", value)} />
                      <ToggleTile title="Show price" checked={form.productPageRelatedShowPrice} onChange={(value) => updateForm("productPageRelatedShowPrice", value)} />
                      <ToggleTile title="Show wishlist heart" checked={form.productPageRelatedShowWishlist} onChange={(value) => updateForm("productPageRelatedShowWishlist", value)} />
                    </div>
                    <SupportNote>Same category is best for fashion outfits and accessories. Featured/latest are useful when a product has too few category matches.</SupportNote>
                  </BuilderSection>

                  <BuilderSection id="mobile" active={activeSection === "mobile"} title="Mobile Experience" description="Keep the buying experience fast and touch-friendly on phones and tablets.">
                    <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
                      <ToggleTile title="Sticky add-to-cart" checked={form.productPageStickyBuyEnabled} onChange={(value) => updateForm("productPageStickyBuyEnabled", value)} />
                      <ToggleTile title="Compact gallery" checked={form.productPageMediaLayout !== "thumbs_left"} onChange={(value) => updateForm("productPageMediaLayout", value ? "thumbs_bottom" : "thumbs_left")} />
                      <ToggleTile title="Support link" checked={form.productPageShowAskQuestion} onChange={(value) => updateForm("productPageShowAskQuestion", value)} />
                    </div>
                  </BuilderSection>

                  <BuilderSection id="advanced" active={activeSection === "advanced"} title="Advanced Settings" description="Useful technical controls only. Keep this area small so non-technical clients are not overwhelmed.">
                    <div className="mb-4 max-w-md">
                      <TextField label="Back link label" value={form.productPageBackLinkLabel} onChange={(value) => updateForm("productPageBackLinkLabel", value)} />
                    </div>
                    <details className="rounded-2xl border border-zinc-800 bg-zinc-900">
                      <summary className="flex cursor-pointer items-center justify-between px-4 py-3 text-sm font-black text-zinc-200">
                        Storefront integration notes
                        <ChevronDown className="h-4 w-4" />
                      </summary>
                      <div className="border-t border-zinc-800 px-4 py-4 text-sm leading-6 text-zinc-400">
                        Saved settings are stored on the Settings API and consumed by the storefront product detail route. The builder does not create fake product attributes; deeper per-category fields should be built as a Product Attributes module.
                      </div>
                    </details>
                  </BuilderSection>
                </>
              )}
              <SaveBar
                step={activeStepIndex}
                steps={sectionLinks.length}
                onStep={(index) => setActiveSection(sectionLinks[index]!.id)}
                isLoaded={savedForm !== null}
                isDirty={dirty}
                isNew={false}
                isSaving={isSaving}
                error={error}
                onSave={() => void save()}
                onDiscard={async () => {
                  if (!savedForm || !(await ask(discardQuestion))) return;
                  setForm(savedForm);
                  setError("");
                }}
                onRetry={() => void load()}
              />
            </section>

            <ProductPagePreview
              form={form}
              settings={settings}
              source={previewSource}
              device={previewDevice}
              onDeviceChange={setPreviewDevice}
              previewLink={previewLink}
              hiddenOnMobile={mobileMode !== "preview"}
            />
          </div>
        </main>
      </AdminLayout>
    </AuthGuard>
  );
}

function BuilderHeader({ isBusy, previewLink, onReset }: { isBusy: boolean; previewLink: PreviewLink; onReset: () => void }) {
  return (
    <header className="border-b border-zinc-800 px-3 py-4 sm:px-4 lg:px-5">
      <div className="mx-auto flex max-w-[1800px] min-w-0 flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0 flex-1">
          <p className="font-admin-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-emerald-400">Website Builder</p>
          <h1 className="font-admin-heading mt-1 break-words text-2xl font-semibold tracking-tight text-white sm:text-3xl">Product Detail Page Builder</h1>
          <p className="mt-2 max-w-4xl text-sm leading-6 text-zinc-400">
            Configure the global fashion product page for clothing, shoes, accessories, boutique pieces, kids wear, and mixed fashion catalogs.
          </p>
        </div>
        <div className="grid w-full min-w-0 grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center xl:w-auto xl:justify-end">
          <Link href={previewLink.href} title={previewLink.title} target="_blank" className="inline-flex min-h-11 min-w-0 items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-900 px-3 text-center text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 sm:px-4">
            {previewLink.label}
          </Link>
          <button type="button" onClick={onReset} disabled={isBusy} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900 px-3 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-40 sm:px-4">
            <RotateCcw className="h-4 w-4" />
            Restore defaults
          </button>
        </div>
      </div>
    </header>
  );
}

function BuilderNavigation({ activeSection, onSelect, hiddenOnMobile }: { activeSection: string; onSelect: (id: string) => void; hiddenOnMobile: boolean }) {
  return (
    <aside className={`${hiddenOnMobile ? "hidden lg:block" : ""} min-w-0 lg:sticky lg:top-24 lg:self-start`}>
      <nav className="flex max-w-full gap-2 overflow-x-auto rounded-3xl border border-zinc-800 bg-zinc-950 p-2 shadow-xl shadow-black/20 [scrollbar-width:none] lg:block lg:overflow-visible" aria-label="Product page builder sections">
        {sectionLinks.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button key={item.id} type="button" aria-current={isActive ? "step" : undefined} onClick={() => onSelect(item.id)} className={`flex min-h-11 shrink-0 items-center gap-2 rounded-2xl px-3 text-left text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 lg:mb-1 lg:w-full lg:shrink lg:last:mb-0 ${isActive ? "bg-emerald-500 text-zinc-950 shadow-lg shadow-emerald-950/20" : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"}`}>
              <Icon className="h-4 w-4 shrink-0" />
              <span className="whitespace-nowrap lg:min-w-0 lg:truncate lg:whitespace-normal">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}

function BuilderSection({ id, active, title, description, children }: { id: string; active: boolean; title: string; description: string; children: ReactNode }) {
  if (!active) return null;

  return (
    <section id={`builder-${id}`} className="scroll-mt-40 overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl shadow-black/20">
      <div className="border-b border-zinc-800 bg-gradient-to-r from-zinc-900 to-zinc-950 px-4 py-4 sm:px-5">
        <h2 className="font-admin-heading text-xl font-semibold text-white">{title}</h2>
        <p className="mt-1.5 text-sm leading-6 text-zinc-500">{description}</p>
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

function VisualOptionCard({ selected, title, description, icon, onClick }: { selected: boolean; title: string; description: string; icon: ReactNode; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={selected} onClick={onClick} className={`min-h-32 rounded-2xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 ${selected ? "border-emerald-500 bg-emerald-500/10 text-white shadow-lg shadow-emerald-950/20" : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:-translate-y-0.5 hover:border-zinc-600 hover:bg-zinc-800"}`}>
      <span className={`grid h-10 w-10 place-items-center rounded-xl border ${selected ? "border-emerald-500 bg-emerald-500 text-zinc-950" : "border-zinc-700 bg-zinc-950 text-zinc-400"}`}>{icon}</span>
      <span className="mt-3 block text-sm font-semibold">{title}</span>
      <span className={`mt-2 block text-xs leading-5 ${selected ? "text-emerald-100/70" : "text-zinc-500"}`}>{description}</span>
    </button>
  );
}

function ToggleTile({ title, checked, onChange }: { title: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <button type="button" aria-pressed={checked} onClick={() => onChange(!checked)} className={`flex min-h-16 items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 ${checked ? "border-emerald-500/40 bg-emerald-500/10 text-white shadow-sm shadow-emerald-950/20" : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600 hover:bg-zinc-800"}`}>
      <span>
        <span className="block text-sm font-semibold">{title}</span>
        <span className={`mt-1 block text-xs font-medium ${checked ? "text-emerald-300" : "text-zinc-500"}`}>{checked ? "Visible" : "Hidden"}</span>
      </span>
      <span className={`h-6 w-11 rounded-full p-0.5 transition ${checked ? "bg-emerald-500" : "bg-zinc-700"}`}>
        <span className={`block h-5 w-5 rounded-full bg-white transition ${checked ? "translate-x-5" : ""}`} />
      </span>
    </button>
  );
}

function ProductInfoBlockEditor({
  blocks,
  onToggle,
  onMove,
  onLabelChange
}: {
  blocks: ProductInfoBlock[];
  onToggle: (id: ProductInfoBlockId) => void;
  onMove: (id: ProductInfoBlockId, direction: "up" | "down") => void;
  onLabelChange: (id: ProductInfoBlockId, value: string) => void;
}) {
  const orderedBlocks = normalizeProductInfoBlocks(blocks);

  return (
    <div className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950">
      <div className="grid grid-cols-[minmax(0,1fr)_112px_96px] gap-3 border-b border-zinc-800 bg-zinc-900 px-4 py-3 text-[10px] font-black uppercase tracking-[0.16em] text-zinc-500 max-md:hidden">
        <span>Block</span>
        <span>Visibility</span>
        <span>Order</span>
      </div>
      <div className="divide-y divide-zinc-800">
        {orderedBlocks.map((block, index) => {
          const definition = productInfoBlockDefinitionMap.get(block.id);
          if (!definition) return null;
          const Icon = definition.icon;
          const labelValue = block.customLabel ?? definition.defaultLabel;

          return (
            <div key={block.id} className={`grid gap-3 bg-zinc-950 px-4 py-4 md:grid-cols-[minmax(0,1fr)_112px_96px] md:items-start ${block.enabled ? "" : "opacity-70"}`}>
              <div className="min-w-0">
                <div className="flex min-w-0 items-start gap-3">
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${block.enabled ? "bg-emerald-500 text-zinc-950" : "bg-zinc-900 text-zinc-500"}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-black text-white">{index + 1}. {definition.title}</p>
                      {definition.required ? <span className="rounded-full bg-zinc-900 px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.12em] text-zinc-500">Required</span> : null}
                    </div>
                    <p className="mt-1 text-xs leading-5 text-zinc-500">{definition.description}</p>
                    {definition.editableLabel ? (
                      <label className="mt-3 block max-w-sm">
                        <span className="text-[10px] font-black uppercase tracking-[0.14em] text-zinc-500">Storefront label</span>
                        <input
                          value={labelValue}
                          onChange={(event) => onLabelChange(block.id, event.target.value)}
                          placeholder={definition.defaultLabel}
                          className="mt-1 min-h-11 w-full rounded-2xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                        />
                      </label>
                    ) : null}
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={definition.required}
                onClick={() => onToggle(block.id)}
                className={`min-h-11 rounded-2xl border px-3 text-xs font-black uppercase tracking-[0.1em] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-60 ${block.enabled ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300" : "border-zinc-800 bg-zinc-900 text-zinc-500"}`}
              >
                {block.enabled ? "Visible" : "Hidden"}
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-label={`Move ${definition.title} up`}
                  disabled={index === 0}
                  onClick={() => onMove(block.id, "up")}
                  className="min-h-11 rounded-2xl border border-zinc-700 text-sm font-black text-zinc-300 transition hover:border-emerald-500 hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  Up
                </button>
                <button
                  type="button"
                  aria-label={`Move ${definition.title} down`}
                  disabled={index === orderedBlocks.length - 1}
                  onClick={() => onMove(block.id, "down")}
                  className="min-h-11 rounded-2xl border border-zinc-700 text-sm font-black text-zinc-300 transition hover:border-emerald-500 hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  Down
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TrustBlocksEditor({
  form,
  onUpdate,
  onMove
}: {
  form: ProductPageForm;
  onUpdate: (id: ProductPageTrustBlockId, patch: Partial<ProductPageTrustBlock>) => void;
  onMove: (id: ProductPageTrustBlockId, direction: -1 | 1) => void;
}) {
  const blocks = normalizeTrustBlocks(form.productPageTrustBlocks, form);

  return (
    <div className="mt-5 space-y-3">
      {blocks.map((block, index) => (
        <div key={block.id} className={`rounded-3xl border border-zinc-800 bg-zinc-900/50 p-4 shadow-sm transition sm:p-5 ${block.enabled ? "" : "opacity-75"}`}>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-zinc-900 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-zinc-500">
                  {index + 1}
                </span>
                <p className="text-sm font-black text-white">{block.title || "Trust block"}</p>
                {!block.enabled ? <span className="rounded-full bg-zinc-900 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-zinc-500">Hidden</span> : null}
              </div>
              <p className="mt-1 text-xs leading-5 text-zinc-500">Shown near Add to Cart to answer delivery, payment, support, and confidence questions.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => onMove(block.id, -1)} disabled={index === 0} className="min-h-10 rounded-xl border border-zinc-700 px-3 py-2 text-xs font-black text-zinc-300 transition hover:border-emerald-500 hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:opacity-40">Up</button>
              <button type="button" onClick={() => onMove(block.id, 1)} disabled={index === blocks.length - 1} className="min-h-10 rounded-xl border border-zinc-700 px-3 py-2 text-xs font-black text-zinc-300 transition hover:border-emerald-500 hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:opacity-40">Down</button>
              <button
                type="button"
                onClick={() => onUpdate(block.id, { enabled: !block.enabled })}
                className={`min-h-10 rounded-xl px-3 py-2 text-xs font-black transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 ${block.enabled ? "bg-emerald-500 text-zinc-950" : "border border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:bg-zinc-900"}`}
              >
                {block.enabled ? "Visible" : "Hidden"}
              </button>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-4">
            <TextField label="Block title" value={block.title} onChange={(value) => onUpdate(block.id, { title: value })} />
            <TextField label="Short support text" value={block.text} placeholder={automaticTexts[block.id]} onChange={(value) => onUpdate(block.id, { text: value })} />
            <SelectField
              label="Icon style"
              value={block.icon}
              onChange={(value) => onUpdate(block.id, { icon: value as ProductPageTrustBlockIcon })}
              options={[["truck", "Delivery"], ["refresh", "Returns"], ["shield", "Secure"], ["support", "Support"], ["badge", "Quality"], ["payment", "Payment"]]}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function TextField({ label, value, onChange, placeholder = "", type = "text" }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; type?: "text" | "number" }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">{label}</span>
      <input type={type} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} className="mt-2 min-h-12 w-full rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" />
    </label>
  );
}

function TextareaField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">{label}</span>
      <textarea value={value} onChange={(event) => onChange(event.target.value)} rows={5} className="mt-2 min-h-32 w-full resize-y rounded-2xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm leading-6 text-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" />
    </label>
  );
}

function SelectField({ label, value, options, onChange }: { label: string; value: string; options: Array<[string, string]>; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="mt-2 min-h-12 w-full rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20">
        {options.map(([optionValue, optionLabel]) => <option key={optionValue} value={optionValue}>{optionLabel}</option>)}
      </select>
    </label>
  );
}

function InfoSectionsEditor({
  form,
  onUpdate,
  onMove
}: {
  form: ProductPageForm;
  onUpdate: (id: ProductPageInfoSectionId, patch: Partial<ProductPageInfoSection>) => void;
  onMove: (id: ProductPageInfoSectionId, direction: -1 | 1) => void;
}) {
  const sections = normalizeInfoSections(form.productPageInfoSections);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 px-4 py-4">
          <p className="text-xs font-black uppercase tracking-[0.14em] text-zinc-500">Visible sections</p>
          <p className="mt-2 text-2xl font-black text-white">{sections.filter((section) => section.enabled).length}</p>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 px-4 py-4 md:col-span-2">
          <p className="text-xs font-black uppercase tracking-[0.14em] text-zinc-500">Storefront behavior</p>
          <p className="mt-2 text-sm leading-6 text-zinc-400">Sections render in this order below the purchase area. Hidden sections are skipped automatically.</p>
        </div>
      </div>
      <div className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950">
        {sections.map((section, index) => {
          const definition = infoSectionDefinitions.find((item) => item.id === section.id);
          return (
            <div key={section.id} className="grid gap-4 border-b border-zinc-800 p-4 last:border-b-0 sm:p-5 xl:grid-cols-[minmax(0,1fr)_170px_120px_160px] xl:items-center">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-zinc-900 px-2.5 py-1 text-xs font-black text-zinc-500">{index + 1}</span>
                  <p className="text-sm font-black text-white">{definition?.label ?? section.label}</p>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-black ${section.enabled ? "bg-emerald-500/10 text-emerald-300" : "bg-zinc-900 text-zinc-500"}`}>{section.enabled ? "Visible" : "Hidden"}</span>
                </div>
                <p className="mt-1 text-xs leading-5 text-zinc-500">{definition?.description}</p>
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  <TextField label="Storefront label" value={section.label} onChange={(value) => onUpdate(section.id, { label: value })} />
                  <TextareaField label="Your own text (optional)" value={section.content ?? ""} onChange={(value) => onUpdate(section.id, { content: value })} />
                </div>
              </div>
              <SelectField label="Display" value={section.displayMode} onChange={(value) => onUpdate(section.id, { displayMode: value as InfoSectionDisplayMode })} options={[["accordion", "Accordion"], ["tabs", "Tabs"], ["stacked", "Stacked"], ["cards", "Cards"], ["spec_table", "Spec table"]]} />
              <ToggleTile title="Visible" checked={section.enabled} onChange={(value) => onUpdate(section.id, { enabled: value })} />
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => onMove(section.id, -1)} disabled={index === 0} className="min-h-11 rounded-2xl border border-zinc-700 text-xs font-black text-zinc-300 transition hover:border-emerald-500 hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-40">Move up</button>
                <button type="button" onClick={() => onMove(section.id, 1)} disabled={index === sections.length - 1} className="min-h-11 rounded-2xl border border-zinc-700 text-xs font-black text-zinc-300 transition hover:border-emerald-500 hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-40">Move down</button>
                <label className="col-span-2 flex min-h-11 items-center gap-2 rounded-2xl border border-zinc-700 px-3 py-2 text-xs font-black text-zinc-400">
                  <input type="checkbox" checked={section.defaultOpen} onChange={(event) => onUpdate(section.id, { defaultOpen: event.target.checked })} />
                  Open by default
                </label>
              </div>
            </div>
          );
        })}
      </div>
      <SupportNote>Descriptions use product catalog copy. Specifications and dynamic attributes appear only when the product has visible attributes. FAQs and reviews are ready controls for the next storefront data connection pass.</SupportNote>
    </div>
  );
}

function SupportNote({ children }: { children: ReactNode }) {
  return (
    <div className="mt-4 rounded-2xl border border-sky-500/20 bg-sky-500/10 px-4 py-3 text-sm leading-6 text-sky-200">
      {children}
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-5">
      {[1, 2, 3].map((item) => (
        <div key={item} className="h-48 animate-pulse rounded-3xl border border-zinc-800 bg-zinc-900 p-5">
          <div className="h-5 w-48 rounded bg-zinc-800" />
          <div className="mt-4 grid grid-cols-3 gap-3">
            <div className="h-24 rounded-2xl bg-zinc-800" />
            <div className="h-24 rounded-2xl bg-zinc-800" />
            <div className="h-24 rounded-2xl bg-zinc-800" />
          </div>
        </div>
      ))}
    </div>
  );
}
