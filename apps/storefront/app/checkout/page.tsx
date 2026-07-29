"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { notifyCartUpdated } from "../components/CartActionLink";
import { StorefrontShell } from "../components/StorefrontHeader";
import { getCustomerToken, requestStorefrontApi, formatMoney, setStorefrontStorageItem } from "../lib/storefront";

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
};

type CheckoutOrder = {
  _id: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
};

type CheckoutSettings = {
  cashOnDeliveryEnabled?: boolean;
  onlinePaymentEnabled?: boolean;
  bankTransferEnabled?: boolean;
};

const emptySummary: CheckoutSummary = {
  items: [],
  subtotal: 0,
  deliveryFee: 0,
  discount: 0,
  couponCode: null,
  totalAmount: 0
};

const paymentMethods = [
  { value: "cash_on_delivery", label: "Cash on delivery" },
  { value: "bank_transfer", label: "Bank transfer" },
  { value: "card", label: "Card" }
];

const enabledPaymentMethods = (settings: CheckoutSettings | null) =>
  paymentMethods.filter((method) => {
    if (method.value === "cash_on_delivery") return settings?.cashOnDeliveryEnabled !== false;
    if (method.value === "bank_transfer") return settings?.bankTransferEnabled === true;
    return settings?.onlinePaymentEnabled === true;
  });

export default function CheckoutPage() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [summary, setSummary] = useState<CheckoutSummary>(emptySummary);
  const [settings, setSettings] = useState<CheckoutSettings | null>(null);
  const [couponCode, setCouponCode] = useState("");
  const [form, setForm] = useState({
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    shippingAddress: "",
    paymentMethod: "cash_on_delivery"
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadSummary = async (authToken: string, nextCoupon = couponCode) => {
    setIsLoading(true);
    setError("");
    try {
      const response = await requestStorefrontApi<CheckoutSummary>("/api/checkout/summary", {
        method: "POST",
        body: JSON.stringify({
          couponCode: nextCoupon.trim() || undefined
        })
      }, authToken);
      setSummary(response.data ?? emptySummary);
      setMessage(nextCoupon ? "Checkout summary updated." : "");
    } catch (summaryError) {
      setError(summaryError instanceof Error ? summaryError.message : "Unable to calculate checkout summary");
      setSummary(emptySummary);
    } finally {
      setIsLoading(false);
    }
  };

  const loadCheckoutSettings = async () => {
    try {
      const response = await requestStorefrontApi<{ settings: CheckoutSettings }>("/api/settings");
      const loadedSettings = response.data?.settings ?? null;
      setSettings(loadedSettings);
      const methods = enabledPaymentMethods(loadedSettings);
      setForm((current) => {
        if (methods.some((method) => method.value === current.paymentMethod)) return current;
        return { ...current, paymentMethod: methods[0]?.value ?? "" };
      });
    } catch {
      setSettings({ cashOnDeliveryEnabled: true, onlinePaymentEnabled: false, bankTransferEnabled: false });
      setForm((current) => ({ ...current, paymentMethod: current.paymentMethod || "cash_on_delivery" }));
    }
  };

  useEffect(() => {
    const storedToken = getCustomerToken();
    setToken(storedToken);
    if (!storedToken) {
      setIsLoading(false);
      return;
    }
    void loadCheckoutSettings();
    void loadSummary(storedToken);
  }, []);

  const submitCheckout = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token) return;
    if (!form.paymentMethod) {
      setError("Please choose an available payment method.");
      return;
    }
    setIsSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await requestStorefrontApi<{ order: CheckoutOrder }>("/api/checkout", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          couponCode: couponCode.trim() || undefined
        })
      }, token);
      const order = response.data?.order;
      if (order) setStorefrontStorageItem("shoppilot_last_order", JSON.stringify(order));
      notifyCartUpdated();
      router.push(`/order-success${order?._id ? `?order=${order._id}` : ""}`);
    } catch (checkoutError) {
      setError(checkoutError instanceof Error ? checkoutError.message : "Unable to place order");
    } finally {
      setIsSaving(false);
    }
  };

  if (!token) {
    return (
      <StorefrontShell label="Checkout">
        <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="rounded-3xl border border-[#e8dfd2] bg-white p-6 text-center shadow-[0_20px_60px_rgba(69,48,27,0.08)] sm:p-10">
            <p className="text-sm font-semibold uppercase text-slate-500">Checkout</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-950">Sign in to checkout</h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-500">Create or sign in to a customer account before placing an order. Your cart will continue automatically after sign in.</p>
            <div className="mt-6 grid gap-3 sm:flex sm:justify-center">
              <Link href="/account" className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-slate-950 px-5 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">Sign in or register</Link>
              <Link href="/cart" className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-slate-300 px-5 py-3 text-sm font-bold text-slate-700 transition hover:border-slate-950 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">Back to cart</Link>
            </div>
          </div>
        </section>
      </StorefrontShell>
    );
  }

  return (
    <StorefrontShell label="Checkout">
      <section className="mx-auto grid max-w-[1400px] gap-6 px-4 py-6 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-8 lg:px-8 lg:py-12">
        <form onSubmit={submitCheckout} className="space-y-5">
          <div className="rounded-3xl border border-[#e8dfd2] bg-white p-5 shadow-[0_18px_50px_rgba(69,48,27,0.07)] sm:p-6 lg:p-7">
            <p className="text-xs font-black uppercase tracking-[0.22em] text-slate-400">Secure checkout</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-slate-950 sm:text-4xl">Delivery details</h1>
            <p className="mt-3 text-sm leading-6 text-slate-500">Add accurate contact and delivery details. Delivery is calculated from store settings before your order is placed.</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Name" value={form.customerName} onChange={(value) => setForm({ ...form, customerName: value })} required />
              <Field label="Email" type="email" value={form.customerEmail} onChange={(value) => setForm({ ...form, customerEmail: value })} required />
              <Field label="Phone" value={form.customerPhone} onChange={(value) => setForm({ ...form, customerPhone: value })} required />
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">Payment method</span>
                <select value={form.paymentMethod} onChange={(event) => setForm({ ...form, paymentMethod: event.target.value })} className="min-h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 text-sm outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10">
                  {enabledPaymentMethods(settings).map((method) => <option key={method.value} value={method.value}>{method.label}</option>)}
                </select>
                {!enabledPaymentMethods(settings).length ? <span className="mt-1 block text-xs font-semibold text-red-600">No payment method is currently enabled.</span> : null}
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-2 block text-sm font-semibold text-slate-700">Shipping address</span>
                <textarea required value={form.shippingAddress} onChange={(event) => setForm({ ...form, shippingAddress: event.target.value })} rows={4} className="min-h-32 w-full resize-y rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm leading-6 outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10" />
              </label>
            </div>
          </div>

          <div className="rounded-3xl border border-[#e8dfd2] bg-white p-5 shadow-[0_18px_50px_rgba(69,48,27,0.07)] sm:p-6 lg:p-7">
            <h2 className="text-lg font-semibold text-slate-950">Offers</h2>
            <p className="mt-1 text-sm leading-6 text-slate-500">Apply a coupon if one is available. Delivery is calculated automatically.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
              <Field label="Coupon code" value={couponCode} onChange={setCouponCode} />
              <button type="button" onClick={() => void loadSummary(token)} className="mt-7 min-h-12 rounded-2xl border border-slate-300 px-5 text-sm font-bold text-slate-700 transition hover:border-slate-950 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">Update</button>
            </div>
          </div>

          {message ? <Status tone="green" text={message} /> : null}
          {error ? <Status tone="red" text={error} /> : null}

          <button disabled={isSaving || isLoading || !summary.items.length || !form.paymentMethod} className="min-h-14 w-full rounded-2xl bg-slate-950 px-5 text-sm font-black uppercase tracking-[0.12em] text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 disabled:translate-y-0 disabled:bg-slate-300 disabled:shadow-none">
            {isSaving ? "Placing order..." : "Place order"}
          </button>
        </form>

        <aside className="h-fit rounded-3xl border border-[#e8dfd2] bg-white p-6 shadow-[0_20px_60px_rgba(69,48,27,0.09)] lg:sticky lg:top-24">
          <h2 className="text-lg font-semibold text-slate-950">Order summary</h2>
          {isLoading ? <p className="mt-4 text-sm font-semibold text-slate-500">Loading summary...</p> : summary.items.length ? (
            <>
              <div className="mt-4 space-y-3">
                {summary.items.map((item) => (
                  <div key={`${item.product}-${item.variantId ?? item.selectedOptions?.map((option) => option.valueId).join("-") ?? "default"}`} className="flex gap-3 rounded-2xl border border-[#eee5d8] bg-[#fbfaf8] p-3">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-[#e8dfd2] bg-slate-100">
                      {item.image ? <Image src={item.image} alt={item.name} fill sizes="56px" unoptimized className="object-cover" /> : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 text-sm font-semibold text-slate-950">{item.name}</p>
                      <p className="mt-1 text-xs text-slate-500">Qty {item.quantity}</p>
                      {item.sku ? <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">SKU: {item.sku}</p> : null}
                      {item.selectedOptions?.length ? (
                        <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                          {item.selectedOptions.map((option) => `${option.optionLabel}: ${option.valueLabel}`).join(" / ")}
                        </p>
                      ) : null}
                    </div>
                    <p className="text-sm font-bold text-slate-950">{formatMoney(item.total)}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 space-y-2 text-sm">
                <SummaryRow label="Subtotal" value={formatMoney(summary.subtotal)} />
                <SummaryRow label="Delivery" value={formatMoney(summary.deliveryFee)} />
                <SummaryRow label="Discount" value={`-${formatMoney(summary.discount)}`} />
                <SummaryRow label="Total" value={formatMoney(summary.totalAmount)} strong />
              </div>
            </>
          ) : (
            <div className="mt-4 rounded-2xl border border-dashed border-[#d8cbb9] bg-[#fbfaf8] p-6 text-center text-sm text-slate-500">
              Cart is empty. <Link href="/products" className="font-bold text-slate-950">Shop products</Link>
            </div>
          )}
        </aside>
      </section>
    </StorefrontShell>
  );
}

function Field({ label, value, onChange, type = "text", required = false }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
      <input required={required} type={type} value={value} onChange={(event) => onChange(event.target.value)} className="min-h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 text-sm outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10" />
    </label>
  );
}

function SummaryRow({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return <div className={`flex justify-between gap-4 ${strong ? "border-t border-slate-200 pt-3 text-base font-bold text-slate-950" : "text-slate-600"}`}><span>{label}</span><span>{value}</span></div>;
}

function Status({ tone, text }: { tone: "green" | "red"; text: string }) {
  return <div className={`rounded-2xl border px-4 py-3 text-sm font-semibold shadow-sm ${tone === "green" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-200 bg-red-50 text-red-700"}`}>{text}</div>;
}
