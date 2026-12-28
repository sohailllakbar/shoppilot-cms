import { t, tn } from "@shoppilot/shared";
import { ask } from "@shoppilot/shared/ask";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { BagLines } from "../../components/bag/BagLines";
import { BagHints } from "../../components/bag/BagHints";
import { BagTotal } from "../../components/bag/BagTotal";
import { FreeDeliveryBar } from "../../components/bag/FreeDeliveryBar";
import { productIdOf, useBag } from "../../components/bag/useBag";
import { EmptyNote } from "../../components/EmptyNote";
import { PageBanner } from "../../components/PageBanner";
import { ProductRowCarousel } from "../../components/ProductRowCarousel";
import { Notice } from "../../components/TextField";
import { addToBag, openBagFromLink } from "../../lib/bag";
import { notifyCartUpdated } from "../../lib/bagEvents";
import { fetchStorefrontApi, formatMoney, getCustomerToken, useStoreCurrency, useStoreStatus, type Product } from "../../lib/storefront";
import { useDocumentMeta } from "../../lib/useDocumentMeta";

export default function CartPage() {
  useDocumentMeta({ title: t("Your bag"), noindex: true });
  const currency = useStoreCurrency();
  const { taxEnabled } = useStoreStatus().settings;
  const [searchParams, setSearchParams] = useSearchParams();
  // The link in a message from the shop opens the bag that was left behind.
  const bagCode = searchParams.get("bag");
  // A link such as /cart?product=... puts that product in the bag.
  const productToAdd = searchParams.get("product");
  const added = useRef("");
  const [addError, setAddError] = useState("");
  const [isSignedIn, setIsSignedIn] = useState(false);
  const used = useBag();
  const { bag, state } = used;

  useEffect(() => {
    const open = async () => {
      setIsSignedIn(Boolean(getCustomerToken()));
      if (bagCode && added.current !== bagCode) {
        added.current = bagCode;
        try {
          await openBagFromLink(bagCode);
          notifyCartUpdated();
        } catch (cause) {
          setAddError(cause instanceof Error ? t("{message}. Please choose again.", { message: cause.message }) : t("We could not open this bag."));
        }
        setSearchParams({}, { replace: true });
      }
      if (productToAdd && added.current !== productToAdd) {
        added.current = productToAdd;
        try {
          await addToBag({ product: productToAdd, quantity: 1 });
          notifyCartUpdated();
        } catch (cause) {
          setAddError(cause instanceof Error ? cause.message : t("We could not add this to your bag."));
        }
      }
      await used.load();
    };
    void open();
  }, [productToAdd, bagCode]);

  const empty = async () => {
    if (await ask({ title: t("Empty your bag?"), text: t("Everything in it is removed."), yes: t("Empty bag"), no: t("Keep my bag"), danger: true })) await used.clear();
  };

  return (
    <>
      <PageBanner title={t("Your bag")} />
      <div className="mx-auto max-w-[1280px] px-4 pb-10 sm:px-6 sm:pb-16 lg:px-10">
        {addError ? <Notice tone="bad">{addError}</Notice> : null}
        {state === "loading" ? (
          <div aria-label={t("Opening your bag")} role="status" className="space-y-5 py-6">
            {[0, 1].map((row) => <div key={row} className="flex gap-4"><div className="aspect-[var(--card-ratio)] w-24 animate-pulse bg-slate-100 sm:w-[8.5rem]" /><div className="h-5 w-40 animate-pulse bg-slate-100" /></div>)}
          </div>
        ) : state === "failed" ? (
          <EmptyNote icon="alert" title={t("Your bag did not load")} text={t("{error} What is in it is safe.", { error: used.error })}>
            <button type="button" onClick={() => void used.load()} className="btn btn-primary">{t("Try again")}</button>
          </EmptyNote>
        ) : bag.items.length ? (
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16">
            <div>
              <div className="flex items-center justify-between gap-4 border-b border-slate-200">
                <p className="text-sm text-slate-600">{tn(bag.totalItems, "{n} item", "{n} items")}</p>
                <button type="button" disabled={used.busy === "clear"} onClick={() => void empty()} className="link-quiet underline">{t("Empty bag")}</button>
              </div>
              <BagLines used={used} isLarge />
            </div>

            <aside aria-label={t("Summary")} className="rounded-box bg-soft p-5 sm:p-7 lg:sticky lg:top-[calc(var(--header-height,5rem)+1.5rem)]">
              <div className="space-y-3 empty:hidden"><FreeDeliveryBar subtotal={bag.subtotal} /><BagHints bag={bag} /></div>
              <div className="mt-6 first:mt-0"><BagTotal bag={bag} /></div>
              <p className="mt-1 text-sm leading-6 text-slate-600">{taxEnabled ? t("Delivery, tax and discount codes come at checkout.") : t("Delivery and discount codes come at checkout.")}</p>
              <Link to="/checkout" className="btn btn-primary mt-5 hidden w-full lg:inline-flex">{t("Check out")}</Link>
              <p className="mt-2 text-center"><Link to="/products" className="link-quiet underline">{t("Keep shopping")}</Link></p>
            </aside>
          </div>
        ) : (
          <>
            <BagLines used={used} />
            <EmptyNote icon="bag" title={t("Your bag is empty")} text={t("Find something you love, and it will show up here.")}>
              <Link to="/products" className="btn btn-primary">{t("Start shopping")}</Link>
              {isSignedIn ? null : <Link to="/account?next=/cart" className="link-quiet underline">{t("Saved a bag before? Sign in")}</Link>}
            </EmptyNote>
          </>
        )}
        {state === "ready" ? <MoreToLike inBag={bag.items.map(productIdOf)} currency={currency} /> : null}
      </div>

      {bag.items.length ? (
        <div className="sticky bottom-0 z-20 border-t border-slate-200 bg-page px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-6 lg:hidden">
          <Link to="/checkout" className="btn btn-primary w-full">{t("Check out · {amount}", { amount: formatMoney(bag.total) })}</Link>
        </div>
      ) : null}
    </>
  );
}

/** What the owner put forward, without what is in the bag already. */
function MoreToLike({ inBag, currency }: { inBag: string[]; currency: string }) {
  const [products, setProducts] = useState<Product[]>([]);
  useEffect(() => {
    void fetchStorefrontApi<{ items: Product[] }>("/api/products?page=1&limit=12&isActive=true&isFeatured=true", { items: [] }).then((data) => setProducts(data.items));
  }, []);
  const shown = products.filter((product) => !inBag.includes(product._id));
  if (shown.length < 2) return null;
  return (
    <section aria-labelledby="more-to-like" className="mt-14 sm:mt-20">
      <h2 id="more-to-like" className="heading text-center text-2xl sm:text-[2rem]">{t("You may also like")}</h2>
      <ProductRowCarousel products={shown} currency={currency} carouselRows="1" productsPerRow="12" isEditorial={false} compact={false} showDescription={false} showQuickAdd showWishlist showStock={false} />
    </section>
  );
}
