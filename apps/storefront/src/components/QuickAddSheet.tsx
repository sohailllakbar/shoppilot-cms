import { responsiveImage } from "@shoppilot/shared";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { buildInitialSelectedOptions, buildSelectedOptionSnapshots, firstMissingOption, hasVariantMatrix, isChoiceUnavailable, isPurchasable, normalizeProductOptions, optionLabel, resolveVariantForSelection, selectOption } from "../lib/productOptions";
import { clearCustomerToken, formatMoney, getCustomerToken, productImage, requestStorefrontApi, StorefrontApiError, useStoreCurrency, type Product } from "../lib/storefront";
import { useDialogFocus } from "../lib/useDialogFocus";
import { notifyCartUpdated } from "./CartActionLink";
import { notifyCartAdded } from "./miniCartEvents";
import { ProductOptionSelector } from "./ProductOptionSelector";
import { quickAddEvent } from "./quickAddEvents";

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
  const [needsSignIn, setNeedsSignIn] = useState(false);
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

  const addToBag = async () => {
    setError("");
    const missing = firstMissingOption(options, selected);
    if (missing) {
      setError(`Please choose a ${optionLabel(missing.name).toLowerCase()}.`);
      return;
    }
    if (hasVariantMatrix(product) && !variant) {
      setError("This combination is not available. Please try another.");
      return;
    }
    const token = getCustomerToken();
    if (!token) {
      setNeedsSignIn(true);
      return;
    }

    setIsSaving(true);
    try {
      await requestStorefrontApi("/api/cart", {
        method: "POST",
        body: JSON.stringify({ product: product._id, quantity: 1, selectedOptions: snapshots, selectedVariantId: variant?.id ?? "" })
      }, token);
      onClose();
      notifyCartUpdated();
      notifyCartAdded();
    } catch (cause) {
      if (cause instanceof StorefrontApiError && cause.status === 401) {
        clearCustomerToken();
        setNeedsSignIn(true);
      } else {
        setError(cause instanceof Error ? cause.message : "Unable to add this to your bag.");
      }
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6">
      <div aria-hidden="true" className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div ref={panelRef} role="dialog" aria-modal="true" aria-labelledby="quick-add-title" className="quick-add-panel relative flex max-h-[88dvh] w-full flex-col bg-white text-slate-950 sm:max-w-[760px] sm:flex-row">
        <button ref={closeRef} type="button" aria-label="Close" onClick={onClose} className="absolute right-2 top-2 z-10 grid h-11 w-11 place-items-center rounded-full bg-white text-2xl leading-none hover:bg-slate-100">
          ×
        </button>
        <img {...responsiveImage(image, [480, 800], 800)} sizes="340px" alt="" className="hidden w-[340px] shrink-0 bg-slate-100 object-cover sm:block" />

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-5 pt-4 sm:px-7 sm:pt-8">
            <div className="flex gap-4 pr-11">
              <img {...responsiveImage(image, [160, 320], 160)} sizes="72px" alt="" className="h-24 w-[72px] shrink-0 bg-slate-100 object-cover sm:hidden" />
              <div className="min-w-0">
                <h2 id="quick-add-title" className="text-base font-medium leading-6 sm:text-xl">{product.name}</h2>
                <p className="mt-1 flex flex-wrap items-baseline gap-x-2 text-base font-semibold">
                  <span className={price < originalPrice ? "text-red-700" : ""}>{formatMoney(price, currency)}</span>
                  {price < originalPrice ? <s className="text-sm font-normal text-slate-500">{formatMoney(originalPrice, currency)}</s> : null}
                </p>
                <Link to={`/products/${product.slug}`} onClick={onClose} className="mt-1 inline-flex min-h-8 items-center text-sm text-slate-600 underline underline-offset-4 hover:text-slate-950">View full details</Link>
              </div>
            </div>

            <div className="mt-5">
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
            </div>
          </div>

          <div className="shrink-0 border-t border-slate-200 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-7 sm:pb-6">
            {error ? <p role="alert" className="mb-3 text-sm font-semibold text-red-700">{error}</p> : null}
            {needsSignIn ? (
              <>
                <p role="status" className="mb-3 text-sm text-slate-600">Sign in or create an account to use your bag.</p>
                <Link to={`/account?next=/products/${product.slug}`} className="flex min-h-12 items-center justify-center rounded-full bg-brand text-sm font-bold uppercase tracking-[0.12em] text-on-brand hover:bg-brand-hover">Sign in</Link>
              </>
            ) : (
              <button type="button" disabled={isSaving || soldOut} onClick={() => void addToBag()} className="flex min-h-12 w-full items-center justify-center rounded-full bg-brand text-sm font-bold uppercase tracking-[0.12em] text-on-brand hover:bg-brand-hover disabled:cursor-not-allowed disabled:bg-slate-300">
                {soldOut ? "Sold out" : isSaving ? "Adding…" : "Add to bag"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
