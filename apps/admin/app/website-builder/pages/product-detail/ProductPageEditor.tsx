"use client";

import { ArrowLeft, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { AdminLayout } from "../../../components/AdminLayout";
import { useAdminToast } from "../../../components/AdminToast";
import { AuthGuard } from "../../../components/AuthGuard";
import { Area, Input, RowButton, Select, Toggle } from "../../../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../../../lib/api";
import { storefrontUrl } from "../../../lib/storefront";
import { refreshData } from "../../../lib/useData";
import type { SettingsResponse, StoreSettings } from "../../../settings/types";
import { PreviewBox, type Device } from "../../PreviewBox";
import { SaveBar, useSectionForm } from "../../SaveBar";
import { PartsEditor } from "./PartsEditor";
import { PhotoLayouts } from "./PhotoLayouts";
import {
  automaticTexts,
  changesIn,
  defaultForm,
  infoSectionDefinitions,
  productInfoBlockDefinitionMap,
  readingStyle,
  sectionsNobodyNeeds,
  toForm,
  withReadingStyle,
  type ProductInfoBlock,
  type ProductPageForm,
  type ProductPageInfoSection,
  type ReadingStyle
} from "./productPageForm";
import { PreviewProductChoice, ProductPagePreview } from "./ProductPagePreview";
import { usePreviewProduct } from "./usePreviewProduct";

const standsAbove = new Set(["productLabel", "title", "shortDescription", "price", "discountBadge"]);
/** A phone is the only place where these show. */
const phoneOnly = new Set<string>(["productPageMobileGalleryMode", "productPageRelatedMobileColumns", "productPageStickyBuyEnabled"]);
/** A second switch from earlier times. It has to be on as well, or the part stays away. */
const olderSwitch: Partial<Record<string, "productPageShowSizeGuide" | "productPageShowShippingInfo" | "productPageShowCareInfo">> = { sizeGuide: "productPageShowSizeGuide", shipping: "productPageShowShippingInfo", care: "productPageShowCareInfo" };

const inOrder = <Item extends object>(items: Item[]): Item[] => items.map((item, order) => ({ ...item, order }));
const amounts = (choices: number[], current: number) => [...new Set([...choices, current])].sort((first, second) => first - second).map((amount): [string, string] => [String(amount), String(amount)]);

/** How the page of every product looks: one part after the other, with one of the store's own products beside it. */
export function ProductPageEditor() {
  const toast = useAdminToast();
  const source = usePreviewProduct();
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [device, setDevice] = useState<Device>("mobile");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const { form, setForm, isDirty, isLoaded, open, markSaved, discard } = useSectionForm<ProductPageForm>(defaultForm);

  const change = (next: Partial<ProductPageForm>) => {
    setError("");
    if (Object.keys(next).some((name) => phoneOnly.has(name))) setDevice("mobile");
    setForm((current) => ({ ...current, ...next }));
  };

  const load = async () => {
    setError("");
    try {
      const saved = (await apiFetch<SettingsResponse>("/api/settings")).data?.settings ?? null;
      setSettings(saved);
      open(toForm(saved));
    } catch (cause) {
      setError(getApiErrorMessage(cause, "This could not load. Please try again."));
    }
  };

  useEffect(() => {
    void load();
    // Once, when the page opens.
  }, []);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    setError("");
    try {
      const { data } = await apiFetch<SettingsResponse>("/api/settings", { method: "PATCH", body: JSON.stringify(changesIn(form, settings)) });
      if (data?.settings) setSettings(data.settings);
      markSaved(form);
      void refreshData("/api/settings");
      toast.success("Saved. Your customers see it now.");
    } catch (cause) {
      setError(getApiErrorMessage(cause, "This could not be saved. Please try again."));
    } finally {
      setIsSaving(false);
    }
  };

  const blocks = form.productPageInfoBlocks.map((block) => (block.id === "wishlist" ? { ...block, enabled: block.enabled && form.productPageShowWishlistButton } : block));
  const above = blocks.filter(({ id }) => standsAbove.has(id));
  const below = blocks.filter(({ id }) => !standsAbove.has(id));
  const setBlocks = (next: ProductInfoBlock[]) => change({ productPageInfoBlocks: inOrder(next), productPageShowWishlistButton: next.some(({ id, enabled }) => id === "wishlist" && enabled) });

  const sections = form.productPageInfoSections;
  const isShown = ({ id, enabled }: ProductPageInfoSection) => {
    const other = olderSwitch[id];
    return enabled && (!other || form[other]);
  };
  const usefulSections = sections.filter(({ id }) => !sectionsNobodyNeeds.has(id)).map((section) => ({ ...section, enabled: isShown(section) }));
  const setSections = (next: ProductPageInfoSection[]) => {
    const switches = Object.fromEntries(next.flatMap(({ id, enabled }) => (enabled && olderSwitch[id] ? [[olderSwitch[id], true]] : [])));
    // A part that is only hidden by the older switch keeps its own answer.
    const kept = next.map((section) => {
      const before = sections.find(({ id }) => id === section.id);
      return before && isShown(before) === section.enabled ? { ...section, enabled: before.enabled } : section;
    });
    change({ ...switches, productPageInfoSections: inOrder([...kept, ...sections.filter(({ id }) => sectionsNobodyNeeds.has(id))]) });
  };
  const style = readingStyle(sections);
  const product = source.product;

  return (
    <AuthGuard>
      <AdminLayout>
        <form onSubmit={(event) => void save(event)} className="mx-auto w-full max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 sm:py-8">
          <header>
            <div className="flex flex-wrap items-center justify-between gap-x-4">
              <Link href="/website-builder" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-zinc-400 hover:text-white"><ArrowLeft className="h-4 w-4" /> Home page</Link>
              <a href={storefrontUrl(product ? `/products/${product.slug}` : "/products")} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-emerald-400 underline-offset-4 hover:underline">{product ? "See it in your store" : "See your store"} <ExternalLink className="h-4 w-4" /></a>
            </div>
            <h1 className="font-admin-heading mt-1 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Product page</h1>
            <p className="mt-2 max-w-2xl text-base leading-7 text-zinc-400">How the page of every product looks. It is good as it is, so change only what you want.</p>
          </header>

          {isLoaded ? (
            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
              <div className="min-w-0 space-y-4">
                <Chapter title="Photos" hint="Where they are, and their shape" startsOpen>
                  <div>
                    <p className="mb-2 text-sm font-semibold text-zinc-300">On a computer</p>
                    <PhotoLayouts value={form.productPageShowThumbnails ? form.productPageMediaLayout : "clean"} onChange={(layout) => { change({ productPageMediaLayout: layout, productPageShowThumbnails: layout !== "clean" }); setDevice("desktop"); }} />
                    <p className="mt-2 text-sm leading-6 text-zinc-400">On a phone, people always swipe through them.</p>
                  </div>
                  <Pair>
                    <Select label="Shape" value={form.productPageImageAspectRatio} onChange={(value) => change({ productPageImageAspectRatio: value as ProductPageForm["productPageImageAspectRatio"] })} options={[["portrait", "As everywhere in your store"], ["square", "Square"], ["landscape", "Wide"], ["natural", "As each photo is"]]} />
                    <Select label="Photos that do not fit" value={form.productPageImageFit} onChange={(value) => change({ productPageImageFit: value as ProductPageForm["productPageImageFit"] })} options={[["cover", "Cut the edges off"], ["contain", "Show them whole"]]} />
                    <Select label="Looking closer" value={form.productPageZoomMode} onChange={(value) => change({ productPageZoomMode: value as ProductPageForm["productPageZoomMode"] })} options={[["hover", "Under the mouse, and with a tap"], ["click", "With a tap"], ["disabled", "Not at all"]]} />
                    <Select label="Small photos on a phone" value={form.productPageMobileGalleryMode} onChange={(value) => change({ productPageMobileGalleryMode: value as ProductPageForm["productPageMobileGalleryMode"] })} options={[["thumbnails", "Below the large one"], ["swipe_only", "None"]]} />
                  </Pair>
                </Chapter>

                <Chapter title="Name and price" hint="What stands above the sizes">
                  <BlocksEditor blocks={above} onChange={(next) => setBlocks([...next, ...below])} />
                </Chapter>

                <Chapter title="Buttons" hint="Add to bag, buy now">
                  <Input label="Words on the main button" placeholder="Add to bag" value={form.productPagePrimaryCtaLabel} onChange={(value) => change({ productPagePrimaryCtaLabel: value.slice(0, 40) })} />
                  <Select label="After somebody adds it" value={form.productPageCartFeedbackStyle} onChange={(value) => change({ productPageCartFeedbackStyle: value as ProductPageForm["productPageCartFeedbackStyle"] })} options={[["inline", "Say so below the buttons"], ["toast", "Say so at the top of the screen"], ["redirect", "Go to the bag"]]} />
                  <Toggle label="A second button that goes straight to paying" checked={form.productPageShowBuyNow} onChange={(value) => change({ productPageShowBuyNow: value })} />
                  {form.productPageShowBuyNow ? <Input label="Words on the second button" placeholder="Buy it now" value={form.productPageBuyNowLabel} onChange={(value) => change({ productPageBuyNowLabel: value.slice(0, 40) })} /> : null}
                  <Toggle label="Let people choose how many" checked={form.productPageShowQuantitySelector} onChange={(value) => change({ productPageShowQuantitySelector: value })} />
                  <Toggle label="Keep the button in sight on a phone" checked={form.productPageStickyBuyEnabled} onChange={(value) => change({ productPageStickyBuyEnabled: value })} />
                  <Toggle label="Say when only a few are left" checked={form.productPageShowLowStockMessage && form.productPageLowStockThreshold > 0} onChange={(value) => change({ productPageShowLowStockMessage: value, ...(value && !form.productPageLowStockThreshold ? { productPageLowStockThreshold: 5 } : {}) })} />
                  {form.productPageShowLowStockMessage && form.productPageLowStockThreshold > 0 ? <Select label="From how many" value={String(form.productPageLowStockThreshold)} onChange={(value) => change({ productPageLowStockThreshold: Number(value) })} options={amounts([1, 2, 3, 5, 10], form.productPageLowStockThreshold)} /> : null}
                </Chapter>

                <Chapter title="Size guide" hint="A small link beside the sizes">
                  <Toggle label="Show it when a product has sizes" checked={form.productPageShowSizeGuide} onChange={(value) => change({ productPageShowSizeGuide: value })} />
                  {form.productPageShowSizeGuide ? (
                    <>
                      <p className="text-sm leading-6 text-zinc-400">It opens the size chart of the category. <Link href="/categories" className="font-semibold text-emerald-400 underline underline-offset-4">Your categories</Link></p>
                      <Input label="Words of the link" placeholder="Size guide" value={form.productPageSizeGuideLabel} onChange={(value) => change({ productPageSizeGuideLabel: value.slice(0, 40) })} />
                      <Input label="A page instead" hint="For products without a size chart, such as /pages/size-guide. You can leave this empty." value={form.productPageSizeGuideUrl} onChange={(value) => change({ productPageSizeGuideUrl: value.trim() })} />
                    </>
                  ) : null}
                </Chapter>

                <Chapter title="Below the buttons" hint="Stock, category, a question">
                  <BlocksEditor blocks={below} onChange={(next) => setBlocks([...above, ...next])} />
                </Chapter>

                <Chapter title="Promises" hint="Delivery, returns, safe paying">
                  <Toggle label="Show them" checked={form.productPageShowTrustNotes} onChange={(value) => change({ productPageShowTrustNotes: value })} />
                  {form.productPageShowTrustNotes ? (
                    <>
                      <PartsEditor items={form.productPageTrustBlocks} nameOf={(block) => block.title || "Promise"} aboutOf={(block) => block.text || automaticTexts[block.id]} onChange={(next) => change({ productPageTrustBlocks: inOrder(next) })}>
                        {(block, changeBlock) => (
                          <>
                            <Input label="Title" value={block.title} onChange={(title) => changeBlock({ title: title.slice(0, 60) })} />
                            <Input label="Text" placeholder={automaticTexts[block.id]} hint={automaticTexts[block.id] ? "Leave it empty, and your store writes it from your settings." : "Promise only what you really do."} value={block.text} onChange={(text) => changeBlock({ text: text.slice(0, 160) })} />
                          </>
                        )}
                      </PartsEditor>
                      <Select label="Look" value={form.productPageTrustBlockLayout} onChange={(value) => change({ productPageTrustBlockLayout: value as ProductPageForm["productPageTrustBlockLayout"] })} options={[["compact", "Together in one soft box"], ["cards", "Each in its own box"], ["inline", "Without a box"]]} />
                    </>
                  ) : null}
                </Chapter>

                <Chapter title="More to read" hint="Description, delivery, care">
                  <Select label="How people read it" value={style} onChange={(value) => change({ productPageInfoSections: withReadingStyle(sections, value as ReadingStyle) })} options={[["tap", "Each part opens with a tap"], ["open", "Everything is open"], ["cards", "Everything is open, in boxes"]]} />
                  <PartsEditor items={usefulSections} nameOf={(section) => section.label || "Part"} aboutOf={(section) => infoSectionDefinitions.find(({ id }) => id === section.id)?.description} onChange={setSections}>
                    {(section, changeSection) => {
                      const text = infoSectionDefinitions.find(({ id }) => id === section.id)?.text;
                      return (
                        <>
                          <Input label="Title" value={section.label} onChange={(label) => changeSection({ label: label.slice(0, 60) })} />
                          {text ? <Area label="Your own text" hint={text} value={section.content ?? ""} onChange={(content) => changeSection({ content })} /> : null}
                          {style === "tap" ? <Toggle label="Open from the start" name={`${section.label} is open from the start`} checked={section.defaultOpen} onChange={(defaultOpen) => changeSection({ defaultOpen })} /> : null}
                        </>
                      );
                    }}
                  </PartsEditor>
                </Chapter>

                <Chapter title="Other products" hint="Below everything else">
                  <Toggle label="Show other products" checked={form.productPageShowRelatedProducts} onChange={(value) => change({ productPageShowRelatedProducts: value })} />
                  {form.productPageShowRelatedProducts ? (
                    <>
                      <Pair>
                        <Select label="Which ones" value={form.productPageRelatedSource} onChange={(value) => change({ productPageRelatedSource: value as ProductPageForm["productPageRelatedSource"] })} options={[["same_category", "From the same category"], ["featured", "Your featured products"], ["latest", "Your newest products"]]} />
                        <Select label="How many" value={String(form.productPageRelatedLimit)} onChange={(value) => change({ productPageRelatedLimit: Number(value) })} options={amounts([4, 6, 8, 10, 12], form.productPageRelatedLimit)} />
                      </Pair>
                      <Input label="Title" placeholder="You may also like" value={form.productPageRelatedTitle} onChange={(value) => change({ productPageRelatedTitle: value.slice(0, 80) })} />
                      <Pair>
                        <Select label="How people see them" value={form.productPageRelatedLayout} onChange={(value) => change({ productPageRelatedLayout: value as ProductPageForm["productPageRelatedLayout"] })} options={[["grid", "All at once"], ["carousel", "Swipe from side to side"]]} />
                        <Select label="Side by side on a computer" value={String(form.productPageRelatedDesktopColumns)} onChange={(value) => { change({ productPageRelatedDesktopColumns: Number(value) }); setDevice("desktop"); }} options={amounts([2, 3, 4, 5], form.productPageRelatedDesktopColumns)} />
                        <Select label="Side by side on a phone" value={String(form.productPageRelatedMobileColumns)} onChange={(value) => change({ productPageRelatedMobileColumns: Number(value) })} options={[["2", "2"], ["1", "1, large"]]} />
                      </Pair>
                      <Toggle label="Show the price" checked={form.productPageRelatedShowPrice} onChange={(value) => change({ productPageRelatedShowPrice: value })} />
                      <Toggle label="A heart to save it" checked={form.productPageRelatedShowWishlist} onChange={(value) => change({ productPageRelatedShowWishlist: value })} />
                      <Toggle label="A link to all products" checked={form.productPageRelatedShowViewAll} onChange={(value) => change({ productPageRelatedShowViewAll: value })} />
                    </>
                  ) : null}
                </Chapter>

                <Chapter title="Small details" hint="You can leave these alone">
                  <Pair>
                    <Select label="Room for the photos" value={form.productPageTemplate} onChange={(value) => { change({ productPageTemplate: value as ProductPageForm["productPageTemplate"] }); setDevice("desktop"); }} options={[["balanced", "Normal"], ["editorial", "More"], ["compact", "Less"]]} />
                    <Select label="The way back, at the top" value={form.productPageBreadcrumbStyle} onChange={(value) => change({ productPageBreadcrumbStyle: value as ProductPageForm["productPageBreadcrumbStyle"] })} options={[["minimal", "Small words"], ["editorial", "With an arrow"], ["boutique", "With an arrow, on a soft colour"]]} />
                    <Select label="Sale label on the photo" value={form.productPageBadgePosition} onChange={(value) => change({ productPageBadgePosition: value as ProductPageForm["productPageBadgePosition"] })} options={[["top_left", "Top left"], ["top_right", "Top right"], ["bottom_left", "Bottom left"], ["bottom_right", "Bottom right"]]} />
                    <Select label="Height of the buttons" value={form.productPagePurchaseButtonSize} onChange={(value) => change({ productPagePurchaseButtonSize: value as ProductPageForm["productPagePurchaseButtonSize"] })} options={[["standard", "Normal"], ["compact", "Low"], ["large", "High"]]} />
                    <Select label="Two buttons on a computer" value={form.productPagePurchaseButtonLayout} onChange={(value) => { change({ productPagePurchaseButtonLayout: value as ProductPageForm["productPagePurchaseButtonLayout"] }); setDevice("desktop"); }} options={[["stacked", "One below the other"], ["inline", "Side by side"]]} />
                    <Input label="Words when it is sold out" placeholder="Sold out" value={form.productPageSoldOutLabel} onChange={(value) => change({ productPageSoldOutLabel: value.slice(0, 40) })} />
                  </Pair>
                  <Toggle label="Show your answers to “What shoppers ask”" checked={form.productPageShowAttributes} onChange={(value) => change({ productPageShowAttributes: value })} />
                  <Toggle label="Repeat the chosen size and colour above the buttons" checked={form.productPageShowVariantSummary} onChange={(value) => change({ productPageShowVariantSummary: value })} />
                  <div className="border-t border-zinc-800 pt-5">
                    <RowButton onClick={() => change(defaultForm)}>Start again with the standard page</RowButton>
                    <p className="mt-2 text-sm leading-6 text-zinc-400">Nothing changes in your store until you save.</p>
                  </div>
                </Chapter>
              </div>

              <PreviewBox device={device} onDevice={setDevice} top={<PreviewProductChoice source={source} />}>
                <ProductPagePreview form={form} settings={settings} source={source} device={device} />
              </PreviewBox>
            </div>
          ) : null}

          <SaveBar
            words={{ blocks: form.productPageTrustBlocks, sections, title: form.productPageRelatedTitle }}
            step={0}
            steps={1}
            onStep={() => undefined}
            isLoaded={isLoaded}
            isDirty={isDirty}
            isNew={false}
            isSaving={isSaving}
            error={error}
            onDiscard={() => {
              void discard();
              setError("");
            }}
            onRetry={() => void load()}
          />
        </form>
      </AdminLayout>
    </AuthGuard>
  );
}

/** One part of the page, closed until somebody wants to change it. */
function Chapter({ title, hint, startsOpen = false, children }: { title: string; hint: string; startsOpen?: boolean; children: ReactNode }) {
  return (
    <details open={startsOpen || undefined} className="group/chapter @container overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950">
      <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 p-4 transition hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-400 sm:px-5 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">
          <span className="block text-xl font-semibold text-white">{title}</span>
          <span className="block text-sm leading-6 text-zinc-400">{hint}</span>
        </span>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-zinc-400 transition group-open/chapter:rotate-180" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
      </summary>
      <div className="space-y-5 border-t border-zinc-800 p-4 sm:p-5">{children}</div>
    </details>
  );
}

const Pair = ({ children }: { children: ReactNode }) => <div className="grid items-start gap-5 @lg:grid-cols-2">{children}</div>;

function BlocksEditor({ blocks, onChange }: { blocks: ProductInfoBlock[]; onChange: (blocks: ProductInfoBlock[]) => void }) {
  const about = (block: ProductInfoBlock) => productInfoBlockDefinitionMap.get(block.id);
  return (
    <PartsEditor items={blocks} nameOf={(block) => about(block)?.title ?? ""} aboutOf={(block) => about(block)?.description} isRequired={(block) => Boolean(about(block)?.required)} onChange={onChange}>
      {(block, change) => {
        const words = about(block)?.words;
        return words ? <Input label={words} placeholder={block.id === "productLabel" ? "Made by hand" : about(block)?.defaultLabel} value={block.customLabel} onChange={(customLabel) => change({ customLabel: customLabel.slice(0, 60) })} /> : null;
      }}
    </PartsEditor>
  );
}
