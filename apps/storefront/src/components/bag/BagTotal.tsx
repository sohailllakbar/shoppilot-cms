import { ltr, t } from "@shoppilot/shared";
import { formatMoney } from "../../lib/storefront";
import type { Bag } from "./useBag";

/** What the bag costs before delivery. With an offer, also what it takes off. */
export function BagTotal({ bag }: { bag: Bag }) {
  if (!bag.offers.length) {
    return (
      <div className="flex items-baseline justify-between gap-4">
        <span className="heading text-lg">{t("Subtotal")}</span>
        <span className="heading text-lg">{formatMoney(bag.subtotal)}</span>
      </div>
    );
  }
  return (
    <dl className="space-y-1.5 text-sm leading-6 text-slate-950">
      <div className="flex justify-between gap-4"><dt>{t("Subtotal")}</dt><dd>{formatMoney(bag.subtotal)}</dd></div>
      {bag.offers.map((offer) => (
        <div key={offer.offer} className="flex justify-between gap-4 text-red-700"><dt className="min-w-0 break-words">{offer.label}</dt><dd className="shrink-0">{ltr(`-${formatMoney(offer.amount)}`)}</dd></div>
      ))}
      <div className="flex items-baseline justify-between gap-4 pt-1"><dt className="heading text-lg">{t("Before delivery")}</dt><dd className="heading text-lg">{formatMoney(bag.total)}</dd></div>
    </dl>
  );
}
