import { useDocumentMeta } from "../../lib/useDocumentMeta";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Addresses } from "./Addresses";
import { AuthFrame } from "../../components/AuthFrame";
import { formatDate, type SaysPaid, t, tn, toSendNow } from "@shoppilot/shared";
import { PayNow } from "../../components/PayNow";
import { EmptyNote } from "../../components/EmptyNote";
import { LineIcon, type LineIconName } from "../../components/LineIcon";
import { OrderItems } from "../../components/OrderItems";
import { notifyCartUpdated } from "../../lib/bagEvents";
import { refreshWishlist } from "../../lib/wishlist";
import { clearCustomerToken, formatMoney, useStoreCurrency, getCustomerToken, requestStorefrontApi, StorefrontApiError, useStoreStatus } from "../../lib/storefront";
import { startCustomerSession } from "../../lib/bag";
import { OrderProgress, type OrderProgressData } from "../../components/OrderProgress";
import { Notice, TextField } from "../../components/TextField";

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
  paymentMethod: "cash_on_delivery" | "bank_transfer" | "card" | "cash" | "store_credit";
  paymentStatus: "unpaid" | "paid" | "failed" | "refunded";
  totalAmount: number;
  /** What was paid in advance. */
  paidSoFar?: number;
  askedInAdvance?: number;
  saysPaid?: SaysPaid | null;
  customerPhone: string;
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
  card: "Card",
  cash: "Cash",
  store_credit: "Gift card"
};

const orderDay = (value?: string | null) => (value ? formatDate(value, { day: "2-digit", month: "short", year: "numeric" }) : t("Not recorded"));

// Same format the admin shows, so a customer can quote it to the store.
const orderNumber = (id: string) => `ORD-${id.slice(-6).toUpperCase()}`;

export default function AccountPage() {
  useDocumentMeta({ title: t("Your account"), noindex: true });
  useStoreCurrency(); // re-render once the store currency has loaded
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState<"login" | "register">(searchParams.get("mode") === "register" ? "register" : "login");
  const [token, setToken] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [account, setAccount] = useState<CustomerAccount | null>(null);
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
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
      setError(loadError instanceof Error ? loadError.message : t("Unable to load account"));
      // Only an expired or rejected login signs the shopper out; a network problem must not.
      if (!(loadError instanceof StorefrontApiError && loadError.status === 401)) return;
      clearCustomerToken();
      setToken("");
      setUser(null);
      setAccount(null);
      setOrders([]);
      notifyCartUpdated();
      void refreshWishlist();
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
    try {
      const body = mode === "login"
        ? { email: form.email, password: form.password }
        : { name: form.name, email: form.email, password: form.password, role: "customer" };
      const response = await requestStorefrontApi<AuthData>(`/api/auth/${mode}`, {
        method: "POST",
        body: JSON.stringify(body)
      });
      const authToken = response.data?.token ?? "";
      if (!authToken) throw new Error(t("This did not work. Please try again."));
      await startCustomerSession(authToken);
      setToken(authToken);
      setUser(response.data?.user ?? null);
      notifyCartUpdated();
      void refreshWishlist();
      // Send the shopper back to where they were. Only these two pages are accepted.
      const next = searchParams.get("next");
      if (next && /^\/(cart|checkout|wishlist|products\/[a-z0-9-]+)$/i.test(next)) {
        navigate(next, { replace: true });
        return;
      }
      await loadAccount(authToken);
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : t("This did not work. Please try again."));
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
    notifyCartUpdated();
    void refreshWishlist();
  };

  if (isLoading) return <AccountSkeleton />;
  if (!token) return <SignIn mode={mode} setMode={(next) => { setMode(next); setError(""); }} form={form} setForm={setForm} isSaving={isSaving} error={error} submitAuth={submitAuth} next={searchParams.get("next") ?? ""} />;
  if (!user) {
    return (
      <EmptyNote level={1} icon="alert" title={t("Your account did not load")} text={error}>
        <button type="button" onClick={() => void loadAccount(token)} className="btn btn-primary">{t("Try again")}</button>
      </EmptyNote>
    );
  }

  return (
    <div className="mx-auto max-w-[1080px] px-4 pb-14 pt-8 sm:px-6 sm:pb-20 sm:pt-12">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
        <div className="min-w-0">
          <h1 className="heading break-words text-[2rem] leading-tight sm:text-[2.5rem]">{t("Hello, {firstName}", { firstName: firstName(account?.name ?? user.name) })}</h1>
          <p className="mt-1 break-words text-[15px] text-slate-600">{account?.email ?? user.email}</p>
        </div>
        <button type="button" onClick={signOut} className="link-quiet underline">{t("Sign out")}</button>
      </div>

      <nav aria-label={t("Your account")} className="mt-7 grid grid-cols-2 gap-3 sm:mt-9 lg:grid-cols-4">
        <Shortcut to="/cart" icon="bag" label={t("Bag")} text={countOf(stats.cartItems)} />
        <Shortcut to="/wishlist" icon="heart" label={t("Wishlist")} text={countOf(stats.wishlistItems)} />
        <Shortcut to="/track-order" icon="parcel" label={t("Track an order")} text={t("By number")} />
        <Shortcut to="/contact" icon="chat" label={t("Help")} text={t("Write to us")} />
      </nav>

      <OrderHistory orders={orders} />
      <Addresses name={account?.name ?? user.name} />
    </div>
  );
}

const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? "";
const countOf = (count: number) => (count ? tn(count, "{n} item", "{n} items") : t("Empty"));

function Shortcut({ to, icon, label, text }: { to: string; icon: LineIconName; label: string; text: string }) {
  return (
    <Link to={to} className="flex items-center gap-3 rounded-box border border-slate-200 px-4 py-4 transition-colors hover:border-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">
      <LineIcon name={icon} className="h-6 w-6 shrink-0 text-slate-700" />
      <span className="min-w-0">
        <span className="block text-[15px] leading-5 text-slate-950">{label}</span>
        <span className="mt-0.5 block text-sm text-slate-600">{text}</span>
      </span>
    </Link>
  );
}

type SignInForm = { name: string; email: string; password: string };

function SignIn({ mode, setMode, form, setForm, isSaving, error, submitAuth, next }: {
  mode: "login" | "register";
  setMode: (mode: "login" | "register") => void;
  form: SignInForm;
  setForm: (form: SignInForm) => void;
  isSaving: boolean;
  error: string;
  submitAuth: (event: FormEvent<HTMLFormElement>) => void;
  next: string;
}) {
  const isNew = mode === "register";
  const isPaying = next === "/checkout";
  const canBeGuest = useStoreStatus().settings.guestCheckoutEnabled !== false;
  const text = isPaying ? t("Your bag is waiting. We bring you straight back to it.") : isNew ? t("One place for your orders, your bag and your wishlist.") : t("Welcome back.");

  return (
    <AuthFrame title={isNew ? t("Create an account") : t("Sign in")} text={text}>
      <form onSubmit={submitAuth} className="space-y-3">
        {isNew ? <TextField label={t("Full name")} autoComplete="name" value={form.name} onChange={(name) => setForm({ ...form, name })} required /> : null}
        <TextField label={t("Email")} type="email" autoComplete="email" value={form.email} onChange={(email) => setForm({ ...form, email })} required />
        <TextField label={t("Password")} type="password" autoComplete={isNew ? "new-password" : "current-password"} value={form.password} onChange={(password) => setForm({ ...form, password })} hint={isNew ? t("At least 8 characters.") : ""} required />
        {isNew ? null : <p className="text-end"><Link to="/forgot-password" className="link-quiet underline">{t("Forgot your password?")}</Link></p>}
        {error ? <Notice tone="bad">{error}</Notice> : null}
        <button disabled={isSaving} className="btn btn-primary w-full">{isSaving ? t("One moment…") : isNew ? t("Create account") : t("Sign in")}</button>
      </form>

      <div className="mt-8 border-t border-slate-200 pt-6">
        <p className="mb-3 text-center text-[15px] text-slate-600">{isNew ? t("Already have an account?") : t("New here?")}</p>
        <button type="button" onClick={() => setMode(isNew ? "login" : "register")} className="btn btn-outline w-full">{isNew ? t("Sign in") : t("Create an account")}</button>
        {isPaying && canBeGuest ? <p className="mt-3 text-center"><Link to="/checkout" className="link-quiet underline">{t("Order without an account")}</Link></p> : null}
      </div>
    </AuthFrame>
  );
}

const paymentWords: Partial<Record<CustomerOrder["paymentStatus"], string>> = { paid: "Paid", failed: "Payment failed", refunded: "Money given back" };

function OrderHistory({ orders }: { orders: CustomerOrder[] }) {
  const [said, setSaid] = useState<Record<string, SaysPaid>>({});
  const takesReturns = (useStoreStatus().settings.returnDays ?? 0) > 0;
  return (
    <section aria-labelledby="your-orders" className="mt-12 sm:mt-16">
      <h2 id="your-orders" className="heading text-2xl">{t("Your orders")}</h2>
      {orders.length ? (
        <ul className="mt-5 space-y-5">
          {orders.map((order) => {
            const number = orderNumber(order._id);
            const paid = t(paymentWords[order.paymentStatus] ?? "") || (order.paidSoFar ? t("{amount} is paid", { amount: formatMoney(order.paidSoFar) }) : "");
            const toSend = toSendNow(order);
            return (
              <li key={order._id} className="rounded-box border border-slate-200">
                <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-slate-200 bg-soft px-4 py-4 sm:px-6">
                  <h3 className="heading text-lg">{number}</h3>
                  <p className="text-sm text-slate-600">{orderDay(order.createdAt)} · {t(paymentLabels[order.paymentMethod])}{paid ? ` · ${paid}` : ""}</p>
                  <p className="heading text-lg sm:ms-auto">{formatMoney(order.totalAmount)}</p>
                </div>
                <div className="grid gap-8 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-12">
                  <div className="space-y-5">
                    <OrderProgress order={order} />
                    {toSend ? <PayNow orderNumber={number} phone={order.customerPhone} amount={toSend} rest={order.totalAmount - (order.paidSoFar ?? 0) - toSend} saysPaid={said[order._id] ?? order.saysPaid} onSaid={(saysPaid) => setSaid((all) => ({ ...all, [order._id]: saysPaid }))} /> : null}
                    {order.status === "delivered" && takesReturns ? (
                      <Link to={`/track-order?order=${number}`} className="link-quiet underline"><LineIcon name="returns" className="h-5 w-5" /> {t("Return or exchange")}</Link>
                    ) : null}
                  </div>
                  <OrderItems items={order.items} />
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="mt-5 rounded-box border border-slate-200">
          <EmptyNote icon="parcel" title={t("No orders yet")} text={t("Your orders, and where each one is, show up here.")}>
            <Link to="/products" className="btn btn-primary">{t("Start shopping")}</Link>
          </EmptyNote>
        </div>
      )}
    </section>
  );
}

function AccountSkeleton() {
  return (
    <div role="status" aria-label={t("Opening your account")} className="mx-auto max-w-[1080px] space-y-5 px-4 py-12 sm:px-6">
      <div className="h-10 w-56 animate-pulse bg-slate-100" />
      <div className="h-20 animate-pulse bg-slate-100" />
      <div className="h-64 animate-pulse bg-slate-100" />
    </div>
  );
}
