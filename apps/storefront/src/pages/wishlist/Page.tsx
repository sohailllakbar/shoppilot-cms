import { ask } from "@shoppilot/shared/ask";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { notifyCartUpdated } from "../../components/CartActionLink";
import { notifyCartAdded } from "../../components/miniCartEvents";
import { openQuickAdd } from "../../components/quickAddEvents";
import { PageBanner } from "../../components/PageBanner";
import { ProductCard } from "../../components/ProductCard";
import { ShareButton } from "../../components/ShareButton";
import { addToBag } from "../../lib/bag";
import { getCustomerToken, useStoreCurrency, type Product } from "../../lib/storefront";
import { needsOptionChoice } from "../../lib/productOptions";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import { clearWishlist, loadSavedProducts, loadSharedProducts, saveProduct, useSavedIds } from "../../lib/wishlist";

const gridClass = "grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-12 md:grid-cols-3 xl:grid-cols-4";

export default function WishlistPage() {
  const list = useSearchParams()[0].get("list");
  // A new list starts with a clean page.
  return list === null ? <MyWishlist /> : <SharedWishlist key={list} list={list} />;
}

function MyWishlist() {
  useDocumentMeta({ title: "Wishlist", noindex: true });
  const currency = useStoreCurrency();
  const ids = useSavedIds();
  const [products, setProducts] = useState<Product[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [error, setError] = useState("");
  const [removed, setRemoved] = useState<Product | null>(null);
  const [isGuest, setIsGuest] = useState(false);

  // Also when a heart was tapped somewhere this page does not know, such as another tab.
  const hasUnknown = products === null || ids.some((id) => !products.some((product) => product._id === id));

  useEffect(() => {
    if (!hasUnknown || hasFailed) return;
    let isGone = false;
    loadSavedProducts()
      .then((found) => {
        if (isGone) return;
        setProducts(found);
        setIsGuest(!getCustomerToken());
      })
      .catch(() => !isGone && setHasFailed(true));
    return () => {
      isGone = true;
    };
  }, [hasUnknown, hasFailed]);

  const shown = (products ?? []).filter((product) => ids.includes(product._id));

  const change = async (product: Product, isSaved: boolean) => {
    setError("");
    setRemoved(isSaved ? null : product);
    try {
      await saveProduct(product._id, isSaved);
    } catch (cause) {
      setRemoved(null);
      setError(cause instanceof Error ? cause.message : "That did not work. Please try again.");
    }
  };

  const clear = async () => {
    if (!(await ask({ title: "Empty your wishlist?", text: "Everything you saved is removed.", yes: "Empty wishlist", no: "Keep it", danger: true }))) return;
    setError("");
    setRemoved(null);
    try {
      await clearWishlist();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "That did not work. Please try again.");
    }
  };

  return (
    <>
      <PageBanner title="Wishlist" />
      <div className="bg-white">
        <section className="mx-auto max-w-[1500px] px-4 pb-16 sm:px-6 sm:pb-24 lg:px-10">
          {error ? <p role="alert" className="mb-5 rounded-control bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p> : null}
          {hasFailed ? (
            <Message title="Your wishlist did not load" text="We could not reach the shop. What you saved is safe.">
              <button type="button" onClick={() => setHasFailed(false)} className="btn btn-primary">Try again</button>
            </Message>
          ) : products === null ? (
            <LoadingCards />
          ) : !shown.length ? (
            <Message title="Nothing saved yet" text="Tap the heart on anything you like. It waits for you here.">
              <Link to="/products" className="btn btn-primary">Start shopping</Link>
            </Message>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-x-6 border-b border-slate-200 pb-2">
                <p className="text-sm text-slate-600">{shown.length} {shown.length === 1 ? "product" : "products"}</p>
                <div className="flex items-center gap-5">
                  <ShareButton name="my wishlist" label="Send to a friend" path={`/wishlist?list=${shown.map(({ _id }) => _id).join(",")}`} />
                  <button type="button" onClick={() => void clear()} className="link-quiet">Empty list</button>
                </div>
              </div>
              {isGuest ? (
                <p className="mt-4 rounded-control bg-[#f5f3ef] px-4 py-3 text-sm leading-6 text-slate-800">
                  Saved on this device. <Link to="/account?next=/wishlist" className="font-medium underline underline-offset-4">Sign in</Link> to find it on your other devices too.
                </p>
              ) : null}
              <ul className={`${gridClass} mt-6`}>
                {shown.map((product) => (
                  <li key={product._id} className="flex flex-col">
                    <ProductCard product={product} currency={currency} showQuickAdd={false} onHeart={() => void change(product, false)} />
                    <AddButton product={product} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
      <div role="status">
        {removed ? (
          <div className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-md items-center gap-4 rounded-control bg-slate-950 py-1.5 pl-4 pr-2 text-sm text-white">
            <span className="min-w-0 flex-1 truncate">{removed.name} removed</span>
            <button type="button" onClick={() => void change(removed, true)} className="min-h-11 px-3 font-semibold underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">Undo</button>
          </div>
        ) : null}
      </div>
    </>
  );
}

/** What a friend sees who opened the link of somebody's list. */
function SharedWishlist({ list }: { list: string }) {
  useDocumentMeta({ title: "A wishlist for you", noindex: true });
  const currency = useStoreCurrency();
  const [products, setProducts] = useState<Product[] | null>(null);
  const [tries, setTries] = useState(0);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    let isGone = false;
    loadSharedProducts(list)
      .then((found) => !isGone && setProducts(found))
      .catch(() => !isGone && setHasFailed(true));
    return () => {
      isGone = true;
    };
  }, [list, tries]);

  return (
    <>
      <PageBanner title="A wishlist for you" current="Wishlist" description={products?.length ? "Somebody would love these. Tap a photo to see more, or save your own favourites." : undefined} />
      <div className="bg-white">
        <section className="mx-auto max-w-[1500px] px-4 pb-16 sm:px-6 sm:pb-24 lg:px-10">
          {hasFailed ? (
            <Message title="The list did not load" text="We could not reach the shop.">
              <button type="button" onClick={() => { setHasFailed(false); setTries(tries + 1); }} className="btn btn-primary">Try again</button>
            </Message>
          ) : products === null ? (
            <LoadingCards />
          ) : products.length ? (
            <ul className={gridClass}>
              {products.map((product) => (
                <li key={product._id} className="flex flex-col">
                  <ProductCard product={product} currency={currency} showQuickAdd={false} />
                  <AddButton product={product} />
                </li>
              ))}
            </ul>
          ) : (
            <Message title="This list is empty now" text="The products in it are no longer in the shop.">
              <Link to="/products" className="btn btn-primary">See all products</Link>
            </Message>
          )}
        </section>
      </div>
    </>
  );
}

function AddButton({ product }: { product: Product }) {
  const [state, setState] = useState<"idle" | "saving" | "added" | "error">("idle");
  const className = "btn btn-outline mt-auto min-h-11 w-full px-3 tracking-[0.08em]";
  if (product.stock <= 0) return <div className="mt-auto pt-3"><button type="button" disabled className={className}>Sold out</button></div>;

  const add = async () => {
    if (needsOptionChoice(product)) {
      openQuickAdd(product);
      return;
    }
    setState("saving");
    try {
      await addToBag({ product: product._id, quantity: 1 }, { name: product.name, price: product.discountPrice ?? product.price });
      setState("added");
      notifyCartUpdated();
      notifyCartAdded();
    } catch {
      setState("error");
    }
  };

  return (
    <div className="mt-auto pt-3">
      <button type="button" disabled={state === "saving"} onClick={() => void add()} aria-label={`${needsOptionChoice(product) ? "Choose the options of" : "Add to bag:"} ${product.name}`} className={className}>
        {state === "saving" ? "Adding…" : state === "added" ? "Added" : state === "error" ? "Try again" : needsOptionChoice(product) ? "Choose options" : "Add to bag"}
      </button>
    </div>
  );
}

function LoadingCards() {
  return (
    <div role="status" aria-label="Loading the wishlist" className={gridClass}>
      {[0, 1, 2, 3].map((index) => <div key={index} className="aspect-[var(--card-ratio)] animate-pulse rounded-photo bg-slate-100" />)}
    </div>
  );
}

function Message({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-md py-12 text-center sm:py-20">
      <h2 className="heading text-2xl text-slate-950 sm:text-3xl">{title}</h2>
      <p className="mt-3 text-[15px] leading-6 text-slate-600">{text}</p>
      <div className="mt-7">{children}</div>
    </div>
  );
}
