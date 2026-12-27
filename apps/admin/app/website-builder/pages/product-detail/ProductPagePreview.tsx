"use client";

import {
  attributeText,
  brandPalette,
  storeLook,
  deliveryRates,
  deliverySummary,
  galleryStrips,
  isChoiceUnavailable,
  normalizeProductOptions,
  optimizeImageUrl,
  optionLabel,
  ownWords,
  paymentOptions,
  productParts,
  productView,
  returnsSummary,
  selectOption,
  shownSections,
  sizeFinderFor,
  splitInfoBlocks,
  visibleSizeChart,
  whatsappLink
} from "@shoppilot/shared";
import { BeforeAfter, PhotoStory, ProductPartBand, ProductPoints } from "@shoppilot/shared/react";
import { BadgeCheck, ChevronDown, CreditCard, Headset, Monitor, RotateCcw, ShieldCheck, Shirt, Smartphone, Tablet, Truck } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { useMemo, useState } from "react";
import { dressStyle } from "../../../lib/storeDress";
import { useMoney } from "../../../lib/useMoney";
import { useStoreType } from "../../../lib/useStoreType";
import type { Product } from "../../../products/types";
import type { StoreSettings } from "../../../settings/types";
import { previewNotes } from "./previewNotes";
import {
  normalizeInfoSections,
  normalizeProductInfoBlocks,
  normalizeTrustBlocks,
  productInfoBlockDefinitionMap,
  type ProductInfoBlock,
  type ProductPageForm,
  type ProductPageTrustBlockId
} from "./productPageForm";
import { exampleProduct, useDeliveryZones, useRelatedProducts, type usePreviewProduct } from "./usePreviewProduct";

export type PreviewDevice = "desktop" | "tablet" | "mobile";
export type PreviewLink = { href: string; label: string; title: string };

/*
 * The canvas is the shopper's white page inside a dark admin. globals.css recolours <p>, headings,
 * <section>, <details> and classes such as `text-slate-500`, `bg-white` and `uppercase`. So in here:
 * only <div> and <span>, and colours written out in full.
 */
const ink = "text-[rgb(var(--grey-950))]";
const soft = "text-[rgb(var(--grey-600))]";
const faint = "text-[#94a3b8]";
const line = "border-[#e2e8f0]";
const caps = "[text-transform:uppercase] tracking-[0.08em]";
const buttonWords = "[letter-spacing:var(--btn-tracking)] [text-transform:var(--btn-case)]";
/** The same corners as the store: see --radius-control and --radius-box in the storefront. */
const corner = "rounded-[var(--radius-control)]";
const buttonCorner = "rounded-[var(--radius-button)]";

const trustIcons = { truck: Truck, refresh: RotateCcw, shield: ShieldCheck, support: Headset, badge: BadgeCheck, payment: CreditCard };

const devices = [
  { id: "desktop", icon: Monitor },
  { id: "tablet", icon: Tablet },
  { id: "mobile", icon: Smartphone }
] as const;

export function ProductPagePreview({
  form,
  settings,
  source,
  device,
  onDeviceChange,
  previewLink,
  hiddenOnMobile
}: {
  form: ProductPageForm;
  settings: StoreSettings | null;
  source: ReturnType<typeof usePreviewProduct>;
  device: PreviewDevice;
  onDeviceChange: (device: PreviewDevice) => void;
  previewLink: PreviewLink;
  hiddenOnMobile: boolean;
}) {
  const product = source.product ?? exampleProduct;

  return (
    <aside className={`${hiddenOnMobile ? "hidden lg:block" : ""} min-w-0 lg:col-start-2 min-[1400px]:col-start-auto min-[1400px]:sticky min-[1400px]:top-24 min-[1400px]:max-h-[calc(100dvh-7.5rem)] min-[1400px]:self-start min-[1400px]:overflow-y-auto [scrollbar-color:#3f3f46_transparent] [scrollbar-width:thin] min-[1400px]:rounded-3xl`}>
      <section className="min-w-0 overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl shadow-black/30">
        <div className="border-b border-zinc-800 bg-gradient-to-br from-zinc-900 to-zinc-950 p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-emerald-400">Preview</p>
              <h2 className="font-admin-heading mt-1 text-xl font-semibold text-white">What shoppers see</h2>
            </div>
            <Link href={previewLink.href} title={previewLink.title} target="_blank" className="-my-2 inline-flex min-h-11 shrink-0 items-center text-xs font-semibold text-zinc-300 underline underline-offset-4 hover:text-emerald-400">{previewLink.label}</Link>
          </div>

          <div className="mt-4 grid grid-cols-3 rounded-2xl border border-zinc-800 bg-zinc-950 p-1">
            {devices.map(({ id, icon: Icon }) => (
              <button key={id} type="button" aria-pressed={device === id} onClick={() => onDeviceChange(id)} className={`flex min-h-10 items-center justify-center gap-1 rounded-xl text-xs font-semibold capitalize transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 ${device === id ? "bg-emerald-500 text-zinc-950 shadow-sm" : "text-zinc-400 hover:bg-zinc-800 hover:text-white"}`}>
                <Icon className="h-3.5 w-3.5" />
                {id}
              </button>
            ))}
          </div>

          {source.hasFailed ? (
            <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-sm text-amber-200">
              <span>Your products could not be loaded. This is an example.</span>
              <button type="button" onClick={source.retry} className="min-h-11 font-semibold underline underline-offset-4">Try again</button>
            </div>
          ) : source.product ? (
            <label className="mt-4 block text-sm font-medium text-zinc-300">
              <span className="mb-2 block">Show the page with</span>
              <select value={source.product._id} onChange={(event) => source.choose(event.target.value)} className="h-12 w-full rounded-2xl border border-zinc-700 bg-zinc-950 px-4 text-sm outline-none transition focus:border-emerald-400 focus:ring-4 focus:ring-emerald-400/10">
                {source.products?.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
              </select>
            </label>
          ) : source.isLoading ? null : (
            <div className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm leading-6 text-zinc-300">
              This is an example. <Link href="/products/new" className="font-semibold text-emerald-400 underline underline-offset-4">Add your first product</Link> to see your own here.
            </div>
          )}
        </div>

        <div className="min-w-0 p-3 sm:p-5">
          {source.isLoading ? (
            <div role="status" aria-label="Loading your products" className="aspect-[3/4] animate-pulse rounded-3xl bg-zinc-900" />
          ) : (
            <PreviewCanvas key={product._id} product={product} form={form} settings={settings} device={device} />
          )}
        </div>
      </section>
    </aside>
  );
}

function PreviewCanvas({ product, form, settings, device }: { product: Product; form: ProductPageForm; settings: StoreSettings | null; device: PreviewDevice }) {
  const kind = useStoreType();
  const { formatMoney } = useMoney();
  const zones = useDeliveryZones();
  const related = useRelatedProducts(product, form);
  const options = useMemo(() => normalizeProductOptions(product), [product]);
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [photo, setPhoto] = useState("");

  const isExample = product._id === exampleProduct._id;
  const isDesktop = device === "desktop";
  const view = productView(product, options, selected, form);
  const palette = brandPalette(settings?.primaryColor, settings?.secondaryColor, storeLook(settings?.storeLook).colours.page);
  const accent = { backgroundColor: palette.accent, color: palette.onAccent };
  const categoryName = product.category && typeof product.category === "object" ? product.category.name : "";

  const strips = galleryStrips(form, product.images.length);
  const showsStripBelow = isDesktop ? strips.bottom : strips.phone;
  const mainPhoto = photo || view.variant?.image || product.images[0] || "";
  const showsAllPhotos = isDesktop && strips.all;
  const aspect = { square: "aspect-square", landscape: "aspect-[4/3]", natural: "aspect-[3/4]", portrait: "aspect-[var(--card-ratio)]" }[form.productPageImageAspectRatio];
  const badgeCorner = { top_left: "left-2 top-2", top_right: "right-2 top-2", bottom_left: "bottom-2 left-2", bottom_right: "bottom-2 right-2" }[form.productPageBadgePosition];

  const hasSizes = options.some((option) => option.key === "size");
  const sizeChart = form.productPageShowSizeGuide && hasSizes && typeof product.category === "object" ? visibleSizeChart(product.category?.sizeChart) : null;
  const sizeFinder = form.productPageShowSizeGuide ? sizeFinderFor(options.find((option) => option.key === "size"), sizeChart, kind.id) : null;
  const hasSizeHelp = form.productPageShowSizeGuide && hasSizes && Boolean(sizeChart || sizeFinder || form.productPageSizeGuideUrl);

  const rates = zones && settings ? deliveryRates(settings, zones) : [];
  const facts: Partial<Record<ProductPageTrustBlockId, string>> = {
    delivery: rates.length ? deliverySummary(rates, formatMoney) : "The price for your city is shown at checkout.",
    returns: returnsSummary(settings?.returnDays),
    payment: paymentOptions(settings).map((method) => method.label).join(" or ")
  };
  const trustBlocks = normalizeTrustBlocks(form.productPageTrustBlocks, form)
    .map((block) => ({ ...block, text: block.text || facts[block.id] || "" }))
    .filter((block) => block.enabled && block.text);

  const answers = productParts(kind, product);
  const together = (product.goesWith ?? []).filter((item) => typeof item !== "string");
  const infoSections = normalizeInfoSections(form.productPageInfoSections);
  const returnsSection = infoSections.find((section) => section.id === "returns");
  const takesReturns = (settings?.returnDays ?? 0) > 0;

  const contentOf = (id: string, content: string, displayMode: string): ReactNode => {
    if (id === "description") return product.description || product.shortDescription || content || null;
    if (id === "sizeGuide") {
      if (!form.productPageShowSizeGuide || !hasSizes || !(sizeChart || form.productPageSizeGuideUrl || content)) return null;
      return (
        <>
          {content ? <div className="mb-2">{content}</div> : null}
          {sizeChart ? <MiniTable head={["Size", ...sizeChart.columns]} rows={sizeChart.rows.map((row) => [row.size, ...row.values])} /> : form.productPageSizeGuideUrl ? <span className="underline">{form.productPageSizeGuideLabel || "Open size guide"}</span> : null}
        </>
      );
    }
    if (id === "shipping") {
      const words = ownWords(content) || ownWords(form.productPageShippingInfoText);
      if (!form.productPageShowShippingInfo || (!words && !rates.length)) return null;
      return [words, rates.length ? facts.delivery : ""].filter(Boolean).join(" ");
    }
    if (id === "returns") {
      const words = [ownWords(content), takesReturns ? returnsSummary(settings?.returnDays) : ""].filter(Boolean).join(" ");
      return words || (settings?.returnPolicyUrl ? <span className="underline">View return policy</span> : null);
    }
    if (id === "care") {
      const words = ownWords(content) || ownWords(form.productPageCareInfoText);
      if (!form.productPageShowCareInfo || (!answers.care.length && !words)) return null;
      return <>{answers.care.map((line) => <div key={line}>• {line}</div>)}{words}</>;
    }
    if (id === "specifications" || id === "dynamicAttributes") {
      if (!form.productPageShowAttributes || !answers.table.length) return null;
      const isStacked = displayMode === "cards" || displayMode === "stacked" || (displayMode === "accordion" && form.productPageMobileAttributesMode === "stacked");
      return <PreviewAttributes attributes={answers.table} isStacked={isStacked} showGroups={form.productPageShowAttributeGroups} />;
    }
    return content || null;
  };

  const sections = shownSections(infoSections)
    .map((section) => ({ ...section, id: section.id as string, label: section.label || productSectionName(section.id, form), body: contentOf(section.id, section.content ?? "", section.displayMode) }))
    // As in the store: "All ingredients" and the like stand right after the description.
    .flatMap((section) => (section.id === "description" ? [section, ...answers.texts.map((text) => ({ ...section, id: text.id, label: text.title, defaultOpen: false, body: <div className="whitespace-pre-line">{text.text}</div> }))] : [section]))
    .filter((section) => section.body);
  const hasTabs = sections.some((section) => section.displayMode === "tabs");
  const hasCards = !hasTabs && sections.some((section) => section.displayMode === "cards");

  const notes = isExample
    ? []
    : previewNotes({
        form,
        product,
        view,
        hasOptions: options.length > 0,
        hasSizes,
        hasSizeHelp,
        categoryName,
        attributeCount: answers.points.length + answers.parts.length + answers.texts.length + answers.table.length,
        relatedCount: related ? related.length : null,
        returnsAreHidden: Boolean(settings) && !takesReturns && !settings?.returnPolicyUrl && !ownWords(returnsSection?.content) && Boolean(returnsSection?.enabled) && !trustBlocks.some((block) => block.id === "returns")
      });

  const buttonHeight = { large: "h-12", standard: "h-10", compact: "h-9" }[form.productPagePurchaseButtonSize];
  const mainButton: CSSProperties = view.canBuy ? { backgroundColor: palette.brand, color: palette.onBrand } : { backgroundColor: "#cbd5e1", color: "#ffffff" };
  const mainLabel = view.canBuy ? form.productPagePrimaryCtaLabel || "Add to bag" : form.productPageSoldOutLabel || "Sold out";
  const infoBlocks = splitInfoBlocks(
    normalizeProductInfoBlocks(form.productPageInfoBlocks, form).filter((block) => block.enabled && (form.productPageShowWishlistButton || block.id !== "wishlist"))
  );
  // As in the store: the saving stands beside the price, and links stand together below the buttons.
  const savingsBlock = infoBlocks.above.find((block) => block.id === "discountBadge");
  const savings = savingsBlock && view.savingsLabel ? [savingsBlock.customLabel === "Save" ? "" : savingsBlock.customLabel, view.savingsLabel].filter(Boolean).join(" ") : "";
  const links = infoBlocks.below.filter((block) => block.id === "wishlist" || block.id === "supportLink");
  const details = infoBlocks.below.filter((block) => !links.includes(block));
  const askOnWhatsapp = whatsappLink(settings?.socialLinks?.whatsapp, { currency: settings?.currency, text: "" });

  return (
    <>
      <div
        role="group"
        aria-label={`Preview of ${product.name}`}
        style={{ ...dressStyle(settings ?? {}), background: "rgb(var(--page))" }}
        className={`mx-auto min-w-0 overflow-hidden rounded-[12px] shadow-xl shadow-black/30 ${ink} ${device === "mobile" ? "max-w-[320px]" : device === "tablet" ? "max-w-[480px]" : "max-w-full"}`}
      >
        <Breadcrumb name={product.name} form={form} isPhone={device === "mobile"} brand={{ backgroundColor: palette.brand, color: palette.onBrand }} />

        <div className={`grid min-w-0 gap-4 p-4 ${isDesktop ? "2xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]" : ""}`}>
          <div className={`min-w-0 self-start ${isDesktop && strips.left ? "grid grid-cols-[44px_minmax(0,1fr)] gap-2" : ""}`}>
            {isDesktop && strips.left ? <PhotoStrip images={product.images} active={mainPhoto} onPick={setPhoto} name={product.name} isColumn /> : null}
            <div className="min-w-0">
              <div className={`relative overflow-hidden rounded-[var(--radius-photo)] ${showsAllPhotos ? "grid grid-cols-2 gap-2" : aspect}`}>
                {showsAllPhotos ? (
                  product.images.slice(0, 20).map((image, index) => (
                    <div key={image} className={`${aspect} ${index === 0 && product.images.length % 2 ? "col-span-2" : ""}`}><PreviewPhoto src={image} alt="" width={640} fit={form.productPageImageFit} /></div>
                  ))
                ) : (
                  <PreviewPhoto src={mainPhoto} alt={product.name} width={640} fit={form.productPageImageFit} />
                )}
                <div className={`absolute ${badgeCorner} flex flex-wrap gap-1`}>
                  {product.saleLabel ? <Badge style={accent}>{product.saleLabel}</Badge> : null}
                  {view.savingsLabel ? <Badge style={{ backgroundColor: "#b91c1c", color: "#ffffff" }}>{view.savingsLabel}</Badge> : null}
                  {product.isFeatured && !product.saleLabel && !view.savingsLabel ? <Badge>Featured</Badge> : null}
                </div>
              </div>
              {showsStripBelow ? <PhotoStrip images={product.images} active={mainPhoto} onPick={setPhoto} name={product.name} /> : null}
            </div>
          </div>

          <div className="min-w-0">
            <div className="space-y-3">
              {infoBlocks.above.map((block) => (
                <InfoBlock key={block.id} block={block} product={product} view={view} savings={savings} categoryName={categoryName || "Catalog"} money={formatMoney} />
              ))}
            </div>
            {form.productPageShowAttributes && answers.points.length ? <div className="mt-4"><ProductPoints points={answers.points} /></div> : null}

            {options.map((option) => (
              <div key={option.id} role="group" aria-label={optionLabel(option.name)} className="mt-4">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className={soft}>
                    <span className={`font-medium ${ink}`}>{optionLabel(option.name)}{selected[option.id] ? ":" : ""}</span> {option.choices.find((choice) => choice.id === selected[option.id])?.label ?? ""}
                  </span>
                  {option.key === "size" && hasSizeHelp ? <span className={`underline underline-offset-2 ${soft}`}>{form.productPageSizeGuideLabel.trim() || "Size guide"}</span> : null}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {option.choices.filter((choice) => choice.enabled).map((choice) => {
                    const isSelected = selected[option.id] === choice.id;
                    const isOut = isChoiceUnavailable(product, options, selected, option.id, choice.id);
                    const colour = option.type === "color" ? choice.colorHex : "";
                    return (
                      <button
                        key={choice.id}
                        type="button"
                        title={choice.label}
                        aria-label={choice.label}
                        aria-pressed={isSelected}
                        disabled={isOut}
                        onClick={() => setSelected((current) => selectOption(product, options, current, option.id, choice.id))}
                        style={isSelected && !colour ? { backgroundColor: palette.brand, borderColor: palette.brand, color: palette.onBrand } : undefined}
                        className={colour ? `h-8 w-8 rounded-full border-2 p-0.5 ${isSelected ? "border-[#020617]" : "border-[transparent]"} ${isOut ? "opacity-30" : ""}` : `inline-flex min-h-8 min-w-9 items-center justify-center border px-3 text-[12px] ${corner} ${isOut ? "border-[#e2e8f0] bg-[#ffffff] text-[#94a3b8] line-through" : isSelected ? "" : `border-[#cbd5e1] bg-[#ffffff] ${ink}`}`}
                      >
                        {colour ? <span aria-hidden="true" className="block h-full w-full rounded-full border border-black/10" style={{ backgroundColor: colour }} /> : choice.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {product.personalText ? (
              <div className="mt-4">
                <div className={`border border-[#cbd5e1] bg-[#ffffff] px-3 py-3 text-[12px] ${soft} ${corner}`}>{product.personalText.label}{product.personalText.isRequired ? "" : " (optional)"}</div>
                <div className={`mt-1 text-[11px] ${soft}`}>{[product.personalText.hint, `Up to ${product.personalText.maxLength} letters`].filter(Boolean).join(" · ")}</div>
              </div>
            ) : null}

            {form.productPageShowVariantSummary && view.chosen.length ? (
              <div className={`mt-4 text-[12px] leading-5 ${soft}`}>
                {form.productPageVariantSummaryLabel.trim() || "Selected options"}: <span className="font-semibold text-[#020617]">{view.chosen.map((option) => option.valueLabel).join(", ")}</span>
                {view.variant ? ` · ${view.variant.stock} in stock` : ""}
              </div>
            ) : null}

            {view.lowStockLabel ? <div className="mt-4 flex items-center gap-1.5 text-[11px] text-[#92400e]"><span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#d97706]" />{view.lowStockLabel}</div> : null}

            <div className={`mt-4 grid gap-2 text-center text-[11px] font-semibold ${buttonWords} ${form.productPagePurchaseButtonLayout === "inline" && form.productPageShowBuyNow && isDesktop ? "grid-cols-2" : ""}`}>
              <div className="flex gap-2">
                {form.productPageShowQuantitySelector ? (
                  <div className={`flex w-24 shrink-0 items-center justify-between border border-[#cbd5e1] bg-[#ffffff] px-4 text-[13px] font-medium ${corner} ${buttonHeight}`}>
                    <span className={faint}>-</span><span>1</span><span>+</span>
                  </div>
                ) : null}
                <div style={mainButton} className={`flex flex-1 items-center justify-center px-3 ${buttonCorner} ${buttonHeight}`}>{mainLabel}</div>
              </div>
              {form.productPageShowBuyNow ? (
                <div style={view.canBuy ? { borderColor: palette.brandInk, color: palette.brandInk } : { borderColor: "#e2e8f0", color: "#94a3b8" }} className={`flex items-center justify-center border px-3 ${buttonCorner} ${buttonHeight}`}>
                  {form.productPageBuyNowLabel || "Buy it now"}
                </div>
              ) : null}
            </div>
            {!view.canBuy ? (
              <div className={`mt-3 border ${line} bg-[#ffffff] p-3 text-[12px] font-semibold`}>Tell me when it is back</div>
            ) : product.variants?.some((variant) => variant.enabled !== false && variant.stock <= 0) ? (
              <div className={`mt-3 text-[11px] underline underline-offset-2 ${soft}`}>Is your choice sold out? We can tell you when it is back.</div>
            ) : null}
            <div className={`mt-2 flex flex-wrap items-center gap-x-4 text-[12px] ${soft}`}>
              {askOnWhatsapp ? <span className="inline-flex h-9 items-center">Ask on WhatsApp</span> : null}
              {links.map((block) => (
                <InfoBlock key={block.id} block={block} product={product} view={view} savings={savings} categoryName={categoryName || "Catalog"} money={formatMoney} />
              ))}
              <span className="inline-flex h-9 items-center">Share</span>
            </div>

            {together.length ? (
              <div className="mt-4">
                <div className="text-[12px] font-semibold">{kind.togetherTitle}</div>
                <div className={`mt-2 divide-y divide-[#e2e8f0] border-y ${line}`}>
                  {together.map((item) => (
                    <div key={item._id} className="flex items-center gap-2.5 py-2">
                      <div className="aspect-[4/5] w-10 shrink-0 overflow-hidden rounded-[var(--radius-thumb)]"><PreviewPhoto src={item.images[0] ?? ""} alt="" width={160} fit="cover" /></div>
                      <div className="min-w-0 flex-1 text-[12px] leading-4">{item.name}{item.price === undefined ? null : <div className={soft}>{formatMoney(item.discountPrice ?? item.price)}</div>}</div>
                      <div style={{ borderColor: palette.brandInk, color: palette.brandInk }} className={`border px-3 py-1.5 text-[11px] font-semibold ${buttonCorner} ${buttonWords}`}>Add</div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {form.productPageShowTrustNotes && trustBlocks.length ? (
              <div className={`mt-4 ${form.productPageTrustBlockLayout === "cards" ? `grid gap-2 ${device === "mobile" ? "" : "grid-cols-2"}` : form.productPageTrustBlockLayout === "inline" ? `space-y-3 border-t ${line} pt-4` : "space-y-2.5 rounded-[4px] bg-[#f7f7f5] p-3.5"}`}>
                {trustBlocks.map((block) => {
                  const Icon = trustIcons[block.icon];
                  return (
                    <div key={block.id} className={`flex items-start gap-2 ${form.productPageTrustBlockLayout === "cards" ? `rounded-[4px] border ${line} p-3` : ""}`}>
                      <Icon aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#334155]" strokeWidth={1.4} />
                      <div className="min-w-0">
                        <div className="text-[12px] font-medium">{block.title || "Store support"}</div>
                        <div className={`mt-0.5 text-[11px] leading-4 ${soft}`}>{block.text}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : null}

            {details.length ? (
              <div className="mt-4 space-y-1">
                {details.map((block) => (
                  <InfoBlock key={block.id} block={block} product={product} view={view} savings={savings} categoryName={categoryName || "Catalog"} money={formatMoney} />
                ))}
              </div>
            ) : null}

            {sections.length ? (
              hasTabs ? (
                <div className={`mt-4 rounded-[16px] border ${line} bg-[#ffffff] p-3`}>
                  <div className={`flex flex-wrap gap-1.5 border-b ${line} pb-2`}>
                    {sections.map((section) => <span key={section.id} className={`rounded-full bg-[#f1f5f9] px-2.5 py-1 text-[10px] font-bold ${soft}`}>{section.label}</span>)}
                  </div>
                  {sections.map((section) => <SectionBody key={section.id} title={section.label}>{section.body}</SectionBody>)}
                </div>
              ) : hasCards ? (
                <div className={`mt-4 grid gap-2 ${device === "mobile" ? "" : "grid-cols-2"}`}>
                  {sections.map((section) => <div key={section.id} className={`min-w-0 rounded-[16px] border ${line} bg-[#ffffff] px-3 pb-3`}><SectionBody title={section.label}>{section.body}</SectionBody></div>)}
                </div>
              ) : (
                <div className={`mt-4 divide-y divide-[#e2e8f0] border-y ${line} bg-[#ffffff]`}>
                  {sections.map((section) => <PreviewAccordion key={`${section.id}-${section.defaultOpen}`} title={section.label} startsOpen={section.defaultOpen}>{section.body}</PreviewAccordion>)}
                </div>
              )
            ) : null}
          </div>
        </div>

        {answers.parts.map((part, index) => <ProductPartBand key={part.id} part={part} isSoft={index % 2 === 0} />)}
        <PhotoStory rows={product.photoStory ?? []} />
        {product.beforeAfter ? <BeforeAfter heading={{ title: "Before and after", description: product.beforeAfter.note }} {...product.beforeAfter} note="" beforeLabel="" afterLabel="" ratio={1} /> : null}

        {form.productPageShowRelatedProducts && (isExample || related?.length) ? (
          <RelatedProducts products={related ?? []} form={form} isDesktop={isDesktop} money={formatMoney} />
        ) : null}

        {device === "mobile" && form.productPageStickyBuyEnabled ? (
          <div className={`flex items-center gap-3 border-t ${line} bg-[#ffffff] px-4 py-3`}>
            <div className="min-w-0 flex-1">
              <div className={`truncate text-[11px] ${soft}`}>{product.name}</div>
              <div className="text-[13px] font-semibold">{formatMoney(view.price)}</div>
            </div>
            <div style={mainButton} className={`flex h-10 shrink-0 items-center px-4 text-[11px] font-semibold ${buttonCorner} ${buttonWords}`}>{mainLabel}</div>
          </div>
        ) : null}
      </div>

      {notes.length ? (
        <div className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
          <h3 className="text-sm font-semibold text-white">Good to know</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-5 text-zinc-400">
            {notes.map((note) => <li key={note}>{note}</li>)}
          </ul>
        </div>
      ) : null}
    </>
  );
}

const productSectionName = (id: string, form: ProductPageForm) => {
  if (id === "shipping") return ownWords(form.productPageShippingInfoTitle) || "Delivery";
  if (id === "care") return form.productPageCareInfoTitle || "Care instructions";
  if (id === "specifications" || id === "dynamicAttributes") return form.productPageAttributesTitle.trim() || "Specifications";
  return "Product information";
};

function Breadcrumb({ name, form, isPhone, brand }: { name: string; form: ProductPageForm; isPhone: boolean; brand: CSSProperties }) {
  const isPlain = form.productPageBreadcrumbStyle === "minimal";
  const back = form.productPageBackLinkLabel || "Back to products";
  return (
    <div className="bg-[#ffffff] px-4 pt-3">
      <div className={`flex items-center gap-2 ${isPlain ? "" : `rounded-[14px] border p-2 ${form.productPageBreadcrumbStyle === "editorial" ? line : "border-[#eadfce] bg-[#fbf8f3]"}`}`}>
        {isPlain ? null : <span aria-hidden="true" style={brand} className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-[13px]">‹</span>}
        <div className="min-w-0 flex-1">
          {isPlain || isPhone ? null : <div className={`text-[9px] font-black ${caps} ${form.productPageBreadcrumbStyle === "editorial" ? faint : "text-[#9b856b]"}`}>{form.productPageProductLabel || "Product detail"}</div>}
          <div className={`truncate text-[11px] ${soft}`}>Home › Products › <span className={ink}>{name}</span></div>
        </div>
        {isPhone ? null : <span className={`shrink-0 text-[11px] ${soft}`}>{back}</span>}
      </div>
    </div>
  );
}

function InfoBlock({ block, product, view, savings, categoryName, money }: { block: ProductInfoBlock; product: Product; view: ReturnType<typeof productView>; savings: string; categoryName: string; money: (value: number) => string }) {
  const label = block.customLabel || productInfoBlockDefinitionMap.get(block.id)?.defaultLabel || "";
  const plain = `break-words text-[12px] ${soft}`;
  const value = "text-[#1e293b]";

  switch (block.id) {
    case "productLabel":
      return label ? <div className={`text-[10px] font-semibold ${caps} ${soft}`}>{label}</div> : null;
    case "title":
      return <div className="break-words text-[20px] leading-tight [font-family:var(--font-heading)] [font-weight:var(--heading-weight)] [letter-spacing:var(--heading-tracking)]">{product.name}</div>;
    case "shortDescription":
      return product.shortDescription ? <div className={`text-[12px] leading-5 ${soft}`}>{product.shortDescription}</div> : null;
    case "price":
      return (
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className={`text-[16px] font-semibold ${view.hasDiscount ? "text-[#b91c1c]" : ""}`}>{money(view.price)}</span>
          {view.hasDiscount ? <span className={`text-[12px] line-through ${soft}`}>{money(view.originalPrice)}</span> : null}
          {savings ? <span className="rounded-[2px] bg-[#fef2f2] px-1.5 py-0.5 text-[10px] font-semibold text-[#b91c1c]">{savings}</span> : null}
        </div>
      );
    case "category":
      return <div className={plain}>{label}: <span className={value}>{categoryName}</span></div>;
    case "sku":
      return view.sku ? <div className={plain}>{label}: <span className={value}>{view.sku}</span></div> : null;
    case "tags":
      return product.tags.length ? <div className={plain}>{label}: <span className={value}>{product.tags.join(", ")}</span></div> : null;
    case "stockStatus":
      return <div className={plain}>{label}: <span className={view.canBuy ? "text-[#047857]" : "text-[#b91c1c]"}>{view.stockLabel}</span></div>;
    case "wishlist":
      return <span className="inline-flex h-9 items-center">{label || "Wishlist"}</span>;
    case "supportLink":
      return <span className="inline-flex h-9 items-center">{label || "Ask about this product"}</span>;
    default:
      return null;
  }
}

/** A photo, or a neutral picture when there is none or it does not load. */
function PreviewPhoto({ src, alt, width, fit = "cover" }: { src: string; alt: string; width: number; fit?: "cover" | "contain" }) {
  const [failed, setFailed] = useState("");
  if (!src || src === failed) {
    return <span className="grid h-full w-full place-items-center bg-[#f1efec] text-[#b9b1a6]"><Shirt aria-hidden="true" className="h-1/4 max-h-14 w-1/4" strokeWidth={1.25} /></span>;
  }
  return <img src={optimizeImageUrl(src, width)} alt={alt} loading="lazy" onError={() => setFailed(src)} className={`h-full w-full ${fit === "contain" ? "object-contain" : "object-cover"}`} />;
}

function PhotoStrip({ images, active, onPick, name, isColumn = false }: { images: string[]; active: string; onPick: (image: string) => void; name: string; isColumn?: boolean }) {
  return (
    <div className={isColumn ? "space-y-2" : "mt-2 flex gap-2 overflow-x-auto p-0.5"}>
      {images.slice(0, isColumn ? 5 : 12).map((image, index) => (
        <button key={`${image}-${index}`} type="button" aria-label={`Show photo ${index + 1} of ${name}`} aria-pressed={image === active} onClick={() => onPick(image)} className={`block aspect-[3/4] shrink-0 overflow-hidden border ${isColumn ? "w-full" : "w-10"} ${image === active ? "border-[#020617]" : "border-[transparent] opacity-60"}`}>
          <PreviewPhoto src={image} alt="" width={160} />
        </button>
      ))}
    </div>
  );
}

function Badge({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <span style={style} className={`px-1.5 py-0.5 text-[9px] font-semibold ${corner} ${caps} ${style ? "" : `bg-[#ffffff] ${ink}`}`}>{children}</span>;
}

function SectionBody({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="pt-3">
      <div className="text-[12px] font-semibold">{title}</div>
      <div className={`mt-1 whitespace-pre-line break-words text-[11px] leading-5 ${soft}`}>{children}</div>
    </div>
  );
}

function PreviewAccordion({ title, startsOpen, children }: { title: string; startsOpen: boolean; children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(startsOpen);
  return (
    <div>
      <button type="button" aria-expanded={isOpen} onClick={() => setIsOpen((current) => !current)} className="flex min-h-10 w-full items-center justify-between gap-2 text-left text-[12px] font-medium">
        {title}
        <ChevronDown aria-hidden="true" className={`h-3.5 w-3.5 shrink-0 ${isOpen ? "rotate-180" : ""}`} />
      </button>
      {isOpen ? <div className={`whitespace-pre-line break-words pb-3 text-[11px] leading-5 ${soft}`}>{children}</div> : null}
    </div>
  );
}

function MiniTable({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto">
      <div role="table" className={`min-w-fit divide-y divide-[#e2e8f0] rounded-[8px] border ${line} text-[10px]`}>
        {[head, ...rows].map((cells, index) => (
          <div key={index} role="row" className="grid" style={{ gridTemplateColumns: `repeat(${head.length}, minmax(48px, 1fr))` }}>
            {cells.map((cell, position) => <span key={position} role={index ? "cell" : "columnheader"} className={`px-2 py-1 ${index && position ? "" : "font-bold"}`}>{cell || "-"}</span>)}
          </div>
        ))}
      </div>
    </div>
  );
}

function PreviewAttributes({ attributes, isStacked, showGroups }: { attributes: NonNullable<Product["attributes"]>; isStacked: boolean; showGroups: boolean }) {
  const groups = new Map<string, typeof attributes>();
  for (const attribute of attributes) {
    const name = showGroups ? attribute.groupLabel?.trim() || "Product details" : "";
    groups.set(name, [...(groups.get(name) ?? []), attribute]);
  }
  return (
    <div className="space-y-3">
      {[...groups].map(([name, items]) => (
        <div key={name}>
          {name ? <div className={`mb-1.5 text-[9px] font-semibold ${caps} ${soft}`}>{name}</div> : null}
          <div className={isStacked ? "grid grid-cols-2 gap-1.5" : `divide-y divide-[#e2e8f0] rounded-[8px] border ${line}`}>
            {items.map((attribute) => (
              <div key={attribute.id} className={isStacked ? `rounded-[8px] border ${line} px-2 py-1.5` : "grid grid-cols-[88px_minmax(0,1fr)] gap-2 px-2 py-1.5"}>
                <div className="font-bold">{attribute.label}</div>
                <div className="min-w-0 break-words">{attribute.type === "url" ? <span className="underline">Open link</span> : attributeText(attribute)}</div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function RelatedProducts({ products, form, isDesktop, money }: { products: Product[]; form: ProductPageForm; isDesktop: boolean; money: (value: number) => string }) {
  const perRow = isDesktop ? Math.min(5, Math.max(2, form.productPageRelatedDesktopColumns)) : Math.min(2, Math.max(1, form.productPageRelatedMobileColumns));
  const isCarousel = form.productPageRelatedLayout === "carousel";
  // The example store has no other products, so it shows empty places.
  const items = products.length ? products : Array.from({ length: Math.min(4, form.productPageRelatedLimit || 4) }, () => null);
  return (
    <div className={`border-t ${line} bg-[#ffffff] p-4`}>
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          {form.productPageRelatedEyebrow ? <div className={`text-[9px] font-semibold ${caps} ${soft}`}>{form.productPageRelatedEyebrow}</div> : null}
          <div className="mt-1 text-[15px] font-semibold">{form.productPageRelatedTitle || "You may also like"}</div>
          {form.productPageRelatedDescription ? <div className={`mt-1 text-[11px] leading-4 ${soft}`}>{form.productPageRelatedDescription}</div> : null}
        </div>
        {form.productPageRelatedShowViewAll ? <span className="shrink-0 text-[11px] underline underline-offset-2">View all</span> : null}
      </div>
      <div className={isCarousel ? "mt-3 flex gap-2 overflow-x-auto pb-1" : "mt-3 grid gap-2"} style={isCarousel ? undefined : { gridTemplateColumns: `repeat(${perRow}, minmax(0, 1fr))` }}>
        {items.map((item, index) => (
          <div key={item?._id ?? index} className={`min-w-0 ${isCarousel ? "w-28 shrink-0" : ""}`}>
            <div className="aspect-[var(--card-ratio)] overflow-hidden rounded-[var(--radius-photo)]"><PreviewPhoto src={item?.images[0] ?? ""} alt="" width={320} /></div>
            <div className="mt-1.5 truncate text-[11px] font-medium">{item?.name ?? "Product name"}</div>
            {form.productPageRelatedShowPrice && item ? <div className="text-[11px] font-semibold">{money(item.discountPrice ?? item.price)}</div> : null}
          </div>
        ))}
      </div>
    </div>
  );
}
