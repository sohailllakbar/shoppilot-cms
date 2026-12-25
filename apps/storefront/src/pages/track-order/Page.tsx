import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AuthField } from "../../components/AuthField";
import { BankTransferDetails } from "../../components/BankTransferDetails";
import { OrderProgress, type OrderProgressData } from "../../components/OrderProgress";
import { PageBanner } from "../../components/PageBanner";
import { ReturnRequest, type OrderReturns } from "../../components/ReturnRequest";
import { formatMoney, getStorefrontStorageItem, requestStorefrontApi, useStoreCurrency } from "../../lib/storefront";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import { StorePhoto } from "../../components/StorePhoto";

type TrackedOrder = OrderProgressData & {
  orderNumber: string;
  items: Array<{ name: string; image?: string; quantity: number; selectedOptions?: Array<{ optionLabel: string; valueLabel: string }> }>;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: string;
  returns?: OrderReturns;
};

/** The phone typed at checkout, when this browser placed the order. Saves typing it again. */
const rememberedPhone = (orderNumber: string) => {
  try {
    const last = JSON.parse(getStorefrontStorageItem("shoppilot_last_order") ?? "null") as { _id?: string; customerPhone?: string } | null;
    return last?._id && orderNumber.toUpperCase() === `ORD-${last._id.slice(-6).toUpperCase()}` ? last.customerPhone ?? "" : "";
  } catch {
    return "";
  }
};

export default function TrackOrderPage() {
  useDocumentMeta({ title: "Track your order", noindex: true });
  useStoreCurrency(); // re-render once the store currency has loaded
  const [searchParams] = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(searchParams.get("order") ?? "");
  const [phone, setPhone] = useState(() => rememberedPhone(orderNumber));
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await requestStorefrontApi<{ order: TrackedOrder }>("/api/orders/track", { method: "POST", body: JSON.stringify({ orderNumber, phone }) });
      setOrder(response.data?.order ?? null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to find this order");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (orderNumber && phone) void load();
  }, []);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void load();
  };

  return (
    <>
      <PageBanner title="Track your order" />
      <div className="bg-white">
        {order ? (
          <section className="mx-auto max-w-xl px-4 py-8 sm:py-12">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-xl font-semibold text-slate-950">{order.orderNumber}</h2>
              <p className="whitespace-nowrap text-base font-bold text-slate-950">{formatMoney(order.totalAmount)}</p>
            </div>
            <div className="mt-6"><OrderProgress order={order} /></div>

            {order.paymentMethod === "bank_transfer" && order.paymentStatus === "unpaid" && order.status !== "cancelled" ? (
              <div className="mt-6"><BankTransferDetails orderNumber={order.orderNumber} amount={order.totalAmount} /></div>
            ) : null}

            <ul className="mt-8 divide-y divide-slate-200 border-y border-slate-200">
              {order.items.map((item, index) => (
                <li key={index} className="flex gap-3 py-4">
                  <div className="aspect-[3/4] w-14 shrink-0 overflow-hidden bg-slate-100">
                    <StorePhoto src={item.image} alt="" loading="lazy" className="h-full w-full object-cover" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-950">{item.name}</p>
                    <p className="mt-1 text-xs capitalize text-slate-500">
                      {[`Qty ${item.quantity}`, ...(item.selectedOptions ?? []).map((option) => `${option.optionLabel.replace(/^(select|choose)\s+/i, "")}: ${option.valueLabel}`)].join(" · ")}
                    </p>
                  </div>
                </li>
              ))}
            </ul>

            {order.returns ? (
              <div className="mt-6"><ReturnRequest orderNumber={order.orderNumber} phone={phone} items={order.items} returns={order.returns} onSent={(returns) => setOrder({ ...order, returns })} /></div>
            ) : null}

            <div className="mt-6 flex flex-wrap justify-center gap-x-8 text-sm font-semibold text-slate-600">
              <button type="button" onClick={() => setOrder(null)} className="min-h-11 underline underline-offset-4 hover:text-slate-950">Track another order</button>
              <Link to="/contact" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-slate-950">Need help?</Link>
            </div>
          </section>
        ) : (
          <section className="mx-auto max-w-md px-4 py-8 sm:py-12">
            <form onSubmit={submit} className="space-y-4">
              <p className="text-sm leading-6 text-slate-500">Your order number starts with ORD. You can find it in your confirmation email.</p>
              <AuthField label="Order number" autoComplete="off" value={orderNumber} onChange={setOrderNumber} required />
              <AuthField label="Phone number you ordered with" type="tel" autoComplete="tel" value={phone} onChange={setPhone} required />
              {error ? <p role="alert" className="bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p> : null}
              <button disabled={isLoading} className="min-h-12 w-full rounded-full bg-brand px-5 text-sm font-bold uppercase tracking-[0.08em] text-on-brand hover:bg-brand-hover disabled:bg-slate-300">
                {isLoading ? "Looking..." : "Track order"}
              </button>
            </form>
          </section>
        )}
      </div>
    </>
  );
}
