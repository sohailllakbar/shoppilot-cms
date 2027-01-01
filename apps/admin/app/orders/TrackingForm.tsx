import { say } from "@shoppilot/shared";
import { useState } from "react";
import { Input, RowButton } from "../components/simpleForm";
import type { CouriersResponse } from "../courier/types";
import { useData } from "../lib/useData";
import type { Tracking } from "./types";

const lastCourier = "last-courier";
/** Most shops use one courier, so its name is already there the next time. */
export const readCourier = () => {
  try {
    return window.localStorage.getItem(lastCourier) ?? "";
  } catch {
    return "";
  }
};

export const keepCourier = (courier: string) => {
  try {
    if (courier) window.localStorage.setItem(lastCourier, courier);
  } catch {
    // Only a help for the next time.
  }
};

type TrackingFormProps = { tracking?: Tracking; button: string; isBusy: boolean; onSave: (tracking: Tracking) => void; onCancel?: () => void };

/** Who brings the parcel, and its number. All of it may stay empty: not every shop has a courier. */
export function TrackingForm({ tracking, button, isBusy, onSave, onCancel }: TrackingFormProps) {
  const couriers = useData<CouriersResponse>("/api/orders/couriers").data?.couriers ?? [];
  const [draft, setDraft] = useState<Required<Tracking>>(() => ({ courier: tracking?.courier || readCourier(), number: tracking?.number ?? "", url: tracking?.url ?? "" }));

  const hasLink = couriers.some(({ name, link }) => link && name.toLowerCase() === draft.courier.trim().toLowerCase());

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const courier = draft.courier.trim();
        keepCourier(courier);
        // A link belongs to its number. With a new number the store makes a new link.
        const isOldLink = draft.url === tracking?.url && draft.number.trim() !== tracking?.number;
        onSave({ courier, number: draft.number.trim(), url: isOldLink ? "" : draft.url.trim() });
      }}
      className="space-y-4"
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <Input label={say("Courier")} placeholder={say("Name of the courier")} value={draft.courier} onChange={(courier) => setDraft({ ...draft, courier })} list={couriers.map(({ name }) => name)} />
        <Input label="Tracking number" value={draft.number} onChange={(number) => setDraft({ ...draft, number })} />
        {hasLink && !draft.url ? null : <Input label="Link to follow it" placeholder="https://" value={draft.url} onChange={(url) => setDraft({ ...draft, url })} />}
      </div>
      <p className="text-sm leading-6 text-zinc-400">{hasLink ? say("Your shop knows this courier and makes the link by itself. ") : "You can leave these empty. "}The customer sees them in the email and when they follow their order.{hasLink || !draft.courier.trim() ? "" : " Paste a link once, and your shop makes the next ones by itself."}</p>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={isBusy} className="min-h-11 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50">{isBusy ? "Saving…" : button}</button>
        {onCancel ? <RowButton onClick={onCancel}>Cancel</RowButton> : null}
      </div>
    </form>
  );
}
