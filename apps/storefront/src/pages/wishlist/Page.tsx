import { ask } from "@shoppilot/shared/ask";
import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { notifyCartUpdated } from "../../components/CartActionLink";
import { notifyCartAdded } from "../../components/miniCartEvents";
import { trackMoment } from "../../lib/tracking";
import { openQuickAdd } from "../../components/quickAddEvents";
import { PageBanner } from "../../components/PageBanner";
import { notifyWishlistUpdated } from "../../components/WishlistActionLink";
import { clearCustomerToken, formatMoney, getCustomerToken, productImage, requestStorefrontApi, StorefrontApiError, useStoreCurrency, type Product } from "../../lib/storefront";
import { needsOptionChoice } from "../../lib/productOptions";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import { cardPhoto, StorePhoto } from "../../components/StorePhoto";

// The product is null when it was deleted after being saved.
type WishlistItem = { _id: string; product: Product | null };
type WishlistResponse = { wishlist: WishlistItem[] };

const primaryButton = "inline-flex min-h-12 items-center justify-center rounded-full bg-brand px-8 text-sm font-bold uppercase tracking-[0.08em] text-on-brand hover:bg-brand-hover";

export default function WishlistPage() {
  useDocumentMeta({ title: "Wishlist", noindex: true });
  const currency = useStoreCurrency();
  const [token, setToken] = useState(() => getCustomerToken());
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [isLoading, setIsLoading] = useState(Boolean(token));
  const [busy, setBusy] = useState("");
  const [added, setAdded] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [loadFailed, setLoadFailed] = useState(false);

  // An expired login gets the sign-in view; other failures are shown as errors.
  const handleError = (cause: unknown, fallback: string) => {
    if (cause instanceof StorefrontApiError && cause.status === 401) {
      clearCustomerToken();
      setToken("");
      return true;
    }
    setError(cause instanceof Error ? cause.message : fallback);
    return false;
  };

  const loadWishlist = async () => {
    setIsLoading(true);
    setError("");
    setLoadFailed(false);
    try {
      const response = await requestStorefrontApi<WishlistResponse>("/api/wishlist", {}, token);
      setItems((response.data?.wishlist ?? []).filter((item) => item.product));
    } catch (loadError) {
      if (!handleError(loadError, "Unable to load your wishlist")) setLoadFailed(true);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (token) void loadWishlist();
  }, []);

  const run = async (key: string, fallback: string, action: () => Promise<void>) => {
    setBusy(key);
    setError("");
    try {
      await action();
    } catch (cause) {
      handleError(cause, fallback);
    } finally {
      setBusy("");
    }
  };

  const remove = (productId: string) =>
    run(productId, "Unable to remove this item", async () => {
      await requestStorefrontApi(`/api/wishlist/${productId}`, { method: "DELETE" }, token);
      setItems((current) => current.filter((item) => item.product?._id !== productId));
      notifyWishlistUpdated();
    });

  const addToBag = ({ _id: productId, name, price, discountPrice }: Product) =>
    run(productId, "Unable to add this item to your bag", async () => {
      await requestStorefrontApi("/api/cart", { method: "POST", body: JSON.stringify({ product: productId, quantity: 1 }) }, token);
      setAdded((current) => [...current, productId]);
      trackMoment({ kind: "add", lines: [{ id: productId, name, price: discountPrice ?? price, quantity: 1 }] });
      notifyCartUpdated();
      notifyCartAdded();
    });

  const clear = async () => {
    if (!(await ask({ title: "Empty your wishlist?", text: "Everything you saved is removed.", yes: "Empty wishlist", no: "Keep it", danger: true }))) return;
    void run("clear", "Unable to clear your wishlist", async () => {
      await requestStorefrontApi("/api/wishlist", { method: "DELETE" }, token);
      setItems([]);
      notifyWishlistUpdated();
    });
  };

  return (
    <>
      <PageBanner title="Wishlist" />
      <div className="bg-white">
        <section className="mx-auto max-w-[1500px] px-3 py-6 sm:px-6 sm:py-10 lg:px-10">
          {error && !loadFailed ? <p role="alert" className="mb-4 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p> : null}

          {!token ? (
            <Message title="Sign in to see your wishlist" text="Saved items are kept with your account, so you can find them on any device.">
              <Link to="/account?next=/wishlist" className={primaryButton}>Sign in</Link>
            </Message>
          ) : isLoading ? (
            <div role="status" aria-label="Loading your wishlist" className="grid grid-cols-2 gap-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
              {[0, 1, 2, 3].map((index) => <div key={index} className="aspect-[3/4] animate-pulse bg-slate-100" />)}
            </div>
          ) : loadFailed ? (
            <Message title="Your wishlist did not load" text={error}>
              <button type="button" onClick={() => void loadWishlist()} className={primaryButton}>Try again</button>
            </Message>
          ) : !items.length ? (
            <Message title="Your wishlist is empty" text="Tap the heart on any product to save it here.">
              <Link to="/products" className={primaryButton}>Start shopping</Link>
            </Message>
          ) : (
            <>
              <div className="mb-4 flex items-center justify-between gap-4 text-sm">
                <p className="text-slate-500">{items.length} item{items.length === 1 ? "" : "s"}</p>
                <button type="button" disabled={busy === "clear"} onClick={clear} className="min-h-11 font-semibold text-slate-600 underline underline-offset-4 hover:text-slate-950">Clear all</button>
              </div>
              <ul className="grid grid-cols-2 gap-x-2 gap-y-6 sm:gap-x-4 md:grid-cols-3 lg:grid-cols-4">
                {items.map(({ _id, product }) => (product ? <WishlistCard key={_id} product={product} currency={currency} busy={busy === product._id} added={added.includes(product._id)} onRemove={remove} onAdd={addToBag} /> : null))}
              </ul>
            </>
          )}
        </section>
      </div>
    </>
  );
}

function WishlistCard({ product, currency, busy, added, onRemove, onAdd }: { product: Product; currency: string; busy: boolean; added: boolean; onRemove: (id: string) => void; onAdd: (product: Product) => void }) {
  const soldOut = product.stock <= 0;
  const needsChoice = needsOptionChoice(product);
  const onSale = product.discountPrice !== null && product.discountPrice !== undefined;
  const button = "flex min-h-11 w-full items-center justify-center rounded-full border border-slate-950 px-3 text-xs font-bold uppercase tracking-[0.1em]";

  return (
    <li className="flex min-w-0 flex-col">
      <div className="relative aspect-[3/4] overflow-hidden bg-slate-100">
        <Link to={`/products/${product.slug}`} className="block h-full w-full">
          <StorePhoto src={productImage(product)} {...cardPhoto} alt={product.name} loading="lazy" decoding="async" className="h-full w-full object-cover" />
        </Link>
        <button type="button" disabled={busy} onClick={() => onRemove(product._id)} aria-label={`Remove ${product.name} from wishlist`} className="absolute right-2 top-2 grid h-10 w-10 place-items-center rounded-full bg-white/95 text-brand-ink shadow-sm hover:bg-brand hover:text-on-brand">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </div>
      <h2 className="mt-1 text-sm leading-5 text-slate-700"><Link to={`/products/${product.slug}`} className="block py-1 hover:underline"><span className="line-clamp-2">{product.name}</span></Link></h2>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-2 text-sm font-bold text-slate-950">
        {formatMoney(product.discountPrice ?? product.price, currency)}
        {onSale ? <s className="text-xs font-normal text-slate-500">{formatMoney(product.price, currency)}</s> : null}
      </p>
      <div className="mt-auto pt-3">
        {soldOut ? (
          <span className={`${button} !border-slate-200 text-slate-500`}>Sold out</span>
        ) : needsChoice ? (
          <button type="button" onClick={() => openQuickAdd(product)} className={`${button} text-brand-ink hover:bg-brand hover:text-on-brand`}>Choose options</button>
        ) : (
          <button type="button" disabled={busy || added} onClick={() => onAdd(product)} className={`${button} ${added ? "bg-brand text-on-brand" : "text-brand-ink hover:bg-brand hover:text-on-brand"}`}>{added ? "Added to bag" : "Add to bag"}</button>
        )}
      </div>
    </li>
  );
}

function Message({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="py-10 text-center sm:py-16">
      <h2 className="text-xl font-semibold text-slate-950">{title}</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">{text}</p>
      <div className="mt-6">{children}</div>
    </div>
  );
}
