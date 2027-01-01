import { type DiscountLine, discountLinesOf, ltr, t } from "@shoppilot/shared";
import { Link } from "react-router-dom";
import { useState } from "react";
import { LineIcon } from "../../components/LineIcon";
import { Notice, TextField } from "../../components/TextField";
import type { AddressForm } from "../../lib/address";
import { formatMoney } from "../../lib/storefront";
import { Say } from "../../components/Say";

export type CheckoutItem = {
  product: string;
  name: string;
  image: string;
  price: number;
  quantity: number;
  total: number;
  variantId?: string;
  variantTitle?: string;
  sku?: string;
  selectedOptions?: Array<{ optionId: string; optionLabel: string; valueId: string; valueLabel: string }>;
};

export type CheckoutSummary = {
  items: CheckoutItem[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  couponCode: string | null;
  /** Why it is cheaper: a set, a code. Together they are the discount. */
  discountLines?: DiscountLine[];
  /** An offer for first orders. "ask" until the email and the phone are known. */
  firstOrder?: { name: string; state: "ask" | "yes" | "no" } | null;
  totalAmount: number;
  /** Gift cards: what each one pays here, and what is on it. */
  credits?: Array<{ code: string; end: string; amount: number; left: number }>;
  /** What the gift cards leave to pay. */
  toPay?: number;
  /** The delivery fee or the tax depends on the city, and it is not known yet. */
  cityNeeded: boolean;
  tax: {
    /** "included" lines are already inside the prices, so they do not change the total. */
    lines: Array<{ label: string; amount: number; included: boolean }>;
    byCity: boolean;
    byPayment: boolean;
    byRegion?: boolean;
    /** Taxes that come on top as soon as the state is known. */
    waiting?: string[];
  };
  delivery: {
    /** The store charges by city and does not know this one yet. */
    cityNeeded: boolean;
    cashOnDelivery: boolean;
    estimatedDays: string;
    /** Why this order cannot be delivered there, such as a smallest order amount. */
    problem: string;
    /** Where this price is for, and whether that is another country than the shop's. */
    country?: string;
    isAbroad?: boolean;
    /** All that the shop sends to, its own first. */
    countries?: string[];
    /** Cities with their own fee. Empty when every city pays the same. */
    cities: string[];
    /** The fields an address has in that country. Missing until the API has answered. */
    address?: AddressForm;
  };
};

export const leftToPay = ({ toPay, totalAmount }: CheckoutSummary) => toPay ?? totalAmount;

export function SummaryTotals({ summary, isWorking }: { summary: CheckoutSummary; isWorking: boolean }) {
  const { delivery, tax } = summary;
  const cards = (summary.credits ?? []).filter(({ amount }) => amount > 0);
  return (
    <dl className={`space-y-2.5 text-sm transition-opacity ${isWorking ? "opacity-60" : ""}`}>
      {summary.firstOrder && summary.firstOrder.state !== "yes" ? (
        <div className="flex gap-2 pb-1 leading-5 text-slate-600">
          <dt className="sr-only">{t("Offer")}</dt>
          <dd>{summary.firstOrder.state === "ask" ? t("{name}: write your email and phone, and it comes off here.", { name: summary.firstOrder.name }) : t("{name} is only for a first order.", { name: summary.firstOrder.name })}</dd>
        </div>
      ) : null}
      <Row label={t("Subtotal")} value={formatMoney(summary.subtotal)} />
      {discountLinesOf(summary).map(({ label, amount }) => <Row key={label} label={label} value={ltr(`-${formatMoney(amount)}`)} />)}
      <Row label={t("Delivery")} value={delivery.cityNeeded ? t("Enter your city") : summary.deliveryFee ? formatMoney(summary.deliveryFee) : t("Free")} isQuiet={delivery.cityNeeded} />
      {tax.lines.filter((line) => !line.included).map((line, index) => <Row key={index} label={line.label} value={formatMoney(line.amount)} />)}
      {tax.waiting?.map((label) => <Row key={label} label={label} value={t("Depends on your address")} isQuiet />)}
      {cards.length ? <Row label={t("Total")} value={formatMoney(summary.totalAmount)} /> : null}
      {cards.map(({ code, end, amount }) => <Row key={code} label={t("Gift card …{end}", { end })} value={ltr(`-${formatMoney(amount)}`)} />)}
      <div className="flex items-baseline justify-between gap-4 pt-2 text-slate-950">
        <dt className="heading text-lg">{cards.length ? t("Left to pay") : t("Total")}</dt>
        <dd className="heading text-xl">{formatMoney(leftToPay(summary))}</dd>
      </div>
      {tax.lines.filter((line) => line.included).map((line, index) => <Row key={index} label={t("Includes {label}", { label: line.label })} value={formatMoney(line.amount)} isQuiet />)}
    </dl>
  );
}

function Row({ label, value, isQuiet = false }: { label: string; value: string; isQuiet?: boolean }) {
  return (
    <div className="flex justify-between gap-4 text-slate-950">
      <dt className={isQuiet ? "text-slate-600" : ""}>{label}</dt>
      <dd className={`text-end ${isQuiet ? "text-slate-600" : ""}`}>{value}</dd>
    </div>
  );
}

type CodesProps = {
  value: string;
  onChange: (value: string) => void;
  /** With the codes that are in the total now. */
  summary: CheckoutSummary;
  /** The shop has given out gift cards. */
  hasGiftCards: boolean;
  /** Why the last code was refused. */
  problem: string;
  onApply: () => void;
  onRemoveCoupon: () => void;
  onRemoveCard: (code: string) => void;
};

/** Discount codes and gift cards in one box. Closed at first: an empty box for a code sends people away to look for one. */
export function Codes({ summary, ...box }: CodesProps) {
  const cards = summary.credits ?? [];
  const remove = (onClick: () => void) => <button type="button" onClick={onClick} className="underline underline-offset-4">{t("Remove")}</button>;
  // A shop without gift cards takes one code, and with nothing left to pay a further card is no use.
  const takesMore = !summary.couponCode || (box.hasGiftCards && leftToPay(summary) > 0);
  return (
    <div className="space-y-2">
      {summary.couponCode ? <Notice tone="good"><Say text="{code} is applied." parts={{ code: <span className="font-medium">{summary.couponCode}</span> }} /> {remove(box.onRemoveCoupon)}</Notice> : null}
      {cards.map(({ code, end, amount, left }) => (
        <Notice key={code} tone="good">
          {amount > 0 ? t("Your gift card …{end} pays {amount}.", { end, amount: formatMoney(amount) }) : t("Your gift card …{end} is not needed here.", { end })}{" "}
          {amount > 0 && left > amount ? `${t("{amount} stay on it.", { amount: formatMoney(Math.round((left - amount) * 100) / 100) })} ` : ""}
          {remove(() => box.onRemoveCard(code))}
        </Notice>
      ))}
      {/* Closes again once a code is in. */}
      {takesMore ? <CodeBox key={`${summary.couponCode} ${cards.length}`} {...box} takesCoupon={!summary.couponCode} isFurther={cards.length > 0} /> : null}
    </div>
  );
}

function CodeBox({ value, onChange, hasGiftCards, problem, onApply, takesCoupon, isFurther }: Pick<CodesProps, "value" | "onChange" | "hasGiftCards" | "problem" | "onApply"> & { takesCoupon: boolean; isFurther: boolean }) {
  const [isOpen, setIsOpen] = useState(false);
  if (!isOpen && !value && !problem) {
    const label = !hasGiftCards ? t("Add a discount code") : isFurther ? t("Add another code") : takesCoupon ? t("Add a discount code or gift card") : t("Add a gift card");
    return <button type="button" onClick={() => setIsOpen(true)} className="link-quiet underline">{label}</button>;
  }
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
      <TextField label={!hasGiftCards ? t("Discount code") : takesCoupon ? t("Discount code or gift card") : t("Gift card")} autoComplete="off" value={value} onChange={onChange} onEnter={onApply} problem={problem} />
      <button type="button" disabled={!value.trim()} onClick={onApply} className="btn btn-outline min-h-[3.625rem]">{t("Apply")}</button>
    </div>
  );
}

export function EditBagLink() {
  return (
    <Link to="/cart" className="link-quiet underline">
      <LineIcon name="bag" className="h-5 w-5" /> {t("Change the bag")}
    </Link>
  );
}
