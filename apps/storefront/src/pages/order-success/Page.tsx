import { useDocumentMeta } from "../../lib/useDocumentMeta";
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { BankTransferDetails } from "../../components/BankTransferDetails";
import { formatMoney, useStoreCurrency, getStorefrontStorageItem } from "../../lib/storefront";

type OrderSnapshot = {
  _id: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  totalAmount: number;
  items: Array<{ name: string; quantity: number; total: number; selectedOptions?: Array<{ optionLabel: string; valueLabel: string }> }>;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  couponCode?: string;
  isGuest?: boolean;
  /** Missing on orders saved in the browser before taxes were shown. */
  taxLines?: Array<{ label: string; amount: number; included: boolean }>;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
};

export default function OrderSuccessPage() {
  useDocumentMeta({ title: "Order confirmed", noindex: true });
  useStoreCurrency(); // re-render once the store currency has loaded
  const [order, setOrder] = useState<OrderSnapshot | null>(null);

  useEffect(() => {
    const storedOrder = getStorefrontStorageItem("shoppilot_last_order");
    if (!storedOrder) return;
    try {
      setOrder(JSON.parse(storedOrder) as OrderSnapshot);
    } catch {
      setOrder(null);
    }
  }, []);

  return (
    <div className="bg-white">
      <section className="mx-auto max-w-xl px-4 py-10 text-center sm:px-6 sm:py-16">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-600 text-white">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 13 4 4 10-10" /></svg>
        </div>
        <h1 className="mt-5 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Thank you{order ? `, ${order.customerName}` : ""}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Your order is in. We will contact you if we need to confirm any delivery details.
        </p>

        {order?.paymentMethod === "bank_transfer" ? (
          <div className="mt-8">
            <BankTransferDetails orderNumber={`ORD-${order._id.slice(-6).toUpperCase()}`} amount={order.totalAmount} />
          </div>
        ) : null}

        {order ? (
          <dl className="mt-8 divide-y divide-slate-200 border-y border-slate-200 text-left text-sm">
            <Info label="Order number" value={`ORD-${order._id.slice(-6).toUpperCase()}`} />
            <div className="space-y-2 py-3">
              {order.items.map((item, index) => {
                const options = (item.selectedOptions ?? []).map((option) => `${option.optionLabel.replace(/^select\s+/i, "")}: ${option.valueLabel}`).join(" · ");
                return <Amount key={index} label={`${item.quantity} × ${item.name}`} note={options} value={formatMoney(item.total)} />;
              })}
            </div>
            <div className="space-y-2 py-3">
              <Amount label="Delivery" value={order.deliveryFee ? formatMoney(order.deliveryFee) : "Free"} />
              {order.discount > 0 ? <Amount label={order.couponCode ? `Discount (${order.couponCode})` : "Discount"} value={`-${formatMoney(order.discount)}`} /> : null}
              {order.taxLines?.map((line, index) => <Amount key={index} label={line.included ? `Includes ${line.label}` : line.label} value={formatMoney(line.amount)} />)}
            </div>
            <Info label="Total" value={formatMoney(order.totalAmount)} strong />
            <Info label="Payment" value={paymentLabels[order.paymentMethod] ?? order.paymentMethod} />
            <Info label="Deliver to" value={order.shippingAddress} />
            <Info label="Phone" value={order.customerPhone} />
          </dl>
        ) : null}

        <div className="mt-8 space-y-3">
          <Link to={order?.isGuest ? `/track-order?order=ORD-${order._id.slice(-6).toUpperCase()}` : "/account"} className="flex min-h-12 items-center justify-center rounded-full bg-brand px-6 text-sm font-bold uppercase tracking-[0.08em] text-on-brand hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/20">{order?.isGuest ? "Track your order" : "View your orders"}</Link>
          <Link to="/products" className="flex min-h-11 items-center justify-center text-sm font-semibold text-slate-600 underline underline-offset-4 hover:text-slate-950">Continue shopping</Link>
        </div>
      </section>
    </div>
  );
}

const paymentLabels: Record<string, string> = {
  cash_on_delivery: "Cash on delivery",
  bank_transfer: "Bank transfer",
  card: "Card"
};

function Amount({ label, value, note = "" }: { label: string; value: string; note?: string }) {
  return (
    <div className="flex justify-between gap-6">
      <dt className="min-w-0 break-words text-slate-600">
        {label}
        {note ? <span className="block text-xs capitalize text-slate-500">{note}</span> : null}
      </dt>
      <dd className="shrink-0 text-slate-950">{value}</dd>
    </div>
  );
}

function Info({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between gap-6 py-3 ${strong ? "text-base" : ""}`}>
      <dt className={`shrink-0 ${strong ? "font-semibold text-slate-950" : "text-slate-500"}`}>{label}</dt>
      <dd className="min-w-0 break-words text-right font-semibold text-slate-950">{value}</dd>
    </div>
  );
}
