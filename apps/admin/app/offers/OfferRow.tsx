import { SmallPhoto } from "../components/SmallPhoto";
import { RowButton } from "../components/simpleForm";
import type { Offer } from "./types";

type OfferRowProps = { offer: Offer; day: (value: string) => string; formatMoney: (value: number) => string; isBusy: boolean; onEdit: () => void; onSwitch: () => void; onDelete: () => void };

/** Why shoppers do not see a set that is on. */
const whyHidden = ({ products, missing, apart, together }: Offer) => {
  if (missing) return `${missing === 1 ? "One of its products was" : `${missing} of its products were`} deleted. Choose others, or delete this set.`;
  const hidden = products.find((product) => !product.isActive);
  if (hidden) return `Shoppers do not see it, because ${hidden.name} is hidden.`;
  const soldOut = products.find((product) => product.stock <= 0);
  if (soldOut) return `Shoppers do not see it, because ${soldOut.name} is sold out.`;
  return together >= apart ? "Shoppers do not see it: one by one, the products cost less now." : "";
};

export function OfferRow({ offer, day, formatMoney, isBusy, onEdit, onSwitch, onDelete }: OfferRowProps) {
  const problem = offer.status === "running" ? whyHidden(offer) : "";
  const state = {
    running: { text: problem || (offer.endDate ? `In your store until ${day(offer.endDate)}` : "In your store"), color: problem ? "text-amber-300" : "text-emerald-400" },
    scheduled: { text: offer.startDate ? `Starts on ${day(offer.startDate)}` : "", color: "text-sky-300" },
    ended: { text: offer.endDate ? `Ended on ${day(offer.endDate)}` : "Ended", color: "text-zinc-400" },
    off: { text: "Switched off", color: "text-amber-300" }
  }[offer.status];

  return (
    <li className="p-5">
      <div className="flex items-start justify-between gap-4">
        <h2 className="min-w-0 break-words text-lg font-semibold text-strong">{offer.name}</h2>
        {offer.missing ? null : (
          <p className="shrink-0 text-right">
            <span className="block text-lg font-semibold leading-7 text-strong">{formatMoney(offer.together)}</span>
            {offer.together < offer.apart ? <s className="text-sm text-zinc-500"><span className="sr-only">One by one: </span>{formatMoney(offer.apart)}</s> : null}
          </p>
        )}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
        {offer.products.map((product) => (
          <li key={product._id} className="flex min-w-0 items-center gap-2 text-sm text-zinc-300">
            <SmallPhoto src={product.images[0]} className="h-11 w-9 rounded-lg" />
            <span className="min-w-0 break-words">{product.name}</span>
          </li>
        ))}
      </ul>
      <p className={`mt-3 text-sm font-semibold leading-6 ${state.color}`}>{state.text}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <RowButton onClick={onEdit}>{offer.status === "ended" ? "Use it again" : "Edit"}</RowButton>
        {offer.status === "ended" ? null : <RowButton disabled={isBusy} onClick={onSwitch}>{isBusy ? "One moment..." : offer.isActive ? "Switch off" : "Switch on"}</RowButton>}
        <RowButton danger disabled={isBusy} onClick={onDelete}>Delete</RowButton>
      </div>
    </li>
  );
}
