import { useDocumentMeta } from "../../lib/useDocumentMeta";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AuthField } from "../../components/AuthField";
import { BankTransferDetails } from "../../components/BankTransferDetails";
import { PageBanner } from "../../components/PageBanner";
import { notifyCartUpdated } from "../../components/CartActionLink";
import { notifyWishlistUpdated } from "../../components/WishlistActionLink";
import { clearCustomerToken, formatMoney, useStoreCurrency, getCustomerToken, requestStorefrontApi, StorefrontApiError, useStoreStatus } from "../../lib/storefront";
import { startCustomerSession } from "../../lib/bag";
import { OrderProgress, type OrderProgressData } from "../../components/OrderProgress";
import { StorePhoto } from "../../components/StorePhoto";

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
  statusHistory?: OrderProgressData["statusHistory"];
  tracking?: OrderProgressData["tracking"];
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

const paymentLabels: Record<CustomerOrder["paymentMethod"], string> = {
  cash_on_delivery: "Cash on delivery",
  bank_transfer: "Bank transfer",
  card: "Card"
};

const formatDate = (value?: string | null) => {
  if (!value) return "Not recorded";
  return new Intl.DateTimeFormat("en-PK", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value));
};

// Same format the admin shows, so a customer can quote it to the store.
const orderNumber = (id: string) => `ORD-${id.slice(-6).toUpperCase()}`;

export default function AccountPage() {
  useDocumentMeta({ title: "Your account", noindex: true });
  useStoreCurrency(); // re-render once the store currency has loaded
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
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
      // Only an expired or rejected login signs the shopper out; a network problem must not.
      if (!(loadError instanceof StorefrontApiError && loadError.status === 401)) return;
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
      await startCustomerSession(authToken);
      setToken(authToken);
      setUser(response.data?.user ?? null);
      setMessage(mode === "login" ? "Welcome back. Your account is ready." : "Your customer account is ready.");
      notifyCartUpdated();
      notifyWishlistUpdated();
      // Send the shopper back to where they were. Only these two pages are accepted.
      const next = searchParams.get("next");
      if (next && /^\/(cart|checkout|wishlist|products\/[a-z0-9-]+)$/i.test(next)) {
        navigate(next, { replace: true });
        return;
      }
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
    <>
      <PageBanner title="My account" />
      <div className="bg-white">
        <section className="mx-auto max-w-[900px] px-4 py-6 sm:px-6 sm:py-10">
          {message && !(token && user) ? <Status tone="green" text={message} /> : null}
          {error ? <Status tone="red" text={error} /> : null}

          {isLoading ? (
            <AccountSkeleton />
          ) : token && user ? (
            <>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h2 className="break-words text-xl font-semibold text-slate-950 sm:text-2xl">Hi, {account?.name ?? user.name}</h2>
                  <p className="mt-1 break-words text-sm text-slate-500">{account?.email ?? user.email}</p>
                </div>
                <button type="button" onClick={signOut} className="min-h-11 shrink-0 text-sm font-semibold text-slate-600 underline underline-offset-4 hover:text-red-700">Sign out</button>
              </div>

              <nav aria-label="Account shortcuts" className="mt-6 grid grid-cols-2 gap-3">
                <AccountShortcut to="/cart" label="Bag" count={stats.cartItems} />
                <AccountShortcut to="/wishlist" label="Wishlist" count={stats.wishlistItems} />
              </nav>

              <OrderHistory orders={orders} />
            </>
          ) : token ? (
            <button type="button" onClick={() => void loadAccount(token)} className="mx-auto mt-6 flex min-h-12 items-center justify-center rounded-full bg-brand px-8 text-sm font-bold uppercase tracking-[0.08em] text-on-brand">Try again</button>
          ) : (
            <SignedOutPanel mode={mode} setMode={setMode} form={form} setForm={setForm} isSaving={isSaving} submitAuth={submitAuth} />
          )}
        </section>
      </div>
    </>
  );
}

function AccountShortcut({ to, label, count }: { to: string; label: string; count: number }) {
  return (
    <Link to={to} className="flex min-h-14 items-center justify-between gap-3 border border-slate-200 px-4 text-sm font-bold uppercase tracking-[0.08em] text-slate-950 hover:border-slate-950">
      {label}
      <span className="text-base font-semibold text-slate-500">{count}</span>
    </Link>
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
  const tabClass = (active: boolean) => `min-h-12 border-b-2 text-sm font-bold uppercase tracking-[0.08em] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 ${active ? "border-slate-950 text-slate-950" : "border-slate-200 text-slate-500 hover:text-slate-950"}`;

  return (
    <div className="mx-auto max-w-md">
      <div className="grid grid-cols-2">
        <button type="button" aria-pressed={mode === "login"} onClick={() => setMode("login")} className={tabClass(mode === "login")}>Sign in</button>
        <button type="button" aria-pressed={mode === "register"} onClick={() => setMode("register")} className={tabClass(mode === "register")}>Create account</button>
      </div>
      <form onSubmit={submitAuth} className="mt-6 space-y-4">
        {mode === "register" ? <AuthField label="Name" autoComplete="name" value={form.name} onChange={(value) => setForm({ ...form, name: value })} required /> : null}
        <AuthField label="Email" type="email" autoComplete="email" value={form.email} onChange={(value) => setForm({ ...form, email: value })} required />
        <AuthField label="Password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} value={form.password} onChange={(value) => setForm({ ...form, password: value })} required />
        {mode === "login" ? (
          <Link to="/forgot-password" className="flex min-h-11 items-center justify-end text-sm font-semibold text-slate-600 underline underline-offset-4 hover:text-slate-950">Forgot your password?</Link>
        ) : null}
        <button disabled={isSaving} className="min-h-12 w-full rounded-full bg-brand px-5 text-sm font-bold uppercase tracking-[0.08em] text-on-brand transition hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/20 disabled:cursor-not-allowed disabled:bg-slate-300">
          {isSaving ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"}
        </button>
      </form>
      <p className="mt-5 text-center text-sm leading-6 text-slate-500">Your account keeps your bag, wishlist and order history together.</p>
    </div>
  );
}

function OrderHistory({ orders }: { orders: CustomerOrder[] }) {
  const takesReturns = (useStoreStatus().settings.returnDays ?? 0) > 0;
  return (
    <div className="mt-10">
      <h2 className="border-b border-slate-200 pb-3 text-sm font-bold uppercase tracking-[0.12em] text-slate-950">Your orders</h2>

      {orders.length ? (
        <ul className="divide-y divide-slate-200">
          {orders.map((order) => (
            <li key={order._id} className="py-6">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-slate-950">{orderNumber(order._id)}</h3>
                    {order.paymentStatus !== "unpaid" ? <Badge className="border-slate-200 bg-slate-50 text-slate-600">{order.paymentStatus}</Badge> : null}
                  </div>
                  <p className="mt-2 text-sm text-slate-500">{formatDate(order.createdAt)} · {paymentLabels[order.paymentMethod]}</p>
                </div>
                <p className="whitespace-nowrap text-base font-bold text-slate-950">{formatMoney(order.totalAmount)}</p>
              </div>

              <div className="mt-5"><OrderProgress order={order} /></div>

              {order.paymentMethod === "bank_transfer" && order.paymentStatus === "unpaid" && order.status !== "cancelled" ? (
                <div className="mt-4">
                  <BankTransferDetails orderNumber={orderNumber(order._id)} amount={order.totalAmount} />
                </div>
              ) : null}

              {order.status === "delivered" && takesReturns ? (
                <Link to={`/track-order?order=${orderNumber(order._id)}`} className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-slate-950 underline underline-offset-4">Return or exchange</Link>
              ) : null}

              <ul className="mt-4 space-y-3">
                {order.items.slice(0, 3).map((item, index) => (
                  <li key={`${order._id}-${item.name}-${index}`} className="flex gap-3">
                    <div className="aspect-[3/4] w-14 shrink-0 overflow-hidden bg-slate-100">
                      <StorePhoto src={item.image} alt="" loading="lazy" className="h-full w-full object-cover" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-950">{item.name}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {[`Qty ${item.quantity}`, ...(item.selectedOptions?.map((option) => `${option.optionLabel.replace(/^select\s+/i, "")}: ${option.valueLabel}`) ?? [])].join(" · ")}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
              {order.items.length > 3 ? <p className="mt-3 text-sm font-semibold text-slate-500">+ {order.items.length - 3} more items</p> : null}
            </li>
          ))}
        </ul>
      ) : (
        <div className="py-12 text-center">
          <h3 className="text-lg font-semibold text-slate-950">No orders yet</h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">Your orders and their delivery status will appear here.</p>
          <Link to="/products" className="mt-6 inline-flex min-h-12 items-center justify-center rounded-full bg-brand px-8 text-sm font-bold uppercase tracking-[0.08em] text-on-brand hover:bg-brand-hover">Start shopping</Link>
        </div>
      )}
    </div>
  );
}

function AccountSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-16 animate-pulse bg-slate-100" />
      <div className="h-14 animate-pulse bg-slate-100" />
      <div className="h-64 animate-pulse bg-slate-100" />
    </div>
  );
}

function Status({ tone, text }: { tone: "green" | "red"; text: string }) {
  return <div className={`mt-5 rounded-2xl border px-4 py-3.5 text-sm font-semibold shadow-sm ${tone === "green" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-200 bg-red-50 text-red-700"}`}>{text}</div>;
}

function Badge({ children, className }: { children: string; className: string }) {
  return <span className={`whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-bold uppercase tracking-[0.12em] ${className}`}>{children}</span>;
}
