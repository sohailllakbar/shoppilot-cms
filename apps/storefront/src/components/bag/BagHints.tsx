import { formatMoney } from "../../lib/storefront";
import { LineIcon } from "../LineIcon";
import type { Bag, BagHint } from "./useBag";

const textOf = (hint: BagHint) => {
  if (hint.kind === "gift") return `Add ${formatMoney(hint.missing ?? 0)} more and get a free gift: ${hint.product}.`;
  if (hint.kind === "first") return `${hint.name}. It comes off at the checkout.`;
  return `${hint.name}: add one more, and the cheapest is ${(hint.percent ?? 100) < 100 ? `${hint.percent}% cheaper` : "free"}.`;
};

/** What a shopper can still win, in one line each. */
export function BagHints({ bag }: { bag: Bag }) {
  if (!bag.hints.length) return null;
  return (
    <ul aria-label="Offers" className="space-y-2 text-sm leading-5 text-slate-800">
      {bag.hints.map((hint) => (
        <li key={hint.offer} className="flex items-start gap-2">
          <LineIcon name={hint.kind === "gift" ? "gift" : "tag"} className="h-5 w-5 shrink-0 text-red-700" />
          {textOf(hint)}
        </li>
      ))}
    </ul>
  );
}
