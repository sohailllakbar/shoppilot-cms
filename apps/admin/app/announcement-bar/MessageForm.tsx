import { say } from "@shoppilot/shared";
import { useState } from "react";
import type { FormEvent } from "react";
import { DestinationSelect, otherAddress } from "../components/DestinationSelect";
import { Area, ColorInput, DateInput, Input, Select, Toggle } from "../components/simpleForm";
import { destinationKey, hrefOf, tidyAddress, type DestinationGroup } from "../lib/destinations";
import { OfferWarning } from "../components/OfferWarning";
import { here } from "../lib/local";
import { formatFreeDelivery, freeDeliveryToken, usesFreeDelivery, withSettingsAmount, wrongFreeDeliveryAmount, type FreeDeliverySettings } from "./freeDelivery";

export const messageLimit = 120;

export const emptyMessage = {
  text: "",
  icon: "",
  href: "",
  target: "same_tab" as "same_tab" | "new_tab",
  isActive: true,
  alwaysShow: true,
  startDate: "",
  endDate: "",
  isHighlighted: false,
  badgeText: "",
  badgeBackgroundColor: "#dc2626",
  badgeTextColor: "#ffffff"
};

export type MessageDraft = typeof emptyMessage;
export type Idea = Pick<MessageDraft, "text" | "icon"> & { label: string };

const icons: Array<[icon: string, name: string]> = [["", "No picture"], ["🚚", "Truck"], ["✨", "Sparkles"], ["🔥", "Fire"], ["🎉", "Party"], ["🎁", "Present"], ["💵", "Money"], ["↩️", "Return"], ["⭐", "Star"], ["🌙", "Moon"]];

const messageProblem = (draft: MessageDraft, isOther: boolean) => {
  if (!draft.text.trim()) return "Write a message.";
  if (draft.text.trim().length > messageLimit) return `Make it shorter, ${messageLimit} letters at most.`;
  if (isOther && !/^(https?:\/\/\S+\.\S+|\/\S*)$/i.test(tidyAddress(draft.href))) return "Write the address, for example https://instagram.com/yourstore.";
  if (!draft.alwaysShow && (!draft.startDate || !draft.endDate)) return "Choose the first and the last day.";
  if (!draft.alwaysShow && draft.endDate < draft.startDate) return "The last day must be after the first day.";
  return "";
};

/** One message. The page keeps the draft, so its preview shows every letter as it is typed. */
export function MessageForm({ draft, onChange, groups, delivery, ideas = [], isSaving, onSave, onCancel, onDelete }: { draft: MessageDraft; onChange: (draft: MessageDraft) => void; groups: DestinationGroup[]; delivery: FreeDeliverySettings | null; ideas?: Idea[]; isSaving: boolean; onSave: (draft: MessageDraft) => void; onCancel: () => void; onDelete?: () => void }) {
  const known = groups.flatMap((group) => group.choices).find((choice) => hrefOf(choice) === draft.href);
  const [isOther, setIsOther] = useState(Boolean(draft.href) && !known);
  const [error, setError] = useState("");
  const update = <Field extends keyof MessageDraft>(field: Field, value: MessageDraft[Field]) => onChange({ ...draft, [field]: value });

  const choose = (value: string) => {
    setIsOther(value === otherAddress);
    const choice = groups.flatMap((group) => group.choices).find((entry) => destinationKey(entry) === value);
    onChange({ ...draft, href: choice ? hrefOf(choice) : "", target: "same_tab" });
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const problem = messageProblem(draft, isOther);
    setError(problem);
    if (!problem) onSave({ ...draft, text: draft.text.trim(), href: isOther ? tidyAddress(draft.href) : draft.href, badgeText: draft.badgeText.trim() });
  };

  const wrongAmount = wrongFreeDeliveryAmount(draft.text, delivery);
  const isDeliveryOff = delivery !== null && delivery.freeDeliveryThreshold <= 0;
  const left = messageLimit - draft.text.length;
  const allIcons = icons.some(([icon]) => icon === draft.icon) ? icons : [...icons, [draft.icon, "Your own"] as [string, string]];

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      {ideas.length ? (
        <div>
          <p className="mb-2 text-sm font-semibold text-zinc-300">Ideas to start with</p>
          <div className="flex flex-wrap gap-2">
            {ideas.map(({ label, text, icon }) => <button key={label} type="button" onClick={() => onChange({ ...draft, text, icon })} className="min-h-11 rounded-xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-200 transition hover:border-emerald-500 hover:text-strong">{icon} {label}</button>)}
          </div>
        </div>
      ) : null}
      <div>
        <Area label="Message" value={draft.text} onChange={(value) => update("text", value)} placeholder={`New ${here().feast} collection is here`} />
        <p className={`mt-1.5 text-sm leading-6 ${left < 0 ? "font-semibold text-red-400" : "text-zinc-400"}`}>{left < 0 ? `${-left} letters too long` : left < 40 ? `${left} letters left` : "Short is best: people read it in two seconds."}</p>
        {delivery && (wrongAmount || usesFreeDelivery(draft.text)) ? (
          <div className={`mt-3 rounded-xl border px-4 py-3 text-sm leading-6 ${wrongAmount || isDeliveryOff ? "border-amber-500/40 bg-amber-500/10 text-amber-100" : "border-zinc-700 text-zinc-300"}`}>
            {wrongAmount
              ? isDeliveryOff ? `This says ${wrongAmount}, but free delivery is switched off in Settings.` : `This says ${wrongAmount}, but checkout gives free delivery from ${formatFreeDelivery(delivery)}.`
              : isDeliveryOff ? "Free delivery is switched off in Settings, so customers will not see this message." : `Customers see ${formatFreeDelivery(delivery)} instead of ${freeDeliveryToken}. It changes by itself when you change the amount in Settings.`}
            {wrongAmount && !isDeliveryOff ? <button type="button" onClick={() => update("text", withSettingsAmount(draft.text))} className="mt-1 block min-h-11 text-left font-semibold underline underline-offset-4">Always use the amount from Settings</button> : null}
          </div>
        ) : null}
        <OfferWarning content={[draft.text, draft.badgeText]} className="mt-3 rounded-xl border px-4 py-3 text-sm leading-6" />
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-zinc-300">Small picture</legend>
        <div className="flex flex-wrap gap-2">
          {allIcons.map(([icon, name]) => (
            <button key={name} type="button" aria-label={name} title={name} aria-pressed={draft.icon === icon} onClick={() => update("icon", icon)} className={`grid h-11 min-w-11 place-items-center rounded-xl border px-2 text-lg transition ${draft.icon === icon ? "border-emerald-500 bg-emerald-500/10" : "border-zinc-700 hover:border-zinc-500"}`}>
              {icon || <span className="text-sm font-semibold text-zinc-300">None</span>}
            </button>
          ))}
        </div>
      </fieldset>
      <DestinationSelect value={isOther ? otherAddress : known ? destinationKey(known) : ""} onChange={choose} groups={groups} first={[["", "Nothing, it is only text"]]} />
      {isOther ? (
        <>
          <Input label="Address" value={draft.href} onChange={(value) => update("href", value)} placeholder="https://instagram.com/yourstore" />
          <Toggle label="Open it in a new tab" checked={draft.target === "new_tab"} onChange={(value) => update("target", value ? "new_tab" : "same_tab")} />
        </>
      ) : null}
      <Select label="When shoppers see it" value={draft.alwaysShow ? "always" : "days"} onChange={(value) => update("alwaysShow", value === "always")} options={[["always", "Always"], ["days", "Only on some days"]]} />
      {draft.alwaysShow ? null : (
        <div className="grid grid-cols-2 gap-3">
          <DateInput label="First day" value={draft.startDate} onChange={(value) => update("startDate", value)} />
          <DateInput label="Last day" min={draft.startDate} value={draft.endDate} onChange={(value) => update("endDate", value)} />
        </div>
      )}
      <Toggle label="Shoppers see it" checked={draft.isActive} onChange={(value) => update("isActive", value)} />
      <details className="rounded-2xl border border-zinc-800">
        <summary className="flex min-h-12 cursor-pointer items-center px-4 text-sm font-semibold text-zinc-300">Make it stand out</summary>
        <div className="space-y-5 border-t border-zinc-800 p-4">
          <Input label="Small label before the text" hint="One word, for example NEW or SALE. Empty means no label." value={draft.badgeText} onChange={(value) => update("badgeText", value.slice(0, 24))} placeholder="NEW" />
          {draft.badgeText.trim() ? (
            <div className="grid grid-cols-2 gap-3">
              <ColorInput label={say("Label colour")} value={draft.badgeBackgroundColor} onChange={(value) => update("badgeBackgroundColor", value)} />
              <ColorInput label={say("Word colour")} value={draft.badgeTextColor} onChange={(value) => update("badgeTextColor", value)} />
            </div>
          ) : null}
          <Toggle label="Underline the message" checked={draft.isHighlighted} onChange={(value) => update("isHighlighted", value)} />
        </div>
      </details>
      {error ? <p role="alert" className="text-sm font-semibold leading-6 text-red-400">{error}</p> : null}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={isSaving} className="min-h-12 flex-1 rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400 sm:flex-none">{isSaving ? "Saving..." : "Save message"}</button>
        <button type="button" onClick={onCancel} className="min-h-12 rounded-xl border border-zinc-700 px-5 text-sm font-semibold text-zinc-200 transition hover:bg-zinc-900">Cancel</button>
        {onDelete ? <button type="button" disabled={isSaving} onClick={onDelete} className="min-h-12 rounded-xl border border-red-900/70 px-5 text-sm font-semibold text-red-400 transition hover:border-red-600 hover:text-strong disabled:opacity-50 sm:ml-auto">Delete</button> : null}
      </div>
    </form>
  );
}
