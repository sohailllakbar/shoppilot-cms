import { cardsOnOrder, type DiscountLine, discountLinesOf, ltr, type OrderCredit, type SaysPaid, t } from "@shoppilot/shared";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LineIcon, type LineIconName } from "../../components/LineIcon";
import { OrderItems } from "../../components/OrderItems";
import { PayNow } from "../../components/PayNow";
import { formatMoney, getStorefrontStorageItem, setStorefrontStorageItem, useStoreCurrency } from "../../lib/storefront";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import { Say } from "../../components/Say";

type OrderSnapshot = {
  _id: string;
  customerName: string;
  customerPhone: string;
  shippingAddress: string;
  deliveryNote?: string;
  totalAmount: number;
  items: Array<{ name: string; image?: string; quantity: number; total: number; selectedOptions?: Array<{ optionLabel: string; valueLabel: string }> }>;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  couponCode?: string;
  discountLines?: DiscountLine[];
  gift?: { isWrapped: boolean; message: string } | null;
  isGuest?: boolean;
  /** Missing on orders saved in the browser before taxes were shown. */
  taxLines?: Array<{ label: string; amount: number; included: boolean }>;
  paymentMethod: string;
  /** What gift cards have paid already. */
  paidSoFar?: number;
  credits?: OrderCredit[];
  /** Kept here too, so the page still knows it after a reload. */
  saysPaid?: SaysPaid;
};

type Step = { icon: LineIconName; title: string; text: string };

export default function OrderSuccessPage() {
  useDocumentMeta({ title: t("Order confirmed"), noindex: true });
  useStoreCurrency(); // re-render once the store currency has loaded
  const [order, setOrder] = useState<OrderSnapshot | null>(null);

  useEffect(() => {
    try {
      setOrder(JSON.parse(getStorefrontStorageItem("shoppilot_last_order") ?? "null") as OrderSnapshot | null);
    } catch {
      setOrder(null);
    }
  }, []);

  const rememberPaid = (saysPaid: SaysPaid) => {
    if (!order) return;
    const next = { ...order, saysPaid };
    setOrder(next);
    setStorefrontStorageItem("shoppilot_last_order", JSON.stringify(next));
  };

  const number = order ? `ORD-${order._id.slice(-6).toUpperCase()}` : "";
  const left = order ? Math.max(0, Math.round((order.totalAmount - (order.paidSoFar ?? 0)) * 100) / 100) : 0;
  const isTransfer = order?.paymentMethod === "bank_transfer" && left > 0;
  const cards = cardsOnOrder(order?.credits);
  const steps: Step[] = order
    ? [
        ...(isTransfer ? [{ icon: "bank", title: t("You send the money"), text: t("Then tell us the number of the transfer, right above this list.") } as const] : []),
        { icon: "check", title: t("We get your order ready"), text: t("If something is not clear, we call {customerPhone}.", { customerPhone: order.customerPhone }) },
        { icon: "truck", title: t("It comes to you"), text: [order.shippingAddress, order.deliveryNote ? t("Note: {note}", { note: order.deliveryNote }) : ""].filter(Boolean).join("\n") },
        ...(order.paymentMethod === "cash_on_delivery" ? [{ icon: "cash", title: t("You pay the courier"), text: t("{amount} in cash, when it arrives.", { amount: formatMoney(left) }) } as const] : [])
      ]
    : [];

  return (
    <div className="mx-auto grid max-w-[1120px] items-start gap-10 px-4 pb-16 pt-10 sm:px-6 sm:pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] lg:gap-16 lg:pb-24">
      <section>
        <LineIcon name="check" className="h-14 w-14 rounded-full bg-emerald-50 p-3 text-emerald-700" />
        <h1 className="heading mt-6 text-[2rem] leading-tight sm:text-[2.75rem]">{order ? t("Thank you, {name}", { name: order.customerName.trim().split(/\s+/)[0]! }) : t("Thank you")}</h1>
        <p className="mt-3 text-base leading-7 text-slate-600">
          {t("Your order is in.")}{order ? <> <Say text="Its number is {number}. Keep it, so you can always see where your order is." parts={{ number: <strong className="whitespace-nowrap font-medium text-slate-950">{number}</strong> }} /></> : null}
        </p>

        {order && isTransfer ? <div className="mt-7"><PayNow orderNumber={number} phone={order.customerPhone} amount={left} saysPaid={order.saysPaid} onSaid={rememberPaid} /></div> : null}

        {steps.length ? (
          <>
            <h2 className="heading mt-10 text-xl">{t("What happens now")}</h2>
            <ol className="mt-5 space-y-6">
              {steps.map(({ icon, title, text }) => (
                <li key={title} className="flex gap-4">
                  <LineIcon name={icon} className="h-6 w-6 shrink-0 text-slate-700" />
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-medium leading-6 text-slate-950">{title}</h3>
                    <p className="whitespace-pre-line break-words text-[15px] leading-6 text-slate-600">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </>
        ) : null}

        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <Link to={order && !order.isGuest ? "/account" : `/track-order${number ? `?order=${number}` : ""}`} className="btn btn-primary">{order && !order.isGuest ? t("See your orders") : t("Track your order")}</Link>
          <Link to="/products" className="btn btn-outline">{t("Keep shopping")}</Link>
        </div>
      </section>

      {order ? (
        <aside aria-label={t("Your order")} className="rounded-box bg-soft p-5 sm:p-7">
          <h2 className="heading mb-6 text-xl">{t("Your order")}</h2>
          <OrderItems items={order.items} />
          {order.gift ? (
            <div className="mt-6 border-t border-slate-300 pt-5 text-sm leading-6 text-slate-950">
              <p>{order.gift.isWrapped ? t("It is a gift, and we wrap it.") : t("It is a gift.")}</p>
              {order.gift.message ? <p className="mt-1 whitespace-pre-line break-words text-slate-600"><span className="sr-only">{t("On the card:")} </span>“{order.gift.message}”</p> : null}
            </div>
          ) : null}
          <dl className="mt-6 space-y-2.5 border-t border-slate-300 pt-5 text-sm">
            <Amount label={t("Subtotal")} value={formatMoney(order.subtotal)} />
            {discountLinesOf(order).map(({ label, amount }) => <Amount key={label} label={label} value={ltr(`-${formatMoney(amount)}`)} />)}
            <Amount label={t("Delivery")} value={order.deliveryFee ? formatMoney(order.deliveryFee) : t("Free")} />
            {order.taxLines?.map((line, index) => <Amount key={index} label={line.included ? t("Includes {label}", { label: line.label }) : line.label} value={formatMoney(line.amount)} />)}
            <Amount label={t("Payment")} value={t(paymentLabels[order.paymentMethod] ?? order.paymentMethod)} />
            {cards.length ? <Amount label={t("Total")} value={formatMoney(order.totalAmount)} /> : null}
            {cards.map(({ card, end, amount }) => <Amount key={card} label={t("Gift card …{end}", { end })} value={ltr(`-${formatMoney(amount)}`)} />)}
            <div className="flex items-baseline justify-between gap-4 pt-2">
              <dt className="heading text-lg">{cards.length ? t("Left to pay") : t("Total")}</dt>
              <dd className="heading text-xl">{formatMoney(left)}</dd>
            </div>
          </dl>
        </aside>
      ) : null}
    </div>
  );
}

const paymentLabels: Record<string, string> = { cash_on_delivery: "Cash on delivery", bank_transfer: "Bank transfer", card: "Card", cash: "Cash", store_credit: "Gift card" };

function Amount({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-6 text-slate-950">
      <dt className="min-w-0 break-words">{label}</dt>
      <dd className="shrink-0">{value}</dd>
    </div>
  );
}
