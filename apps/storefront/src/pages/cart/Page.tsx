import { useDocumentMeta } from "../../lib/useDocumentMeta";
import { Link, useSearchParams } from "react-router-dom";
import { Suspense, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { notifyCartUpdated } from "../../components/CartActionLink";
import { PageBanner } from "../../components/PageBanner";
import { clearCustomerToken, formatMoney as formatStoreMoney, getCustomerToken, requestStorefrontApi, StorefrontApiError, useStoreCurrency, useStoreStatus } from "../../lib/storefront";

type CartItem = {
  product: string | {
    _id: string;
    slug?: string;
  };
  name: string;
  image: string;
  price: number;
  quantity: number;
  total: number;
  selectedOptions?: Array<{
    optionId: string;
    optionLabel: string;
    valueId: string;
    valueLabel: string;
  }>;
  optionSignature?: string;
  variantId?: string;
  variantTitle?: string;
  sku?: string;
};

type Cart = {
  _id?: string;
  items: CartItem[];
  subtotal: number;
  totalItems: number;
};

type CartResponse = {
  cart: Cart;
};

const emptyCart: Cart = {
  items: [],
  subtotal: 0,
  totalItems: 0
};

const productId = (item: CartItem) => (typeof item.product === "string" ? item.product : item.product._id);
const cartLineKey = (item: CartItem) => `${productId(item)}-${item.optionSignature ?? "default"}`;

export default function CartPage() {
  useDocumentMeta({ title: "Cart", noindex: true });
  return (
    <Suspense fallback={<CartShell><LoadingState /></CartShell>}>
      <CartContent />
    </Suspense>
  );
}

function CartContent() {
  const currency = useStoreCurrency();
  const formatMoney = (value: number) => formatStoreMoney(value, currency);
  const { taxEnabled } = useStoreStatus().settings;
  const [searchParams] = useSearchParams();
  const productToAdd = searchParams.get("product");
  const productAddAttempted = useRef(false);
  // Only the initial load returns populated products, so remember each slug for later responses.
  const slugs = useRef(new Map<string, string>());
  const [cart, setCart] = useState<Cart>(emptyCart);
  const [token, setToken] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loadFailed, setLoadFailed] = useState(false);

  const loadCart = async (authToken: string) => {
    setIsLoading(true);
    setError("");
    setLoadFailed(false);
    try {
      const response = await requestStorefrontApi<CartResponse>("/api/cart", {}, authToken);
      const loaded = response.data?.cart ?? emptyCart;
      loaded.items.forEach((item) => {
        if (typeof item.product !== "string" && item.product.slug) slugs.current.set(item.product._id, item.product.slug);
      });
      setCart(loaded);
    } catch (loadError) {
      // An expired login gets the sign-in view; any other failure must not look like an empty bag.
      if (loadError instanceof StorefrontApiError && loadError.status === 401) {
        clearCustomerToken();
        setToken("");
        return;
      }
      setLoadFailed(true);
      setError(loadError instanceof Error ? loadError.message : "Unable to load cart");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const storedToken = getCustomerToken();
    setToken(storedToken);
    if (!storedToken) {
      setIsLoading(false);
      return;
    }

    const initializeCart = async () => {
      if (productToAdd && !productAddAttempted.current) {
        productAddAttempted.current = true;
        try {
          setIsSaving(productToAdd);
          await requestStorefrontApi<CartResponse>("/api/cart", {
            method: "POST",
            body: JSON.stringify({ product: productToAdd, quantity: 1 })
          }, storedToken);
          setMessage("Product added to cart.");
          notifyCartUpdated();
        } catch (addError) {
          setError(addError instanceof Error ? addError.message : "Unable to add product to cart");
        } finally {
          setIsSaving("");
        }
      }
      await loadCart(storedToken);
    };

    void initializeCart();
  }, [productToAdd]);

  const updateQuantity = async (item: CartItem, quantity: number) => {
    if (!token) return;
    const id = productId(item);
    const lineKey = cartLineKey(item);
    setIsSaving(lineKey);
    setError("");
    setMessage("");
    try {
      const response = await requestStorefrontApi<CartResponse>(`/api/cart/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ quantity, optionSignature: item.optionSignature })
      }, token);
      setCart(response.data?.cart ?? emptyCart);
      if (quantity === 0) setMessage("Item removed from cart.");
      notifyCartUpdated();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to update cart");
    } finally {
      setIsSaving("");
    }
  };

  const removeItem = async (item: CartItem) => {
    if (!token) return;
    const id = productId(item);
    const lineKey = cartLineKey(item);
    const signatureQuery = item.optionSignature ? `?optionSignature=${encodeURIComponent(item.optionSignature)}` : "";
    setIsSaving(lineKey);
    setError("");
    setMessage("");
    try {
      const response = await requestStorefrontApi<CartResponse>(`/api/cart/${id}${signatureQuery}`, { method: "DELETE" }, token);
      setCart(response.data?.cart ?? emptyCart);
      setMessage("Item removed from cart.");
      notifyCartUpdated();
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : "Unable to remove item");
    } finally {
      setIsSaving("");
    }
  };

  const clearCart = async () => {
    if (!token) return;
    const confirmed = window.confirm("Clear all cart items?");
    if (!confirmed) return;
    setIsSaving("clear");
    setError("");
    setMessage("");
    try {
      const response = await requestStorefrontApi<CartResponse>("/api/cart", { method: "DELETE" }, token);
      setCart(response.data?.cart ?? emptyCart);
      setMessage("Cart cleared.");
      notifyCartUpdated();
    } catch (clearError) {
      setError(clearError instanceof Error ? clearError.message : "Unable to clear cart");
    } finally {
      setIsSaving("");
    }
  };

  if (!token) {
    return (
      <CartShell>
        {isLoading ? (
          <LoadingState />
        ) : (
          <EmptyState
            title="Sign in to see your bag"
            text="Your bag is saved to your account, so you can pick up where you left off on any device."
            action={{ to: "/account?next=/cart", label: "Sign in or register" }}
          />
        )}
      </CartShell>
    );
  }

  return (
    <CartShell>
      {message ? <p role="status" className="mb-4 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">{message}</p> : null}
      {error ? <p role="alert" className="mb-4 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p> : null}

      {isLoading ? (
        <LoadingState />
      ) : loadFailed ? (
        <button type="button" onClick={() => void loadCart(token)} className="mx-auto my-12 flex min-h-12 items-center justify-center rounded-full bg-brand px-8 text-sm font-bold uppercase tracking-[0.08em] text-on-brand">Try again</button>
      ) : !cart.items.length ? (
        <EmptyState title="Your bag is empty" text="Find something you love and it will show up here." action={{ to: "/products", label: "Start shopping" }} />
      ) : (
        <>
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
            <div>
              <div className="flex items-baseline justify-between gap-4 border-b border-slate-200 pb-3">
                <p className="text-sm text-slate-500">{cart.totalItems} item{cart.totalItems === 1 ? "" : "s"}</p>
                <button type="button" disabled={isSaving === "clear"} onClick={() => void clearCart()} className="min-h-11 text-xs font-semibold text-slate-500 underline underline-offset-4 hover:text-red-700 disabled:opacity-50">Clear bag</button>
              </div>
              <ul className="divide-y divide-slate-200">
                {cart.items.map((item) => {
                  const lineKey = cartLineKey(item);
                  const slug = slugs.current.get(productId(item));
                  const busy = isSaving === lineKey;
                  const image = item.image ? <img src={item.image} alt={item.name} className="h-full w-full object-cover" /> : null;
                  const imageClass = "block aspect-[3/4] w-24 shrink-0 overflow-hidden bg-slate-100 sm:w-32";

                  return (
                    <li key={lineKey} className={`flex gap-4 py-5 transition-opacity sm:gap-6 ${busy ? "opacity-60" : ""}`}>
                      {slug ? <Link to={`/products/${slug}`} className={imageClass} tabIndex={-1} aria-hidden="true">{image}</Link> : <div className={imageClass}>{image}</div>}
                      <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h2 className="text-sm font-semibold leading-6 text-slate-950 sm:text-base">
                              {slug ? <Link to={`/products/${slug}`} className="hover:underline">{item.name}</Link> : item.name}
                            </h2>
                            {item.selectedOptions?.length ? (
                              <p className="mt-1 text-sm capitalize text-slate-500">
                                {item.selectedOptions.map((option) => `${option.optionLabel.replace(/^select\s+/i, "")}: ${option.valueLabel}`).join(" · ")}
                              </p>
                            ) : null}
                            <p className="mt-1 text-sm text-slate-500">{formatMoney(item.price)}</p>
                          </div>
                          <button type="button" disabled={busy} onClick={() => void removeItem(item)} aria-label={`Remove ${item.name}`} className="-mr-3 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center text-slate-400 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950"><TrashIcon /></button>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="inline-flex items-center rounded-full border border-slate-300">
                            <button type="button" disabled={busy || item.quantity <= 1} onClick={() => void updateQuantity(item, item.quantity - 1)} aria-label={`Decrease quantity of ${item.name}`} className="flex h-11 w-11 items-center justify-center rounded-full text-lg text-slate-700 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 disabled:text-slate-300">−</button>
                            <span className="min-w-6 text-center text-sm font-semibold text-slate-950">{item.quantity}</span>
                            <button type="button" disabled={busy} onClick={() => void updateQuantity(item, item.quantity + 1)} aria-label={`Increase quantity of ${item.name}`} className="flex h-11 w-11 items-center justify-center rounded-full text-lg text-slate-700 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">+</button>
                          </div>
                          <p className="whitespace-nowrap text-sm font-bold text-slate-950 sm:text-base">{formatMoney(item.total)}</p>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            <aside className="bg-slate-50 p-5 sm:p-7 lg:sticky lg:top-24">
              <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-slate-950">Summary</h2>
              <div className="mt-4 flex justify-between gap-4 text-base font-bold text-slate-950">
                <span>Subtotal</span>
                <span>{formatMoney(cart.subtotal)}</span>
              </div>
              <p className="mt-2 text-sm text-slate-500">{taxEnabled ? "Delivery, tax and discount codes" : "Delivery and discount codes"} are applied at checkout.</p>
              <Link to="/checkout" className="mt-6 hidden min-h-12 items-center justify-center rounded-full bg-brand px-5 text-sm font-bold uppercase tracking-[0.08em] text-on-brand hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/20 lg:flex">Check out</Link>
              <Link to="/products" className="mt-3 flex min-h-11 items-center justify-center text-sm font-semibold text-slate-600 underline underline-offset-4 hover:text-slate-950">Continue shopping</Link>
            </aside>
          </div>

          <div className="sticky bottom-0 z-20 -mx-4 mt-6 border-t border-slate-200 bg-white px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:-mx-6 sm:px-6 lg:hidden">
            <Link to="/checkout" className="flex min-h-12 items-center justify-center rounded-full bg-brand px-5 text-sm font-bold uppercase tracking-[0.08em] text-on-brand">Check out · {formatMoney(cart.subtotal)}</Link>
          </div>
        </>
      )}
    </CartShell>
  );
}

function CartShell({ children }: { children: ReactNode }) {
  return (
    <>
      <PageBanner title="Shopping bag" />
      <div className="bg-white">
        <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 sm:py-10 lg:px-10">{children}</div>
      </div>
    </>
  );
}

function EmptyState({ title, text, action }: { title: string; text: string; action: { to: string; label: string } }) {
  return (
    <div className="mx-auto max-w-md py-12 text-center sm:py-16">
      <h2 className="text-xl font-semibold text-slate-950">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-slate-500">{text}</p>
      <Link to={action.to} className="mt-6 inline-flex min-h-12 items-center justify-center rounded-full bg-brand px-8 text-sm font-bold uppercase tracking-[0.08em] text-on-brand hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/20">{action.label}</Link>
    </div>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-[18px] w-[18px]" aria-hidden="true">
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function LoadingState() {
  return <div className="p-10 text-center text-sm font-semibold text-slate-500 sm:p-14">Loading your bag...</div>;
}
