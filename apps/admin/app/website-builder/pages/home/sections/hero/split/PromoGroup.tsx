"use client";

import type { HeroCountdownStyle, HeroBadgeStyle, SplitWordsPanel } from "@shoppilot/shared";
import { say } from "@shoppilot/shared";
import { Disclosure, ColorInput, Segmented, Switch, TextInput } from "../../../../../hero-kit/controls";
import { paysAtTheDoorHere } from "../../../../../../lib/local";
import { Field, useSplit } from "./fields";

const badgeStyleOptions: Array<{ value: HeroBadgeStyle; label: string }> = [
  { value: "solid", label: "Filled" },
  { value: "outline", label: "Outline" }
];
const countdownStyleOptions: Array<{ value: HeroCountdownStyle; label: string }> = [
  { value: "boxes", label: "Boxes" },
  { value: "inline", label: "Simple" }
];

/** `2026-12-31T18:00:00.000Z` → the `YYYY-MM-DDTHH:mm` an `<input type=datetime-local>` wants, in the viewer's time zone. */
const toLocalInput = (iso: string | null): string => {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const fromLocalInput = (value: string): string | null => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

/** The sale toolkit for one words panel: a badge, a live countdown and a reassurance row. */
export function PromoGroup({ panel, path }: { panel: SplitWordsPanel; path: string }) {
  const { updatePanelById } = useSplit();
  const { badge, countdown, trust } = panel.promo;
  const items = [...trust.items, "", "", "", ""].slice(0, 4);

  const setPromo = (change: (promo: SplitWordsPanel["promo"]) => void, key: string) =>
    updatePanelById(
      panel.id,
      (candidate) => {
        if (candidate.kind === "words") change(candidate.promo);
      },
      `${panel.id}.promo.${key}`
    );

  const row = (label: string, help: string, checked: boolean, onChange: (value: boolean) => void) => (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-zinc-200">{label}</p>
        <p className="text-[11px] leading-4 text-zinc-500">{help}</p>
      </div>
      <Switch label={label} checked={checked} onChange={onChange} />
    </div>
  );

  return (
    <Disclosure label="Sale badge, countdown & trust" defaultOpen={badge.enabled || countdown.enabled || trust.enabled}>
      {row("Sale badge", "A small tag such as SALE, NEW or -30%.", badge.enabled, (value) => setPromo((promo) => (promo.badge.enabled = value), "badge.enabled"))}
      {badge.enabled ? (
        <div className="space-y-3 border-l border-zinc-800 pl-3">
          <Field label="Badge text" path={`${path}.promo.badge.text`}>
            <TextInput value={badge.text} onChange={(value) => setPromo((promo) => (promo.badge.text = value), "badge.text")} maxLength={24} placeholder="SALE" />
          </Field>
          <Field label="Look" path={`${path}.promo.badge.style`}>
            <Segmented label="Badge style" value={badge.style} options={badgeStyleOptions} onChange={(value) => setPromo((promo) => (promo.badge.style = value), "badge.style")} />
          </Field>
          <Field label={say("Badge colour")} path={`${path}.promo.badge.background`}>
            <ColorInput label={say("Badge colour")} value={badge.background} onChange={(value) => setPromo((promo) => (promo.badge.background = value), "badge.background")} />
          </Field>
          <Field label={say("Badge text colour")} path={`${path}.promo.badge.color`}>
            <ColorInput label={say("Badge text colour")} value={badge.color} onChange={(value) => setPromo((promo) => (promo.badge.color = value), "badge.color")} />
          </Field>
        </div>
      ) : null}

      {row("Countdown timer", "Counts down to the moment your offer ends.", countdown.enabled, (value) => setPromo((promo) => (promo.countdown.enabled = value), "countdown.enabled"))}
      {countdown.enabled ? (
        <div className="space-y-3 border-l border-zinc-800 pl-3">
          <Field label="Offer ends on" path={`${path}.promo.countdown.endsAt`} help="In your own time zone. Pick a date in the future.">
            <input
              type="datetime-local"
              aria-label="Offer ends on"
              value={toLocalInput(countdown.endsAt)}
              onChange={(event) => setPromo((promo) => (promo.countdown.endsAt = fromLocalInput(event.target.value)), "countdown.endsAt")}
              className="w-full rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </Field>
          <Field label="Words before the numbers" path={`${path}.promo.countdown.label`}>
            <TextInput value={countdown.label} onChange={(value) => setPromo((promo) => (promo.countdown.label = value), "countdown.label")} maxLength={40} placeholder="Ends in" />
          </Field>
          <Field label="Look" path={`${path}.promo.countdown.style`}>
            <Segmented label="Countdown style" value={countdown.style} options={countdownStyleOptions} onChange={(value) => setPromo((promo) => (promo.countdown.style = value), "countdown.style")} />
          </Field>
          {row("Hide it when time is up", "Otherwise it stays on screen showing zeros.", countdown.hideWhenEnded, (value) => setPromo((promo) => (promo.countdown.hideWhenEnded = value), "countdown.hideWhenEnded"))}
          {!countdown.endsAt ? <p className="text-[11px] text-amber-300">Pick an end date and time, or the countdown will not appear.</p> : null}
        </div>
      ) : null}

      {row("Reassurance row", "Short promises under the buttons, like free delivery.", trust.enabled, (value) => setPromo((promo) => (promo.trust.enabled = value), "trust.enabled"))}
      {trust.enabled ? (
        <div className="space-y-2 border-l border-zinc-800 pl-3">
          {items.map((item, index) => (
            <TextInput
              key={index}
              value={item}
              maxLength={40}
              placeholder={["Free delivery", "Easy returns", "Secure checkout", paysAtTheDoorHere() ? "Cash on delivery" : "Gift wrapping"][index]}
              onChange={(value) => setPromo((promo) => (promo.trust.items = items.map((entry, position) => (position === index ? value : entry))), "trust.items")}
            />
          ))}
          <p className="text-[11px] text-zinc-500">Leave a box empty to skip it. Up to four.</p>
        </div>
      ) : null}
    </Disclosure>
  );
}
