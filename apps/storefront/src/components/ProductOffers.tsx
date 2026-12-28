import { t } from "@shoppilot/shared";
import type { ProductOffer } from "../lib/storefront";
import { LineIcon } from "./LineIcon";

/** What makes it worth to buy now, or a little more. The owner writes the words. */
export function ProductOffers({ offers }: { offers: ProductOffer[] }) {
  if (!offers.length) return null;
  return (
    <ul aria-label={t("Offers")} className="mt-5 space-y-2 rounded-box bg-soft px-4 py-3.5 text-sm leading-5 text-slate-950">
      {offers.map((offer) => (
        <li key={offer._id} className="flex items-center gap-2.5">
          <LineIcon name={offer.kind === "gift" ? "gift" : "tag"} className="h-5 w-5 shrink-0 text-red-700" />
          {offer.name}
        </li>
      ))}
    </ul>
  );
}
