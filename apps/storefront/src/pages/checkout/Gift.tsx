import { TextField } from "../../components/TextField";
import { formatMoney } from "../../lib/storefront";
import type { CheckoutDetails } from "./details";

export type GiftSettings = { giftsEnabled?: boolean; giftWrapEnabled?: boolean; giftWrapPrice?: number; giftWrapText?: string };
type GiftDetails = Pick<CheckoutDetails, "isGift" | "giftWrap" | "giftMessage">;

const maxLetters = 250;
const box = "mt-0.5 h-5 w-5 shrink-0 accent-brand-ink";

/** What the server needs to know, or nothing when it is no gift. */
export const giftOf = ({ isGift, giftWrap, giftMessage }: GiftDetails, settings: GiftSettings | null) => (settings?.giftsEnabled && isGift ? { wrap: Boolean(giftWrap), message: giftMessage.trim() } : undefined);

/** Words for the card, and wrapping when the shop offers it. Small until somebody says that it is a gift. */
export function Gift({ value, onChange, settings }: { value: GiftDetails; onChange: (change: Partial<GiftDetails>) => void; settings: GiftSettings | null }) {
  if (!settings?.giftsEnabled) return null;
  const letters = [...value.giftMessage].length;
  const price = settings.giftWrapPrice ?? 0;

  return (
    <fieldset className="rounded-control border border-slate-300">
      <legend className="sr-only">Gift</legend>
      <label className="flex min-h-14 cursor-pointer items-start gap-3 px-4 py-4">
        <input type="checkbox" checked={Boolean(value.isGift)} onChange={(event) => onChange({ isGift: event.target.checked ? "yes" : "" })} className={box} />
        <span className="min-w-0">
          <span className="block text-base leading-6 text-slate-950">This is a gift</span>
          <span className="mt-0.5 block text-sm leading-5 text-slate-600">We leave the prices out of the parcel.</span>
        </span>
      </label>
      {value.isGift ? (
        <div className="space-y-3 border-t border-slate-200 px-4 pb-4 pt-4">
          <TextField label="Words for the card (optional)" rows={3} maxLength={maxLetters} value={value.giftMessage} onChange={(giftMessage) => onChange({ giftMessage })} hint={letters ? `${letters} of ${maxLetters} letters` : "Write your name too, so they know who it is from."} />
          {settings.giftWrapEnabled ? (
            <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
              <input type="checkbox" checked={Boolean(value.giftWrap)} onChange={(event) => onChange({ giftWrap: event.target.checked ? "yes" : "" })} className={box} />
              <span className="min-w-0 flex-1">
                <span className="block text-base leading-6 text-slate-950">Wrap it</span>
                {settings.giftWrapText ? <span className="mt-0.5 block text-sm leading-5 text-slate-600">{settings.giftWrapText}</span> : null}
              </span>
              <span className="shrink-0 text-base leading-6 text-slate-950">{price > 0 ? formatMoney(price) : "Free"}</span>
            </label>
          ) : null}
        </div>
      ) : null}
    </fieldset>
  );
}
