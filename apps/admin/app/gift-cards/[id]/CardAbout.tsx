import { useState } from "react";
import { Area, DateInput, Input, RowButton } from "../../components/simpleForm";
import { Panel } from "../../dashboard/Panel";
import { toStoreDay } from "../../lib/storeDay";
import { useStoreSettings } from "../../lib/useMoney";
import type { GiftCard } from "../types";

type CardAboutProps = { card: GiftCard; isBusy: boolean; onSave: (change: object) => Promise<boolean> };

/** Whose card it is, what it says, and how long it works. */
export function CardAbout({ card, isBusy, onSave }: CardAboutProps) {
  const timeZone = useStoreSettings()?.timezone;
  const now = { name: card.name, phone: card.phone, email: card.email, message: card.message, validUntil: toStoreDay(card.validUntil, timeZone) };
  const [changes, setChanges] = useState<Partial<typeof now>>({});
  const form = { ...now, ...changes };
  const update = (patch: Partial<typeof now>) => setChanges((current) => ({ ...current, ...patch }));
  const changed = (Object.keys(now) as Array<keyof typeof now>).filter((field) => form[field].trim() !== now[field]);
  const problem = form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim()) ? "Please check the email address." : undefined;

  const save = async () => {
    // Only what is new, so a day that was not touched is not written a second time.
    const change = Object.fromEntries(changed.map((field) => [field, field === "validUntil" ? form.validUntil || null : form[field].trim()]));
    if (await onSave(change)) setChanges({});
  };

  return (
    <Panel title="Who has it">
      <div className="space-y-5 p-4 sm:p-5">
        <Input label="Name" value={form.name} onChange={(name) => update({ name: name.slice(0, 120) })} autoComplete="off" />
        <Input label="WhatsApp" type="tel" value={form.phone} onChange={(phone) => update({ phone: phone.slice(0, 40) })} autoComplete="off" />
        <Input label="Email" type="email" value={form.email} onChange={(email) => update({ email })} autoComplete="off" problem={problem} />
        <Area label="A few words for them" rows={2} value={form.message} onChange={(message) => update({ message: message.slice(0, 300) })} />
        <div>
          <DateInput label="Last day" value={form.validUntil} onChange={(validUntil) => update({ validUntil })} />
          {form.validUntil ? <button type="button" onClick={() => update({ validUntil: "" })} className="min-h-11 text-sm font-semibold text-emerald-400 underline-offset-4 hover:underline">It never ends</button> : <p className="mt-1.5 text-sm leading-6 text-zinc-400">Empty: it never ends.</p>}
        </div>
        {changed.length ? <RowButton disabled={isBusy || Boolean(problem)} onClick={() => void save()}>{isBusy ? "Saving…" : "Save"}</RowButton> : null}
      </div>
    </Panel>
  );
}
