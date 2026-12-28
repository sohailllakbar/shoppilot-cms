import { useState } from "react";
import { Input, RowButton } from "../components/simpleForm";
import type { Tracking } from "./types";

const lastCourier = "last-courier";
const readCourier = () => {
  try {
    return window.localStorage.getItem(lastCourier) ?? "";
  } catch {
    return "";
  }
};

type TrackingFormProps = { tracking?: Tracking; button: string; isBusy: boolean; onSave: (tracking: Tracking) => void; onCancel?: () => void };

/** Who brings the parcel, and its number. All of it may stay empty: not every shop has a courier. */
export function TrackingForm({ tracking, button, isBusy, onSave, onCancel }: TrackingFormProps) {
  // Most shops use one courier, so its name is already there the next time.
  const [draft, setDraft] = useState<Required<Tracking>>(() => ({ courier: tracking?.courier || readCourier(), number: tracking?.number ?? "", url: tracking?.url ?? "" }));

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const courier = draft.courier.trim();
        try {
          if (courier) window.localStorage.setItem(lastCourier, courier);
        } catch {
          // Only a help for the next time.
        }
        onSave({ courier, number: draft.number.trim(), url: draft.url.trim() });
      }}
      className="space-y-4"
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <Input label="Courier" placeholder="Name of the courier" value={draft.courier} onChange={(courier) => setDraft({ ...draft, courier })} />
        <Input label="Tracking number" value={draft.number} onChange={(number) => setDraft({ ...draft, number })} />
        <Input label="Link to follow it" placeholder="https://" value={draft.url} onChange={(url) => setDraft({ ...draft, url })} />
      </div>
      <p className="text-sm leading-6 text-zinc-400">You can leave these empty. The customer sees them in the email and when they follow their order.</p>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={isBusy} className="min-h-11 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50">{isBusy ? "Saving…" : button}</button>
        {onCancel ? <RowButton onClick={onCancel}>Cancel</RowButton> : null}
      </div>
    </form>
  );
}
