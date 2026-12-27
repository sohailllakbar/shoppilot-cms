import { ask } from "@shoppilot/shared/ask";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { BagLines } from "../../components/bag/BagLines";
import { FreeDeliveryBar } from "../../components/bag/FreeDeliveryBar";
import { productIdOf, useBag } from "../../components/bag/useBag";
import { EmptyNote } from "../../components/EmptyNote";
import { PageBanner } from "../../components/PageBanner";
import { ProductRowCarousel } from "../../components/ProductRowCarousel";
import { Notice } from "../../components/TextField";
import { addToBag } from "../../lib/bag";
import { notifyCartUpdated } from "../../lib/bagEvents";
import { fetchStorefrontApi, formatMoney, getCustomerToken, useStoreCurrency, useStoreStatus, type Product } from "../../lib/storefront";
import { useDocumentMeta } from "../../lib/useDocumentMeta";

export default function CartPage() {
  useDocumentMeta({ title: "Your bag", noindex: true });
  const currency = useStoreCurrency();
  const { taxEnabled } = useStoreStatus().settings;
  const [searchParams] = useSearchParams();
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
      if (productToAdd && added.current !== productToAdd) {
        added.current = productToAdd;
        try {
          await addToBag({ product: productToAdd, quantity: 1 });
          notifyCartUpdated();
        } catch (cause) {
          setAddError(cause instanceof Error ? cause.message : "We could not add this to your bag.");
        }
      }
      await used.load();
    };
    void open();
  }, [productToAdd]);

  const empty = async () => {
    if (await ask({ title: "Empty your bag?", text: "Everything in it is removed.", yes: "Empty bag", no: "Keep my bag", danger: true })) await used.clear();
  };

  return (
    <>
      <PageBanner title="Your bag" />
      <div className="mx-auto max-w-[1280px] px-4 pb-10 sm:px-6 sm:pb-16 lg:px-10">
        {addError ? <Notice tone="bad">{addError}</Notice> : null}
        {state === "loading" ? (
          <div aria-label="Opening your bag" role="status" className="space-y-5 py-6">
            {[0, 1].map((row) => <div key={row} className="flex gap-4"><div className="aspect-[var(--card-ratio)] w-24 animate-pulse bg-slate-100 sm:w-[8.5rem]" /><div className="h-5 w-40 animate-pulse bg-slate-100" /></div>)}
          </div>
        ) : state === "failed" ? (
          <EmptyNote icon="alert" title="Your bag did not load" text={`${used.error} What is in it is safe.`}>
            <button type="button" onClick={() => void used.load()} className="btn btn-primary">Try again</button>
          </EmptyNote>
        ) : bag.items.length ? (
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16">
            <div>
              <div className="flex items-center justify-between gap-4 border-b border-slate-200">
                <p className="text-sm text-slate-600">{bag.totalItems} {bag.totalItems === 1 ? "item" : "items"}</p>
                <button type="button" disabled={used.busy === "clear"} onClick={() => void empty()} className="link-quiet underline">Empty bag</button>
              </div>
              <BagLines used={used} isLarge />
            </div>

            <aside aria-label="Summary" className="rounded-box bg-[#f5f3ef] p-5 sm:p-7 lg:sticky lg:top-[calc(var(--header-height,5rem)+1.5rem)]">
              <FreeDeliveryBar subtotal={bag.subtotal} />
              <div className="mt-6 flex items-baseline justify-between gap-4 first:mt-0">
                <h2 className="heading text-lg">Subtotal</h2>
                <p className="heading text-xl">{formatMoney(bag.subtotal)}</p>
              </div>
              <p className="mt-1 text-sm leading-6 text-slate-600">{taxEnabled ? "Delivery, tax and discount codes" : "Delivery and discount codes"} come at checkout.</p>
              <Link to="/checkout" className="btn btn-primary mt-5 hidden w-full lg:inline-flex">Check out</Link>
              <p className="mt-2 text-center"><Link to="/products" className="link-quiet underline">Keep shopping</Link></p>
            </aside>
          </div>
        ) : (
          <>
            <BagLines used={used} />
            <EmptyNote icon="bag" title="Your bag is empty" text="Find something you love, and it will show up here.">
              <Link to="/products" className="btn btn-primary">Start shopping</Link>
              {isSignedIn ? null : <Link to="/account?next=/cart" className="link-quiet underline">Saved a bag before? Sign in</Link>}
            </EmptyNote>
          </>
        )}
        {state === "ready" ? <MoreToLike inBag={bag.items.map(productIdOf)} currency={currency} /> : null}
      </div>

      {bag.items.length ? (
        <div className="sticky bottom-0 z-20 border-t border-slate-200 bg-white px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-6 lg:hidden">
          <Link to="/checkout" className="btn btn-primary w-full">Check out · {formatMoney(bag.subtotal)}</Link>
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
      <h2 id="more-to-like" className="heading text-center text-2xl sm:text-[2rem]">You may also like</h2>
      <ProductRowCarousel products={shown} currency={currency} carouselRows="1" productsPerRow="12" isEditorial={false} compact={false} showDescription={false} showQuickAdd showWishlist showStock={false} />
    </section>
  );
}
