"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { notifyCartUpdated } from "../components/CartActionLink";
import { StorefrontShell } from "../components/StorefrontHeader";
import { getCustomerToken, requestStorefrontApi, formatMoney } from "../lib/storefront";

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
      if (order) window.localStorage.setItem("shoppilot_last_order", JSON.stringify(order));
      notifyCartUpdated();
      window.location.href = `/order-success${order?._id ? `?order=${order._id}` : ""}`;
    } catch (checkoutError) {
      setError(checkoutError instanceof Error ? checkoutError.message : "Unable to place order");
    } finally {
      setIsSaving(false);
    }
  };

  if (!token) {
    return (
      <StorefrontShell label="Checkout">
        <section className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="rounded-xl border border-slate-200 bg-white p-5 text-center shadow-sm sm:p-8">
            <p className="text-sm font-semibold uppercase text-slate-500">Checkout</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-950">Sign in to checkout</h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-500">Create or sign in to a customer account before placing an order. Your cart will continue automatically after sign in.</p>
            <div className="mt-6 grid gap-3 sm:flex sm:justify-center">
              <Link href="/account" className="rounded-lg bg-slate-950 px-4 py-3 text-sm font-bold text-white hover:bg-slate-800">Sign in or register</Link>
              <Link href="/cart" className="rounded-lg border border-slate-300 px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50">Back to cart</Link>
            </div>
          </div>
        </section>
      </StorefrontShell>
    );
  }

  return (
    <StorefrontShell label="Checkout">
      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:px-8">
        <form onSubmit={submitCheckout} className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <p className="text-xs font-black uppercase tracking-[0.22em] text-slate-400">Secure checkout</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-slate-950">Delivery details</h1>
            <p className="mt-3 text-sm leading-6 text-slate-500">Add accurate contact and delivery details. Delivery is calculated from store settings before your order is placed.</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Name" value={form.customerName} onChange={(value) => setForm({ ...form, customerName: value })} required />
              <Field label="Email" type="email" value={form.customerEmail} onChange={(value) => setForm({ ...form, customerEmail: value })} required />
              <Field label="Phone" value={form.customerPhone} onChange={(value) => setForm({ ...form, customerPhone: value })} required />
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">Payment method</span>
                <select value={form.paymentMethod} onChange={(event) => setForm({ ...form, paymentMethod: event.target.value })} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950">
                  {enabledPaymentMethods(settings).map((method) => <option key={method.value} value={method.value}>{method.label}</option>)}
                </select>
                {!enabledPaymentMethods(settings).length ? <span className="mt-1 block text-xs font-semibold text-red-600">No payment method is currently enabled.</span> : null}
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-2 block text-sm font-semibold text-slate-700">Shipping address</span>
                <textarea required value={form.shippingAddress} onChange={(event) => setForm({ ...form, shippingAddress: event.target.value })} rows={4} className="w-full rounded-lg border border-slate-300 px-3 py-3 text-sm outline-none focus:border-slate-950" />
              </label>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-lg font-semibold text-slate-950">Offers</h2>
            <p className="mt-1 text-sm leading-6 text-slate-500">Apply a coupon if one is available. Delivery is calculated automatically.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
              <Field label="Coupon code" value={couponCode} onChange={setCouponCode} />
              <button type="button" onClick={() => void loadSummary(token)} className="mt-7 h-11 rounded-lg border border-slate-300 px-4 text-sm font-bold text-slate-700 hover:bg-slate-50">Update</button>
            </div>
          </div>

          {message ? <Status tone="green" text={message} /> : null}
          {error ? <Status tone="red" text={error} /> : null}

          <button disabled={isSaving || isLoading || !summary.items.length || !form.paymentMethod} className="h-12 w-full rounded-full bg-slate-950 px-4 text-sm font-black uppercase tracking-[0.12em] text-white transition hover:bg-slate-800 disabled:bg-slate-300">
            {isSaving ? "Placing order..." : "Place order"}
          </button>
        </form>

        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-20">
          <h2 className="text-lg font-semibold text-slate-950">Order summary</h2>
          {isLoading ? <p className="mt-4 text-sm font-semibold text-slate-500">Loading summary...</p> : summary.items.length ? (
            <>
              <div className="mt-4 space-y-3">
                {summary.items.map((item) => (
                  <div key={`${item.product}-${item.variantId ?? item.selectedOptions?.map((option) => option.valueId).join("-") ?? "default"}`} className="flex gap-3 border-b border-slate-100 pb-3">
                    <div className="relative h-14 w-14 overflow-hidden rounded-lg bg-slate-100">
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
            <div className="mt-4 rounded-lg border border-dashed border-slate-300 p-5 text-center text-sm text-slate-500">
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
      <input required={required} type={type} value={value} onChange={(event) => onChange(event.target.value)} className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950" />
    </label>
  );
}

function SummaryRow({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return <div className={`flex justify-between gap-4 ${strong ? "border-t border-slate-200 pt-3 text-base font-bold text-slate-950" : "text-slate-600"}`}><span>{label}</span><span>{value}</span></div>;
}

function Status({ tone, text }: { tone: "green" | "red"; text: string }) {
  return <div className={`rounded-lg border px-4 py-3 text-sm font-semibold ${tone === "green" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-red-200 bg-red-50 text-red-700"}`}>{text}</div>;
}
