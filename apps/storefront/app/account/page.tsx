"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { notifyCartUpdated } from "../components/CartActionLink";
import { StorefrontShell } from "../components/StorefrontHeader";
import { notifyWishlistUpdated } from "../components/WishlistActionLink";
import { clearCustomerToken, formatMoney, getCustomerToken, requestStorefrontApi, saveCustomerToken } from "../lib/storefront";

type User = {
  id?: string;
  _id?: string;
  name: string;
  email: string;
  role: string;
  isActive?: boolean;
  lastLoginAt?: string | null;
  createdAt?: string;
};

type CustomerStats = {
  totalOrders: number;
  totalSpent: number;
  averageOrderValue: number;
  lastOrderAt: string | null;
  wishlistItems: number;
  cartItems: number;
};

type CustomerAccount = User & {
  status?: string;
  stats?: CustomerStats;
};

type OrderItem = {
  name: string;
  image?: string;
  quantity: number;
  price: number;
  total: number;
  selectedOptions?: { optionLabel: string; valueLabel: string }[];
  variantTitle?: string;
  sku?: string;
};

type CustomerOrder = {
  _id: string;
  status: "pending" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled";
  paymentMethod: "cash_on_delivery" | "bank_transfer" | "card";
  paymentStatus: "unpaid" | "paid" | "failed" | "refunded";
  totalAmount: number;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  createdAt: string;
  items: OrderItem[];
};

type AuthData = {
  token: string;
  user: User;
};

type AccountData = {
  customer: CustomerAccount;
  orders: CustomerOrder[];
};

const emptyStats: CustomerStats = {
  totalOrders: 0,
  totalSpent: 0,
  averageOrderValue: 0,
  lastOrderAt: null,
  wishlistItems: 0,
  cartItems: 0
};

const statusStyles: Record<CustomerOrder["status"], string> = {
  pending: "border-amber-200 bg-amber-50 text-amber-700",
  confirmed: "border-sky-200 bg-sky-50 text-sky-700",
  processing: "border-indigo-200 bg-indigo-50 text-indigo-700",
  shipped: "border-blue-200 bg-blue-50 text-blue-700",
  delivered: "border-emerald-200 bg-emerald-50 text-emerald-700",
  cancelled: "border-red-200 bg-red-50 text-red-700"
};

const paymentLabels: Record<CustomerOrder["paymentMethod"], string> = {
  cash_on_delivery: "Cash on delivery",
  bank_transfer: "Bank transfer",
  card: "Card"
};

const formatDate = (value?: string | null) => {
  if (!value) return "Not recorded";
  return new Intl.DateTimeFormat("en-PK", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value));
};

const orderNumber = (id: string) => `#${id.slice(-6).toUpperCase()}`;

export default function AccountPage() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [token, setToken] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [account, setAccount] = useState<CustomerAccount | null>(null);
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const stats = useMemo(() => account?.stats ?? emptyStats, [account?.stats]);

  const loadAccount = async (authToken: string) => {
    setIsLoading(true);
    setError("");
    try {
      const response = await requestStorefrontApi<AccountData>("/api/customers/me?limit=8", {}, authToken);
      setAccount(response.data?.customer ?? null);
      setUser(response.data?.customer ?? null);
      setOrders(response.data?.orders ?? []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load account");
      clearCustomerToken();
      setToken("");
      setUser(null);
      setAccount(null);
      setOrders([]);
      notifyCartUpdated();
      notifyWishlistUpdated();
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
    void loadAccount(storedToken);
  }, []);

  const submitAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setError("");
    setMessage("");
    try {
      const body = mode === "login"
        ? { email: form.email, password: form.password }
        : { name: form.name, email: form.email, password: form.password, role: "customer" };
      const response = await requestStorefrontApi<AuthData>(`/api/auth/${mode}`, {
        method: "POST",
        body: JSON.stringify(body)
      });
      const authToken = response.data?.token ?? "";
      if (!authToken) throw new Error("Auth token missing from response");
      saveCustomerToken(authToken);
      setToken(authToken);
      setUser(response.data?.user ?? null);
      setMessage(mode === "login" ? "Welcome back. Your account is ready." : "Your customer account is ready.");
      notifyCartUpdated();
      notifyWishlistUpdated();
      await loadAccount(authToken);
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "Authentication failed");
    } finally {
      setIsSaving(false);
    }
  };

  const signOut = () => {
    clearCustomerToken();
    setToken("");
    setUser(null);
    setAccount(null);
    setOrders([]);
    setMessage("Signed out.");
    notifyCartUpdated();
    notifyWishlistUpdated();
  };

  return (
    <StorefrontShell label="Customer account">
      <section className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
        <div className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-7 lg:p-9">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">Customer Account</p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">Your shopping desk</h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">
                Manage your session, review recent orders, and continue shopping with cart and wishlist connected.
              </p>
            </div>
            {token && user ? (
              <div className="flex flex-wrap gap-3">
                <Link href="/wishlist" className="rounded-full border border-slate-300 px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50">Wishlist</Link>
                <Link href="/cart" className="rounded-full bg-slate-950 px-5 py-3 text-sm font-bold text-white transition hover:bg-slate-800">View cart</Link>
              </div>
            ) : null}
          </div>

          {message ? <Status tone="green" text={message} /> : null}
          {error ? <Status tone="red" text={error} /> : null}

          {isLoading ? (
            <AccountSkeleton />
          ) : token && user ? (
            <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
              <div className="min-w-0 space-y-6">
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard label="Orders" value={String(stats.totalOrders)} helper="Placed from this account" />
                  <StatCard label="Total spent" value={formatMoney(stats.totalSpent)} helper="Excludes cancelled orders" />
                  <StatCard label="Wishlist" value={String(stats.wishlistItems)} helper="Saved pieces" />
                  <StatCard label="Cart" value={String(stats.cartItems)} helper="Items waiting" />
                </div>
                <OrderHistory orders={orders} />
              </div>

              <aside className="h-fit rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">Signed in as</p>
                    <h2 className="mt-2 break-words text-xl font-semibold text-slate-950">{account?.name ?? user.name}</h2>
                    <p className="mt-1 break-words text-sm text-slate-500">{account?.email ?? user.email}</p>
                  </div>
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold uppercase text-emerald-700">{account?.status ?? "active"}</span>
                </div>

                <div className="mt-5 grid gap-3 border-t border-slate-200 pt-5">
                  <Info label="Last login" value={formatDate(account?.lastLoginAt ?? user.lastLoginAt)} />
                  <Info label="Last order" value={formatDate(stats.lastOrderAt)} />
                  <Info label="Average order" value={formatMoney(stats.averageOrderValue)} />
                </div>

                <div className="mt-6 grid gap-3">
                  <Link href="/products" className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-center text-sm font-bold text-slate-800 transition hover:border-slate-400">Continue shopping</Link>
                  <Link href="/checkout" className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-center text-sm font-bold text-slate-800 transition hover:border-slate-400">Checkout</Link>
                  <button type="button" onClick={signOut} className="rounded-xl border border-red-200 bg-white px-4 py-3 text-sm font-bold text-red-700 transition hover:bg-red-50">Sign out</button>
                </div>
              </aside>
            </div>
          ) : (
            <SignedOutPanel mode={mode} setMode={setMode} form={form} setForm={setForm} isSaving={isSaving} submitAuth={submitAuth} />
          )}
        </div>
      </section>
    </StorefrontShell>
  );
}

function SignedOutPanel({ mode, setMode, form, setForm, isSaving, submitAuth }: {
  mode: "login" | "register";
  setMode: (mode: "login" | "register") => void;
  form: { name: string; email: string; password: string };
  setForm: (form: { name: string; email: string; password: string }) => void;
  isSaving: boolean;
  submitAuth: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(320px,0.65fr)]">
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-6">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">Why sign in?</p>
        <h2 className="mt-2 text-2xl font-semibold text-slate-950">A smoother shopping journey</h2>
        <div className="mt-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
          <Benefit title="Cart stays connected" text="Add products, refresh, and continue checkout without losing your basket." />
          <Benefit title="Order history" text="Review recent orders, totals, payment status, and fulfilment progress." />
          <Benefit title="Wishlist access" text="Save styles while browsing and return to them when you are ready." />
        </div>
      </div>

      <form onSubmit={submitAuth} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="grid grid-cols-2 rounded-full border border-slate-200 bg-slate-50 p-1">
          <button type="button" onClick={() => setMode("login")} className={`rounded-full px-4 py-2.5 text-sm font-bold transition ${mode === "login" ? "bg-slate-950 text-white shadow-sm" : "text-slate-600 hover:text-slate-950"}`}>Sign in</button>
          <button type="button" onClick={() => setMode("register")} className={`rounded-full px-4 py-2.5 text-sm font-bold transition ${mode === "register" ? "bg-slate-950 text-white shadow-sm" : "text-slate-600 hover:text-slate-950"}`}>Create account</button>
        </div>
        <div className="mt-5 space-y-4">
          {mode === "register" ? <Field label="Name" value={form.name} onChange={(value) => setForm({ ...form, name: value })} required /> : null}
          <Field label="Email" type="email" value={form.email} onChange={(value) => setForm({ ...form, email: value })} required />
          <Field label="Password" type="password" value={form.password} onChange={(value) => setForm({ ...form, password: value })} required />
          <button disabled={isSaving} className="h-12 w-full rounded-full bg-slate-950 px-5 text-sm font-bold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300">
            {isSaving ? "Please wait..." : mode === "login" ? "Sign in securely" : "Create customer account"}
          </button>
        </div>
      </form>
    </div>
  );
}

function OrderHistory({ orders }: { orders: CustomerOrder[] }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white">
      <div className="flex flex-col gap-2 border-b border-slate-200 p-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">Order history</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">Recent orders</h2>
        </div>
        <p className="text-sm text-slate-500">{orders.length ? `${orders.length} recent ${orders.length === 1 ? "order" : "orders"}` : "No orders yet"}</p>
      </div>

      {orders.length ? (
        <div className="divide-y divide-slate-200">
          {orders.map((order) => (
            <article key={order._id} className="p-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-slate-950">{orderNumber(order._id)}</h3>
                    <Badge className={statusStyles[order.status]}>{order.status}</Badge>
                    <Badge className={order.paymentStatus === "paid" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-slate-50 text-slate-600"}>{order.paymentStatus}</Badge>
                  </div>
                  <p className="mt-2 text-sm text-slate-500">{formatDate(order.createdAt)} · {paymentLabels[order.paymentMethod]}</p>
                </div>
                <div className="text-left md:text-right">
                  <p className="text-lg font-semibold text-slate-950">{formatMoney(order.totalAmount)}</p>
                  <p className="text-xs text-slate-500">Subtotal {formatMoney(order.subtotal)} · Delivery {formatMoney(order.deliveryFee)}</p>
                </div>
              </div>

              <div className="mt-4 grid gap-3">
                {order.items.slice(0, 3).map((item, index) => (
                  <div key={`${order._id}-${item.name}-${index}`} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-950">{item.name}</p>
                        <p className="mt-1 text-sm text-slate-500">Qty {item.quantity} · {formatMoney(item.price)}</p>
                        {item.variantTitle ? <p className="mt-1 text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">{item.variantTitle}</p> : null}
                        {item.selectedOptions?.length ? (
                          <p className="mt-2 text-xs text-slate-500">
                            {item.selectedOptions.map((option) => `${option.optionLabel}: ${option.valueLabel}`).join(" / ")}
                          </p>
                        ) : null}
                      </div>
                      <p className="text-sm font-bold text-slate-950">{formatMoney(item.total)}</p>
                    </div>
                  </div>
                ))}
                {order.items.length > 3 ? <p className="text-sm font-semibold text-slate-500">+ {order.items.length - 3} more items</p> : null}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="p-8 text-center">
          <h3 className="text-lg font-semibold text-slate-950">No orders yet</h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">When you place an order, it will appear here with its status, payment details, and product summary.</p>
          <Link href="/products" className="mt-5 inline-flex rounded-full bg-slate-950 px-5 py-3 text-sm font-bold text-white transition hover:bg-slate-800">Start shopping</Link>
        </div>
      )}
    </div>
  );
}

function AccountSkeleton() {
  return (
    <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3].map((item) => <div key={item} className="h-28 animate-pulse rounded-2xl bg-slate-100" />)}
        </div>
        <div className="h-80 animate-pulse rounded-2xl bg-slate-100" />
      </div>
      <div className="h-80 animate-pulse rounded-2xl bg-slate-100" />
    </div>
  );
}

function Field({ label, value, onChange, type = "text", required = false }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
      <input required={required} minLength={type === "password" ? 8 : undefined} type={type} value={value} onChange={(event) => onChange(event.target.value)} className="h-12 w-full rounded-xl border border-slate-300 px-4 text-sm outline-none transition focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10" />
    </label>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">{label}</p><p className="mt-1 break-words text-sm font-semibold text-slate-950">{value}</p></div>;
}

function StatCard({ label, value, helper }: { label: string; value: string; helper: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">{label}</p>
      <p className="mt-2 break-words text-2xl font-semibold text-slate-950">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{helper}</p>
    </div>
  );
}

function Benefit({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <h3 className="text-sm font-semibold text-slate-950">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-500">{text}</p>
    </div>
  );
}

function Status({ tone, text }: { tone: "green" | "red"; text: string }) {
  return <div className={`mt-5 rounded-xl border px-4 py-3 text-sm font-semibold ${tone === "green" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-200 bg-red-50 text-red-700"}`}>{text}</div>;
}

function Badge({ children, className }: { children: string; className: string }) {
  return <span className={`rounded-full border px-2.5 py-1 text-xs font-bold uppercase tracking-[0.12em] ${className}`}>{children}</span>;
}
