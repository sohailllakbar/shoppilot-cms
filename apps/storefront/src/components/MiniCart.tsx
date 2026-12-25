import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { getShopperToken } from "../lib/bag";
import { formatMoney, requestStorefrontApi, useStoreCurrency, useStoreStatus } from "../lib/storefront";
import { useDialogFocus } from "../lib/useDialogFocus";
import { notifyCartUpdated } from "./CartActionLink";
import { cartAddedEvent } from "./miniCartEvents";
import { StorePhoto } from "./StorePhoto";

type MiniCartItem = {
  product: string | { _id: string };
  name: string;
  image: string;
  quantity: number;
  total: number;
  optionSignature?: string;
  selectedOptions?: Array<{ optionId: string; optionLabel: string; valueId: string; valueLabel: string }>;
};

type MiniCartData = { items: MiniCartItem[]; subtotal: number; totalItems: number };

const emptyCart: MiniCartData = { items: [], subtotal: 0, totalItems: 0 };
const itemId = (item: MiniCartItem) => (typeof item.product === "string" ? item.product : item.product._id);

/** Slide-in bag that confirms an "Add to bag" without taking the shopper off the page. */
export function MiniCart() {
  const [open, setOpen] = useState(false);
  const [cart, setCart] = useState<MiniCartData>(emptyCart);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const { taxEnabled } = useStoreStatus().settings;
  const currency = useStoreCurrency();
  const { pathname } = useLocation();

  useEffect(() => {
    const show = async () => {
      const token = getShopperToken();
      if (!token) return;
      setOpen(true);
      setIsLoading(true);
      setError("");
      try {
        const response = await requestStorefrontApi<{ cart: MiniCartData }>("/api/cart", {}, token);
        setCart(response.data?.cart ?? emptyCart);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Your bag could not load. Please try again.");
      } finally {
        setIsLoading(false);
      }
    };
    const onAdded = () => void show();
    window.addEventListener(cartAddedEvent, onAdded);
    return () => window.removeEventListener(cartAddedEvent, onAdded);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useDialogFocus(open, panelRef, closeRef, () => setOpen(false));

  const removeItem = async (item: MiniCartItem) => {
    const query = item.optionSignature ? `?optionSignature=${encodeURIComponent(item.optionSignature)}` : "";
    setError("");
    try {
      const response = await requestStorefrontApi<{ cart: MiniCartData }>(`/api/cart/${itemId(item)}${query}`, { method: "DELETE" }, getShopperToken());
      setCart(response.data?.cart ?? emptyCart);
      notifyCartUpdated();
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : "Unable to remove this item");
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60]">
      <div aria-hidden="true" className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
      <div ref={panelRef} role="dialog" aria-modal="true" aria-label="Your bag" className="mini-cart-panel absolute inset-y-0 right-0 flex w-full max-w-[420px] flex-col bg-white text-slate-950">
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-5">
          <h2 className="text-base font-semibold">Your bag{cart.totalItems ? ` (${cart.totalItems})` : ""}</h2>
          <button ref={closeRef} type="button" aria-label="Close bag" onClick={() => setOpen(false)} className="grid h-11 w-11 place-items-center rounded-full text-2xl leading-none transition hover:bg-slate-100">
            ×
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5">
          {error ? <p role="alert" className="mt-4 text-sm font-semibold text-red-700">{error}</p> : null}
          {isLoading && !cart.items.length ? <p role="status" className="py-8 text-sm text-slate-500">Loading your bag…</p> : null}
          {!isLoading && !cart.items.length && !error ? <p className="py-8 text-sm text-slate-500">Your bag is empty.</p> : null}
          <ul className="divide-y divide-slate-100">
            {cart.items.map((item) => (
              <li key={`${itemId(item)}-${item.optionSignature ?? "default"}`} className="flex gap-4 py-4">
                <StorePhoto src={item.image} alt="" loading="lazy" className="h-24 w-[72px] shrink-0 rounded-sm bg-slate-100 object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm font-medium leading-5">{item.name}</p>
                  {item.selectedOptions?.length ? (
                    <p className="mt-1 text-xs text-slate-500">{item.selectedOptions.map((option) => `${option.optionLabel.replace(/^select\s+/i, "")}: ${option.valueLabel}`).join(" / ")}</p>
                  ) : null}
                  <p className="mt-1 text-xs text-slate-500">Qty {item.quantity}</p>
                  <button type="button" onClick={() => void removeItem(item)} className="mt-1 min-h-8 text-xs font-semibold text-slate-500 underline underline-offset-4 hover:text-red-700">
                    Remove
                  </button>
                </div>
                <p className="shrink-0 text-sm font-semibold">{formatMoney(item.total, currency)}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="shrink-0 space-y-3 border-t border-slate-200 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
          <div className="flex items-center justify-between text-base font-semibold">
            <span>Subtotal</span>
            <span>{formatMoney(cart.subtotal, currency)}</span>
          </div>
          <p className="text-xs text-slate-500">{taxEnabled ? "Delivery and tax are" : "Delivery is"} calculated at checkout.</p>
          <Link to="/checkout" className="flex min-h-12 items-center justify-center rounded-full bg-brand text-sm font-bold uppercase tracking-[0.12em] text-on-brand transition hover:bg-brand-hover">
            Checkout
          </Link>
          <Link to="/cart" className="flex min-h-12 items-center justify-center rounded-full border border-brand-ink text-sm font-bold uppercase tracking-[0.12em] transition hover:bg-brand hover:text-on-brand">
            View bag
          </Link>
        </div>
      </div>
    </div>
  );
}
