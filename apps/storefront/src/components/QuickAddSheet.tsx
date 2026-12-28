import { t } from "@shoppilot/shared";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { buildInitialSelectedOptions, buildSelectedOptionSnapshots, firstMissingOption, hasVariantMatrix, isChoiceUnavailable, isPurchasable, normalizeProductOptions, optionLabel, personalTextChoice, resolveVariantForSelection, selectOption } from "../lib/productOptions";
import { addToBag } from "../lib/bag";
import { formatMoney, productImage, useStoreCurrency, type Product } from "../lib/storefront";
import { useDialogFocus } from "../lib/useDialogFocus";
import { notifyCartAdded, notifyCartUpdated } from "../lib/bagEvents";
import { PersonalTextField } from "./PersonalTextField";
import { ProductOptionSelector } from "./ProductOptionSelector";
import { quickAddEvent } from "./quickAddEvents";
import { LineIcon } from "./LineIcon";
import { StorePhoto } from "./StorePhoto";
import { Notice } from "./TextField";

/** Mounted once in the layout; any product card can open it with openQuickAdd(product). */
export function QuickAddSheet() {
  const [product, setProduct] = useState<Product | null>(null);
  const { pathname } = useLocation();
  const close = useCallback(() => setProduct(null), []);

  useEffect(() => {
    const onOpen = (event: Event) => setProduct((event as CustomEvent<Product>).detail);
    window.addEventListener(quickAddEvent, onOpen);
    return () => window.removeEventListener(quickAddEvent, onOpen);
  }, []);

  useEffect(() => close(), [pathname, close]);

  return product ? <QuickAddDialog key={product._id} product={product} onClose={close} /> : null;
}

/** A bottom sheet on phones, a two-column dialog on larger screens. */
function QuickAddDialog({ product, onClose }: { product: Product; onClose: () => void }) {
  const currency = useStoreCurrency();
  const options = useMemo(() => normalizeProductOptions(product), [product]);
  const [selected, setSelected] = useState(() => buildInitialSelectedOptions(options));
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const offer = product.personalText;
  const [ownText, setOwnText] = useState("");
  const [textProblem, setTextProblem] = useState("");
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useDialogFocus(true, panelRef, closeRef, onClose);

  const snapshots = buildSelectedOptionSnapshots(options, selected);
  const variant = resolveVariantForSelection(product, snapshots);
  const hasOwnPrice = variant?.price !== null && variant?.price !== undefined;
  const originalPrice = hasOwnPrice ? Number(variant.price) : product.price;
  const price = (hasOwnPrice ? variant.discountPrice : product.discountPrice) ?? originalPrice;
  const soldOut = !isPurchasable(product, options, selected);
  const image = variant?.image || productImage(product);

  const submit = async () => {
    setError("");
    const missing = firstMissingOption(options, selected);
    if (missing) {
      setError(t("Please choose a {option}.", { option: t(optionLabel(missing.name)).toLowerCase() }));
      return;
    }
    if (hasVariantMatrix(product) && !variant) {
      setError(t("This combination is not available. Please try another."));
      return;
    }
    if (offer?.isRequired && !ownText.trim()) {
      setTextProblem(t("Please write it here first."));
      return;
    }
    setIsSaving(true);
    try {
      await addToBag({ product: product._id, quantity: 1, selectedOptions: [...snapshots, ...personalTextChoice(offer, ownText)], selectedVariantId: variant?.id ?? "" }, { name: product.name, price });
      onClose();
      notifyCartUpdated();
      notifyCartAdded();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("Unable to add this to your bag."));
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6">
      <div aria-hidden="true" className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div ref={panelRef} role="dialog" aria-modal="true" aria-labelledby="quick-add-title" className="quick-add-panel relative flex max-h-[88dvh] w-full flex-col bg-page text-slate-950 sm:max-w-[760px] sm:flex-row">
        <button ref={closeRef} type="button" aria-label={t("Close")} onClick={onClose} className="absolute end-2 top-2 z-10 grid h-11 w-11 place-items-center rounded-full bg-white transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">
          <LineIcon name="close" />
        </button>
        <StorePhoto src={image} widths={[480, 800]} defaultWidth={800} sizes="340px" alt="" className="hidden w-[340px] shrink-0 bg-slate-100 object-cover sm:block" />

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-5 pt-4 sm:px-7 sm:pt-8">
            <div className="flex gap-4 pe-11">
              <StorePhoto src={image} widths={[160, 320]} defaultWidth={160} sizes="72px" alt="" className="h-24 w-[72px] shrink-0 bg-slate-100 object-cover sm:hidden" />
              <div className="min-w-0">
                <h2 id="quick-add-title" className="heading text-lg leading-6 sm:text-2xl">{product.name}</h2>
                <p className="mt-1 flex flex-wrap items-baseline gap-x-2 text-base">
                  <span className={price < originalPrice ? "text-red-700" : ""}>{formatMoney(price, currency)}</span>
                  {price < originalPrice ? <s className="text-sm text-slate-600">{formatMoney(originalPrice, currency)}</s> : null}
                </p>
                <Link to={`/products/${product.slug}`} onClick={onClose} className="link-quiet underline">{t("See everything about it")}</Link>
              </div>
            </div>

            <div className="mt-5 space-y-5">
              {options.map((option) => (
                <ProductOptionSelector
                  key={option.id}
                  option={option}
                  selectedValue={selected[option.id] ?? ""}
                  onSelect={(value) => {
                    setError("");
                    setSelected((current) => selectOption(product, options, current, option.id, value));
                  }}
                  isChoiceDisabled={(value) => isChoiceUnavailable(product, options, selected, option.id, value)}
                />
              ))}
              {offer?.label ? <PersonalTextField offer={offer} value={ownText} onChange={(text) => { setOwnText(text); setTextProblem(""); }} problem={textProblem} /> : null}
            </div>
          </div>

          <div className="shrink-0 border-t border-slate-200 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-7 sm:pb-6">
            {error ? <div className="mb-3"><Notice tone="bad">{error}</Notice></div> : null}
            <button type="button" disabled={isSaving || soldOut} onClick={() => void submit()} className="btn btn-primary w-full">
              {soldOut ? t("Sold out") : isSaving ? t("Adding…") : t("Add to bag")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
