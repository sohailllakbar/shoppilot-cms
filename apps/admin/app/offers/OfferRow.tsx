import { SmallPhoto } from "../components/SmallPhoto";
import { RowButton } from "../components/simpleForm";
import { kinds } from "./OfferForm";
import type { Offer } from "./types";

type OfferRowProps = { offer: Offer; day: (value: string) => string; formatMoney: (value: number) => string; isBusy: boolean; onEdit: () => void; onSwitch: () => void; onDelete: () => void };

const shownPhotos = 6;

/** Why shoppers do not get an offer that is on. */
export const whyHidden = ({ kind, scope, products, missing, categoryName, apart = 0, together = 0 }: Offer) => {
  if (kind === "first") return "";
  if (kind === "more") {
    if (scope === "category" && !categoryName) return "It does nothing: the category was deleted.";
    return scope === "products" && !products.length ? "It does nothing: its products were deleted." : "";
  }
  if (missing) return kind === "gift" ? "The gift was deleted. Choose another one, or delete this offer." : `${missing === 1 ? "One of its products was" : `${missing} of its products were`} deleted. Choose others, or delete this set.`;
  const hidden = products.find((product) => !product.isActive);
  if (hidden) return kind === "gift" ? `Nobody gets it, because ${hidden.name} is hidden.` : `Shoppers do not see it, because ${hidden.name} is hidden.`;
  const soldOut = products.find((product) => product.stock <= 0);
  if (soldOut) return kind === "gift" ? `It rests, because no ${soldOut.name} is left.` : `Shoppers do not see it, because ${soldOut.name} is sold out.`;
  if (kind === "gift") return products[0]?.needsChoice ? `${products[0].name} has sizes or other choices now, so it cannot be a gift.` : "";
  return together >= apart ? "Shoppers do not see it: one by one, the products cost less now." : "";
};

/** What it is about, for everything but a set. */
const aboutOf = (offer: Offer, formatMoney: (value: number) => string) => {
  if (offer.kind === "gift") return `For orders from ${formatMoney(offer.amount ?? 0)}`;
  if (offer.kind === "first") return `${offer.percent ? `${offer.percent}%` : formatMoney(offer.amount ?? 0)} off the first order of each customer`;
  if (offer.scope === "all") return "On everything in the store";
  return offer.scope === "category" ? `On ${offer.categoryName || "a category that is gone"}` : `On ${offer.products.length} ${offer.products.length === 1 ? "product" : "products"}`;
};

export function OfferRow({ offer, day, formatMoney, isBusy, onEdit, onSwitch, onDelete }: OfferRowProps) {
  const problem = offer.status === "running" ? whyHidden(offer) : "";
  const state = {
    running: { text: problem || (offer.endDate ? `In your store until ${day(offer.endDate)}` : "In your store"), color: problem ? "text-amber-300" : "text-emerald-400" },
    scheduled: { text: offer.startDate ? `Starts on ${day(offer.startDate)}` : "", color: "text-sky-300" },
    ended: { text: offer.endDate ? `Ended on ${day(offer.endDate)}` : "Ended", color: "text-zinc-400" },
    off: { text: "Switched off", color: "text-amber-300" }
  }[offer.status];
  const { apart = 0, together = 0 } = offer;
  const more = offer.products.length - shownPhotos;

  return (
    <li className="p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="break-words text-lg font-semibold text-strong">{offer.name}</h2>
          <p className="text-sm leading-6 text-zinc-400">{offer.kind === "set" ? "A set" : `${kinds.find(({ kind }) => kind === offer.kind)?.name} · ${aboutOf(offer, formatMoney)}`}</p>
        </div>
        {offer.kind !== "set" || offer.missing ? null : (
          <p className="shrink-0 text-right">
            <span className="block text-lg font-semibold leading-7 text-strong">{formatMoney(together)}</span>
            {together < apart ? <s className="text-sm text-zinc-500"><span className="sr-only">One by one: </span>{formatMoney(apart)}</s> : null}
          </p>
        )}
      </div>
      {offer.products.length ? (
        <ul className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          {offer.products.slice(0, shownPhotos).map((product) => (
            <li key={product._id} className="flex min-w-0 items-center gap-2 text-sm text-zinc-300">
              <SmallPhoto src={product.images[0]} className="h-11 w-9 rounded-lg" />
              <span className="min-w-0 break-words">{product.name}</span>
            </li>
          ))}
          {more > 0 ? <li className="text-sm text-zinc-400">and {more} more</li> : null}
        </ul>
      ) : null}
      <p className={`mt-3 text-sm font-semibold leading-6 ${state.color}`}>{state.text}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <RowButton onClick={onEdit}>{offer.status === "ended" ? "Use it again" : "Edit"}</RowButton>
        {offer.status === "ended" ? null : <RowButton disabled={isBusy} onClick={onSwitch}>{isBusy ? "One moment..." : offer.isActive ? "Switch off" : "Switch on"}</RowButton>}
        <RowButton danger disabled={isBusy} onClick={onDelete}>Delete</RowButton>
      </div>
    </li>
  );
}
