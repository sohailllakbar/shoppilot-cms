import { type DiscountLine, discountLinesOf, ltr, t } from "@shoppilot/shared";
import { Link } from "react-router-dom";
import { useState } from "react";
import { LineIcon } from "../../components/LineIcon";
import { Notice, TextField } from "../../components/TextField";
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

export function SummaryTotals({ summary, isWorking }: { summary: CheckoutSummary; isWorking: boolean }) {
  const { delivery, tax } = summary;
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
      <div className="flex items-baseline justify-between gap-4 pt-2 text-slate-950">
        <dt className="heading text-lg">{t("Total")}</dt>
        <dd className="heading text-xl">{formatMoney(summary.totalAmount)}</dd>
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

type DiscountCodeProps = {
  value: string;
  onChange: (value: string) => void;
  /** The code that is in the total now. */
  applied: string | null;
  /** Why the last code was refused. */
  problem: string;
  onApply: () => void;
  onRemove: () => void;
};

/** Closed at first: an empty box for a code sends people away to look for one. */
export function DiscountCode({ value, onChange, applied, problem, onApply, onRemove }: DiscountCodeProps) {
  const [isOpen, setIsOpen] = useState(false);
  if (applied) {
    return (
      <Notice tone="good">
        <Say text="{code} is applied." parts={{ code: <span className="font-medium">{applied}</span> }} />{" "}
        <button type="button" onClick={onRemove} className="underline underline-offset-4">{t("Remove")}</button>
      </Notice>
    );
  }
  if (!isOpen && !value) return <button type="button" onClick={() => setIsOpen(true)} className="link-quiet underline">{t("Add a discount code")}</button>;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
      <TextField label={t("Discount code")} autoComplete="off" value={value} onChange={onChange} onEnter={onApply} problem={problem} />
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
