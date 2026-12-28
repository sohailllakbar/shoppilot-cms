import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { BankTransferDetails } from "../../components/BankTransferDetails";
import { OrderItems } from "../../components/OrderItems";
import { OrderProgress, type OrderProgressData } from "../../components/OrderProgress";
import { PageBanner } from "../../components/PageBanner";
import { ReturnRequest, type OrderReturns } from "../../components/ReturnRequest";
import { formatMoney, getStorefrontStorageItem, requestStorefrontApi, useStoreCurrency } from "../../lib/storefront";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import { Notice, TextField } from "../../components/TextField";

type TrackedOrder = OrderProgressData & {
  orderNumber: string;
  items: Array<{ name: string; image?: string; quantity: number; selectedOptions?: Array<{ optionLabel: string; valueLabel: string }> }>;
  totalAmount: number;
  /** What was paid in advance. */
  paidSoFar?: number;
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
      <PageBanner title="Track your order" description={order ? undefined : "See where your order is right now."} />
      {order ? (
        <section className="mx-auto max-w-xl px-4 pb-14 pt-4 sm:px-6 sm:pb-20">
          <div className="rounded-box border border-slate-200">
            <div className="flex items-baseline justify-between gap-4 border-b border-slate-200 bg-soft px-4 py-4 sm:px-6">
              <h2 className="heading text-xl">{order.orderNumber}</h2>
              <p className="heading whitespace-nowrap text-lg">{formatMoney(order.totalAmount)}</p>
            </div>
            <div className="space-y-7 px-4 py-6 sm:px-6">
              <OrderProgress order={order} />
              {order.paymentMethod === "bank_transfer" && order.paymentStatus === "unpaid" && order.status !== "cancelled" ? <BankTransferDetails orderNumber={order.orderNumber} amount={order.totalAmount - (order.paidSoFar ?? 0)} /> : null}
              <OrderItems items={order.items} />
              {order.returns ? <ReturnRequest orderNumber={order.orderNumber} phone={phone} items={order.items} returns={order.returns} onSent={(returns) => setOrder({ ...order, returns })} /> : null}
            </div>
          </div>
          <div className="mt-4 flex flex-wrap justify-center gap-x-8">
            <button type="button" onClick={() => setOrder(null)} className="link-quiet underline">Track another order</button>
            <Link to="/contact" className="link-quiet underline">Need help?</Link>
          </div>
        </section>
      ) : (
        <form onSubmit={submit} className="mx-auto max-w-[420px] space-y-3 px-5 pb-16 pt-2 sm:pb-24">
          <TextField label="Order number" autoComplete="off" value={orderNumber} onChange={setOrderNumber} hint="It starts with ORD. It is on your thank-you page and in our emails." missing="Please enter your order number." required />
          <TextField label="Phone number you ordered with" type="tel" autoComplete="tel" value={phone} onChange={setPhone} missing="Please enter the phone number you ordered with." required />
          {error ? <Notice tone="bad">{error}</Notice> : null}
          <button disabled={isLoading} className="btn btn-primary w-full">{isLoading ? "Looking…" : "Find my order"}</button>
        </form>
      )}
    </>
  );
}
