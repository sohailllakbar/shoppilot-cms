import { t } from "@shoppilot/shared";
import { formatMoney } from "../../lib/storefront";
import { LineIcon } from "../LineIcon";
import type { Bag, BagHint } from "./useBag";

const textOf = (hint: BagHint) => {
  if (hint.kind === "gift") return t("Add {amount} more and get a free gift: {product}.", { amount: formatMoney(hint.missing ?? 0), product: hint.product ?? "" });
  if (hint.kind === "first") return t("{offer}. It comes off at the checkout.", { offer: hint.name });
  return (hint.percent ?? 100) < 100 ? t("{offer}: add one more, and the cheapest is {percent}% cheaper.", { offer: hint.name, percent: hint.percent ?? 100 }) : t("{offer}: add one more, and the cheapest is free.", { offer: hint.name });
};

/** What a shopper can still win, in one line each. */
export function BagHints({ bag }: { bag: Bag }) {
  if (!bag.hints.length) return null;
  return (
    <ul aria-label={t("Offers")} className="space-y-2 text-sm leading-5 text-slate-800">
      {bag.hints.map((hint) => (
        <li key={hint.offer} className="flex items-start gap-2">
          <LineIcon name={hint.kind === "gift" ? "gift" : "tag"} className="h-5 w-5 shrink-0 text-red-700" />
          {textOf(hint)}
        </li>
      ))}
    </ul>
  );
}
