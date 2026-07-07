"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { notifyCartUpdated } from "../components/CartActionLink";
import { StorefrontShell } from "../components/StorefrontHeader";

type ApiResponse<TData> = {
  success: boolean;
  message: string;
  data?: TData;
};

type CartItem = {
  product: string | {
    _id: string;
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

const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const customerTokenKey = "shoppilot_customer_token";

const emptyCart: Cart = {
  items: [],
  subtotal: 0,
  totalItems: 0
};

const formatMoney = (value: number) => `Rs ${new Intl.NumberFormat("en-PK").format(value)}`;
const getToken = () => window.localStorage.getItem(customerTokenKey) ?? "";
const productId = (item: CartItem) => (typeof item.product === "string" ? item.product : item.product._id);
const cartLineKey = (item: CartItem) => `${productId(item)}-${item.optionSignature ?? "default"}`;

async function cartFetch<TData>(path: string, token: string, options: RequestInit = {}) {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers
    }
  });
  const payload = (await response.json().catch(() => ({ success: false, message: "Invalid API response" }))) as ApiResponse<TData>;
  if (!response.ok || !payload.success) throw new Error(payload.message || "Cart request failed");
  return payload;
}

export default function CartPage() {
  return (
    <Suspense fallback={<CartShell><LoadingState /></CartShell>}>
      <CartContent />
    </Suspense>
  );
}

function CartContent() {
  const searchParams = useSearchParams();
  const productToAdd = searchParams.get("product");
  const productAddAttempted = useRef(false);
  const [cart, setCart] = useState<Cart>(emptyCart);
  const [token, setToken] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const deliveryEstimate = useMemo(() => (cart.subtotal > 0 ? 0 : 0), [cart.subtotal]);
  const grandTotal = cart.subtotal + deliveryEstimate;

  const loadCart = async (authToken: string) => {
    setIsLoading(true);
    setError("");
    try {
      const response = await cartFetch<CartResponse>("/api/cart", authToken);
      setCart(response.data?.cart ?? emptyCart);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load cart");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const storedToken = getToken();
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
          await cartFetch<CartResponse>("/api/cart", storedToken, {
            method: "POST",
            body: JSON.stringify({ product: productToAdd, quantity: 1 })
          });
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
      const response = await cartFetch<CartResponse>(`/api/cart/${id}`, token, {
        method: "PATCH",
        body: JSON.stringify({ quantity, optionSignature: item.optionSignature })
      });
      setCart(response.data?.cart ?? emptyCart);
      setMessage(quantity === 0 ? "Item removed from cart." : "Cart updated.");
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
      const response = await cartFetch<CartResponse>(`/api/cart/${id}${signatureQuery}`, token, { method: "DELETE" });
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
      const response = await cartFetch<CartResponse>("/api/cart", token, { method: "DELETE" });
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
        <section className="rounded-xl border border-slate-200 bg-white p-5 text-center shadow-sm sm:p-8">
          <p className="text-sm font-semibold uppercase text-slate-500">Cart</p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-950">Sign in required</h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-500">Please sign in or create a customer account to use the cart. After login, your customer session is saved and cart actions work automatically.</p>
          <div className="mt-6 grid gap-3 sm:flex sm:justify-center">
            <Link href="/account" className="rounded-lg bg-slate-950 px-4 py-3 text-sm font-bold text-white hover:bg-slate-800">Sign in or register</Link>
            <Link href="/products" className="rounded-lg border border-slate-300 px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50">Continue shopping</Link>
          </div>
        </section>
      </CartShell>
    );
  }

  return (
    <CartShell>
      {message ? <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">{message}</div> : null}
      {error ? <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</div> : null}

      <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-4 py-4 sm:px-5">
            <h1 className="text-2xl font-semibold text-slate-950">Shopping cart</h1>
            <p className="mt-1 text-sm text-slate-500">{cart.totalItems} item{cart.totalItems === 1 ? "" : "s"} ready for checkout</p>
          </div>

          {isLoading ? (
            <LoadingState />
          ) : cart.items.length ? (
            <div className="divide-y divide-slate-100">
              {cart.items.map((item) => {
                const lineKey = cartLineKey(item);

                return (
                <article key={lineKey} className="grid gap-4 p-4 sm:grid-cols-[96px_minmax(0,1fr)] sm:p-5">
                  <div className="h-24 w-24 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                    {item.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                    ) : null}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <h2 className="font-semibold text-slate-950">{item.name}</h2>
                        <p className="mt-1 text-sm text-slate-500">{formatMoney(item.price)} each</p>
                        {item.sku ? <p className="mt-1 text-xs font-bold uppercase tracking-[0.14em] text-slate-400">SKU: {item.sku}</p> : null}
                        {item.selectedOptions?.length ? (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {item.selectedOptions.map((option) => (
                              <span key={`${option.optionId}-${option.valueId}`} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                                {option.optionLabel}: {option.valueLabel}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>
                      <p className="font-bold text-slate-950">{formatMoney(item.total)}</p>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <button type="button" disabled={isSaving === lineKey} onClick={() => void updateQuantity(item, Math.max(0, item.quantity - 1))} className="h-10 w-10 rounded-lg border border-slate-300 text-lg font-bold text-slate-700 disabled:opacity-50">-</button>
                      <span className="flex h-10 min-w-12 items-center justify-center rounded-lg border border-slate-200 px-3 text-sm font-bold text-slate-950">{item.quantity}</span>
                      <button type="button" disabled={isSaving === lineKey} onClick={() => void updateQuantity(item, item.quantity + 1)} className="h-10 w-10 rounded-lg border border-slate-300 text-lg font-bold text-slate-700 disabled:opacity-50">+</button>
                      <button type="button" disabled={isSaving === lineKey} onClick={() => void removeItem(item)} className="ml-auto rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50">Remove</button>
                    </div>
                  </div>
                </article>
                );
              })}
            </div>
          ) : (
            <div className="p-8 text-center">
              <h2 className="text-xl font-semibold text-slate-950">Your cart is empty</h2>
              <p className="mt-2 text-sm text-slate-500">Add products from the catalog to start checkout.</p>
              <Link href="/products" className="mt-5 inline-flex rounded-lg bg-slate-950 px-4 py-3 text-sm font-bold text-white hover:bg-slate-800">Browse products</Link>
            </div>
          )}
        </div>

        <aside className="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-20">
          <h2 className="text-lg font-semibold text-slate-950">Order summary</h2>
          <div className="mt-4 space-y-3 text-sm">
            <SummaryRow label="Subtotal" value={formatMoney(cart.subtotal)} />
            <SummaryRow label="Delivery" value={deliveryEstimate ? formatMoney(deliveryEstimate) : "Calculated at checkout"} />
            <SummaryRow label="Estimated total" value={formatMoney(grandTotal)} strong />
          </div>
          <Link href="/checkout" className={`mt-5 flex h-11 items-center justify-center rounded-lg px-4 text-sm font-bold ${cart.items.length ? "bg-slate-950 text-white hover:bg-slate-800" : "pointer-events-none bg-slate-300 text-white"}`}>Checkout</Link>
          <button type="button" disabled={!cart.items.length || isSaving === "clear"} onClick={() => void clearCart()} className="mt-3 h-10 w-full rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Clear cart</button>
          <Link href="/products" className="mt-3 flex h-10 items-center justify-center rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50">Continue shopping</Link>
        </aside>
      </section>

      {cart.items.length ? (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-[0_-8px_30px_rgba(15,23,42,0.12)] backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500">Total</p>
              <p className="text-base font-bold text-slate-950">{formatMoney(grandTotal)}</p>
            </div>
            <Link href="/checkout" className="flex h-11 min-w-36 items-center justify-center rounded-lg bg-slate-950 px-4 text-sm font-bold text-white hover:bg-slate-800">Checkout</Link>
          </div>
        </div>
      ) : null}
    </CartShell>
  );
}

function CartShell({ children }: { children: ReactNode }) {
  return (
    <StorefrontShell label="Shopping cart">
      <div className="mx-auto max-w-7xl space-y-5 px-4 pb-28 pt-6 sm:px-6 sm:py-8 lg:px-8">{children}</div>
    </StorefrontShell>
  );
}

function LoadingState() {
  return <div className="p-8 text-center text-sm font-semibold text-slate-500">Loading cart...</div>;
}

function SummaryRow({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-4 ${strong ? "border-t border-slate-200 pt-3 text-base font-bold text-slate-950" : "text-slate-600"}`}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
