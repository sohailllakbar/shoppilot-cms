import { t } from "@shoppilot/shared";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { openBagEvent } from "../lib/bagEvents";
import { useStoreCurrency, useStoreStatus } from "../lib/storefront";
import { useDialogFocus } from "../lib/useDialogFocus";
import { BagHints } from "./bag/BagHints";
import { BagLines } from "./bag/BagLines";
import { BagTotal } from "./bag/BagTotal";
import { FreeDeliveryBar } from "./bag/FreeDeliveryBar";
import { useBag } from "./bag/useBag";
import { LineIcon } from "./LineIcon";

/** The bag over the page: opens from the header, and after something was added, so nobody loses their place. */
export function MiniCart() {
  const [open, setOpen] = useState(false);
  const [isAdded, setIsAdded] = useState(false);
  const used = useBag();
  const { bag, state } = used;
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const { taxEnabled } = useStoreStatus().settings;
  useStoreCurrency(); // re-render once the store currency has loaded
  const { pathname } = useLocation();

  const load = useRef(used.load);
  useEffect(() => {
    load.current = used.load;
  });
  useEffect(() => {
    const show = (event: Event) => {
      setIsAdded((event as CustomEvent<{ isAdded: boolean }>).detail.isAdded);
      setOpen(true);
      void load.current();
    };
    window.addEventListener(openBagEvent, show);
    return () => window.removeEventListener(openBagEvent, show);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useDialogFocus(open, panelRef, closeRef, () => setOpen(false));

  if (!open) return null;
  const isEmpty = state === "ready" && !bag.items.length;

  return (
    <div className="fixed inset-0 z-[60]">
      <div aria-hidden="true" className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
      <div ref={panelRef} role="dialog" aria-modal="true" aria-label={t("Your bag")} className="mini-cart-panel absolute inset-y-0 end-0 flex w-full max-w-[440px] flex-col bg-page text-slate-950">
        <div className="flex min-h-[3.75rem] shrink-0 items-center justify-between border-b border-slate-200 ps-5 pe-2">
          <h2 role={isAdded ? "status" : undefined} className="heading flex items-center gap-2 text-lg">
            {isAdded ? <LineIcon name="check" className="h-5 w-5 text-emerald-700" /> : null}
            {isAdded ? t("Added to your bag") : `${t("Your bag")}${bag.totalItems ? ` (${bag.totalItems})` : ""}`}
          </h2>
          <button ref={closeRef} type="button" aria-label={t("Close the bag")} onClick={() => setOpen(false)} className="grid h-11 w-11 place-items-center rounded-full transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">
            <LineIcon name="close" />
          </button>
        </div>

        {bag.items.length ? <div className="shrink-0 border-b border-slate-200 space-y-3 px-5 py-4 empty:hidden"><FreeDeliveryBar subtotal={bag.subtotal} /><BagHints bag={bag} /></div> : null}

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5">
          {state === "loading" ? <p role="status" className="py-8 text-sm text-slate-600">{t("Opening your bag…")}</p> : null}
          <BagLines used={used} />
          {isEmpty ? (
            <div className="py-14 text-center">
              <LineIcon name="bag" className="mx-auto h-10 w-10 text-slate-400" />
              <p className="heading mt-4 text-xl">{t("Your bag is empty")}</p>
              <p className="mt-1.5 text-[15px] text-slate-600">{t("Find something you love.")}</p>
              <Link to="/products" onClick={() => setOpen(false)} className="btn btn-primary mt-6">{t("Start shopping")}</Link>
            </div>
          ) : null}
        </div>

        {bag.items.length ? (
          <div className="shrink-0 border-t border-slate-200 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
            <BagTotal bag={bag} />
            <p className="mt-0.5 text-sm text-slate-600">{taxEnabled ? t("Delivery and tax are worked out at checkout.") : t("Delivery is worked out at checkout.")}</p>
            <Link to="/checkout" className="btn btn-primary mt-4 w-full">{t("Check out")}</Link>
            <p className="mt-1 text-center"><Link to="/cart" className="link-quiet underline">{t("See the whole bag")}</Link></p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
