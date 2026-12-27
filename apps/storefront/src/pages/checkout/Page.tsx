import { useDocumentMeta } from "../../lib/useDocumentMeta";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { notifyCartUpdated } from "../../components/CartActionLink";
import { forgetShopper, getShopperToken, isExpiredShopper } from "../../lib/bag";
import { getCustomerToken, paymentOptions, requestStorefrontApi, StorefrontApiError, formatMoney as formatStoreMoney, setStorefrontStorageItem, useStoreCurrency, useStoreStatus } from "../../lib/storefront";
import { CheckoutPaused } from "../../components/StoreClosed";
import { StorePhoto } from "../../components/StorePhoto";
import { trackMoment } from "../../lib/tracking";

type CheckoutItem = {
  product: string;
  name: string;
  image: string;
  price: number;
  quantity: number;
  total: number;
  variantId?: string;
  variantTitle?: string;
  sku?: string;
  selectedOptions?: Array<{
    optionId: string;
    optionLabel: string;
    valueId: string;
    valueLabel: string;
  }>;
};

type CheckoutSummary = {
  items: CheckoutItem[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  couponCode: string | null;
  totalAmount: number;
  /** The delivery fee or the tax depends on the city, and it is not known yet. */
  cityNeeded: boolean;
  tax: {
    /** "included" lines are already inside the prices, so they do not change the total. */
    lines: Array<{ label: string; amount: number; included: boolean }>;
    byCity: boolean;
    byPayment: boolean;
  };
  delivery: {
    /** The store charges by city and does not know this one yet. */
    cityNeeded: boolean;
    cashOnDelivery: boolean;
    estimatedDays: string;
    /** Why this order cannot be delivered there, such as a smallest order amount. */
    problem: string;
    /** Cities with their own fee. Empty when every city pays the same. */
    cities: string[];
  };
};

type CheckoutOrder = {
  _id: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  items: CheckoutItem[];
  deliveryFee: number;
  taxTotal?: number;
  couponCode?: string | null;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
};

type CheckoutSettings = {
  cashOnDeliveryEnabled?: boolean;
  bankTransferEnabled?: boolean;
  bankTransferDetails?: string;
};

const emptySummary: CheckoutSummary = {
  items: [],
  subtotal: 0,
  deliveryFee: 0,
  discount: 0,
  couponCode: null,
  totalAmount: 0,
  cityNeeded: false,
  tax: { lines: [], byCity: false, byPayment: false },
  delivery: { cityNeeded: false, cashOnDelivery: true, estimatedDays: "", problem: "", cities: [] }
};

const trackedLines = (items: Array<{ product: string; name: string; price: number; quantity: number }>) => items.map(({ product, name, price, quantity }) => ({ id: product, name, price, quantity }));

export default function CheckoutPage() {
  useDocumentMeta({ title: "Checkout", noindex: true });
  const navigate = useNavigate();
  const currency = useStoreCurrency();
  const storeStatus = useStoreStatus();
  const formatMoney = (value: number) => formatStoreMoney(value, currency);
  const [token, setToken] = useState("");
  const [summary, setSummary] = useState<CheckoutSummary>(emptySummary);
  // Until the first answer nothing is known about the bag, so the page may not call it empty or show Rs 0.
  const [hasSummary, setHasSummary] = useState(false);
  const [settings, setSettings] = useState<CheckoutSettings | null>(null);
  const [couponCode, setCouponCode] = useState("");
  const [form, setForm] = useState({
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    shippingAddress: "",
    city: "",
    paymentMethod: "cash_on_delivery"
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const city = form.city.trim();
  const methods = paymentOptions(settings).filter((method) => method.value !== "cash_on_delivery" || summary.delivery.cashOnDelivery);
  const paymentMethod = methods.some((method) => method.value === form.paymentMethod) ? form.paymentMethod : methods[0]?.value ?? "";

  const latestRequest = useRef(0);
  const hasReportedStart = useRef(false);
  // The code in the total on screen, and the one the shopper asked for last. The city's total may be
  // asked for while the code is still on its way, so it has to carry the same code.
  const appliedCoupon = useRef("");
  const wantedCoupon = useRef("");
  const refusedCoupon = useRef("");

  const loadSummary = async (authToken: string, typedCoupon = wantedCoupon.current, isApplying = false) => {
    const request = ++latestRequest.current;
    const coupon = typedCoupon.trim().toUpperCase();
    wantedCoupon.current = coupon;
    setIsLoading(true);
    setError("");
    setMessage("");
    try {
      const response = await requestStorefrontApi<CheckoutSummary>("/api/checkout/summary", {
        method: "POST",
        body: JSON.stringify({
          couponCode: coupon || undefined,
          city: form.city.trim() || undefined,
          paymentMethod: paymentMethod || undefined
        })
      }, authToken);
      // A slow answer for the previous city must not replace the newer one.
      if (request !== latestRequest.current) return;
      setSummary(response.data ?? emptySummary);
      setHasSummary(Boolean(response.data));
      if (response.data && !hasReportedStart.current) {
        hasReportedStart.current = true;
        trackMoment({ kind: "checkout", lines: trackedLines(response.data.items) });
      }
      if (coupon && (isApplying || coupon !== appliedCoupon.current)) setMessage("Discount code applied.");
      appliedCoupon.current = coupon;
    } catch (summaryError) {
      if (request !== latestRequest.current) return;
      if (isExpiredShopper(summaryError)) {
        forgetShopper();
        setToken("");
        return;
      }
      if (coupon !== appliedCoupon.current) {
        // The code was refused, not the bag: the city and payment still need their total.
        if (summaryError instanceof StorefrontApiError && summaryError.status < 500) refusedCoupon.current = coupon;
        await loadSummary(authToken, appliedCoupon.current);
        if (request + 1 !== latestRequest.current) return;
      }
      setError(summaryError instanceof Error ? summaryError.message : "Unable to calculate checkout summary");
      // Whatever was already shown stays: a rejected coupon or a dropped connection must not make the bag look empty.
    } finally {
      if (request === latestRequest.current) setIsLoading(false);
    }
  };

  const loadCheckoutSettings = async () => {
    try {
      const response = await requestStorefrontApi<{ settings: CheckoutSettings }>("/api/settings");
      const loadedSettings = response.data?.settings ?? null;
      setSettings(loadedSettings);
      const methods = paymentOptions(loadedSettings);
      setForm((current) => {
        if (methods.some((method) => method.value === current.paymentMethod)) return current;
        return { ...current, paymentMethod: methods[0]?.value ?? "" };
      });
    } catch {
      setSettings({ cashOnDeliveryEnabled: true, bankTransferEnabled: false });
      setForm((current) => ({ ...current, paymentMethod: current.paymentMethod || "cash_on_delivery" }));
    }
  };

  useEffect(() => {
    const storedToken = getShopperToken();
    setToken(storedToken);
    if (!storedToken) {
      setIsLoading(false);
      return;
    }
    void loadCheckoutSettings();
    void loadSummary(storedToken);
    if (!getCustomerToken()) return;
    // Signed-in customers should not have to retype who they are.
    void requestStorefrontApi<{ user?: { name?: string; email?: string; phone?: string } }>("/api/auth/me", undefined, storedToken)
      .then((response) => {
        const user = response.data?.user;
        if (!user) return;
        setForm((current) => ({
          ...current,
          customerName: current.customerName || user.name || "",
          customerEmail: current.customerEmail || user.email || "",
          customerPhone: current.customerPhone || user.phone || ""
        }));
      })
      .catch(() => undefined);
  }, []);

  const loadFailed = Boolean(token) && !hasSummary && !isLoading;
  const loadAgain = () => {
    if (!settings) void loadCheckoutSettings();
    void loadSummary(token);
  };
  useEffect(() => {
    if (!loadFailed) return;
    window.addEventListener("online", loadAgain);
    return () => window.removeEventListener("online", loadAgain);
  });

  const feeDependsOnCity = summary.delivery.cities.length > 0;
  // Only the choices that change the total are sent again, and only when they really changed.
  const priceKey = `${feeDependsOnCity || summary.tax.byCity ? city : ""}|${summary.tax.byPayment ? paymentMethod : ""}`;
  const pricedKey = useRef("|");
  useEffect(() => {
    if (!token || priceKey === pricedKey.current) return;
    const timer = window.setTimeout(() => {
      pricedKey.current = priceKey;
      void loadSummary(token);
    }, 500);
    return () => window.clearTimeout(timer);
  }, [priceKey, token]);

  const submitCheckout = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token) return;
    if (!paymentMethod) {
      setError("Please choose an available payment method.");
      return;
    }
    setIsSaving(true);
    setError("");
    setMessage("");
    // A code the shopper already knows is refused stays in its box, but must not stop the order.
    const typedCoupon = couponCode.trim().toUpperCase();
    const coupon = typedCoupon === refusedCoupon.current ? appliedCoupon.current : typedCoupon;
    try {
      const response = await requestStorefrontApi<{ order: CheckoutOrder }>("/api/checkout", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          city,
          paymentMethod,
          couponCode: coupon || undefined,
          // The server refuses the order if this is no longer the total, so nobody pays a price they did not see.
          expectedTotal: summary.totalAmount
        })
      }, token);
      const order = response.data?.order;
      if (order) {
        setStorefrontStorageItem("shoppilot_last_order", JSON.stringify(order));
        // Here and not on the thank-you page, which people open again.
        trackMoment({ kind: "order", lines: trackedLines(order.items), orderId: order._id, total: order.totalAmount, delivery: order.deliveryFee, tax: order.taxTotal ?? 0, coupon: order.couponCode });
      }
      notifyCartUpdated();
      navigate(`/order-success${order?._id ? `?order=${order._id}` : ""}`);
    } catch (checkoutError) {
      if (checkoutError instanceof StorefrontApiError && checkoutError.status === 409) await loadSummary(token, coupon);
      if (isExpiredShopper(checkoutError)) {
        forgetShopper();
        setToken("");
        return;
      }
      setError(checkoutError instanceof Error ? checkoutError.message : "Unable to place order");
    } finally {
      setIsSaving(false);
    }
  };

  if (storeStatus.state === "paused") return <CheckoutPaused message={storeStatus.message} />;

  const isGuest = !getCustomerToken();
  const mustSignIn = isGuest && storeStatus.settings.guestCheckoutEnabled === false;

  const hasItems = summary.items.length > 0;

  if (!token || mustSignIn || (hasSummary && !hasItems && !isLoading)) {
    return (
      <div className="bg-white">
        <div className="mx-auto max-w-md px-4 py-16 text-center sm:py-24">
          {isLoading ? (
            <p className="text-sm font-semibold text-slate-500">Loading checkout...</p>
          ) : !mustSignIn ? (
            <>
              <h1 className="text-2xl font-semibold text-slate-950">Your bag is empty</h1>
              <p className="mt-2 text-sm leading-6 text-slate-500">Add something you love, then come back here to order.</p>
              <Link to="/products" className={`${primaryButton} mt-6 inline-flex`}>Start shopping</Link>
              {isGuest ? <Link to="/account?next=/checkout" className="mt-3 flex min-h-11 items-center justify-center text-sm font-semibold text-slate-600 underline underline-offset-4">Sign in to see a saved bag</Link> : null}
            </>
          ) : (
            <>
              <h1 className="text-2xl font-semibold text-slate-950">Sign in to check out</h1>
              <p className="mt-2 text-sm leading-6 text-slate-500">Your bag is saved. Sign in or create an account and we will bring you straight back here.</p>
              <Link to="/account?next=/checkout" className={`${primaryButton} mt-6 inline-flex`}>Sign in or register</Link>
              <Link to="/cart" className="mt-3 flex min-h-11 items-center justify-center text-sm font-semibold text-slate-600 underline underline-offset-4">Back to bag</Link>
            </>
          )}
        </div>
      </div>
    );
  }

  const { delivery } = summary;
  const itemCount = summary.items.reduce((count, item) => count + item.quantity, 0);

  const totals = (
    <div className="space-y-2 text-sm">
      <SummaryRow label="Subtotal" value={formatMoney(summary.subtotal)} />
      <SummaryRow label="Delivery" value={delivery.cityNeeded ? "Enter your city" : summary.deliveryFee ? formatMoney(summary.deliveryFee) : "Free"} />
      {summary.discount > 0 ? <SummaryRow label={summary.couponCode ? `Discount (${summary.couponCode})` : "Discount"} value={`-${formatMoney(summary.discount)}`} /> : null}
      {summary.tax.lines.filter((line) => !line.included).map((line, index) => <SummaryRow key={index} label={line.label} value={formatMoney(line.amount)} />)}
      <SummaryRow label="Total" value={formatMoney(summary.totalAmount)} strong />
      {summary.tax.lines.filter((line) => line.included).map((line, index) => <p key={index} className="text-right text-sm text-slate-500">Includes {line.label}: {formatMoney(line.amount)}</p>)}
    </div>
  );

  const orderSummary = loadFailed ? (
    <p className="text-sm leading-6 text-slate-600">Your bag is safe, but we could not load it just now.</p>
  ) : !hasItems ? (
    <p className="text-sm font-semibold text-slate-500">Loading summary...</p>
  ) : (
    <>
      <ul className="space-y-4">
        {summary.items.map((item) => (
          <li key={`${item.product}-${item.variantId ?? item.selectedOptions?.map((option) => option.valueId).join("-") ?? "default"}`} className="flex gap-3">
            <div className="aspect-[3/4] w-16 shrink-0 overflow-hidden bg-slate-100">
              <StorePhoto src={item.image} alt="" className="h-full w-full object-cover" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-5 text-slate-950">{item.name}</p>
              {item.selectedOptions?.length ? (
                <p className="mt-1 text-xs capitalize text-slate-500">
                  {item.selectedOptions.map((option) => `${option.optionLabel.replace(/^select\s+/i, "")}: ${option.valueLabel}`).join(" · ")}
                </p>
              ) : null}
              <p className="mt-1 text-xs text-slate-500">Qty {item.quantity}</p>
            </div>
            <p className="whitespace-nowrap text-sm font-semibold text-slate-950">{formatMoney(item.total)}</p>
          </li>
        ))}
      </ul>
      <div className="mt-5 border-t border-slate-200 pt-4">{totals}</div>
    </>
  );

  return (
    <div className="bg-white">
      <details className="group border-b border-slate-200 bg-slate-50 lg:hidden">
        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-4 text-sm sm:px-6 [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-2 font-semibold text-slate-700">
            Order summary{itemCount ? ` (${itemCount})` : ""}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 transition group-open:rotate-180" aria-hidden="true"><path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
          {hasSummary ? <span className="text-base font-bold text-slate-950">{formatMoney(summary.totalAmount)}</span> : null}
        </summary>
        <div className="border-t border-slate-200 px-4 py-4 sm:px-6">{orderSummary}</div>
      </details>

      <div className="mx-auto grid max-w-[1100px] grid-cols-1 items-start gap-10 px-4 py-6 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-14">
        <form onSubmit={submitCheckout} className="space-y-8">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Checkout</h1>

          {loadFailed ? (
            <div role="alert" className="space-y-4 rounded-md border border-red-200 bg-red-50 p-4">
              <p className="text-sm leading-6 text-red-800">{error || "We could not load your bag just now."} Your bag is safe.</p>
              <button type="button" onClick={loadAgain} className={`${primaryButton} inline-flex`}>Try again</button>
            </div>
          ) : null}

          <Section title="Contact">
            {isGuest ? (
              <p className="text-sm text-slate-600">Have an account? <Link to="/account?next=/checkout" className="inline-flex min-h-11 items-center font-semibold text-slate-950 underline underline-offset-4">Sign in</Link></p>
            ) : null}
            <Field label="Email" type="email" autoComplete="email" inputMode="email" value={form.customerEmail} onChange={(value) => setForm({ ...form, customerEmail: value })} required />
            <Field label="Phone" type="tel" autoComplete="tel" inputMode="tel" value={form.customerPhone} onChange={(value) => setForm({ ...form, customerPhone: value })} required />
          </Section>

          <Section title="Delivery">
            <Field label="Full name" autoComplete="name" value={form.customerName} onChange={(value) => setForm({ ...form, customerName: value })} required />
            <Field label="Address" autoComplete="street-address" value={form.shippingAddress} onChange={(value) => setForm({ ...form, shippingAddress: value })} required />
            <Field label="City" autoComplete="address-level2" value={form.city} onChange={(value) => setForm({ ...form, city: value })} suggestions={delivery.cities} required />
            {feeDependsOnCity && city && !delivery.cityNeeded && !delivery.problem && !isLoading ? (
              <p role="status" className="text-sm leading-6 text-slate-600">
                Delivery to {city}: <strong className="font-semibold text-slate-950">{summary.deliveryFee ? formatMoney(summary.deliveryFee) : "Free"}</strong>
                {delivery.estimatedDays ? `, ${delivery.estimatedDays}` : ""}
              </p>
            ) : null}
            {delivery.problem ? <Status tone="red" text={delivery.problem} /> : null}
          </Section>

          <fieldset>
            <legend className="text-base font-semibold text-slate-950">Payment</legend>
            <div className="mt-3 divide-y divide-slate-200 rounded-md border border-slate-300">
              {methods.map((method) => (
                <label key={method.value} className="flex min-h-14 cursor-pointer items-center gap-3 px-4 text-sm font-semibold text-slate-800 has-[:checked]:bg-slate-50">
                  <input type="radio" name="paymentMethod" value={method.value} checked={paymentMethod === method.value} onChange={() => setForm({ ...form, paymentMethod: method.value })} className="h-4 w-4 accent-brand-ink" />
                  {method.label}
                </label>
              ))}
              {!methods.length ? (
                <p className="px-4 py-4 text-sm leading-6 text-red-700">
                  {delivery.cashOnDelivery ? "No payment method is available right now." : `Cash on delivery is not available in ${city}.`}{" "}
                  <Link to="/contact" className="font-semibold underline underline-offset-4">Contact us to order</Link>
                </p>
              ) : null}
            </div>
            {!delivery.cashOnDelivery && methods.length ? <p className="mt-3 text-sm leading-6 text-slate-600">Cash on delivery is not available in {city}.</p> : null}
            {paymentMethod === "bank_transfer" ? <p className="mt-3 text-sm leading-6 text-slate-600">Place your order first. The next page shows our account details, and we prepare your order once your payment arrives.</p> : null}
          </fieldset>

          <div>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
              <Field label="Discount code" autoComplete="off" value={couponCode} onChange={setCouponCode} onEnter={() => void loadSummary(token, couponCode, true)} />
              <button type="button" onClick={() => void loadSummary(token, couponCode, true)} className="min-h-12 rounded-full border border-brand-ink px-6 text-sm font-bold text-brand-ink hover:bg-brand hover:text-on-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">Apply</button>
            </div>
          </div>

          {/* The phone folds the order summary away, so the sum is also shown next to the button. */}
          {hasItems ? <div className="lg:hidden">{totals}</div> : null}
          {message ? <Status tone="green" text={message} /> : null}
          {error && !loadFailed ? <Status tone="red" text={error} /> : null}

          <button disabled={isSaving || isLoading || !hasItems || !paymentMethod || Boolean(delivery.problem)} className={`${primaryButton} w-full disabled:cursor-not-allowed disabled:bg-slate-300`}>
            {isSaving ? "Placing order..." : hasItems && !summary.cityNeeded ? `Place order · ${formatMoney(summary.totalAmount)}` : "Place order"}
          </button>
        </form>

        <aside className="hidden bg-slate-50 p-7 lg:sticky lg:top-24 lg:block">
          <h2 className="mb-5 text-sm font-bold uppercase tracking-[0.12em] text-slate-950">Order summary</h2>
          {orderSummary}
        </aside>
      </div>
    </div>
  );
}

const primaryButton = "min-h-14 items-center justify-center rounded-full bg-brand px-8 text-sm font-bold uppercase tracking-[0.08em] text-on-brand hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/20";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="text-base font-semibold text-slate-950">{title}</legend>
      <div className="mt-3 space-y-4">{children}</div>
    </fieldset>
  );
}

function Field({ label, value, onChange, type = "text", required = false, autoComplete, inputMode, onEnter, suggestions = [] }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean; autoComplete?: string; inputMode?: "email" | "tel" | "text"; onEnter?: () => void; suggestions?: string[] }) {
  const listId = useId();
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm text-slate-600">{label}</span>
      <input required={required} type={type} list={suggestions.length ? listId : undefined} value={value} autoComplete={autoComplete} inputMode={inputMode} onKeyDown={onEnter ? (event) => { if (event.key === "Enter") { event.preventDefault(); onEnter(); } } : undefined} onChange={(event) => onChange(event.target.value)} className="min-h-12 w-full rounded-md border border-slate-300 bg-white px-4 text-base outline-none transition focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10 sm:text-sm" />
      {suggestions.length ? <datalist id={listId}>{suggestions.map((name) => <option key={name} value={name.replace(/(^|\s)\S/g, (letter) => letter.toUpperCase())} />)}</datalist> : null}
    </label>
  );
}

function SummaryRow({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return <div className={`flex justify-between gap-4 ${strong ? "border-t border-slate-200 pt-3 text-base font-bold text-slate-950" : "text-slate-600"}`}><span>{label}</span><span>{value}</span></div>;
}

function Status({ tone, text }: { tone: "green" | "red"; text: string }) {
  return <p role={tone === "red" ? "alert" : "status"} className={`px-4 py-3 text-sm font-semibold ${tone === "green" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>{text}</p>;
}
